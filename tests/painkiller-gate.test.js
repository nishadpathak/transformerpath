'use strict';
/* tests/painkiller-gate.test.js — build/test-first/park gate and the
 * 2026-12-17 offer audit verdicts encoded so doc and logic cannot drift.
 * No deceptive payment tests, no invented demand. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { evaluateBet, THREE_QUESTIONS, PUSHBACK_QUESTION } =
  require('../lib/painkiller-gate');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

assert.strictEqual(THREE_QUESTIONS.length, 3);
assert.ok(/push back/i.test(PUSHBACK_QUESTION));

// Vitamin: no money/time/status payoff parks, however good it sounds.
let r = evaluateBet({ name: 'More hubs', paysFor: [], edgeOverlap: true,
  evidence: { payments: 5, inboundRequests: 5 },
  test: { days: 7, realPaymentPath: true, firstTenByHand: true },
  painWorsening: true, redTeamDone: true });
assert.strictEqual(r.kind, 'vitamin');
assert.strictEqual(r.verdict, 'park');

// Deceptive simulated checkout is rejected outright, never a test.
r = evaluateBet({ name: 'Fake checkout', paysFor: ['money'],
  test: { days: 1, deceptive: true } });
assert.strictEqual(r.verdict, 'reject');
assert.ok(/real checkout or a labelled waitlist/.test(r.reasons.join(' ')));

// Ad-spend-dependent test parks (free tools only).
r = evaluateBet({ name: 'Ads bet', paysFor: ['money'], painWorsening: true,
  edgeOverlap: true, evidence: { payments: 1 },
  test: { days: 7, realPaymentPath: true, firstTenByHand: true, needsAdSpend: true },
  redTeamDone: true });
assert.strictEqual(r.verdict, 'park');

// Painkiller with no demand evidence: test-first, missing named.
r = evaluateBet({ name: 'Tenders CSV $99', paysFor: ['money', 'time'],
  painWorsening: true, edgeOverlap: true,
  evidence: { payments: 0, inboundRequests: 0 },
  test: { days: 7, realPaymentPath: true, firstTenByHand: false },
  redTeamDone: true });
assert.strictEqual(r.kind, 'painkiller-candidate');
assert.strictEqual(r.verdict, 'test-first');
assert.ok(r.missing.some((m) => /demand evidence/.test(m)));
assert.ok(r.missing.some((m) => /first 10/.test(m)));

// Full house earns build.
r = evaluateBet({ name: 'Proven painkiller', paysFor: ['money'],
  painWorsening: true, edgeOverlap: true,
  evidence: { payments: 2, inboundRequests: 3 },
  test: { days: 7, realPaymentPath: true, firstTenByHand: true },
  redTeamDone: true });
assert.strictEqual(r.verdict, 'build');
assert.deepStrictEqual(r.missing, []);

// Unknown/empty input never guesses demand or edge.
r = evaluateBet({});
assert.strictEqual(r.verdict, 'park');
assert.ok(r.missing.length >= 4);

// 2026-12-17 audit verdicts (docs/offer-painkiller-audit-2026-12-17.md):
// one $199 Learning payment, inbound listing requests, no other sales.
const auditBets = [
  { name: 'Learning $199/12mo', paysFor: ['time', 'status'],
    painWorsening: true, edgeOverlap: true,
    evidence: { payments: 1, inboundRequests: 1 },
    test: { days: 7, realPaymentPath: true, firstTenByHand: false },
    redTeamDone: true },
  { name: 'Featured $299/yr + Verified $499', paysFor: ['money', 'status'],
    painWorsening: true, edgeOverlap: true,
    evidence: { payments: 0, inboundRequests: 3 },
    test: { days: 7, realPaymentPath: true, firstTenByHand: false },
    redTeamDone: true },
  { name: 'Quote Equalizer Pro $29/mo waitlist', paysFor: ['money', 'time'],
    painWorsening: true, edgeOverlap: true,
    evidence: { payments: 0, inboundRequests: 0 },
    test: { days: 7, realPaymentPath: false, firstTenByHand: false },
    redTeamDone: true },
  { name: 'Daily Brief founding list', paysFor: ['time'],
    painWorsening: true, edgeOverlap: true,
    evidence: { payments: 0, inboundRequests: 0 },
    test: { days: 7, realPaymentPath: false, firstTenByHand: false },
    redTeamDone: true },
];
for (const bet of auditBets) {
  assert.strictEqual(evaluateBet(bet).verdict, 'test-first', bet.name);
}

// Audit doc carries the same verdicts and the honesty guardrails.
const doc = read('docs/offer-painkiller-audit-2026-12-17.md');
for (const bet of auditBets) assert.ok(doc.includes(bet.name), bet.name);
assert.ok(/test-first/.test(doc) && /\bpark\b/.test(doc));
assert.ok(/no deceptive/i.test(doc));
assert.ok(/never\s+ranking or evidence/.test(doc));
assert.ok(/\d[\d,]* manufacturers, \d+/.test(doc));
assert.ok(/267 tenders, 16 open, 74 awards/.test(doc));
assert.ok(!/272 tenders/.test(doc), 'stale tender count must not return');
assert.ok(!/14-day refund policy/.test(doc), 'no blanket refund wording');

// Standing rule is wired into the autonomous routines.
const routines = read('docs/autonomous-routines.md');
assert.ok(/painkiller-gate/.test(routines));
assert.ok(/first 10 by hand/i.test(routines));

// Gate is wired into the Netlify build gate.
assert.ok(read('netlify.toml').includes('node tests/painkiller-gate.test.js'));

console.log('painkiller-gate.test.js PASS');
