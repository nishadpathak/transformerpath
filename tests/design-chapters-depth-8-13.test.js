#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const math = require('../learn/design/course-math');
const { chapters } = require('../learn/design/chapter-lessons');

assert.equal(math.closes(), true);
assert.equal((500 / (500 + 1.4 + 10.5 * 0.25)).toFixed(5), math.N.etaHalf);
assert.equal((1.4 + 10.5 * 0.25).toFixed(3), math.N.heatHalf);

const before = { 8: 578, 9: 603, 10: 754, 11: 587, 12: 585, 13: 465 };
function words(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}
for (let n = 8; n <= 13; n++) {
  const ch = chapters.find(function (item) { return item.n === n; });
  const page = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const q = (page.match(/<summary>Show answer to question /g) || []).length;
  assert.ok(q >= 8 && q <= 10, 'chapter ' + n + ' questions ' + q);
  assert.match(page, /<svg /);
  assert.match(page, /Key formulas/);
  assert.match(page, /Chapter summary/);
  assert.ok(words(ch.body) > before[n] + 300, 'chapter ' + n + ' now ' + words(ch.body));
  assert.doesNotMatch(page, /clause\s+\d/i);
}
console.log('design-chapters depth 8-13 passed');
