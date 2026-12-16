#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const math = require('../learn/design/course-math');

const ids = {
  20: 'water-mass', 21: 'grading', 22: 'oltc', 23: 'alpha-share',
  24: 'bund', 25: 'two-currents', 26: 'omitted'
};
const root = path.join(__dirname, '..');
const N = math.N;
for (let n = 20; n <= 26; n++) {
  const html = fs.readFileSync(path.join(root, 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.match(html, new RegExp('data-tp-anim="' + ids[n] + '"'));
  assert.match(html, /data-anim="play"/);
  assert.doesNotMatch(main, /Elin|verified|clause\s+\d/i);
}
const ch20 = fs.readFileSync(path.join(root, 'learn/design/chapter-20/index.html'), 'utf8');
assert.match(ch20, /0\.01392 kg/);
assert.match(ch20, new RegExp(N.waterG + ' g'));
const ch21 = fs.readFileSync(path.join(root, 'learn/design/chapter-21/index.html'), 'utf8');
assert.match(ch21, /thinner dielectric takes less/);
assert.match(ch21, /shorter foil takes more/);
const ch23 = fs.readFileSync(path.join(root, 'learn/design/chapter-23/index.html'), 'utf8');
assert.match(ch23, new RegExp('holds ' + N.hold10));
assert.match(ch23, new RegExp('holds ' + N.hold10b));
assert.match(ch23, /sinh ratio is not the share/);
const ch25 = fs.readFileSync(path.join(root, 'learn/design/chapter-25/index.html'), 'utf8');
assert.match(ch25, new RegExp(N.i400));
assert.match(ch25, new RegExp(N.i220));
assert.match(ch25, /Do not add these currents/);
const ch22 = fs.readFileSync(path.join(root, 'learn/design/chapter-22/index.html'), 'utf8');
assert.match(ch22, /Bridging time is not shown/);
assert.equal((137.5 / 5).toFixed(1), N.circ);

console.log('design-anim 20-26: water, grading, taps, impulse share, and currents passed');
