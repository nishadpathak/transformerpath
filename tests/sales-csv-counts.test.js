'use strict';
/* Sales surfaces must quote one directory, tender and award count.
 * The paid CSV generator exports every directory-index company, including
 * charity rows. A second figure on a sales page is a claim defect. */
const assert = require('assert');
const fs = require('fs');

const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const data = fs.readFileSync('data.html', 'utf8');
const pricing = fs.readFileSync('pricing.html', 'utf8');

function firstCount(html, re, label) {
  const match = html.match(re);
  assert(match, label + ' count missing');
  return Number(String(match[1]).replace(/,/g, ''));
}

const dataDirectory = firstCount(data, /Directory CSV[\s\S]{0,180}?([\d,]+) rows/, 'data.html directory');
const pricingDirectory = firstCount(pricing, /Directory CSV \$149 \(([\d,]+) rows\)/, 'pricing directory');
const dataAwards = firstCount(data, /Awards CSV[\s\S]{0,180}?([\d,]+) rows/, 'data.html awards');
const pricingAwards = firstCount(pricing, /Awards CSV \$49 \(([\d,]+) rows\)/, 'pricing awards');
const dataTenders = firstCount(data, /Tenders CSV[\s\S]{0,220}?([\d,]+) rows/, 'data.html tenders');
const pricingTenders = firstCount(pricing, /data-stat="tenders">([\d,]+)<\/span> structured tender/, 'pricing tenders');

assert.strictEqual(pricingDirectory, dataDirectory, 'pricing and data.html must quote the same directory CSV rows');
assert.strictEqual(pricingAwards, dataAwards, 'pricing and data.html must quote the same awards CSV rows');
assert.strictEqual(dataTenders, stats.tenders, 'data.html tender rows must match site-stats');
assert.strictEqual(pricingTenders, stats.tenders, 'pricing tender count must match site-stats');
assert.strictEqual(dataDirectory, stats.indexedEntities, 'directory CSV rows must match site-stats indexedEntities');

const blocked = require('../lib/blocked-coupons');
assert.strictEqual(blocked.isBlockedCoupon('322YqX2r'), true);
assert.strictEqual(blocked.isBlockedCoupon('xSwlzOEM'), true);
assert.throws(function () { blocked.assertCouponAllowed('xSwlzOEM'); }, /not available/);

const session = fs.readFileSync('lib/checkout-session.js', 'utf8');
assert(session.indexOf("allow_promotion_codes', 'false'") !== -1);
assert(session.indexOf('blocked-coupons') !== -1);

console.log('sales-csv-counts.test.js PASS', {
  directory: dataDirectory,
  tenders: dataTenders,
  awards: dataAwards
});
