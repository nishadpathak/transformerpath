#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const math = require('../learn/design/course-math');
const { chapters } = require('../learn/design/chapter-lessons');
assert.equal(math.closes(), true);
const before = { 20: 477, 21: 612, 22: 553, 23: 580, 24: 560, 25: 669, 26: 664 };
function words(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}
for (let n = 20; n <= 26; n++) {
  const ch = chapters.find(function (item) { return item.n === n; });
  const page = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  const q = (page.match(/<summary>Show answer to question /g) || []).length;
  assert.ok(q >= 8 && q <= 10, 'chapter ' + n + ' questions ' + q);
  assert.match(page, /<svg /);
  assert.match(page, /Key formulas/);
  assert.match(page, /Chapter summary/);
  assert.ok(words(ch.body) > before[n] + 200, 'chapter ' + n + ' now ' + words(ch.body));
  assert.doesNotMatch(main, /certified|Elin|webinar|masterclass|clause\s+\d|CIGRE\s+TB/i);
}
console.log('design-chapters depth 20-26 passed');
