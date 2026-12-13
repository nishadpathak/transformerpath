/* lib/rate-limit.js — token-bucket rate limiting for write functions.
 *
 * Callers check AFTER cheap validation and BEFORE the expensive /
 * abusable effect (Stripe session, lead row, outbound email), so only
 * otherwise-valid attempts consume tokens and a 429 means "slow down",
 * never a masked validation error.
 *
 * Buckets are in-memory per warm Netlify instance, keyed by route +
 * client IP (x-nf-client-connection-ip, then x-forwarded-for first hop,
 * then x-real-ip; 'unknown' when none — e.g. local tests). That bounds
 * a single-instance flood; it is not a distributed limit. A shared
 * store can replace the registry behind check()/checkKey() later.
 *
 * Operator tuning without a code change, per route (route upper-cased,
 * non-alphanumerics -> '_'):
 *   TP_RATE_LIMIT_<ROUTE>_CAPACITY          burst size
 *   TP_RATE_LIMIT_<ROUTE>_REFILL_PER_MINUTE sustained rate
 */
'use strict';

const DEFAULT_MAX_KEYS = 5000;

function createTokenBucket(options) {
  const opts = options || {};
  const capacity = opts.capacity > 0 ? opts.capacity : 10;
  const refillPerSecond = opts.refillPerSecond > 0 ? opts.refillPerSecond : capacity / 60;
  const maxKeys = opts.maxKeys > 0 ? opts.maxKeys : DEFAULT_MAX_KEYS;
  const now = typeof opts.now === 'function' ? opts.now : Date.now;
  const buckets = new Map(); // key -> { tokens, updatedAt }

  function consume(key, cost) {
    const wanted = cost > 0 ? cost : 1;
    const t = now();
    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= maxKeys) buckets.delete(buckets.keys().next().value);
      bucket = { tokens: capacity, updatedAt: t };
      buckets.set(key, bucket);
    }
    const elapsedSeconds = Math.max(0, (t - bucket.updatedAt) / 1000);
    bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSeconds * refillPerSecond);
    bucket.updatedAt = t;
    if (bucket.tokens >= wanted) {
      bucket.tokens -= wanted;
      return {
        allowed: true,
        limit: capacity,
        remaining: Math.floor(bucket.tokens),
        retryAfterSeconds: 0
      };
    }
    const deficit = wanted - bucket.tokens;
    return {
      allowed: false,
      limit: capacity,
      remaining: Math.floor(bucket.tokens),
      retryAfterSeconds: Math.max(1, Math.ceil(deficit / refillPerSecond))
    };
  }

  return {
    consume: consume,
    clear: function () { buckets.clear(); },
    size: function () { return buckets.size; }
  };
}

function cleanClient(value) {
  const s = String(value || '').split(',')[0].trim().slice(0, 64);
  return /^[0-9a-fA-F.:[\]]+$/.test(s) ? s : '';
}

function clientKey(event) {
  const headers = (event && event.headers) || {};
  const byLower = {};
  Object.keys(headers).forEach(function (k) { byLower[k.toLowerCase()] = headers[k]; });
  return cleanClient(byLower['x-nf-client-connection-ip'])
    || cleanClient(byLower['x-forwarded-for'])
    || cleanClient(byLower['x-real-ip'])
    || 'unknown';
}

/* One bucket per route+config; an env change therefore starts a fresh
 * bucket, which is fine because env is operator-controlled and static
 * between deploys. */
const registry = new Map();

function bucketFor(route, capacity, refillPerMinute) {
  const id = route + '|' + capacity + '|' + refillPerMinute;
  let bucket = registry.get(id);
  if (!bucket) {
    bucket = createTokenBucket({
      capacity: capacity,
      refillPerSecond: refillPerMinute / 60
    });
    registry.set(id, bucket);
  }
  return bucket;
}

function envNumber(name) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function configFor(route, defaults) {
  const envRoute = String(route || '').toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const d = defaults || {};
  return {
    capacity: envNumber('TP_RATE_LIMIT_' + envRoute + '_CAPACITY') || d.capacity || 10,
    refillPerMinute: envNumber('TP_RATE_LIMIT_' + envRoute + '_REFILL_PER_MINUTE')
      || d.refillPerMinute || d.capacity || 10
  };
}

/* check(event, 'create-checkout', { capacity: 15, refillPerMinute: 15 })
 * -> { allowed, limit, remaining, retryAfterSeconds } keyed by client IP. */
function check(event, route, defaults) {
  const cfg = configFor(route, defaults);
  return bucketFor(route, cfg.capacity, cfg.refillPerMinute).consume(clientKey(event));
}

/* Same, keyed by a caller-supplied identity (e.g. a hashed email) for
 * per-recipient limits on top of the per-IP one. */
function checkKey(route, key, defaults) {
  const cfg = configFor(route, defaults);
  return bucketFor(route, cfg.capacity, cfg.refillPerMinute)
    .consume(String(key || 'unknown').slice(0, 128));
}

/* Standard 429 Netlify response: JSON body + Retry-After. Callers with a
 * non-JSON (HTML form) path may render their own body but must keep the
 * 429 status and Retry-After header. */
function tooManyRequests(result, extraHeaders) {
  const retry = Math.max(1, (result && result.retryAfterSeconds) || 1);
  const headers = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
    'retry-after': String(retry),
    'x-ratelimit-limit': String((result && result.limit) || ''),
    'x-ratelimit-remaining': String((result && result.remaining) || 0),
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type, idempotency-key',
    'access-control-allow-methods': 'POST, OPTIONS'
  };
  Object.assign(headers, extraHeaders || {});
  return {
    statusCode: 429,
    headers: headers,
    body: JSON.stringify({
      error: 'rate_limited',
      message: 'Too many requests. Wait ' + retry + ' seconds and try again.',
      retry_after_seconds: retry
    })
  };
}

function _resetForTests() { registry.clear(); }

module.exports = {
  createTokenBucket: createTokenBucket,
  clientKey: clientKey,
  check: check,
  checkKey: checkKey,
  tooManyRequests: tooManyRequests,
  _resetForTests: _resetForTests
};
