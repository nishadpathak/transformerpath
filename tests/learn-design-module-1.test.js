#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { COURSES } = require('../scripts/write-learn-free-modules');

const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const modulePage = read('learn/design/module-1/index.html');
const hub = read('learn.html');
const course = COURSES.find(c => c.id === 'design');

assert.ok(modulePage.includes(course.body), 'Module 1 includes its generator’s current lesson body');
assert.match(modulePage, /<h2>What you will learn<\/h2>/);
assert.match(modulePage, /e\(t\) = −N · dΦ\/dt/);
assert.match(modulePage, /2π\/√2 = √2π ≈ 4\.44288/);
assert.match(modulePage, /is not a single sinusoid; use the RMS of the actual induced waveform/);
assert.doesNotMatch(modulePage, /root-mean-square value of a sine wave/);
assert.doesNotMatch(hub, /RMS value of a sinusoidal derivative/);
assert.match(hub, /Faraday’s law gives a peak induced voltage/);
assert.equal((4.44 * 50 * 120 * 0.004).toFixed(1), '106.6');
assert.equal((4.44 * 50 * 30 * 0.004).toFixed(1), '26.6');
assert.equal((4.44 * 50 * 60 * 0.004).toFixed(1), '53.3');
assert.match(modulePage, /<h2>Worked example: two windings, one flux<\/h2>/);
assert.match(modulePage, /106\.6 V RMS/);
assert.match(modulePage, /26\.6 V RMS/);
assert.match(modulePage, /53\.3 V RMS/);
assert.equal([...modulePage.matchAll(/<summary>Show answer to question [123]<\/summary>/g)].length, 3);
assert.match(modulePage, /href="\/learn\/design\/chapter-2\/" data-tp-next-lesson="ch-2">Next lesson: Classification &amp; Specification/);
assert.match(hub, /id="design-chapter-2"><h3>.*Classification &amp; Specification/);
assert.match(modulePage, /href="\/checkout\/\?product=learning" data-upgrade="learning"/);
console.log('Learn Module 1: reproducible derivation, example, quiz, chapter link, and access checks passed');
