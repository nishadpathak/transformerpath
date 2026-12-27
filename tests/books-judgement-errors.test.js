#!/usr/bin/env node
/* tests/books-judgement-errors.test.js — known-bad book strings must stay absent.
   Guards the FIX-ALL B1 corrections (26 Dec 2026): wrong OLTC circulating
   current, Ch.10 fault line from %X alone, fake volume availability claims,
   template leaks, truncated physics descriptions. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = process.env.TP_BOOK_ROOT || path.join(__dirname, '..');
let problems = [];
function ok(cond, msg) { console.log((cond ? '  ok — ' : '  ✗ ') + msg); if (!cond) problems.push(msg); }
function read(rel) { const p = path.join(ROOT, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; }
function walk(dir, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}
const design = walk(path.join(ROOT, 'learn/design'), []);
const books = walk(path.join(ROOT, 'books'), []);
const physics = walk(path.join(ROOT, 'learn/physics'), []);
const allText = design.concat(books).map(p => fs.readFileSync(p, 'utf8')).join('\n');

// Global bans
for (const bad of ['Clock 12 is zero lag', 'N.waterG', 'It joins the volumes available now',
  'flux follows the turns', 'Flux follows the turns']) {
  ok(!allText.includes(bad), 'absent everywhere: "' + bad + '"');
}
// Ch.22 / Ch.26 circulating current (27.5 A is a legitimate ratio elsewhere; scope it)
for (const rel of ['learn/design/chapter-22/index.html', 'learn/design/chapter-22/decisions/index.html',
  'learn/design/chapter-22/practice/index.html', 'learn/design/chapter-22/review/index.html',
  'learn/design/chapter-26/practice/index.html', 'learn/design/chapter-26/review/index.html']) {
  const t = read(rel);
  ok(t.length > 0, rel + ' exists');
  ok(!t.includes('27.5 A') && !t.includes('137.5 / 5 =') && !t.includes('137.5/5'),
    rel + ': no 27.5 A circulating-current value');
}
ok(read('learn/design/chapter-22/index.html').includes('137.5 / (2 × 5) = 13.75 A'),
  'Ch.22 main teaches 137.5 / (2 x 5) = 13.75 A');
// Ch.10 / Ch.12 fault line
for (const rel of ['learn/design/chapter-10/index.html', 'learn/design/chapter-10/practice/index.html',
  'learn/design/chapter-10/review/index.html', 'learn/design/chapter-12/index.html',
  'learn/design/chapter-12/decisions/index.html', 'learn/design/chapter-12/practice/index.html',
  'learn/design/chapter-12/review/index.html']) {
  const t = read(rel);
  ok(!t.includes('710.2') && !t.includes('183.1') && !t.includes('13.53'),
    rel + ': no %X-only fault values (710.2 / 183.1 / 13.53)');
}
ok(read('learn/design/chapter-10/index.html').includes('52.486 / 0.0746 = 703 A'),
  'Ch.10 main teaches 703 A on z = 7.46%');
// Ch.24 nitrogen injection mechanism
const ch24 = ['index', 'decisions', 'practice', 'review'].map(s =>
  read('learn/design/chapter-24/' + (s === 'index' ? '' : s + '/') + 'index.html')).join('\n');
ok(!ch24.includes('tries to starve a fire') && !ch24.includes('Nitrogen injection tries to limit oxygen'),
  'Ch.24: no oxygen-starvation description of nitrogen injection');
ok(ch24.includes('drain') && ch24.includes('flash point'), 'Ch.24: drain-and-stir mechanism present');
// Ch.16 pressure relief
const ch16 = ['index', 'decisions', 'practice', 'review'].map(s =>
  read('learn/design/chapter-16/' + (s === 'index' ? '' : s + '/') + 'index.html')).join('\n');
ok(!ch16.includes('trip test of Buchholz, pressure relief'), 'Ch.16: no PRD trip-test claim');
// Ch.18 dimensionless score
const ch18 = read('learn/design/chapter-18/index.html');
ok(!ch18.includes('added by the buyer in the same units'), 'Ch.18: price is not added to the score "in the same units"');
// Ch.4 window fill
ok(!read('learn/design/chapter-4/index.html').includes('26.2%'), 'Ch.4 main: no 26.2% window fill');
// Ch.27 pre-ship
ok(!read('learn/design/chapter-27/practice/index.html').includes('roughly one step of bookkeeping'),
  'Ch.27 practice: no "one step of bookkeeping" for a four-step difference');
// Physics meta descriptions must not end mid-word
const tails = ['void inside"', 'from o"', 'and radia"', 'currents, circ"', 'induced effect op"',
  'higher permeabi"', 'axially apart. Beca"', 'especially w"'];
for (const p of physics) {
  const t = fs.readFileSync(p, 'utf8');
  for (const tail of tails) ok(!t.includes(tail), path.relative(ROOT, p) + ': no truncated tail ' + tail);
}
console.log(problems.length ? ('\nFAIL: ' + problems.length + ' problem(s)') : '\nPASS');
process.exit(problems.length ? 1 : 0);
