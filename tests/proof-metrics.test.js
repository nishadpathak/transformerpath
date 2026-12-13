#!/usr/bin/env node
/* Proof page: every number recomputed from repo data; no unsourced claims. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { compute } = require('../lib/proof-metrics');
const published = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/proof-metrics.json'), 'utf8'));
const html = fs.readFileSync(path.join(ROOT, 'proof.html'), 'utf8');

assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(published.as_of), 'as-of date');
const fresh = compute(ROOT, published.as_of);
assert.deepStrictEqual(published.metrics, fresh.metrics,
  'proof metrics stale vs source data — run node scripts/build-proof.js');
published.metrics.forEach(m => {
  assert.ok(m.source && m.definition && m.value > 0, m.key);
  assert.ok(html.includes(m.value.toLocaleString('en-US')), m.key + ' value on page');
  assert.ok(html.includes(m.source.split(' (')[0]), m.key + ' source on page');
});
assert.ok(html.includes(published.as_of), 'as-of on page');
assert.ok(html.includes('rel="canonical" href="https://transformerpath.com/proof.html"'));
assert.ok(html.includes('What is not claimed'));
/* No traffic/revenue/testimonial/customer claims, no personal name. */
assert.ok(!/\b(visitors|pageviews|sessions|revenue of|testimonial[s]? from|trusted by \d|customers include)\b/i.test(html.replace(/No traffic, revenue, customer, testimonial[^<]*/g, '')), 'unsourced claim');
assert.ok(!new RegExp('Nis'+'had','i').test(html + JSON.stringify(published)), 'personal name');
/* Wired into sitemap + shared footer. */
assert.ok(require('../lib/sitemap-read').readSitemapText(ROOT).includes('<loc>https://transformerpath.com/proof.html</loc>'), 'sitemap');
assert.ok(fs.readFileSync(path.join(ROOT, '_partials/footer.html'), 'utf8').includes('href="proof.html"'), 'footer link');
assert.ok(html.includes('href="proof.html"'), 'proof page footer');
console.log('PROOF METRICS OK as_of=' + published.as_of + ' metrics=' + published.metrics.length);
