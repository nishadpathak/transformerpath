#!/usr/bin/env node
/* tests/system-design-queue-resilience.test.js — lib/job-queue +
 * lib/resilience + the functions/notify wiring (2026-12-13 system design).
 * Fake clocks/sleep/fetch throughout: no network, no wall-clock waits
 * beyond a few real milliseconds for the timeout cases.
 */
'use strict';

const assert = require('assert');
const {
  canonicalStringify, deterministicJobId, backoffDelayMs, createJobQueue,
} = require('../lib/job-queue');
const {
  TimeoutError, CircuitOpenError, isRetryableStatus,
  fetchWithTimeout, createCircuitBreaker, serveStaleOnError,
} = require('../lib/resilience');

let failed = 0;
function check(name, ok, detail) {
  if (ok) console.log('ok  ' + name);
  else { failed++; console.error('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

function fakeClock(start) {
  let t = start || 1700000000000;
  return {
    now: () => t,
    advance: (ms) => { t += ms; },
    sleep: async (ms) => { t += ms; },
  };
}

(async function () {
  /* ── deterministic ids + canonical form ─────────────────────────────── */
  check('canonical form sorts keys at every depth',
    canonicalStringify({ b: { d: 1, c: 2 }, a: [3, undefined] }) === '{"a":[3,null],"b":{"c":2,"d":1}}');
  const id1 = deterministicJobId('notify-email', { to: 'a@x', text: 'hi', n: 1 });
  const id2 = deterministicJobId('notify-email', { n: 1, text: 'hi', to: 'a@x' });
  check('same logical job, any key order, same id', id1 === id2 && id1.startsWith('notify-email:'));
  check('different payload, different id',
    deterministicJobId('notify-email', { to: 'a@x', text: 'bye' }) !== id1);
  check('different type, different id',
    deterministicJobId('watchlist-alert', { to: 'a@x', text: 'hi', n: 1 }) !== id1);
  let circularThrew = false;
  try { const c = {}; c.self = c; deterministicJobId('x', c); } catch (e) { circularThrew = e instanceof TypeError; }
  check('circular payload is rejected, not hashed', circularThrew);

  /* ── backoff ────────────────────────────────────────────────────────── */
  const floor = (attempt) => backoffDelayMs(attempt, { baseMs: 1000, maxMs: 60000, random: () => 0 });
  const ceil = (attempt) => backoffDelayMs(attempt, { baseMs: 1000, maxMs: 60000, random: () => 1 });
  check('backoff ceilings double per attempt', ceil(1) === 1000 && ceil(2) === 2000 && ceil(3) === 4000);
  check('jitter floor is half the ceiling (equal jitter)', floor(1) === 500 && floor(3) === 2000);
  check('backoff is capped at maxMs', ceil(20) === 60000 && floor(20) === 30000);
  check('zero jitter is exact', backoffDelayMs(3, { baseMs: 100, jitterRatio: 0, random: () => 0.9 }) === 400);

  /* ── enqueue / dedupe / completion ──────────────────────────────────── */
  {
    const clock = fakeClock();
    const q = createJobQueue({ now: clock.now, sleep: clock.sleep, random: () => 0 });
    const a = q.enqueue({ type: 't', payload: { x: 1 } });
    const b = q.enqueue({ type: 't', payload: { x: 1 } });
    check('duplicate enqueue while pending dedupes', b.deduped === true && b.job.id === a.job.id);
    const summary = await q.process(async () => 'done');
    check('process completes the job once', summary.completed === 1 && q.get(a.job.id).status === 'completed');
    const c = q.enqueue({ type: 't', payload: { x: 1 } });
    check('same payload after completion enqueues afresh (not swallowed forever)',
      c.deduped === false && c.job.status === 'pending' && c.job.attempts === 0);
    check('stats count by status', q.stats().pending === 1 && q.stats().completed === 0);
  }

  /* ── retry then succeed, with recorded delays ───────────────────────── */
  {
    const clock = fakeClock();
    const q = createJobQueue({ now: clock.now, sleep: clock.sleep, random: () => 0, baseDelayMs: 1000 });
    const { job } = q.enqueue({ type: 'flaky', payload: {}, maxAttempts: 3 });
    let calls = 0;
    const summary = await q.process(async () => {
      calls++;
      if (calls < 3) throw new Error('upstream 500');
      return 'ok';
    }, { waitForRetries: true, maxWaitMs: 60000 });
    const done = q.get(job.id);
    check('flaky job succeeds on third attempt', summary.completed === 1 && done.attempts === 3);
    const delays = done.history.filter((h) => h.outcome === 'retry').map((h) => h.delayMs);
    check('retry delays follow backoff floors 500/1000', delays.join(',') === '500,1000', delays.join(','));
  }

  /* ── dead-letter: exhausted, non-retryable, requeue ─────────────────── */
  {
    const clock = fakeClock();
    const dead = [];
    const q = createJobQueue({
      now: clock.now, sleep: clock.sleep, random: () => 0,
      onDeadLetter: (j) => dead.push(j.id),
    });
    const { job } = q.enqueue({ type: 'always-fails', payload: { ref: 1 }, maxAttempts: 2 });
    const summary = await q.process(async () => { throw new Error('nope'); },
      { waitForRetries: true, maxWaitMs: 60000 });
    check('exhausted job dead-letters', summary.deadLettered === 1 && q.deadLetters().length === 1);
    check('onDeadLetter fired once with the job id', dead.length === 1 && dead[0] === job.id);
    check('dead job keeps last error + history',
      q.get(job.id).lastError.message === 'nope' && q.get(job.id).history.length === 2);

    const bad = q.enqueue({ type: 'bad-request', payload: {}, maxAttempts: 5 });
    await q.process(async () => {
      const e = new Error('HTTP 400'); e.status = 400; e.retryable = false; throw e;
    }, { waitForRetries: true });
    check('non-retryable error dead-letters immediately',
      q.get(bad.job.id).status === 'dead' && q.get(bad.job.id).attempts === 1);

    const requeued = q.requeueDead(job.id);
    check('dead job can be requeued with attempts reset',
      requeued && requeued.status === 'pending' && requeued.attempts === 0);
    check('requeueDead on a live job is a no-op', q.requeueDead(job.id) === null);
  }

  /* ── retryAfterMs, priority, not-due, job timeout ──────────────────── */
  {
    const clock = fakeClock();
    const q = createJobQueue({ now: clock.now, sleep: clock.sleep, random: () => 0, baseDelayMs: 100, maxDelayMs: 60000 });
    const { job } = q.enqueue({ type: 'rate-limited', payload: {}, maxAttempts: 2 });
    let calls = 0;
    await q.process(async () => {
      calls++;
      if (calls === 1) { const e = new Error('429'); e.retryAfterMs = 7000; throw e; }
      return 'ok';
    }, { waitForRetries: true, maxWaitMs: 60000 });
    const retry = q.get(job.id).history.find((h) => h.outcome === 'retry');
    check('retryAfterMs longer than backoff is honoured', retry && retry.delayMs === 7000);
  }
  {
    const clock = fakeClock();
    const q = createJobQueue({ now: clock.now, sleep: clock.sleep });
    q.enqueue({ type: 'low', payload: 1, priority: 0 });
    q.enqueue({ type: 'high', payload: 2, priority: 10 });
    q.enqueue({ type: 'later', payload: 3, delayMs: 60000 });
    const order = [];
    const summary = await q.process(async (j) => { order.push(j.type); });
    check('priority order, future job skipped without waiting',
      order.join(',') === 'high,low' && summary.skippedNotDue === 1, order.join(','));
  }
  {
    const q = createJobQueue({ random: () => 0, baseDelayMs: 10 });
    const { job } = q.enqueue({ type: 'hangs', payload: {}, maxAttempts: 1 });
    await q.process(() => new Promise(() => {}), { jobTimeoutMs: 20 });
    check('hung handler times out and dead-letters at maxAttempts',
      q.get(job.id).status === 'dead' && q.get(job.id).lastError.code === 'ETIMEDOUT');
  }

  /* ── fetchWithTimeout ───────────────────────────────────────────────── */
  {
    const res = await fetchWithTimeout('https://example.invalid/x', {}, {
      timeoutMs: 1000,
      fetchImpl: async (url, opts) => ({ ok: true, signalSeen: !!opts.signal }),
    });
    check('fetchWithTimeout passes an abort signal through', res.ok && res.signalSeen);

    let timeoutErr = null;
    try {
      await fetchWithTimeout('https://example.invalid/slow', {}, {
        timeoutMs: 20,
        fetchImpl: (url, opts) => new Promise((_, reject) => {
          opts.signal.addEventListener('abort', () => reject(opts.signal.reason));
        }),
      });
    } catch (e) { timeoutErr = e; }
    check('deadline rejects with retryable TimeoutError',
      timeoutErr instanceof TimeoutError && timeoutErr.code === 'ETIMEDOUT' && timeoutErr.retryable === true);

    const caller = new AbortController();
    const pending = fetchWithTimeout('https://example.invalid/x', { signal: caller.signal }, {
      timeoutMs: 5000,
      fetchImpl: (url, opts) => new Promise((_, reject) => {
        opts.signal.addEventListener('abort', () => reject(opts.signal.reason));
      }),
    });
    caller.abort(new Error('caller gave up'));
    let callerErr = null;
    try { await pending; } catch (e) { callerErr = e; }
    check('caller abort is not misreported as a timeout',
      callerErr && callerErr.message === 'caller gave up' && !(callerErr instanceof TimeoutError));
  }
  check('retryable status table',
    [408, 429, 500, 503].every(isRetryableStatus) &&
    ![200, 400, 401, 403, 404, 422].some(isRetryableStatus));

  /* ── circuit breaker ────────────────────────────────────────────────── */
  {
    const clock = fakeClock();
    const transitions = [];
    const breaker = createCircuitBreaker({
      name: 'test-upstream', failureThreshold: 3, resetTimeoutMs: 30000,
      now: clock.now, onStateChange: (e) => transitions.push(e.from + '>' + e.to),
    });
    let calls = 0;
    const fail = async () => { calls++; throw new Error('down'); };
    for (let i = 0; i < 3; i++) { try { await breaker.exec(fail); } catch (e) { /* expected */ } }
    check('breaker opens after threshold consecutive failures', breaker.state() === 'open');
    let openErr = null;
    try { await breaker.exec(fail); } catch (e) { openErr = e; }
    check('open breaker fails fast without calling upstream',
      openErr instanceof CircuitOpenError && calls === 3 && openErr.retryAfterMs > 0);
    clock.advance(30001);
    const probe = await breaker.exec(async () => 'recovered');
    check('half-open probe success closes the breaker', probe === 'recovered' && breaker.state() === 'closed');
    check('transitions are observable for monitoring',
      transitions.join(',') === 'closed>open,open>half-open,half-open>closed', transitions.join(','));

    for (let i = 0; i < 3; i++) { try { await breaker.exec(fail); } catch (e) { /* expected */ } }
    clock.advance(30001);
    try { await breaker.exec(fail); } catch (e) { /* probe fails */ }
    check('half-open probe failure reopens the breaker', breaker.state() === 'open');
  }
  {
    const breaker = createCircuitBreaker({
      name: 'http', failureThreshold: 2,
      isFailure: (err, res) => !!err || isRetryableStatus(res && res.status),
    });
    await breaker.exec(async () => ({ status: 400 }));
    await breaker.exec(async () => ({ status: 422 }));
    check('4xx responses do not trip the breaker', breaker.state() === 'closed');
    await breaker.exec(async () => ({ status: 500 }));
    await breaker.exec(async () => ({ status: 503 }));
    check('5xx responses trip the breaker', breaker.state() === 'open');
  }

  /* ── stale fallback ─────────────────────────────────────────────────── */
  {
    const clock = fakeClock();
    const fresh = await serveStaleOnError({
      fetchFresh: async () => 'new',
      readStale: () => ({ value: 'old', fetchedAt: clock.now() - 1000 }),
      now: clock.now,
    });
    check('fresh wins and is not flagged stale', fresh.value === 'new' && fresh.stale === false);

    const stale = await serveStaleOnError({
      fetchFresh: async () => { throw new Error('upstream down'); },
      readStale: () => ({ value: 'old', fetchedAt: clock.now() - 3600000 }),
      maxStaleMs: 26 * 3600000, now: clock.now,
    });
    check('failure serves last-good flagged stale with age',
      stale.value === 'old' && stale.stale === true && stale.ageMs === 3600000 && !!stale.error);

    let threw = false;
    try {
      await serveStaleOnError({
        fetchFresh: async () => { throw new Error('upstream down'); },
        readStale: () => ({ value: 'ancient', fetchedAt: clock.now() - 48 * 3600000 }),
        maxStaleMs: 26 * 3600000, now: clock.now,
      });
    } catch (e) { threw = e.message === 'upstream down'; }
    check('stale beyond maxStaleMs is not served; original error throws', threw);

    threw = false;
    try {
      await serveStaleOnError({
        fetchFresh: async () => { throw new Error('upstream down'); },
        readStale: () => null, now: clock.now,
      });
    } catch (e) { threw = true; }
    check('no stale value: honest failure, no invented empty success', threw);
  }

  /* ── notify wiring: retry, idempotency key, dead-letter ─────────────── */
  {
    const notify = require('../functions/notify');
    process.env.CONTEXT = 'production';
    process.env.RESEND_API_KEY = 're_fake_queue_test';
    process.env.NOTIFY_TO = 'hello@transformerpath.com';
    const originalFetch = global.fetch;
    const seenKeys = [];
    let calls = 0;
    global.fetch = async (url, options) => {
      calls++;
      seenKeys.push(options.headers['Idempotency-Key']);
      if (calls === 1) return { ok: false, status: 500, text: async () => 'boom', headers: { get: () => null } };
      return { ok: true, status: 200 };
    };
    try {
      const res = await notify.handler({
        httpMethod: 'POST', headers: { host: 'transformerpath.com' },
        body: JSON.stringify({ form: 'rfq', reference: 'RFQ-QUEUE-TEST-1', email: 'buyer@example.com' }),
      });
      const body = JSON.parse(res.body);
      check('notify retries a transient 500 and then sends',
        body.sent === true && body.attempts === 2 && calls === 2, JSON.stringify(body));
      check('provider Idempotency-Key is the deterministic job id, stable across attempts',
        seenKeys.length === 2 && seenKeys[0] === seenKeys[1] &&
        seenKeys[0].startsWith('notify-email:'), seenKeys.join(' '));

      calls = 0;
      global.fetch = async () => {
        calls++;
        return { ok: false, status: 400, text: async () => 'bad', headers: { get: () => null } };
      };
      const res2 = await notify.handler({
        httpMethod: 'POST', headers: { host: 'transformerpath.com' },
        body: JSON.stringify({ form: 'rfq', reference: 'RFQ-QUEUE-TEST-2', email: 'buyer@example.com' }),
      });
      const body2 = JSON.parse(res2.body);
      check('notify does not retry a 400; it dead-letters and reports honestly',
        body2.sent === false && body2.reason === 'provider_error' &&
        body2.attempts === 1 && body2.dead_lettered === true && calls === 1,
        JSON.stringify(body2));
    } finally {
      global.fetch = originalFetch;
      delete process.env.RESEND_API_KEY;
      delete process.env.CONTEXT;
    }
  }

  assert.strictEqual(failed, 0, failed + ' check(s) failed');
  console.log('\nsystem-design queue/resilience: PASS');
})().catch(function (e) {
  console.error(e);
  process.exit(1);
});
