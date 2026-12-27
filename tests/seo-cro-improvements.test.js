#!/usr/bin/env node
/* Academy Course schema, calculator FAQ 1:1, alert bars, sample previews,
 * and verified cross-link map. Run: node tests/seo-cro-improvements.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const alertBar = require('../lib/alert-signup-bar');
const map = require('../lib/tp-crosslink-map');
const intelPages = require('../lib/intel-item-pages');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}
function existsHref(href) {
  const clean = href.split('#')[0].split('?')[0].replace(/^\//, '');
  return fs.existsSync(path.join(root, clean)) || fs.existsSync(path.join(root, clean, 'index.html'));
}

const academy = read('academy.html');
const courseMatch = academy.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"Course"[\s\S]*?)<\/script>/);
check(!!courseMatch, 'academy.html has Course JSON-LD');
if (courseMatch) {
  const course = JSON.parse(courseMatch[1]);
  check(course.url === 'https://transformerpath.com/academy.html', 'Course url is academy.html');
  check(course.provider && course.provider.name === 'TransformerPath', 'Course provider is TransformerPath');
  check(/26-chapter/.test(course.description) && /196 countries/.test(course.description), 'Course description matches verified academy facts');
  check(Array.isArray(course.offers) && course.offers.some(o => o.price === '199') && course.offers.some(o => o.price === '599'), 'Course lists $199 and $599 offers');
}
check(academy.indexOf('id="academy-sample"') !== -1 && academy.indexOf('Learning — $199 one-time') > academy.indexOf('id="acOut"'), 'academy sample sits with the upgrade CTA');
check(academy.indexOf('/learn/design/module-1/') !== -1, 'academy sample links the free first lesson');

const learn = read('learn.html');
check(learn.indexOf('id="learn-sample"') !== -1 && learn.indexOf('id="learn-sample"') < learn.indexOf('id="learning-plans"'), 'learn sample sits above the paid plans');
check(learn.indexOf('id="cKva"') < learn.indexOf('id="learning-plans"'), 'learn live calculator sits above the paid plans');
check(learn.indexOf('/learn/design/module-1/') !== -1, 'learn sample links the free first lesson');

function faqPair(file, q) {
  const html = read(file);
  const block = html.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage"[\s\S]*?)<\/script>/);
  check(!!block, file + ' has FAQPage JSON-LD');
  if (!block) return;
  const faq = JSON.parse(block[1]);
  const item = (faq.mainEntity || [])[0] || {};
  check(item.name === q, file + ' FAQ question matches the visible heading');
  check(html.indexOf('<h2>' + q + '</h2>') !== -1, file + ' visible question is on the page');
  check(item.acceptedAnswer && html.indexOf(item.acceptedAnswer.text) !== -1, file + ' FAQ answer matches visible copy 1:1');
}
faqPair('tools/dga/index.html', 'My DGA result is normal — is my transformer healthy?');
faqPair('tools/quote-equalizer/index.html', 'Why do transformer quotes come back impossible to compare?');

['intel.html', 'tenders.html', 'intel-2026-08-21.html'].forEach(function (file) {
  const html = read(file);
  check(html.indexOf('data-tp-alert-bar="1"') !== -1, file + ' has the alert bar');
  check(html.indexOf('name="subscribe"') !== -1 && html.indexOf('data-netlify="true"') !== -1, file + ' uses the existing Netlify subscribe form');
  check(html.indexOf('/intel-feed.xml') !== -1, file + ' links the verified RSS feed');
  check(!/t\.me\/|telegram\.me/i.test(html), file + ' does not invent a Telegram URL');
});
check(alertBar.html({}).indexOf('not yet sending') !== -1, 'alert copy stays honest about the email edition');

map.MANUFACTURERS.forEach(function (row) {
  check(existsHref(row[1]), 'manufacturer slug exists ' + row[1]);
});
map.CHAPTERS.forEach(function (row) {
  check(existsHref(row[1]), 'learn chapter exists ' + row[1]);
});
check(existsHref('/intel.html') && existsHref('/intel-feed.xml') && existsHref('/learn/design/module-1/'), 'core cross-link targets exist');
const hits = map.matchManufacturers('Hitachi Energy India wins a 765 kV order');
check(hits.length === 1 && hits[0].href === '/manufacturers/hitachi-energy-india/', 'longest manufacturer name wins');

const item = intelPages.renderItem({
  title: 'Hitachi Energy wins a power transformer award',
  snippet: 'x '.repeat(50),
  value: '', src: 'Example', publisher: 'Example', url: 'https://example.com/n',
  country: '', region: 'Europe', evidence_grade: 'SUPPORTED', equipment_scope: 'transformer',
  date: '2026-12-16', source_checked_date: '', path: '/intel/2026/12/x/'
}, '');
check(item.indexOf('data-tp-alert-bar="1"') !== -1, 'intel item pages include the alert bar');
check(item.indexOf('/manufacturers/hitachi-energy/') !== -1, 'intel item pages link the matching manufacturer profile');
check(item.indexOf('/learn/design/chapter-18/') !== -1, 'intel item pages link a matching Learn chapter');

if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('seo/cro improvement checks passed');
