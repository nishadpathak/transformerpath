'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const read = p => fs.readFileSync(p, 'utf8');
const books = read('books.html');
for (let n = 0; n <= 22; n++) {
  const sample = '/learn/volume-' + n + '/module-1/';
  const volume = read('books/volume-' + n + '/index.html');
  const matching = read(sample.slice(1) + 'index.html');
  assert.ok(books.includes('href="' + sample + '">Free module</a>'), n);
  assert.ok(volume.includes('href="' + sample + '">Read the free course module'), n);
  assert.ok(matching.includes('/books/volume-' + n + '/'), n);
}
const faq = read('faq.html');
const faqBook = JSON.parse(faq.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
  .mainEntity.find(x => x.name === 'Do I get the books?').acceptedAnswer.text;
assert.match(faqBook, /Online sales .* are not open/);
assert.ok(faq.includes(faqBook));
const events = read('events.html');
assert.match(events, /href="#event-webinars"[^>]*>Jump to webinars/);
assert.match(events, /id="event-webinars"/);
assert.match(read('build_ssr.js'), /kind === 'webinar' \? ' id="event-webinars"/);
const testMonth = events.match(/if \(monthF !== "all"\) list = list\.filter\(([^\n]+)\);/)[1];
for (const TZ of ['America/Los_Angeles','Asia/Dubai','UTC']) {
  const out = cp.execFileSync(process.execPath, ['-e',
    'const monthF = 1; const selected = [{s:"2027-02-01"},{s:"2027-01-31"}].filter(' + testMonth + '); process.stdout.write(JSON.stringify(selected))'
  ], { env: {...process.env, TZ}, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(out), [{s:'2027-02-01'}]);
}
for (const p of ['manufacturers.html','lib/seo-catalog.js']) assert.doesNotMatch(read(p), /across 89 countries/);
console.log('23 paired book routes and return links, matched FAQ status, webinar jump, and three time-zone boundaries passed.');
