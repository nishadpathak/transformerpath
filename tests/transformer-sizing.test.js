'use strict';
const assert = require('assert');
const fs = require('fs');
const s = require('../tools/transformer-sizing/app.js');
const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const base = { loadKw: 1200, pf: 0.85, demandPct: 80, growthPct: 25, limitPct: 80, hvKv: 11, lvKv: 0.415, phases: 3, ambientC: 50 };
// Required kVA and the next standard rating.
close(s.requiredKva(base), 1200 * 0.8 / 0.85 * 1.25 / 0.8, 1e-9);
const r = s.size(base);
assert.strictEqual(r.rating, 2000);
assert.strictEqual(r.next, 2500);
close(r.dayOneLoading, 1129.41 / 2000, 1e-4);
close(r.lvCurrent, 2782.4, 0.1);
assert.ok(r.hotSite && r.ambientExcess === 10, 'a 50 °C site is 10 °C above the IEC reference');
assert.strictEqual(r.rfq, '/rfq.html?rating=2+MVA&voltage=11%2F0.415+kV#part-rfq-form');
// Exact standard values are kept, ranges and bad inputs are handled.
assert.strictEqual(s.standardRating(630), 630);
assert.strictEqual(s.standardRating(631), 800);
assert.strictEqual(s.standardRating(10), 25);
assert.ok(Number.isNaN(s.standardRating(300000)), 'above 250 MVA has no standard rating');
assert.ok(Number.isNaN(s.requiredKva({ ...base, pf: 1.2 })), 'power factor above 1 is rejected');
assert.ok(Number.isNaN(s.requiredKva({ ...base, limitPct: 0 })), 'zero loading limit is rejected');
assert.strictEqual(s.size({ ...base, ambientC: 40 }).hotSite, false);
assert.strictEqual(s.label(630), '630 kVA');
assert.strictEqual(s.label(31500), '31.5 MVA');
assert.deepStrictEqual(s.STANDARD_KVA, [...s.STANDARD_KVA].sort((a, b) => a - b), 'ratings are in order');
// Page wiring.
const html = fs.readFileSync('tools/transformer-sizing/index.html', 'utf8');
for (const id of ['loadKw', 'pf', 'demandPct', 'growthPct', 'limitPct', 'phases', 'hvKv', 'lvKv', 'ambientC', 'outRating', 'outNeed', 'outAmbient', 'rfqLink'])
  assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
assert.ok(/"name":"TransformerPath Team"/.test(html), 'author is the TransformerPath Team');
JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
for (const f of ['tools.html', 'sitemap-core.xml', 'ai-lab/index.html'])
  assert.ok(fs.readFileSync(f, 'utf8').includes('/tools/transformer-sizing/'), `${f} links the sizing tool`);
const seo = require('../lib/seo-html.js');
assert.strictEqual(seo.visibleSourceFaq(html).length, 4, 'all four FAQ answers survive the SEO pass');
assert.ok(JSON.parse(fs.readFileSync('data/sitemap-content-dates.json', 'utf8')).pages['tools/transformer-sizing/index.html'], 'shallow-build sitemap date');
console.log('transformer-sizing PASS');
assert.ok(fs.readFileSync('rfq.html', 'utf8').includes('href="/tools/transformer-sizing/"'), 'the quote form points unsure buyers to the sizing tool');
console.log('transformer-sizing rfq PASS');
// Full R10 steps at the small end.
assert.strictEqual(s.standardRating(26), 31.5);
assert.strictEqual(s.standardRating(32), 40);
assert.strictEqual(s.standardRating(64), 80);
assert.strictEqual(s.label(31.5), '31.5 kVA');
console.log('transformer-sizing r10 PASS');
