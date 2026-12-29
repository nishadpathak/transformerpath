/* Pricing tier copy: Tenders CSV / Data CSVs / Learning / Engineering Pro.
 * Prices must match lib/paid-listings.js; refund copy must stay conditional
 * (Terms: request within 14 days, learning not substantially accessed,
 * delivered digital books/files may be non-refundable) — never a blanket
 * 14-day guarantee. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pricing = fs.readFileSync(path.join(root, 'pricing.html'), 'utf8');
const terms = fs.readFileSync(path.join(root, 'terms.html'), 'utf8');
const { price } = require('../lib/monetization-cta');

/* Config is the price truth. */
assert.strictEqual(price('csv_tenders'), '$99');
assert.strictEqual(price('csv_directory'), '$149');
assert.strictEqual(price('csv_awards'), '$49');
assert.strictEqual(price('csv_bundle'), '$249');
assert.strictEqual(price('learning'), '$199');
assert.strictEqual(price('engineering_pro'), '$599');

/* Section, comparison table and four tier cards present. */
assert.ok(pricing.includes('id="files-and-plans"'));
assert.ok(pricing.includes('Transparent intelligence files and engineering plans'));
['Tenders CSV — $99', 'Data CSVs', 'Learning — $199', 'Engineering Pro — $599',
 'Buy Tenders CSV — $99', 'Explore Data CSVs',
 'Start Learning — $199', 'Get Engineering Pro — $599',
 '27-chapter design course', '11 interactive 3D models',
 'live IEC 60076 design calculator', '12 months access',
 'not a product certification'].forEach(function (s) {
  assert.ok(pricing.includes(s), 'pricing tier copy missing: ' + s);
});

/* CTAs point at real destinations. */
assert.ok(pricing.includes('href="/data.html#csv_tenders"'));
assert.ok(pricing.includes('href="/data.html"'));
assert.ok(pricing.includes('href="/checkout/?product=learning"'));
assert.ok(pricing.includes('href="/checkout/?product=engineering_pro"'));

/* Real file sizes, snapshot honesty. */
assert.ok(/<span data-stat="tenders">\d+<\/span> structured tender/.test(pricing), 'tenders CSV count must be data-stat bound, not hard-coded');
assert.ok(!/\b267 structured tender/.test(pricing), 'stale hard-coded 267 tender count');
{
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'csv-exports', 'manifest.json'), 'utf8'));
  const dirRows = Number(manifest.files.directory.rows).toLocaleString('en-US');
  const awardRows = Number(manifest.files.awards.rows).toLocaleString('en-US');
  assert.ok(pricing.includes('Directory CSV $149 (' + dirRows + ' rows)'), 'pricing directory row count must match the export (' + dirRows + ')');
  assert.ok(pricing.includes('Awards CSV $49 (' + awardRows + ' rows)'), 'pricing awards row count must match the export (' + awardRows + ')');
}
assert.ok(pricing.includes('snapshot'));
assert.ok(!pricing.includes('272 structured'));

/* Refund: conditional, mirrors Terms, no blanket guarantee anywhere. */
assert.ok(terms.includes('not substantially accessed'));
assert.ok(pricing.includes('not a blanket money-back guarantee'));
assert.ok(pricing.includes('no blanket 14-day guarantee'));
assert.ok(pricing.includes('not substantially accessed'));
assert.ok(pricing.includes('may be non-refundable'));
assert.ok(!/14-day (money-back )?guarantee(?!\s*— conditions)/i.test(
  pricing.replace(/no blanket 14-day guarantee/g, '')));
assert.ok(!/full refund|no-questions|risk-free/i.test(pricing));
assert.ok(pricing.includes('one-time checkout'));
assert.ok(pricing.includes('no auto-renewal'));
assert.ok(pricing.includes('hello@transformerpath.com'));

console.log('pricing-tier-copy PASS');
