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
assert.strictEqual(seo.visibleSourceFaq(html).length, 7, 'all seven FAQ answers survive the SEO pass');
assert.ok(html.includes('/analytics.js'), 'analytics is loaded so calculator use is measured');
assert.ok(html.includes('Total power loss at this load'), 'power-loss result is labelled');
assert.ok(JSON.parse(fs.readFileSync('data/sitemap-content-dates.json', 'utf8')).pages['tools/transformer-calculator/index.html'], 'shallow-build sitemap date');
console.log('transformer-calculator seo PASS');
// --- Best-in-class upgrade: aux, temperature, profile, A/B TOC, curve, CO2 ---
close(c.totalLoss(15, 120, 0.75, 2), 84.5, 1e-12);
close(c.efficiency(25000, 0.75, 0.9, 15, 120, 2), 16875 / (16875 + 84.5), 1e-12);
// Temperature correction: Cu K=235, 120 kW 75->85 C = 120*320/310; Al K=225, 100 kW 75->120 = 100*345/300.
close(c.correctPkTemperature(120, 'Cu', 75, 85), 123.87096774193549, 1e-9);
close(c.correctPkTemperature(120, 'Cu', 75, 75), 120, 1e-12);
close(c.correctPkTemperature(100, 'Al', 75, 120), 115, 1e-12);
assert.ok(Number.isNaN(c.correctPkTemperature(120, 'Fe', 75, 85)), 'unknown conductor rejected');
// Load profile: 40% x 4000h + 75% x 3760h + 100% x 1000h; x2-hours = 640+2115+1000 = 3755.
const prof = c.profileLosses(15, 120, 2, [{ x: 0.4, hours: 4000 }, { x: 0.75, hours: 3760 }, { x: 1, hours: 1000 }], 0.3);
assert.strictEqual(prof.hours, 8760);
assert.strictEqual(prof.noLoadKwh, 131400);
assert.strictEqual(prof.auxKwh, 17520);
assert.strictEqual(prof.loadKwh, 450600);
assert.strictEqual(prof.kwh, 599520);
close(prof.cost, 179856, 1e-9);
close(prof.rmsLoad, Math.sqrt(3755 / 8760), 1e-12);
assert.strictEqual(c.profileLosses(15, 120, 0, [], 0.3), null);
// Present value: discount = escalation gives N; 6%/2%/25y hand-checked series.
assert.strictEqual(c.presentValueFactor(5, 5, 10), 10);
close(c.presentValueFactor(6, 2, 25), 15.752396777377525, 1e-9);
assert.ok(Number.isNaN(c.presentValueFactor(6, 2, 2.5)), 'fractional years rejected');
// A/B factors at 0.30/kWh, 8760 h, RMS load 0.75: A = PV*2628, B = A*0.5625.
const factors = c.capitalisationFactors({ tariff: 0.3, hours: 8760, x: 0.75, discountPct: 6, escalationPct: 2, years: 25 });
close(factors.aPerKw, 41397.29873094814, 1e-6);
close(factors.bPerKw, factors.aPerKw * 0.5625, 1e-9);
// Profile-weighted B uses sum x^2*hours = 3755, not the single-load value.
const pf2 = c.capitalisationFactors({ tariff: 0.3, hours: 8760, segments: [{ x: 0.4, hours: 4000 }, { x: 0.75, hours: 3760 }, { x: 1, hours: 1000 }], discountPct: 6, escalationPct: 2, years: 25 });
close(pf2.bPerKw, factors.pv * 0.3 * 3755, 1e-9);
// Two-unit comparison with user prices: B saves 27,922.50/yr, payback 100,000/27,922.50.
const cmp = c.compareUnits(
  { p0Kw: 15, pkKw: 120, auxKw: 0, price: 1000000 },
  { p0Kw: 10, pkKw: 110, auxKw: 0, price: 1100000 },
  { tariff: 0.3, hours: 8760, x: 0.75, discountPct: 6, escalationPct: 2, years: 25 });
close(cmp.a.annualKwh, 722700, 1e-9);
close(cmp.b.annualKwh, 629625, 1e-9);
close(cmp.annualSavingB, 27922.5, 1e-9);
close(cmp.paybackYears, 100000 / 27922.5, 1e-12);
close(cmp.a.toc, 1000000 + 15 * factors.aPerKw + 120 * factors.bPerKw, 1e-6);
assert.ok(cmp.tocSavingB > 0, 'lower-loss B wins on total owning cost despite higher price');
// Blank prices: capitalised losses still shown, TOC/payback not stated.
const cmp2 = c.compareUnits({ p0Kw: 15, pkKw: 120, price: '' }, { p0Kw: 10, pkKw: 110, price: '' },
  { tariff: 0.3, hours: 8760, x: 0.75, discountPct: 6, escalationPct: 2, years: 25 });
assert.ok(Number.isFinite(cmp2.a.capitalised) && Number.isNaN(cmp2.a.toc) && Number.isNaN(cmp2.paybackYears));
// Curve: loss at 0/50/100/125% and efficiency shape.
const curve = c.lossCurve(25000, 0.9, 15, 120, 0, 1.25, 25);
assert.strictEqual(curve.length, 26);
close(curve[0].lossKw, 15, 1e-12);
close(curve[10].lossKw, 45, 1e-12);
close(curve[20].lossKw, 135, 1e-12);
close(curve[25].lossKw, 202.5, 1e-12);
assert.ok(curve[7].eff > curve[20].eff, 'efficiency near peak load beats rated load');
// CO2 with a user factor only.
close(c.co2Tonnes(722700, 0.5), 361.35, 1e-12);
assert.ok(Number.isNaN(c.co2Tonnes(722700, '')), 'no factor, no CO2 claim');
// calculate() wires the upgrade and keeps the worked example intact.
const full = c.calculate({ ratingMva: 25, hvKv: 132, lvKv: 33, ukPct: 10, p0Kw: 15, pkKw: 120, loadPct: 75, pf: 0.9, hours: 8760, tariff: 0.3, currency: 'AED', phases: 3, auxKw: 0, conductor: 'Cu', pkTempC: 75, refTempC: 75, p0KwB: 10, pkKwB: 110 });
close(full.lossKw, 82.5, 1e-12);
close(full.losses.kwh, 722700, 1e-9);
assert.ok(full.compare && full.curve.length === 26);
// Page wiring for the upgrade.
for (const id of ['auxKw', 'conductor', 'pkTempC', 'refTempC', 'co2Factor', 'seg1Load', 'seg3Hours', 'p0KwB', 'pkKwB', 'priceA', 'priceB', 'years', 'discountPct', 'escalationPct', 'effChart', 'curveTableBody', 'copyLink', 'copyResults', 'printResults', 'outFactorA', 'outFactorB', 'outTocA', 'outTocB', 'outPayback', 'calcWarn'])
  assert.ok(html.includes(`id="${id}"`), `missing upgrade #${id}`);
assert.ok(html.includes('total owning cost'), 'TOC is on the page');
console.log('transformer-calculator upgrade PASS');
