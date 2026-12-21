#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const math = require('../learn/design/course-math');
const { chapters } = require('../learn/design/chapter-lessons');

assert.equal(math.closes(), true);
assert.equal((11 / (4.44 * 50 * 1.55)).toFixed(5), math.N.area155);
assert.equal((11 / (4.44 * 50 * 1.70)).toFixed(5), math.N.area170);
assert.equal((1.4 + 10.5 * 0.64).toFixed(2), math.N.heat08);
assert.equal((800 * 0.0007 * 50).toFixed(1), math.N.expand50);
assert.equal((800 * 0.0008 * 40).toFixed(1), math.N.expandBeta);

const before = { 2: 753, 3: 740, 4: 688, 5: 641, 6: 653, 7: 610 };
function words(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}

for (let n = 2; n <= 7; n++) {
  const ch = chapters.find(function (item) { return item.n === n; });
  const page = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const q = (page.match(/<summary>Show answer to question /g) || []).length;
  assert.ok(q >= 8 && q <= 10, 'chapter ' + n + ' questions ' + q);
  assert.match(page, /<svg /);
  assert.match(page, /Key formulas/);
  assert.match(page, /Chapter summary/);
  assert.ok(words(ch.body) > before[n] + 400, 'chapter ' + n + ' grew, now ' + words(ch.body));
  assert.doesNotMatch(page, /clause\s+\d/i);
}
assert.match(fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-3/index.html'), 'utf8'), /data-lesson-calc="area"/);
assert.match(fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-6/index.html'), 'utf8'), /8\.12 kW/);
console.log('design-chapters depth 2-7: examples, diagrams, questions and formula sheets passed');
