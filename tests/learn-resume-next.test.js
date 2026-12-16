#!/usr/bin/env node
/* Learn resume position and next-lesson order.
 * Landing pages must not become the saved resume target. Next lesson follows
 * the design-path definition in tp-learn.js. */
'use strict';
const assert = require('node:assert/strict');
const learn = require('../tp-learn.js');

assert.deepEqual(learn.DESIGN_PATH.map((s) => s.id), ['flux', 'sizing', 'losses', 'cooling', 'short-circuit']);
assert.equal(learn.DESIGN_PATH[2].also.includes('/learn/volume-9/module-1/'), true);
assert.equal(learn.DESIGN_PATH[3].also.includes('/learn/volume-8/module-1/'), true);
assert.equal(learn.DESIGN_PATH[4].href, '/learn/volume-10/module-1/');

assert.equal(learn.isLandingPage('/learn.html'), true);
assert.equal(learn.isLandingPage('/engineer-track.html'), true);
assert.equal(learn.isLandingPage('/academy.html'), true);
assert.equal(learn.isLandingPage('/learn/volume-0/module-1/'), false);
assert.equal(learn.isLessonPage('/learn/volume-9/module-1/'), true);
assert.equal(learn.isLessonPage('/engineer-track/module-3.html'), true);
assert.equal(learn.isLessonPage('/engineer-track.html'), false);
assert.equal(learn.isLessonPage('/academy.html'), false);
assert.equal(learn.isLessonPage('/learn.html'), false);

assert.equal(learn.shouldSaveResume('/engineer-track.html', ''), false);
assert.equal(learn.shouldSaveResume('/academy.html', '#tools'), false);
assert.equal(learn.shouldSaveResume('/learn.html', '#design-chapter-3'), false);
assert.equal(learn.shouldSaveResume('/learn/volume-0/module-1/', ''), true);
assert.equal(learn.resumePath('/learn/volume-9/module-1/', '#impedance'), '/learn/volume-9/module-1/#impedance');
assert.equal(learn.resumePath('/learn/volume-9/module-1/', '#access=abc.DEF-123'), '/learn/volume-9/module-1/');
assert.equal(learn.resumePath('/learn/volume-9/module-1/', '#access-help'), '/learn/volume-9/module-1/');
assert.equal(learn.resumePath('/engineer-track/module-3.html', '#seven-diagnostic-tests'), '/engineer-track/module-3.html#seven-diagnostic-tests');

const lesson = learn.applyVisit(
  { steps: {}, visited: {}, last: null },
  '/learn/volume-0/module-1/',
  '',
  'Magnetic circuit basics',
  100
);
assert.equal(lesson.last.path, '/learn/volume-0/module-1/');
const afterTrack = learn.applyVisit(lesson, '/engineer-track.html', '', 'Design Engineer Track', 200);
const afterAcademy = learn.applyVisit(afterTrack, '/academy.html', '', 'Academy', 300);
const afterHub = learn.applyVisit(afterAcademy, '/learn.html', '#design-path', 'Learn', 400);
assert.equal(afterHub.last.path, '/learn/volume-0/module-1/', 'landing pages do not overwrite the saved lesson');
assert.equal(learn.resumeTarget(afterHub).href, '/learn/volume-0/module-1/');

const section = learn.applyVisit(afterHub, '/learn/volume-9/module-1/', '#impedance', 'Losses', 500);
assert.equal(section.last.path, '/learn/volume-9/module-1/#impedance');
const sectionKept = learn.applyVisit(section, '/learn.html', '', 'Learn', 600);
assert.equal(sectionKept.last.path, '/learn/volume-9/module-1/#impedance');
assert.equal(learn.resumeTarget(sectionKept).href, '/learn/volume-9/module-1/#impedance');

const poisoned = {
  steps: { flux: 1 },
  last: { path: '/engineer-track.html', title: 'Design Engineer Track', at: 9 },
  visited: {
    '/engineer-track.html': { title: 'Design Engineer Track', at: 9 },
    '/academy.html': { title: 'Academy', at: 8 },
    '/learn.html': { title: 'Learn', at: 7 },
    '/learn/volume-0/module-1/': { title: 'Flux & core', at: 4 },
  },
};
assert.equal(learn.resumeTarget(poisoned).href, '/learn/volume-0/module-1/');
assert.equal(
  learn.resumeTarget({
    steps: { flux: 1 },
    last: { path: '/academy.html', title: 'Academy', at: 3 },
    visited: { '/academy.html': { title: 'Academy', at: 3 }, '/learn.html': { title: 'Learn', at: 2 } },
  }).href,
  '/learn.html#design-chapter-4',
  'a stored landing page with no real lesson falls back to the next unfinished step'
);
assert.equal(
  learn.resumeTarget({ steps: {}, last: { path: '/learn.html', title: 'Learn' }, visited: {} }).href,
  '/learn.html#design-chapter-3'
);

assert.equal(learn.nextLesson('/learn/volume-0/module-1/', '', {}).label, 'Sizing & windings');
assert.equal(learn.nextLesson('/learn/volume-0/module-1/', '', {}).href, '/learn.html#design-chapter-4');
assert.equal(learn.nextLesson('/learn.html', '#design-chapter-3', {}).id, 'sizing');
assert.equal(learn.nextLesson('/learn.html', '#design-chapter-4', {}).href, '/learn/volume-9/module-1/');
assert.equal(learn.nextLesson('/learn/volume-9/module-1/', '', {}).href, '/learn/volume-8/module-1/');
assert.equal(learn.nextLesson('/learn/volume-8/module-1/', '#hot-spot', {}).href, '/learn/volume-10/module-1/');
assert.equal(learn.stepForLocation('/learn/volume-10/module-1/', '#radial-forces'), 'short-circuit');
assert.equal(learn.nextLesson('/learn/volume-10/module-1/', '#radial-forces', { steps: { flux: 1 }, last: null, visited: {} }), null);
assert.equal(learn.nextLesson('/learn/volume-10/module-1/', '', {}), null);

assert.equal(
  learn.nextLesson('/engineer-track.html', '', poisoned).href,
  '/learn.html#design-chapter-4',
  'beside Resume on the track page, Next lesson is the step after the saved lesson'
);
assert.equal(learn.nextLesson('/learn.html', '', { steps: {}, last: null, visited: {} }).id, 'flux');

const real = { steps: { flux: 1, sizing: 1 }, last: { path: '/learn/volume-9/module-1/', title: 'Losses' } };
assert.equal(learn.resumeTarget(real).href, '/learn/volume-9/module-1/');
assert.equal(learn.tokenFromHash('#access=abc.DEF-123'), 'abc.DEF-123');

console.log('learn-resume-next: all checks passed');
