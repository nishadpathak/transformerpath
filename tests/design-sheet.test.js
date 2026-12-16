#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const math = require('../learn/design/course-math');
const learn = require('../tp-learn');
const sheet = require('../learn/design/design-sheet');

assert.equal(math.closes(), true);
const N = math.N;
const html = fs.readFileSync(path.join(__dirname, '..', 'learn/design/sheet/index.html'), 'utf8');
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));

assert.match(html, /data-chapter-locked="1"/);
assert.match(html, /The design sheet is part of the Learning plan/);
assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
assert.equal(learn.chapterNeedsGate('/learn/design/sheet/'), true);
assert.equal(learn.shouldRecordVisit('/learn/design/sheet/', false), false);
assert.equal(learn.nextLesson('/learn/design/sheet/', '', {}), null);
assert.equal(learn.lessonList().some(function (lesson) { return lesson.href === '/learn/design/sheet/'; }), false);

const expect = [
  N.kvaPh, N.vpt, N.vlv, N.ihvLine, N.ilvLine, N.ihvW, N.area, N.flux, N.gross,
  N.areaLv, N.areaHv, N.lvAt25, N.stress, N.heat08, N.heatHalf, N.oilExpand,
  N.waterG, N.pctR, N.pctX, N.reg, N.regLead, N.eta1, N.etaHalf, N.lineName,
  N.lineFromTurns, N.linearB, N.ctHv, N.ctLv, N.i400, N.i220, N.et500, N.a500, N.autoMVA
];
expect.forEach(function (value) {
  assert.ok(main.includes(value), 'sheet missing ' + value);
});
assert.match(main, /0\.01392 kg/);
assert.match(main, /assumed/i);
assert.doesNotMatch(main, /clause\s+\d/i);
assert.doesNotMatch(main, /\bverified\b/i);
assert.doesNotMatch(main, /Elin/);

assert.equal((1000 / 3).toFixed(3), N.kvaPh);
assert.equal((11 / (4.44 * 50 * 1.65)).toFixed(5), N.area);
assert.equal((1.05 * 0.8 - 7.39 * 0.6).toFixed(3), N.regLead);
assert.equal((500 * (400 - 220) / 400).toFixed(0), N.autoMVA);
assert.ok(Number(N.regLead) < 0);

const ch2 = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-2/index.html'), 'utf8');
assert.match(ch2, /Added to the design sheet/);
assert.match(ch2, /href="\/learn\/design\/sheet\/#chapter-2"/);
const ch8 = fs.readFileSync(path.join(__dirname, '..', 'learn/design/chapter-8/index.html'), 'utf8');
assert.doesNotMatch(ch8, /Added to the design sheet/);
assert.equal(learn.nextLesson('/learn/design/chapter-2/', '', {}).href, '/learn/design/chapter-2/decisions/');

console.log('design-sheet: both teaching units, gate, and chapter links passed');
