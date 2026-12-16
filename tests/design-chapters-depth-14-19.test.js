#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const math = require('../learn/design/course-math');
const { chapters } = require('../learn/design/chapter-lessons');

assert.equal(math.closes(), true);
assert.equal((2.7 * 1.65).toFixed(3), math.N.linearB);
const before = { 14: 583, 15: 563, 16: 568, 17: 560, 18: 508, 19: 475 };
function words(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}
for (let n = 14; n <= 19; n++) {
  const ch = chapters.find(function (item) { return item.n === n; });
  const page = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  const q = (page.match(/<summary>Show answer to question /g) || []).length;
  assert.ok(q >= 8 && q <= 10, 'chapter ' + n + ' questions ' + q);
  assert.match(page, /<svg /);
  assert.match(page, /Key formulas/);
  assert.match(page, /Chapter summary/);
  assert.ok(words(ch.body) > before[n] + 250, 'chapter ' + n + ' now ' + words(ch.body));
  assert.doesNotMatch(main, /certified|Elin|webinar|masterclass|clause\s+\d|CIGRE\s+TB/i);
}
console.log('design-chapters depth 14-19 passed');
