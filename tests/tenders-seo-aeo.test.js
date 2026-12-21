'use strict';
/* Tenders SEO/AEO: hub Q&A visible + FAQPage mirror match, stamp is
 * idempotent and hub-only, detail generator carries record-derived
 * Q&A, and no volatile tender counts are hard-coded in the answers. */
const fs = require('fs');
const assert = require('assert');
const tendersAeo = require('../lib/tenders-aeo');

/* Build regenerates source tenders.html (wiping the stamped block);
 * dist/ is re-stamped by build-seo-pass, so prefer it when present. */
const hub = fs.readFileSync(fs.existsSync('dist/tenders.html') ? 'dist/tenders.html' : 'tenders.html', 'utf8');
assert(hub.includes('data-tenders-aeo'), 'hub AEO block present');
assert.strictEqual((hub.match(/tenders-aeo:start/g) || []).length, 1, 'single AEO block');

const m = hub.match(/<!-- tenders-aeo-schema:start -->\s*<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(m, 'hub FAQ schema present');
const faq = JSON.parse(m[1]);
assert.strictEqual(faq['@type'], 'FAQPage');
assert.strictEqual(faq.mainEntity.length, tendersAeo.QA.length, 'schema mirrors Q&A count');
tendersAeo.QA.forEach(([q, a], i) => {
  assert.strictEqual(faq.mainEntity[i].name, q, 'schema question ' + i);
  assert.strictEqual(faq.mainEntity[i].acceptedAnswer.text, a, 'schema answer ' + i);
  assert(hub.includes('<h3>' + q + '</h3>'), 'visible question: ' + q);
});
assert(!/\b(267|274)\b/.test(JSON.stringify(tendersAeo.QA)), 'no hard-coded tender counts in answers');
assert(tendersAeo.QA.some(([, a]) => a.includes('not a transformer factory or buyer')), 'not-a-buyer boundary kept');

const once = tendersAeo.stamp(hub, 'tenders.html');
assert.strictEqual(tendersAeo.stamp(once, 'tenders.html'), once, 'stamp idempotent');
assert.strictEqual(tendersAeo.stamp(hub, 'awards.html'), hub, 'stamp hub-only');

const gen = fs.readFileSync('build-tenders.js', 'utf8');
assert(gen.includes('Questions and answers'), 'detail Q&A heading in generator');
assert(gen.includes('Is this tender open?'), 'detail status Q&A');
assert(gen.includes('does not host bid documents or accept bids'), 'detail boundary');
assert(gen.includes('To confirm on the official source'), 'unstated deadline labelled');

const pass = fs.readFileSync('build-seo-pass.js', 'utf8');
assert(pass.indexOf('tendersAeo.stamp') > -1 &&
  pass.indexOf('tendersAeo.stamp') < pass.indexOf('citableCore.stamp'),
  'seo pass stamps tenders AEO before citable-core');

console.log('tenders-seo-aeo: all checks passed');
