'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../calculator.html'), 'utf8');
const start = html.indexOf('function nonNegativeTocNumber(');
const end = html.indexOf('function calcExtendedModules(', start);
assert.ok(start > 0 && end > start);
const calc = vm.runInNewContext(html.slice(start, end) + '\ntotalOwningCost;');
const standard = calc('6500', '1800', '45000', 1000, 10000);
assert.equal(standard.capP0, 6500);
assert.equal(standard.capPk, 18000);
assert.equal(standard.tocTotal, 69500);
const zero = calc('0', '0', '0', 1000, 10000);
assert.equal(zero.tocTotal, 0);
assert.equal(zero.ratio, null);
assert.equal(calc('0', '50', '45000', 1000, 10000).tocTotal, 45500);
assert.equal(calc('6500', '0', '45000', 1000, 10000).tocTotal, 51500);
for (const bad of [-1, '', ' ', undefined, null, NaN, Infinity, 'not a number']) {
  assert.equal(calc(bad, 50, 45000, 1000, 10000), null, String(bad));
  assert.equal(calc(50, bad, 45000, 1000, 10000), null, String(bad));
  assert.equal(calc(50, 50, bad, 1000, 10000), null, String(bad));
}
assert.equal(calc(1e308, 1e308, 45000, 1e10, 1e10), null);
assert.match(html, /Changing the period label does not recalculate the factors/);
assert.match(html, /nonNegativeTocNumber\(s\.cost_a\) !== null/);
assert.match(html, /nonNegativeTocNumber\(s\.cost_b\) !== null/);
console.log('Calculator TOC fixtures: W to kW, zero and invalid factors/price, overflow, zero-price ratio.');
