#!/usr/bin/env node
'use strict';
/* Fails the build when a problem that has already come back returns:
 *   1. an expired tender still labelled NEW (tenders.html and tender pages)
 *   2. a Learn lock that sends a paid learner to checkout with no route to
 *      access recovery (learn pages, Engineer Track, Masterclass, course gate)
 *   3. a dated event whose travel links name a previous venue, airport or dates
 * Run after build-tenders.js and build-events.js. Rules live in
 * lib/repeat-checks.js; tests/repeat-checks.test.js proves each one fails. */
const fs = require('fs');
const path = require('path');
const C = require('../lib/repeat-checks');
const ROOT = path.join(__dirname, '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    if (n.isDirectory()) walk(p, out); else if (n.name.endsWith('.html')) out.push(p);
  }
  return out;
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const failures = [];

// 1. Tenders
const now = Date.now();
const tenderFiles = ['tenders.html'].concat(walk(path.join(ROOT, 'tenders'), []).map(rel));
for (const f of tenderFiles) if (fs.existsSync(path.join(ROOT, f))) failures.push(...C.tenderNewBadges(read(f), now, f));

// 2. Learn recovery
const learnFiles = { 'learn.html': read('learn.html'), 'course-gate.js': read('course-gate.js'), 'functions/learn-lesson.js': read('functions/learn-lesson.js') };
for (const f of ['engineer-track.html', 'masterclass.html']) if (fs.existsSync(path.join(ROOT, f))) learnFiles[f] = read(f);
for (const p of walk(path.join(ROOT, 'learn'), []).concat(walk(path.join(ROOT, 'engineer-track'), []))) learnFiles[rel(p)] = fs.readFileSync(p, 'utf8');
failures.push(...C.learnLockRecovery(learnFiles));

// 3. Event travel
const tp = require('../lib/travelpayouts');
const canon = JSON.parse(read('data/events-canonical.json'));
const pages = {};
for (const d of fs.readdirSync(path.join(ROOT, 'events'), { withFileTypes: true })) {
  const f = path.join(ROOT, 'events', d.name, 'index.html');
  if (d.isDirectory() && fs.existsSync(f)) pages[d.name] = fs.readFileSync(f, 'utf8');
}
const links = {};
const ids = read('data/tp-event-links.csv').split('\n').slice(1).map((l) => l.split(',')[0].trim()).filter(Boolean);
for (const id of ids) { const r = tp.eventOffer(id); if (r) links[id] = r; }
const cwd = process.cwd(); process.chdir(ROOT);
try {
  failures.push(...C.eventTravel({ editions: canon.canonical_editions || [], pages, links, iataFor: tp.iataFor }));
} finally { process.chdir(cwd); }

if (failures.length) {
  console.error('check-repeat-failures: ' + failures.length + ' problem(s) that have come back before:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('check-repeat-failures: OK (' + tenderFiles.length + ' tender files, ' + Object.keys(learnFiles).length + ' Learn files, ' + Object.keys(pages).length + ' event pages, ' + Object.keys(links).length + ' event link rows)');
