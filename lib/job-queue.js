#!/usr/bin/env node
/* lib/job-queue.js — enqueue, retry with exponential backoff + jitter,
 * dead-letter, deterministic job ids.
 *
 * WHY THIS EXISTS: lead notifications, watchlist alerts, verified
 * reminders and intel ingestion all do one bare fetch() inside a Netlify
 * function today. A transient 500 or a hung upstream loses the work
 * silently — there is no retry, no record, no dead-letter to inspect.
 *
 * HONEST LIMITS (read before relying on this):
 *   - The default store is IN-MEMORY. It orders retries inside one
 *     function invocation (or one long-lived process); it does NOT
 *     survive a cold start, a deploy, or a second concurrent container.
 *     It is a retry/dead-letter discipline, not durable queueing.
 *   - Durable queueing needs a shared store. The store interface below
 *     (get/put/list) is the seam: a Supabase/Postgres adapter
 *     (jobs table + `for update skip locked` claim, see
 *     docs/system-design-2026-12-13.md) can replace the Map without
 *     changing callers. Until that lands, never claim a job is "queued"
 *     beyond the current invocation.
 *   - Delivery is AT-LEAST-ONCE: a handler that times out may still
 *     complete. Handlers must be idempotent — the deterministic job id
 *     is provided for exactly that (e.g. as a provider Idempotency-Key).
 *
 * Deterministic ids: id = "<type>:<sha256(canonical(type+dedupeKey))>".
 * The same logical job enqueued twice while pending/running dedupes to
 * one; after completion or dead-letter the same id may be enqueued again
 * (a genuinely repeated lead is not silently swallowed forever).
 */
'use strict';

const crypto = require('crypto');

/* Canonical JSON: object keys sorted at every depth, so {a:1,b:2} and
 * {b:2,a:1} hash identically. Mirrors JSON.stringify semantics for
 * undefined (dropped in objects, null in arrays) and rejects values JSON
 * cannot represent (circular, BigInt, function, non-finite number)
 * instead of hashing them into a misleading id. */
function canonicalStringify(value, seen) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'string' || t === 'boolean') return JSON.stringify(value);
  if (t === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('job payload: non-finite number is not JSON-serializable');
    return JSON.stringify(value);
  }
  if (t === 'object') {
    seen = seen || new Set();
    if (seen.has(value)) throw new TypeError('job payload: circular structure is not JSON-serializable');
    seen.add(value);
    try {
      if (Array.isArray(value)) {
        return '[' + value.map((v) => (v === undefined ? 'null' : canonicalStringify(v, seen))).join(',') + ']';
      }
      const parts = [];
      Object.keys(value).sort().forEach((k) => {
        if (value[k] === undefined) return;
        parts.push(JSON.stringify(k) + ':' + canonicalStringify(value[k], seen));
      });
      return '{' + parts.join(',') + '}';
    } finally {
      seen.delete(value);
    }
  }
  throw new TypeError('job payload: ' + t + ' is not JSON-serializable');
}

function deterministicJobId(type, dedupeKey) {
  const cleanType = String(type || '').trim();
  if (!cleanType) throw new TypeError('deterministicJobId: type is required');
  const hash = crypto.createHash('sha256')
    .update(canonicalStringify({ type: cleanType, dedupeKey: dedupeKey === undefined ? null : dedupeKey }))
    .digest('hex');
  return cleanType.replace(/[^A-Za-z0-9._-]+/g, '-') + ':' + hash.slice(0, 32);
}

/* Exponential backoff with equal jitter:
 *   ceiling = min(maxMs, baseMs * 2^(attempt-1))   attempt is 1-based
 *   delay   = ceiling/2 + random() * ceiling/2      (jitterRatio 0.5)
 * Jitter spreads retries from many jobs/containers that failed together
 * (thundering herd) while keeping a floor so attempt N never retries
 * sooner than half its ceiling. random is injectable for tests. */
function backoffDelayMs(attempt, options) {
  const o = options || {};
  const baseMs = o.baseMs == null ? 1000 : o.baseMs;
  const maxMs = o.maxMs == null ? 60000 : o.maxMs;
  const jitterRatio = o.jitterRatio == null ? 0.5 : Math.min(1, Math.max(0, o.jitterRatio));
  const random = o.random || Math.random;
  const n = Math.max(1, Math.floor(attempt) || 1);
  const ceiling = Math.min(maxMs, baseMs * Math.pow(2, n - 1));
  return Math.round(ceiling * (1 - jitterRatio) + random() * ceiling * jitterRatio);
}

/* Deliberately ref'd timers throughout this module and lib/resilience:
 * an unref'd timer lets a bare Node process exit while a retry/timeout
 * is still awaited, silently abandoning the job with exit code 0. */
function defaultSleep(ms) {
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}

function errorRecord(err, atMs) {
  return {
    message: String((err && err.message) || err || 'unknown error').slice(0, 500),
    code: (err && err.code) || null,
    status: (err && err.status) || null,
    retryable: !(err && err.retryable === false),
    at: new Date(atMs).toISOString(),
  };
}

/* In-memory store: the default. A durable adapter implements the same
 * three methods against Supabase/Postgres; job records are plain JSON. */
function createMemoryStore() {
  const jobs = new Map();
  return {
    get: (id) => jobs.get(id) || null,
    put: (job) => { jobs.set(job.id, job); return job; },
    list: () => Array.from(jobs.values()),
  };
}

function createJobQueue(options) {
  const o = options || {};
  const store = o.store || createMemoryStore();
  const now = o.now || Date.now;
  const random = o.random || Math.random;
  const sleep = o.sleep || defaultSleep;
  const defaultMaxAttempts = o.defaultMaxAttempts == null ? 3 : o.defaultMaxAttempts;
  const baseDelayMs = o.baseDelayMs == null ? 1000 : o.baseDelayMs;
  const maxDelayMs = o.maxDelayMs == null ? 60000 : o.maxDelayMs;
  const jitterRatio = o.jitterRatio == null ? 0.5 : o.jitterRatio;
  const onDeadLetter = o.onDeadLetter || null;
  let seq = 0;

  /* enqueue({ type, payload, dedupeKey, maxAttempts, delayMs, priority })
   * dedupeKey defaults to the payload: identical payloads are the same
   * logical job. Returns { job, deduped }. */
  function enqueue(input) {
    const job = input || {};
    const type = String(job.type || '').trim();
    if (!type) throw new TypeError('enqueue: type is required');
    const payload = job.payload === undefined ? null : job.payload;
    const dedupeKey = job.dedupeKey === undefined ? payload : job.dedupeKey;
    const id = deterministicJobId(type, dedupeKey); // also validates serializability
    const existing = store.get(id);
    if (existing && (existing.status === 'pending' || existing.status === 'running')) {
      return { job: existing, deduped: true };
    }
    const at = now();
    const record = {
      id,
      type,
      payload,
      status: 'pending', // pending | running | completed | dead
      attempts: 0,
      maxAttempts: Math.max(1, Math.floor(job.maxAttempts == null ? defaultMaxAttempts : job.maxAttempts) || 1),
      priority: Number(job.priority) || 0,
      createdAt: new Date(at).toISOString(),
      nextRunAt: at + Math.max(0, Number(job.delayMs) || 0),
      lastError: null,
      history: [],
      seq: ++seq,
    };
    store.put(record);
    return { job: record, deduped: false };
  }

  function dueJobs(atMs) {
    return store.list()
      .filter((j) => j.status === 'pending' && j.nextRunAt <= atMs)
      .sort((a, b) => (b.priority - a.priority) || (a.nextRunAt - b.nextRunAt) || (a.seq - b.seq));
  }

  function nextDueAt() {
    const pending = store.list().filter((j) => j.status === 'pending');
    return pending.length ? Math.min.apply(null, pending.map((j) => j.nextRunAt)) : null;
  }

  async function runOne(job, handler, jobTimeoutMs) {
    job.status = 'running';
    job.attempts++;
    store.put(job);
    try {
      let result;
      if (jobTimeoutMs > 0) {
        let timer;
        try {
          result = await Promise.race([
            Promise.resolve().then(() => handler(job)),
            new Promise((_, reject) => {
              timer = setTimeout(() => {
                const err = new Error('Job ' + job.id + ' timed out after ' + jobTimeoutMs + 'ms');
                err.code = 'ETIMEDOUT';
                err.retryable = true;
                reject(err);
              }, jobTimeoutMs);
            }),
          ]);
        } finally { clearTimeout(timer); }
      } else {
        result = await handler(job);
      }
      job.status = 'completed';
      job.completedAt = new Date(now()).toISOString();
      job.result = result === undefined ? null : result;
      job.history.push({ attempt: job.attempts, outcome: 'completed', at: job.completedAt });
      store.put(job);
      return 'completed';
    } catch (err) {
      const rec = errorRecord(err, now());
      job.lastError = rec;
      const exhausted = job.attempts >= job.maxAttempts;
      if (!rec.retryable || exhausted) {
        job.status = 'dead';
        job.deadAt = rec.at;
        job.history.push({ attempt: job.attempts, outcome: 'dead', error: rec, at: rec.at });
        store.put(job);
        if (onDeadLetter) {
          try { onDeadLetter(job); } catch (e) { /* alerting must not break the queue */ }
        }
        return 'dead';
      }
      /* Honour an explicit retryAfterMs (429 / circuit-open cooldown)
       * when it asks for a longer wait than backoff would give. */
      const backoff = backoffDelayMs(job.attempts, { baseMs: baseDelayMs, maxMs: maxDelayMs, jitterRatio, random });
      const retryAfter = Number(err && err.retryAfterMs) || 0;
      const delay = Math.max(backoff, Math.min(retryAfter, maxDelayMs));
      job.status = 'pending';
      job.nextRunAt = now() + delay;
      job.history.push({ attempt: job.attempts, outcome: 'retry', delayMs: delay, error: rec, at: rec.at });
      store.put(job);
      return 'retry';
    }
  }

  /* Drain due jobs sequentially (deterministic order; concurrency is a
   * durable-store concern, not an in-memory one).
   *   waitForRetries: sleep until the next retry is due and keep going,
   *     bounded by maxWaitMs — the mode a serverless invocation needs,
   *     since nothing else will run the retry after it returns.
   *   Without it, not-yet-due jobs are reported as skippedNotDue and
   *     left pending for a later process() call / external worker.
   * Returns { completed, retried, deadLettered, skippedNotDue, results }
   * where results maps job id -> final outcome in this drain. */
  async function process(handler, processOptions) {
    if (typeof handler !== 'function') throw new TypeError('process: handler is required');
    const p = processOptions || {};
    const maxJobs = p.maxJobs == null ? Infinity : p.maxJobs;
    const waitForRetries = !!p.waitForRetries;
    const maxWaitMs = p.maxWaitMs == null ? 30000 : p.maxWaitMs;
    const jobTimeoutMs = p.jobTimeoutMs || 0;
    const deadline = now() + maxWaitMs;
    const summary = { completed: 0, retried: 0, deadLettered: 0, skippedNotDue: 0, results: {} };
    let ran = 0;

    for (;;) {
      const due = dueJobs(now());
      if (!due.length || ran >= maxJobs) {
        const next = nextDueAt();
        if (waitForRetries && next !== null && ran < maxJobs && next <= deadline) {
          await sleep(Math.max(0, next - now()));
          continue;
        }
        summary.skippedNotDue = store.list()
          .filter((j) => j.status === 'pending').length;
        break;
      }
      const job = due[0];
      ran++;
      const outcome = await runOne(job, handler, jobTimeoutMs);
      summary.results[job.id] = job.status === 'pending' ? 'retry' : outcome;
      if (outcome === 'completed') summary.completed++;
      else if (outcome === 'dead') summary.deadLettered++;
      else summary.retried++;
    }
    return summary;
  }

  function requeueDead(id) {
    const job = store.get(id);
    if (!job || job.status !== 'dead') return null;
    job.status = 'pending';
    job.attempts = 0;
    job.nextRunAt = now();
    job.history.push({ outcome: 'requeued', at: new Date(now()).toISOString() });
    store.put(job);
    return job;
  }

  return {
    enqueue,
    process,
    requeueDead,
    get: (id) => store.get(id),
    list: (status) => store.list().filter((j) => !status || j.status === status),
    deadLetters: () => store.list().filter((j) => j.status === 'dead'),
    stats() {
      const out = { pending: 0, running: 0, completed: 0, dead: 0, oldestPendingAgeMs: null };
      const at = now();
      store.list().forEach((j) => {
        if (out[j.status] !== undefined) out[j.status]++;
        if (j.status === 'pending') {
          const age = at - Date.parse(j.createdAt);
          if (out.oldestPendingAgeMs === null || age > out.oldestPendingAgeMs) out.oldestPendingAgeMs = age;
        }
      });
      return out;
    },
  };
}

module.exports = {
  canonicalStringify,
  deterministicJobId,
  backoffDelayMs,
  createMemoryStore,
  createJobQueue,
};
