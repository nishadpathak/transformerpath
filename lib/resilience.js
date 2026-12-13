#!/usr/bin/env node
/* lib/resilience.js — timeouts, circuit breaker, stale fallback.
 *
 * Every outbound call from a Netlify function (Resend, Stripe, RSS,
 * EventRegistry) currently uses a bare fetch(): a hung upstream hangs the
 * function until the platform kills it, and a failing upstream is retried
 * at full cost by every invocation. This module is the shared guard:
 *
 *   fetchWithTimeout(url, opts, { timeoutMs })  — AbortController deadline.
 *   createCircuitBreaker({...}).exec(fn)        — fail fast while an
 *     upstream is down; one half-open probe after the cooldown.
 *   serveStaleOnError({ fetchFresh, readStale }) — graceful degradation:
 *     fresh data when possible, last-good data (flagged stale, with age)
 *     when the refresh fails, an honest throw when there is nothing.
 *
 * Pure and injectable (fetchImpl / now / timers via options) so tests run
 * without the network or the wall clock. No state is shared between
 * breakers; a breaker instance lives as long as its module (a warm
 * function container), which is exactly the scope where fail-fast helps
 * and where a reset on cold start is harmless.
 */
'use strict';

class TimeoutError extends Error {
  constructor(message, timeoutMs) {
    super(message || ('Timed out after ' + timeoutMs + 'ms'));
    this.name = 'TimeoutError';
    this.code = 'ETIMEDOUT';
    this.timeoutMs = timeoutMs;
    this.retryable = true;
  }
}

class CircuitOpenError extends Error {
  constructor(name, retryAfterMs) {
    super('Circuit breaker open for ' + (name || 'upstream') +
      '; retry after ' + Math.max(0, Math.round(retryAfterMs || 0)) + 'ms');
    this.name = 'CircuitOpenError';
    this.code = 'ECIRCUITOPEN';
    this.retryAfterMs = Math.max(0, retryAfterMs || 0);
    /* Retryable in principle, but not immediately: lib/job-queue honours
     * retryAfterMs, so a queued job waits out the cooldown instead of
     * hammering a down upstream. */
    this.retryable = true;
  }
}

/* HTTP statuses worth another attempt. 4xx (except 408/429) means the
 * request itself is wrong; retrying it only repeats the rejection. */
function isRetryableStatus(status) {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

/* fetch() with a hard deadline. Rejects with TimeoutError when the
 * deadline passes, with the caller's own abort reason when opts.signal
 * aborts first, and otherwise passes the response/error through untouched
 * (an HTTP 500 is a response, not a throw — callers decide). */
async function fetchWithTimeout(url, opts, options) {
  const o = options || {};
  const timeoutMs = o.timeoutMs == null ? 8000 : o.timeoutMs;
  if (!(timeoutMs > 0)) throw new TypeError('fetchWithTimeout: timeoutMs must be > 0');
  const fetchImpl = o.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) throw new TypeError('fetchWithTimeout: no fetch implementation available');

  const controller = new AbortController();
  const callerSignal = opts && opts.signal;
  let timedOut = false;
  const onCallerAbort = () => controller.abort(callerSignal.reason);
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort(callerSignal.reason);
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new TimeoutError(undefined, timeoutMs));
  }, timeoutMs);

  try {
    return await fetchImpl(url, Object.assign({}, opts, { signal: controller.signal }));
  } catch (err) {
    if (timedOut) throw new TimeoutError(undefined, timeoutMs);
    throw err;
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }
}

/* Circuit breaker: closed -> open after `failureThreshold` consecutive
 * failures -> half-open after `resetTimeoutMs`, admitting a single probe
 * -> closed on probe success, open again on probe failure.
 *
 * isFailure(err, result) decides what counts: by default a throw counts
 * and a resolved value does not. For fetch-style calls pass
 *   isFailure: (err, res) => !!err || isRetryableStatus(res.status)
 * so a 4xx rejection neither trips nor resets the breaker... note it
 * still resolves to the caller; only the accounting differs. A
 * non-failure result in closed state resets the consecutive count.
 * CircuitOpenError rejections never count as failures (no upstream call
 * was made), so an open breaker cannot extend its own cooldown. */
function createCircuitBreaker(options) {
  const o = options || {};
  const name = o.name || 'upstream';
  const failureThreshold = o.failureThreshold == null ? 5 : o.failureThreshold;
  const resetTimeoutMs = o.resetTimeoutMs == null ? 30000 : o.resetTimeoutMs;
  const now = o.now || Date.now;
  const isFailure = o.isFailure || ((err) => !!err);
  const onStateChange = o.onStateChange || null;
  if (!(failureThreshold >= 1)) throw new TypeError('circuit breaker: failureThreshold must be >= 1');
  if (!(resetTimeoutMs >= 0)) throw new TypeError('circuit breaker: resetTimeoutMs must be >= 0');

  let state = 'closed'; // closed | open | half-open
  let consecutiveFailures = 0;
  let openedAt = null;
  let probeInFlight = false;
  const stats = { successes: 0, failures: 0, rejectedOpen: 0, openedCount: 0 };

  function transition(next) {
    if (state === next) return;
    const prev = state;
    state = next;
    if (next === 'open') { openedAt = now(); stats.openedCount++; }
    if (next === 'closed') { consecutiveFailures = 0; openedAt = null; }
    if (onStateChange) {
      try { onStateChange({ name, from: prev, to: next, at: new Date(now()).toISOString() }); }
      catch (e) { /* a metrics hook must never break the call path */ }
    }
  }

  function recordFailure() {
    stats.failures++;
    consecutiveFailures++;
    if (state === 'half-open' || consecutiveFailures >= failureThreshold) transition('open');
  }
  function recordSuccess() {
    stats.successes++;
    consecutiveFailures = 0;
    if (state === 'half-open') transition('closed');
  }

  async function exec(fn) {
    if (state === 'open') {
      const remaining = resetTimeoutMs - (now() - openedAt);
      if (remaining > 0) {
        stats.rejectedOpen++;
        throw new CircuitOpenError(name, remaining);
      }
      transition('half-open');
    }
    if (state === 'half-open') {
      if (probeInFlight) {
        stats.rejectedOpen++;
        throw new CircuitOpenError(name, Math.min(resetTimeoutMs, 1000));
      }
      probeInFlight = true;
      try {
        const result = await fn();
        if (isFailure(null, result)) recordFailure(); else recordSuccess();
        return result;
      } catch (err) {
        if (isFailure(err, null)) recordFailure();
        else if (state === 'half-open') transition('closed');
        throw err;
      } finally {
        probeInFlight = false;
      }
    }
    try {
      const result = await fn();
      if (isFailure(null, result)) recordFailure(); else recordSuccess();
      return result;
    } catch (err) {
      if (isFailure(err, null)) recordFailure();
      throw err;
    }
  }

  return {
    name,
    exec,
    state: () => state,
    stats: () => Object.assign({}, stats, { state, consecutiveFailures, openedAt }),
    reset() { probeInFlight = false; transition('closed'); consecutiveFailures = 0; },
  };
}

/* Graceful stale fallback for read paths (intel briefing, feed, prices):
 * try fresh; on failure serve the last good value flagged stale with its
 * age, provided it is within maxStaleMs. Serving stale data without the
 * flag/age would be faking freshness, so both always travel with it.
 * With no usable stale value the original error is rethrown — an honest
 * failure beats an invented empty success.
 *
 * readStale() returns { value, fetchedAt } (ms epoch or ISO) or null.
 * Returns { value, stale, ageMs, error } — error is null on fresh. */
async function serveStaleOnError(options) {
  const o = options || {};
  if (typeof o.fetchFresh !== 'function') throw new TypeError('serveStaleOnError: fetchFresh is required');
  const now = o.now || Date.now;
  const maxStaleMs = o.maxStaleMs == null ? Infinity : o.maxStaleMs;
  try {
    const value = await o.fetchFresh();
    return { value, stale: false, ageMs: 0, error: null };
  } catch (err) {
    const cached = typeof o.readStale === 'function' ? await o.readStale() : null;
    if (cached && cached.value !== undefined && cached.value !== null) {
      const fetchedAt = typeof cached.fetchedAt === 'number'
        ? cached.fetchedAt : Date.parse(cached.fetchedAt || '');
      const ageMs = Number.isFinite(fetchedAt) ? Math.max(0, now() - fetchedAt) : Infinity;
      if (ageMs <= maxStaleMs) return { value: cached.value, stale: true, ageMs, error: err };
    }
    throw err;
  }
}

module.exports = {
  TimeoutError,
  CircuitOpenError,
  isRetryableStatus,
  fetchWithTimeout,
  createCircuitBreaker,
  serveStaleOnError,
};
