#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const anim = require('../learn/design/lesson-anim');

const ids = {
  2: 'spec-stages',
  3: 'core-flux',
  4: 'ampere-turn',
  5: 'impulse-front',
  6: 'thermosiphon',
  7: 'oil-expand'
};
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'learn/design/lesson-anim.js'), 'utf8');
assert.ok(js.length < 30000, 'animation script stays small');
assert.match(js, /IntersectionObserver/);
assert.match(js, /prefers-reduced-motion/);
assert.doesNotMatch(js, /Elin|verified|clause\s+\d/i);

for (let n = 2; n <= 7; n++) {
  const html = fs.readFileSync(path.join(root, 'learn/design/chapter-' + n + '/index.html'), 'utf8');
  assert.match(html, new RegExp('data-tp-anim="' + ids[n] + '"'));
  assert.match(html, /data-anim="play"/);
  assert.match(html, /data-anim="pause"/);
  assert.match(html, /<figcaption/);
  assert.match(html, /aria-label="/);
  assert.match(html, /lesson-anim\.js/);
  assert.doesNotMatch(html.slice(html.indexOf('<main'), html.indexOf('</main>')), /Elin|verified|clause\s+\d/i);
}
const ch8 = fs.readFileSync(path.join(root, 'learn/design/chapter-8/index.html'), 'utf8');
assert.doesNotMatch(ch8, /data-tp-anim=/);
assert.equal(anim.block(8), '');
assert.equal((800 * 0.0007 * 40).toFixed(1), '22.4');
assert.equal(anim.phaseOf(1, true), 1);
assert.ok(Math.abs(anim.phaseOf(1.2, false) - 0.2) < 1e-9);
assert.match(js, /data-oil="down"[\s\S]*stroke-dashoffset', String\(-shift\)\)/);

console.log('design-anim 2-7: six scenes, controls, and reduced-motion hook passed');
