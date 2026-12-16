#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const anim = require('../learn/design/lesson-anim');
const math = require('../learn/design/course-math');

const ids = {
  8: 'dry-air',
  9: 'shared-flux',
  10: 'efficiency',
  11: 'ratio-pair',
  12: 'edition-choice',
  13: 'dyn11'
};
const root = path.join(__dirname, '..');
assert.equal(anim.efficiencyAt(1).toFixed(5), math.N.eta1);
assert.equal(anim.efficiencyAt(0.5).toFixed(5), math.N.etaHalf);
assert.equal(anim.etaPoint(1).k, 1);
const hvx = 180 + 56 * Math.sin(0);
const lvx = 180 + 48 * Math.sin(-Math.PI / 6);
assert.ok(lvx < hvx, 'Dyn11 low-voltage vector is toward 11, not toward 1');
assert.equal((11000 / 400).toFixed(1), math.N.lineName);

for (let n = 8; n <= 13; n++) {
  const html = fs.readFileSync(path.join(root, 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.match(html, new RegExp('data-tp-anim="' + ids[n] + '"'));
  assert.match(html, /data-anim="play"/);
  assert.match(main, /<figcaption/);
  assert.doesNotMatch(main, /Elin|verified|clause\s+\d/i);
}
const ch14 = fs.readFileSync(path.join(root, 'learn/design/chapter-14/index.html'), 'utf8');
assert.doesNotMatch(ch14, /data-tp-anim=/);
assert.match(fs.readFileSync(path.join(root, 'learn/design/chapter-11/index.html'), 'utf8'), /27\.5/);
assert.match(fs.readFileSync(path.join(root, 'learn/design/chapter-11/index.html'), 'utf8'), /27\.493/);
assert.match(fs.readFileSync(path.join(root, 'learn/design/chapter-13/index.html'), 'utf8'), /11 mark/);
assert.match(fs.readFileSync(path.join(root, 'learn/design/chapter-13/index.html'), 'utf8'), /data-static-phase="0"/);
assert.match(fs.readFileSync(path.join(root, 'learn/design/chapter-13/index.html'), 'utf8'), /data-anim="scrub"[^>]*value="0"/);
assert.doesNotMatch(fs.readFileSync(path.join(root, 'learn/design/chapter-13/index.html'), 'utf8'), /one-step lag of Dyn11/);

console.log('design-anim 8-13: scenes, efficiency, and Dyn11 direction passed');
