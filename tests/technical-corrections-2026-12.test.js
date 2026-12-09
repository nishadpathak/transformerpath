'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { copperFinalTemperature: temperature } = require('../js/tp-short-circuit-thermal');
const correct = require('../lib/masterclass-technical-corrections');
const chapters = require('../functions/lib/masterclass-chapters');
// IEC 60076-5:2006 eq. 4, independently evaluated published-input example.
assert.ok(Math.abs(temperature(100, 2, 75) - 219.1860465116279) < 1e-9);
assert.equal(temperature(0, 2, 75), 75);
assert.equal(temperature(100, 0, 0), 0);
assert.ok(temperature(100, 2, 105) > temperature(100, 2, 75));
assert.ok(Number.isFinite(temperature(10, 10, 105)));
for (const args of [[100, 10.1, 75], [-1, 2, 75], [1, -1, 75], [1000, 2, 75], [NaN, 2, 75], [1, 2, -235], [Infinity, 0, 75]]) {
  assert.ok(Number.isNaN(temperature(...args)), 'reject invalid domain: ' + args);
}
// Check browser export as well as Node use.
const context = vm.createContext({});
vm.runInContext(fs.readFileSync('js/tp-short-circuit-thermal.js', 'utf8'), context);
assert.equal(context.TPShortCircuitThermal.copperFinalTemperature(0, 2, 75), 75);
const calc = fs.readFileSync('calculator.html', 'utf8');
assert.ok(calc.indexOf('src="js/tp-short-circuit-thermal.js"') < calc.indexOf('TPShortCircuitThermal.copperFinalTemperature('));
assert.ok(!calc.includes('const dTLV=kSC'));
// Parse every inline calculator script to catch syntax errors without network or DOM.
for (const m of calc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (!m[1].includes('src=') && !m[1].includes('application/ld+json')) new vm.Script(m[2]);
}
// Independently solve the bid comparison in quiz 12, dollars with losses in W.
const costX = a => 1100000 + a * 9000 + 2 * 95000;
const costY = a => 1120000 + a * 7000 + 2 * 105000;
assert.equal(costX(12), 1398000);
assert.equal(costY(12), 1414000);
assert.equal(costX(20), costY(20));
assert.ok(costY(21) < costX(21));
assert.ok(chapters.glossary.html.includes('Y wins only above that value'));
assert.ok(chapters.glossary.html.includes('4.5–5.5%'));
// Geometry agrees with the stated 90% circle fill and EMF equation.
const diameter = e => Math.sqrt(4 * e / (4.44 * 50 * 1.7) / (0.9 * Math.PI));
assert.ok(Math.abs(diameter(100) - 0.61225) < 0.0001);
assert.ok(chapters.powerdesign.html.includes('0.58–0.64'));
// Authoring builds and committed gated payload must retain the same corrections.
for (const x of Object.values(chapters)) assert.equal(correct(x.html), x.html);
assert.ok(correct('<td>Sound level</td><td>Special</td>').includes('Type when'));
assert.ok(!chapters.drytype.html.includes('on every coil, for life'));
assert.ok(chapters.vectorgroups.html.includes('balancing zero-sequence ampere-turns'));
assert.ok(!chapters.aftersales.html.includes('insulation directly'));
console.log('December technical corrections: PASS (thermal numeric/domain/browser checks, calculator syntax, bid costs, geometry, lesson consistency)');
