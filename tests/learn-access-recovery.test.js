'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const learn = require('../tp-learn');
assert.equal(learn.recoveryHref('/learn/design/chapter-4/practice/'),
  '/learn.html?lesson=%2Flearn%2Fdesign%2Fchapter-4%2Fpractice%2F#access-help');
const paidPaths = learn.lessonList().filter(x => x.n >= 2).map(x => x.href);
for (const path of [...paidPaths, '/learn/design/sheet/']) assert.equal(learn.recoveryLesson(path), path);
for (const p of ['https://other.example/','//other.example','/learn/design/chapter-27/','/learn/design/chapter-2/?x=private','/learn/design/chapter-2/#access=example','/pricing.html',null])
  assert.equal(learn.recoveryLesson(p), '');
assert.match(learn.recoveryStatus({ configured: false }, 200), /temporarily unavailable/);
assert.match(learn.recoveryStatus(null, 503), /temporarily unavailable/);
assert.match(learn.recoveryStatus(null, 429), /Too many attempts/);
assert.match(learn.recoveryStatus({ configured: true, valid: false }, 200), /Do not buy again/);
const files = ['pricing.html', 'checkout/index.html', 'course-gate.js'];
for (const path of files) assert.match(fs.readFileSync(path, 'utf8'), /\/learn\.html#access-help/);
const page = fs.readFileSync('learn.html','utf8');
assert.match(page, /A payment receipt is not a personal access link/);
assert.match(page, /Do not send card details or passcodes/);
assert.match(page, /id="tp-access-next"[^>]*hidden/);
console.log('Learn access recovery: exact lesson routes, no external destinations, no repurchase, actionable errors.');
