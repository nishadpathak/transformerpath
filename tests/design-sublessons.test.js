#!/usr/bin/env node
/* Every chapter 2–26 has four lessons. Parts 2–4 carry the required sections
 * and only numbers that course-math.js already asserts. */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const learn = require('../tp-learn');
const math = require('../learn/design/course-math');

assert.equal(math.closes(), true);
const list = learn.lessonList();
assert.equal(list.length, 101);

function words(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}
const banned = /certified|Elin|webinar|masterclass|clause\s+\d|CIGRE\s+TB/i;
const root = path.join(__dirname, '..');
let partWords = 0;
let partCount = 0;

for (const lesson of list) {
  if (lesson.n < 2) continue;
  const rel = lesson.slug
    ? 'learn/design/chapter-' + lesson.n + '/' + lesson.slug + '/index.html'
    : 'learn/design/chapter-' + lesson.n + '/index.html';
  const html = fs.readFileSync(path.join(root, rel), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, rel);
  assert.match(html, /data-chapter-locked="1"/, rel);
  assert.match(html, /id="tp-chapter-gate"/, rel);
  assert.doesNotMatch(main, banned, rel);
  assert.doesNotMatch(main, /\bverified\b/i, rel);
  assert.match(html, /aria-label="Parts of chapter /, rel);
  if (!lesson.slug) continue;
  partCount += 1;
  partWords += words(main);
  assert.ok(words(main) >= 500, rel + ' words ' + words(main));
  for (const heading of ['Derivation', 'Design trade-off', 'The decision', 'Common mistakes', 'Reviewer\'s checklist', 'Key formulas', 'Part summary']) {
    assert.match(main, new RegExp(heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), rel + ' ' + heading);
  }
  assert.ok((main.match(/<h2>Worked example:/g) || []).length >= 2, rel);
  assert.ok((main.match(/<summary>Show answer to question /g) || []).length >= 4, rel);
  assert.match(main, /<svg /, rel);
  assert.match(main, /role="img"/, rel);
}

assert.equal(partCount, 75);
const review = fs.readFileSync(path.join(root, 'learn/design/chapter-6/review/index.html'), 'utf8');
assert.match(review, /overstates/);
assert.doesNotMatch(review, /under-cools the unit at ordinary partial load/);
const thin = fs.readFileSync(path.join(root, 'learn/design/chapter-5/practice/index.html'), 'utf8');
assert.match(thin, /takes less/);
const water = fs.readFileSync(path.join(root, 'learn/design/chapter-7/practice/index.html'), 'utf8');
assert.match(water, /0\.01392 kg/);
assert.match(water, /13\.92/);

console.log('design-sublessons: 75 parts, ' + partWords + ' words, sequence and gate checks passed');
