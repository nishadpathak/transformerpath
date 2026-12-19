'use strict';
/* Sample tender alert: the four-part change record, tried on 10 notices.
 * Checks the format rules (both sources shown when they disagree, nothing
 * sold, awards kept apart, no inferred subcontracts) and that the page is
 * current. Run: node tests/tender-alert.test.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../lib/tender-alert');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tender-alert-trial.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(data));

assert.deepStrictEqual(T.validate(data), [], 'trial data passes');
assert.strictEqual(data.records.length, 10, 'trial covers 10 notices');

// Every record renders all four parts, with a plain line for gaps.
for (const r of data.records) {
  const c = T.changeRecord(r);
  for (const k of ['previous', 'next', 'amendment']) assert.ok(c[k] && c[k].length > 5, r.id + ' ' + k);
  assert.ok(c.checks.length >= 1, r.id + ' checks');
  if (!r.previous) assert.match(c.previous, /^Not on file/, r.id + ' missing previous is said plainly');
}

// Trial outcome as recorded.
assert.deepStrictEqual(T.trialSummary(data), { notices: 10, changed: 5, complete: 2, missingPrevious: 3, conflicts: 2 });

// Times keep the notice's own zone.
assert.strictEqual(T.when('2027-01-29T12:00:00+01:00'), '29 Jan 2027, 12:00 CET');
assert.strictEqual(T.when('2026-12-28T11:00:00+05:30'), '28 Dec 2026, 11:00 IST');

// Conflicts name both sides; a record that drops one fails.
const withConflict = data.records.filter((r) => (r.conflicts || []).length);
assert.ok(withConflict.length >= 2);
for (const r of withConflict) for (const c of r.conflicts) assert.ok(c.a && c.b && c.note);
let bad = clone(); bad.records.find((r) => (r.conflicts || []).length).conflicts[0].b = '';
assert.ok(T.validate(bad).some((e) => /both sources/.test(e)), 'one-sided conflict fails');

// Format rules that must fail.
bad = clone(); bad.records[3].status = 'awarded';
assert.ok(T.validate(bad).some((e) => /awards are kept apart/.test(e)), 'awards stay out of the open list');
bad = clone(); bad.records[0].checks.push('Subcontracting opportunities are available to local firms.');
assert.ok(T.validate(bad).some((e) => /subcontract/.test(e)), 'no inferred subcontracts');
bad = clone(); bad.records[0].amendment.url = 'ted.europa.eu/x';
assert.ok(T.validate(bad).some((e) => /official link/.test(e)), 'amendment needs an https link');
bad = clone(); bad.records.find((r) => r.id === bad.sample).previous = null;
assert.ok(T.validate(bad).some((e) => /all four parts/.test(e)), 'the public sample must be complete');
bad = clone(); bad.records.find((r) => r.id === bad.sample).conflicts = [{ a: 'x', b: 'y', note: 'z' }];
assert.ok(T.validate(bad).some((e) => /conflict/.test(e)), 'the public sample has no open conflict');
bad = clone(); bad.records.pop();
assert.ok(T.validate(bad).some((e) => /10 notices/.test(e)), 'fewer than 10 notices fails');

// The page: four parts, official sources, nothing for sale, team credit.
const html = T.render(data);
for (const s of ['1. Previous deadline', '2. New deadline', '3. Official amendment', '4. What to check',
  '18 Dec 2026, 12:00 CET', '29 Jan 2027, 12:00 CET', 'TED 841131-2026',
  'https://ted.europa.eu/en/notice/-/detail/841131-2026', 'https://przetargi.pse.pl',
  'What is included', 'Who can bid', 'How to bid', 'Open bid, not an award', 'TransformerPath Team']) assert.ok(html.includes(s), 'page has ' + s);
assert.match(html, /not on sale/);
assert.ok(!/<form\b/i.test(html), 'no form');
assert.ok(!/checkout|stripe|buy\.stripe|price-|subscribe now/i.test(html), 'nothing sold');
assert.ok(/TransformerPath Team/.test(html), 'credited to the TransformerPath Team (scripts/check-no-owner-name.js guards names)');
assert.ok(!/subcontract(s|ing)? (is|are) available/i.test(html), 'no inferred subcontracts on the page');
assert.ok(/<link rel="canonical" href="https:\/\/transformerpath\.com\/tender-watch\/sample\/">/.test(html));
JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);

const committed = fs.readFileSync(path.join(ROOT, 'tender-watch/sample/index.html'), 'utf8');
assert.strictEqual(committed, html, 'committed page is current');
console.log('tender-alert: PASS (10 notices, ' + T.trialSummary(data).complete + ' complete change records)');
