/* lib/idempotency.js — deterministic idempotency keys + a dedupe store.
 *
 * Two uses:
 *   1. Stripe: pass resolveKey(...) as the `Idempotency-Key` header on
 *      POST /v1/checkout/sessions. A retry / double-click with the same
 *      payload replays the same Stripe session instead of creating a
 *      second one. Stripe expires keys after ~24h, which also bounds how
 *      long an identical repeat purchase replays the earlier session.
 *   2. Signup / RFQ intake: record a key after a successful write/send;
 *      an identical resubmission inside the TTL returns the recorded
 *      outcome instead of emailing / storing twice.
 *
 * Keys are SHA-256 hashes of a canonical (key-sorted) JSON payload, so
 * raw emails / form fields never sit in a key or in the store. A client
 * may send its own `Idempotency-Key` header (one per user intent, reused
 * on retry); it is scoped + hashed before use, and an invalid header is
 * ignored in favour of the deterministic payload key.
 *
 * Store interface (get/set/delete/clear): the default is in-memory,
 * which on Netlify means per warm function instance — it stops the
 * common double-submit / retry storm on one instance, it is NOT a
 * cross-instance guarantee. Swap in a Supabase/Redis-backed store with
 * the same interface when that guarantee is needed; callers only use
 * seen()/record() below.
 */
'use strict';

const crypto = require('crypto');

const HEADER_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,199}$/;
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const DEFAULT_MAX_ENTRIES = 1000;

function canonical(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(canonical);
  const out = {};
  Object.keys(value).sort().forEach(function (key) {
    if (value[key] !== undefined) out[key] = canonical(value[key]);
  });
  return out;
}

function stableStringify(payload) {
  return JSON.stringify(canonical(payload === undefined ? null : payload));
}

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function cleanScope(scope) {
  const s = String(scope || 'tp').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48);
  return s || 'tp';
}

/* Deterministic key: same scope + same payload (any key order) => same key. */
function deterministicKey(scope, payload) {
  return cleanScope(scope) + ':' + sha256(stableStringify(payload));
}

function headerValue(event, name) {
  const headers = (event && event.headers) || {};
  const want = String(name).toLowerCase();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === want) return String(headers[keys[i]] || '').trim();
  }
  return '';
}

/* Client header wins when valid; otherwise derive from the payload.
 * Returns { key, source: 'header' | 'payload' }. Key stays well under
 * Stripe's 255-char limit. */
function resolveKey(event, scope, payload) {
  const header = headerValue(event, 'idempotency-key');
  if (HEADER_RE.test(header)) {
    return { key: cleanScope(scope) + ':hdr:' + sha256(header), source: 'header' };
  }
  return { key: deterministicKey(scope, payload), source: 'payload' };
}

function createMemoryStore(options) {
  const opts = options || {};
  const defaultTtlMs = opts.ttlMs > 0 ? opts.ttlMs : DEFAULT_TTL_MS;
  const maxEntries = opts.maxEntries > 0 ? opts.maxEntries : DEFAULT_MAX_ENTRIES;
  const now = typeof opts.now === 'function' ? opts.now : Date.now;
  const entries = new Map(); // key -> { value, expiresAt }, insertion-ordered

  function prune() {
    const t = now();
    entries.forEach(function (entry, key) {
      if (entry.expiresAt <= t) entries.delete(key);
    });
  }

  return {
    get: function (key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (entry.expiresAt <= now()) { entries.delete(key); return undefined; }
      return entry.value;
    },
    set: function (key, value, ttlMs) {
      prune();
      entries.delete(key); // refresh insertion order for eviction
      entries.set(key, {
        value: value,
        expiresAt: now() + (ttlMs > 0 ? ttlMs : defaultTtlMs)
      });
      while (entries.size > maxEntries) {
        entries.delete(entries.keys().next().value); // evict oldest
      }
    },
    has: function (key) { return this.get(key) !== undefined; },
    delete: function (key) { entries.delete(key); },
    clear: function () { entries.clear(); },
    size: function () { prune(); return entries.size; }
  };
}

const defaultStore = createMemoryStore();

/* Recorded outcome for a key, or undefined if unseen / expired. */
function seen(key, store) {
  return (store || defaultStore).get(key);
}

/* Record only after the write/send actually succeeded, so a transient
 * provider failure stays retryable instead of being deduped away. */
function record(key, value, ttlMs, store) {
  (store || defaultStore).set(key, value === undefined ? true : value, ttlMs);
}

function _resetForTests() { defaultStore.clear(); }

module.exports = {
  stableStringify: stableStringify,
  deterministicKey: deterministicKey,
  headerValue: headerValue,
  resolveKey: resolveKey,
  createMemoryStore: createMemoryStore,
  defaultStore: defaultStore,
  seen: seen,
  record: record,
  _resetForTests: _resetForTests
};
