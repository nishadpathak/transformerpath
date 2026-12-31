'use strict';
/* Production lag check: a matching live SHA passes, a fresh mismatch stays
 * inside the publish window, and an old mismatch fails. */
const assert = require('assert');
const { evaluate } = require('../scripts/check-production-lag');

const now = Date.parse('2026-12-31T12:00:00Z');

assert.deepStrictEqual(
  evaluate({
    liveSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
    mainSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
    mainAt: '2026-12-31T11:30:59Z',
    maxLagHours: 2,
    nowMs: now
  }).ok,
  true
);

const fresh = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  mainAt: '2026-12-31T11:00:00Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(fresh.ok, true);
assert.match(fresh.reason, /publish window/);

const stale = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  mainAt: '2026-12-30T07:50:58Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(stale.ok, false);
assert.match(stale.reason, /lags main/);

const missing = evaluate({
  liveSha: '',
  mainSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
  mainAt: '2026-12-31T11:30:59Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(missing.ok, false);

console.log('production-lag.test.js PASS');
