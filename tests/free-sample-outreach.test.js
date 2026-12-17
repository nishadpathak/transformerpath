'use strict';
/* tests/free-sample-outreach.test.js — free profile sample gate, sample
 * brief no-guess rules, and honest revenue math (2026-12-17). No invented
 * metrics, no ranking promises, email-only, vendor-neutral. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { evaluateProspect, buildSampleBrief, revenueMath, OFFERS } =
  require('../lib/free-sample-outreach');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const facts3 = [
  { label: 'Plant maximum', value: '500 MVA / 400 kV', scope: 'plant',
    source: 'company site', date: '2026-12-01' },
  { label: 'Country', value: 'Exampleland', scope: 'plant',
    source: 'company site', date: '2026-12-01' },
  { label: 'Product range', value: 'power transformers', scope: 'group',
    source: 'catalogue', date: '2026-11-15' },
];

// Inbound + sourced facts + email + opt-out = sample-ready.
let r = evaluateProspect({ name: 'Inbound Co', inbound: true,
  sourcedFacts: facts3, contactRoute: 'email', optOutPresent: true });
assert.strictEqual(r.verdict, 'sample-ready');
assert.deepStrictEqual(r.missing, []);

// Already-spending evidence also qualifies (exhibitor/bidder/paid presence).
r = evaluateProspect({ name: 'Exhibitor Co',
  alreadySpendingEvidence: 'listed exhibitor, sourced 2026-12-10',
  sourcedFactsCount: 4, contactRoute: 'email', optOutPresent: true });
assert.strictEqual(r.verdict, 'sample-ready');

// Right prospect, thin facts = research-first, missing named.
r = evaluateProspect({ name: 'Thin Co', inbound: true,
  sourcedFacts: facts3.slice(0, 1), contactRoute: 'email',
  optOutPresent: true });
assert.strictEqual(r.verdict, 'research-first');
assert.ok(r.missing.some((m) => /sourced facts/.test(m)));

// Cold without sender readiness = research-first, never send yet.
r = evaluateProspect({ name: 'Cold Co',
  alreadySpendingEvidence: 'tender awardee, sourced 2026-12-10',
  sourcedFacts: facts3, contactRoute: 'email', optOutPresent: true,
  cold: true, senderReady: false });
assert.strictEqual(r.verdict, 'research-first');
assert.ok(r.missing.some((m) => /SPF\/DMARC/.test(m)));
r = evaluateProspect({ name: 'Cold Co',
  alreadySpendingEvidence: 'tender awardee, sourced 2026-12-10',
  sourcedFacts: facts3, contactRoute: 'email', optOutPresent: true,
  cold: true, senderReady: true });
assert.strictEqual(r.verdict, 'sample-ready');

// No inbound, no spending evidence = park (proven spenders first).
r = evaluateProspect({ name: 'Cold list Co', sourcedFacts: facts3,
  contactRoute: 'email', optOutPresent: true });
assert.strictEqual(r.verdict, 'park');

// Rejected tactics, however good the prospect looks.
for (const tactics of [{ inventedMetrics: true }, { rankingPromise: true },
  { phoneOrWhatsApp: true }, { needsAdSpend: true },
  { deceptiveSample: true }]) {
  r = evaluateProspect({ name: 'Bad Co', inbound: true,
    sourcedFacts: facts3, contactRoute: 'email', optOutPresent: true,
    tactics });
  assert.strictEqual(r.verdict, 'reject', JSON.stringify(tactics));
}
r = evaluateProspect({ name: 'Phone Co', inbound: true,
  sourcedFacts: facts3, contactRoute: 'phone', optOutPresent: true });
assert.strictEqual(r.verdict, 'reject');

// Empty input never guesses a prospect into sample-ready.
r = evaluateProspect({});
assert.strictEqual(r.verdict, 'park');
assert.ok(r.missing.length >= 3);

// Sample brief: stated facts echoed with source+date, plant/group split,
// unstated stays To confirm, no invented metrics.
const brief = buildSampleBrief({ company: 'Example Transformers',
  claimUrl: 'https://transformerpath.com/claim-listing/example/',
  facts: facts3, missing: ['utility approval'] });
assert.ok(/500 MVA \/ 400 kV \(plant evidence; source: company site, 2026-12-01\)/
  .test(brief.text));
assert.ok(/group-wide maximum \(not plant evidence\)/.test(brief.text));
assert.ok(/utility approval: To confirm/.test(brief.text));
assert.ok(/not a transformer factory or buyer/.test(brief.text));
assert.ok(/never ranking/.test(brief.text));
assert.ok(/Featured \$299\/yr/.test(brief.text));
assert.ok(/Verified \$499 one-time/.test(brief.text));
assert.ok(/opt out/i.test(brief.text));
assert.ok(!/traffic|leads per|testimonial/i.test(brief.text));

// No plant fact => plant maximum is To confirm, group never upgraded.
const groupOnly = buildSampleBrief({ company: 'Group Co',
  facts: [facts3[2]] });
assert.ok(groupOnly.toConfirm.some((m) => /plant-level maximum/.test(m)));
assert.ok(/To confirm/.test(groupOnly.text));

// Honest math at $1k/month against verified prices.
const math = Object.fromEntries(revenueMath(1000).map((m) => [m.key, m]));
assert.strictEqual(math.featured.unitsNeeded, 41);
assert.strictEqual(math.verified.unitsNeeded, 25);
assert.strictEqual(math.bundle.unitsNeeded, 18);
assert.strictEqual(math.learning.unitsNeeded, 61);
assert.strictEqual(math['engineering-pro'].unitsNeeded, 21);
assert.strictEqual(math['tenders-csv'].unitsNeeded, 122);
assert.strictEqual(math['component-sponsor'].unitsNeeded, 6);
assert.strictEqual(math.featured.priceUsd, 299);
assert.strictEqual(math.verified.period, 'one-time-12mo');
assert.strictEqual(OFFERS.length, 7);

// Doc + wiring + corrected-wording guards.
const doc = read('docs/free-sample-sales-2026-12-17.md');
assert.ok(/First-10-by-hand/.test(doc));
assert.ok(/SPF\/DMARC/.test(doc));
assert.ok(/41 companies/.test(doc));
const lib = read('lib/free-sample-outreach.js');
for (const text of [lib, doc]) {
  assert.ok(!/272 tenders/.test(text), 'stale tender count');
  assert.ok(!/14-day refund policy/.test(text), 'blanket refund wording');
}
assert.ok(/not substantially\s+accessed/.test(doc), 'conditional refund');
const routines = read('docs/autonomous-routines.md');
assert.ok(/free-sample-outreach/.test(routines), 'standing rule');
const netlify = read('netlify.toml');
assert.ok(netlify.includes(
  'node tests/painkiller-gate.test.js && node tests/free-sample-outreach.test.js'),
  'netlify gate wiring after painkiller-gate');

console.log('free-sample-outreach.test.js PASS');
