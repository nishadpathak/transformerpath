#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const math = require('../learn/design/course-math');

const ids = {
  14: 'inrush',
  15: 'auto-power',
  16: 'aging',
  17: 'buchholz',
  18: 'loss-rate',
  19: 'term-link'
};
const root = path.join(__dirname, '..');
for (let n = 14; n <= 19; n++) {
  const html = fs.readFileSync(path.join(root, 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.match(html, new RegExp('data-tp-anim="' + ids[n] + '"'));
  assert.match(html, /data-anim="play"/);
  assert.doesNotMatch(main, /Elin|verified|clause\s+\d/i);
}
const ch14 = fs.readFileSync(path.join(root, 'learn/design/chapter-14/index.html'), 'utf8');
assert.match(ch14, /4\.455 T/);
assert.equal(math.N.linearB, '4.455');
assert.match(ch14, /Amperes are not calculated/);
const ch15 = fs.readFileSync(path.join(root, 'learn/design/chapter-15/index.html'), 'utf8');
assert.match(ch15, /225 MVA/);
assert.equal(math.N.autoMVA, '225');
assert.match(ch15, /not added/);
const ch18 = fs.readFileSync(path.join(root, 'learn/design/chapter-18/index.html'), 'utf8');
assert.match(ch18, /no-load units/);
assert.match(ch18, /load units/);
assert.match(ch18, /29\.4 units, not a price/);
assert.equal((1.4 * 6 + 10.5 * 2).toFixed(1), math.N.capA);
assert.doesNotMatch(ch18.slice(ch18.indexOf('data-tp-anim'), ch18.indexOf('</figure>')), /\$/);
const ch20 = fs.readFileSync(path.join(root, 'learn/design/chapter-20/index.html'), 'utf8');
assert.doesNotMatch(ch20, /data-tp-anim=/);

console.log('design-anim 14-19: inrush, autotransformer, and blank rate passed');
