'use strict';
const assert = require('assert');
const fs = require('fs');
const c = require('../tools/transformer-calculator/app.js');
const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
// Rated current: 25 MVA three-phase.
close(c.ratedCurrent(25000, 33, 3), 437.39, 0.01);
close(c.ratedCurrent(25000, 132, 3), 109.35, 0.01);
close(c.ratedCurrent(100, 0.24, 1), 416.67, 0.01);
assert.ok(Number.isNaN(c.ratedCurrent(0, 33, 3)));
// Short-circuit current and fault level from uk.
close(c.shortCircuitCurrent(437.39, 10), 4373.9, 0.1);
assert.strictEqual(c.faultLevelMva(25000, 10), 250);
assert.ok(Number.isNaN(c.shortCircuitCurrent(437, 0)));
// Total power loss: P0 + x^2 * Pk, equal to input minus output.
close(c.totalLoss(15, 120, 0.75), 82.5, 1e-12);
close(c.totalLoss(15, 120, 0), 15, 1e-12);
close(c.totalLoss(15, 120, 1), 135, 1e-12);
assert.ok(Number.isNaN(c.totalLoss(-1, 120, 0.75)), 'negative no-load loss is rejected');
close(c.outputKw(25000, 0.75, 0.9), 16875, 1e-9);
// Efficiency and its peak.
close(c.efficiency(25000, 0.75, 0.9, 15, 120), 16875 / (16875 + 15 + 0.5625 * 120), 1e-12);
close(c.peakEfficiencyLoad(15, 120), Math.sqrt(0.125), 1e-12);
assert.ok(Number.isNaN(c.efficiency(25000, 0.75, 1.2, 15, 120)), 'power factor above 1 is rejected');
// Voltage drop: unity pf at rated load is ur plus a small second-order term.
const ur = 120 / 25000 * 100, ux = Math.sqrt(100 - ur * ur);
close(c.voltageDrop(25000, 10, 120, 1, 1), ur + ux * ux / 200, 1e-9);
assert.ok(Number.isNaN(c.voltageDrop(25000, 0.1, 120, 1, 0.9)), 'ur above uk is rejected');
// Yearly losses and cost, with the currency named in words.
const l = c.annualLosses(15, 120, 0.75, 8760, 0.3);
assert.strictEqual(l.noLoadKwh, 131400);
close(l.loadKwh, 591300, 1e-6);
close(l.cost, 216810, 1e-6);
assert.strictEqual(c.money(216810, 'AED'), '216,810 UAE dirhams');
assert.strictEqual(c.money(1000, 'OMR'), '1,000 Omani rials');
assert.strictEqual(c.money(NaN, 'USD'), 'not stated');
const zero = c.annualLosses(15, 120, 0.75, 0, 0.3);
assert.ok(zero && zero.kwh === 0 && zero.cost === 0, 'zero hours energised means zero losses, not missing data');
// RFQ prefill link uses parameters rfq.html reads.
assert.strictEqual(c.rfqLink(25000, 132, 33), '/rfq.html?rating=25+MVA&voltage=132%2F33+kV#part-rfq-form');
assert.strictEqual(c.rfqLink(630, 11, 0.415), '/rfq.html?rating=630+kVA&voltage=11%2F0.415+kV#part-rfq-form');
// Page wiring.
const html = fs.readFileSync('tools/transformer-calculator/index.html', 'utf8');
for (const id of ['ratingMva', 'hvKv', 'lvKv', 'ukPct', 'p0Kw', 'pkKw', 'loadPct', 'pf', 'hours', 'tariff', 'currency', 'phases', 'rfqLink', 'outCost', 'outLoss', 'outOutput', 'outInput'])
  assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
assert.ok(/"name":"TransformerPath Team"/.test(html), 'author is the TransformerPath Team');
assert.ok(!/<option value="[A-Z]{3}"[^>]*>[A-Z]{3}</.test(html), 'currencies are named in words');
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
JSON.parse(ld);
assert.ok(fs.readFileSync('rfq.html', 'utf8').includes('id="part-rfq-form"'));
assert.ok(fs.readFileSync('tools.html', 'utf8').includes('/tools/transformer-calculator/'));
assert.ok(fs.readFileSync('sitemap-core.xml', 'utf8').includes('/tools/transformer-calculator/'));
assert.ok(fs.readFileSync('ai-lab/index.html', 'utf8').includes('/tools/transformer-calculator/'));
console.log('transformer-calculator PASS');
// The SEO pass keeps a FAQ answer only when it is visible on the page.
const seo = require('../lib/seo-html.js');
assert.strictEqual(seo.visibleSourceFaq(html).length, 5, 'all five FAQ answers survive the SEO pass');
assert.ok(html.includes('/analytics.js'), 'analytics is loaded so calculator use is measured');
assert.ok(html.includes('Total power loss at this load'), 'power-loss result is labelled');
assert.ok(JSON.parse(fs.readFileSync('data/sitemap-content-dates.json', 'utf8')).pages['tools/transformer-calculator/index.html'], 'shallow-build sitemap date');
console.log('transformer-calculator seo PASS');
