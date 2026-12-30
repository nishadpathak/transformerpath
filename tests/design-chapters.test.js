#!/usr/bin/env node
/* 27-chapter design course: pages, paid gate, next/previous, resume.
 * The five-step design path stays a separate route. */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const learn = require('../tp-learn');
const math = require('../learn/design/course-math');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

assert.equal(math.closes(), true);
assert.equal(learn.DESIGN_CHAPTERS.length, 27);
assert.equal(learn.DESIGN_CHAPTERS[0].href, '/learn/design/module-1/');
assert.equal(learn.DESIGN_CHAPTERS[25].href, '/learn/design/chapter-26/');
assert.equal(learn.DESIGN_CHAPTERS[26].href, '/learn/design/chapter-27/');
assert.equal(learn.PAID_CURRICULUM_LEAD.includes('topic summaries'), false);
assert.equal(learn.DESIGN_PATH.map((s) => s.id).join(','), 'flux,sizing,losses,cooling,short-circuit');

const lessonList = learn.lessonList();
assert.equal(lessonList.length, 105);
for (let i = 0; i < lessonList.length - 1; i++) {
  const next = learn.nextLesson(lessonList[i].href, '', { steps: {}, visited: {}, last: null });
  assert.equal(next.href, lessonList[i + 1].href, 'next after ' + lessonList[i].href);
  assert.equal(learn.previousLesson(lessonList[i + 1].href).href, lessonList[i].href);
}
assert.equal(learn.nextLesson('/learn/design/chapter-26/review/', '', {}).href, '/learn/design/chapter-27/');
assert.equal(learn.nextLesson('/learn/design/chapter-27/review/', '', {}), null);
assert.equal(learn.previousLesson('/learn/design/module-1/'), null);
assert.equal(learn.previousLesson('/learn/design/chapter-2/').href, '/learn/design/module-1/');
assert.equal(learn.nextLesson('/learn/design/chapter-2/', '', {}).href, '/learn/design/chapter-2/decisions/');
assert.equal(learn.previousLesson('/learn/design/chapter-26/').href, '/learn/design/chapter-25/review/');
assert.equal(learn.chapterNeedsGate('/learn/design/module-1/'), false);
assert.equal(learn.chapterNeedsGate('/learn/design/chapter-2/'), true);
assert.equal(learn.chapterNeedsGate('/learn/design/chapter-2/decisions/'), true);
assert.equal(learn.shouldRecordVisit('/learn/design/chapter-2/decisions/', false), false);
assert.equal(learn.shouldRecordVisit('/learn/design/chapter-26/review/', true), true);
assert.equal(learn.shouldRecordVisit('/learn/design/chapter-2/', false), false);
assert.equal(learn.shouldRecordVisit('/learn/design/chapter-26/', false), false);
assert.equal(learn.shouldRecordVisit('/learn/design/chapter-2/', true), true);
assert.equal(learn.shouldRecordVisit('/learn/design/module-1/', false), true);
const opened = learn.applyVisit({ steps: {}, visited: {}, last: null }, '/learn/design/chapter-3/', '', 'Core', 5);
assert.equal(learn.chapterOpened(opened, 3), true);
assert.equal(learn.chapterOpened(opened, 4), false);
assert.equal(learn.chapterNeedsGate('/learn/design/chapter-26/'), true);
assert.equal(learn.chapterNeedsGate('/learn/design/chapter-27/'), true);
assert.equal(learn.chapterNeedsGate('/learn/design/chapter-27/review/'), true);
assert.equal(learn.chapterNeedsGate('/learn/volume-10/module-1/'), false);

assert.equal(learn.nextLesson('/learn/volume-10/module-1/', '', {}), null, 'design path still ends on its last page');
const finished = {
  steps: { flux: 1, sizing: 1, losses: 1, cooling: 1, 'short-circuit': 1 },
  last: { path: '/learn/volume-10/module-1/', title: 'Short-circuit strength' },
  visited: { '/learn/volume-10/module-1/': { title: 'Short-circuit strength', path: '/learn/volume-10/module-1/', at: 1 } },
};
assert.equal(learn.nextLesson('/learn.html', '', finished).href, '/learn/design/module-1/');
const afterChapter1 = learn.applyVisit(finished, '/learn/design/module-1/', '', 'Fundamentals', 2);
assert.equal(learn.resumeTarget(afterChapter1).href, '/learn/design/module-1/');
assert.equal(learn.nextLesson('/learn.html', '', afterChapter1).href, '/learn/design/chapter-2/');
const onChapter7 = learn.applyVisit(afterChapter1, '/learn/design/chapter-7/', '', 'Tank', 3);
assert.equal(learn.resumeTarget(onChapter7).href, '/learn/design/chapter-7/');
assert.equal(learn.nextLesson('/learn/design/chapter-7/', '', onChapter7).href, '/learn/design/chapter-7/decisions/');

assert.equal(learn.tokenFromHash('#access=abc.DEF-123'), 'abc.DEF-123');
assert.equal(learn.isPaidRecord({ expiry: Date.now() + 1000 }), true);
assert.equal(learn.isPaidRecord({ expiry: Date.now() - 1000 }), false);

const hub = read('learn.html');
assert.match(hub, /id="design-curriculum-lead"/);
assert.match(hub, /topic summaries/);
assert.match(hub, /data-chapter-lock="2"/);
for (let n = 2; n <= 27; n++) {
  assert.equal((hub.match(new RegExp('data-chapter-lock="' + n + '"', 'g')) || []).length, 1, 'one unlock link for chapter ' + n);
}
assert.match(hub, /data-chapter-lesson="26" hidden/);
assert.match(hub, /data-chapter-lesson="27" hidden/);
assert.match(hub, /href="\/checkout\/\?product=learning"/);
assert.doesNotMatch(learn.PAID_CURRICULUM_LEAD, /topic summaries/);

const banned = /certified|Elin|webinar|masterclass|clause\s+\d|CIGRE\s+TB/i;
for (let n = 2; n <= 26; n++) {
  const rel = 'learn/design/chapter-' + n + '/index.html';
  const html = read(rel);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'one h1 in chapter ' + n);
  assert.match(html, new RegExp('data-design-chapter="' + n + '"'));
  assert.match(html, /<h2>What you will learn<\/h2>/);
  assert.match(html, /<h2>Worked example:/);
  assert.equal((html.match(/<summary>Show answer to question [123]<\/summary>/g) || []).length, 3);
  assert.match(html, /<html lang="en" data-theme="dark" data-chapter-locked="1">/);
  assert.match(html, /body > \*:not\(#tp-chapter-gate\)/);
  assert.match(html, /removeAttribute\("data-chapter-locked"\)/);
  assert.match(html, /id="tp-chapter-gate"/);
  assert.match(html, /data-chapter-locked/);
  assert.match(html, /tp-course-access/);
  assert.match(html, /tp_ent=/);
  assert.match(html, /href="\/checkout\/\?product=learning"/);
  assert.match(html, /src="\/tp-learn\.js"/);
  assert.doesNotMatch(html, /data-free-module/);
  assert.doesNotMatch(main, banned, rel);
  assert.doesNotMatch(main, /\bverified\b/i, rel);
  assert.match(html, new RegExp('href="/learn/design/chapter-' + n + '/decisions/"'));
  if (n === 2) assert.match(html, /href="\/learn\/design\/module-1\/"/);
  if (n === 26) assert.match(html, /data-tp-next-lesson="ch-26-decisions"/);
}
assert.match(read('learn/design/chapter-3/index.html'), /calculator\.html/);
assert.match(read('learn/design/chapter-10/index.html'), /7\.39%/);
assert.match(read('learn/design/chapter-10/index.html'), /5\.274%/);
assert.match(read('learn/design/chapter-21/index.html'), /bushing\.html/);
assert.match(read('learn/design/chapter-21/index.html'), /thinner than the drawing has higher capacitance/);
assert.doesNotMatch(read('learn/design/chapter-21/index.html'), /thinner, or shorter/);
assert.match(read('learn/design/chapter-22/index.html'), /oltc\.html/);
assert.match(read('learn/design/chapter-25/index.html'), /power500\.html/);
assert.match(read('learn/design/chapter-26/index.html'), /does not contain/);
assert.match(read('learn/design/module-1/index.html'), /href="\/learn\/design\/chapter-2\/"/);

console.log('design-chapters: 27-chapter order, gate, arithmetic markers and resume checks passed');
