#!/usr/bin/env node
/* tests/learn-pdh-affiliate.test.js — PDH Pro affiliate placement on
 * learn/academy/career (jobs) surfaces + Learn quick wins.
 * Run: node tests/learn-pdh-affiliate.test.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const PDH_COURSE = 'https://www.pdh-pro.com/course/power-transformer-maintenance?fpr=transformerpath-197f5d';
const PDH_CATEGORY = 'https://www.pdh-pro.com/course_category/electrical-engineering?fpr=transformerpath-197f5d';
const PDH_HOME = 'https://pdh-pro.com?fpr=transformerpath-197f5d';
const surfaces = [
  ['learn.html', 'learn'],
  ['academy.html', 'academy'],
  ['jobs.html', 'jobs'],
];
for (const [file, placement] of surfaces) {
  const html = read(file);
  assert(!html.includes(PDH_HOME), file + ' no longer points at the PDH Pro homepage');
  assert(html.includes('href="' + PDH_COURSE + '"'), file + ' links to Power Transformer Maintenance with the affiliate code');
  assert(html.includes('href="' + PDH_CATEGORY + '"'), file + ' links to Electrical Engineering Courses with the affiliate code');
  const linkIdx = html.indexOf('href="' + (file === 'learn.html' ? PDH_COURSE : PDH_CATEGORY) + '"');
  const disclosureIdx = html.indexOf('Affiliate disclosure:');
  assert(disclosureIdx !== -1 && disclosureIdx < linkIdx,
    file + ' shows the affiliate disclosure before the PDH Pro link');
  assert(html.includes('may earn a commission if you buy through it, at no extra cost to you'),
    file + ' disclosure states commission / no extra cost');
  for (const url of [PDH_COURSE, PDH_CATEGORY]) {
    const idx = html.indexOf('href="' + url + '"');
    const anchor = html.slice(html.lastIndexOf('<a ', idx), html.indexOf('>', idx) + 1);
    assert(anchor.includes('rel="sponsored nofollow noopener"'),
      file + ' PDH link carries rel="sponsored nofollow noopener": ' + anchor);
    assert(anchor.includes('target="_blank"'), file + ' PDH link opens in a new tab');
    assert(anchor.includes('data-track="affiliate_click"'),
      file + ' PDH link uses the affiliate_click tracking pattern');
    assert(anchor.includes('data-track-partner="PDH Pro"'), file + ' PDH link tags the partner');
    assert(anchor.includes('data-track-sub_id="' + placement + '_pdh_pro"'),
      file + ' PDH link carries its placement sub-id');
    assert(anchor.includes('data-track-placement="' + placement + '"'),
      file + ' PDH link carries its placement');
  }
  assert(html.includes('TransformerPath does not accredit courses and does not award PDH or PE credit'),
    file + ' states TransformerPath does not accredit / award credit');
  assert(html.includes('acceptance varies by board'),
    file + ' carries the board-acceptance caveat');
}

// analytics allowlist must keep the new sub-ids/placements (travel pattern).
const analytics = read('analytics.js');
assert(analytics.includes('(?:learn|academy|jobs)_pdh_pro'),
  'analytics.js allowlists PDH Pro affiliate sub-ids');
assert(analytics.includes('hotel|flight|insurance|esim|learn|academy|jobs'),
  'analytics.js allowlists PDH Pro affiliate placements');

// Affiliate disclosure page covers the new programme.
const disclosure = read('affiliate-disclosure.html');
assert(disclosure.includes('PDH Pro') && disclosure.includes('does not accredit'),
  'affiliate-disclosure.html covers PDH Pro with the accreditation caveat');

// Learn email capture: existing Netlify subscribe form, segmented, honest copy.
const learn = read('learn.html');
const formIdx = learn.indexOf('id="learnBriefForm"');
assert(formIdx !== -1, 'learn.html has an email capture form');
const form = learn.slice(learn.lastIndexOf('<form', formIdx), learn.indexOf('</form>', formIdx));
assert(form.includes('name="subscribe"') && form.includes('data-netlify="true"') &&
  form.includes('data-netlify-honeypot="bot-field"'),
  'learn capture reuses the existing Netlify subscribe form pattern');
assert(form.includes('name="interest" value="Learn"'),
  'learn capture is segmented by interest=Learn');
assert(form.includes('type="email"') && form.includes('required'),
  'learn capture requires an email address');
assert(learn.includes('No confirmation email is sent for this form'),
  'learn capture does not promise a confirmation email');
assert(!/check your email to confirm/i.test(learn),
  'learn.html makes no false confirmation promise');

// Coming-soon book path sits below the paid curriculum/plans.
assert(learn.indexOf('id="series-path"') > learn.indexOf('id="learning-plans"'),
  'book-matched coming-soon path is demoted below the paid plans');
assert(learn.indexOf('id="series-path"') > learn.indexOf('id="design-curriculum"'),
  'book-matched coming-soon path is below the design curriculum');

// Course schema includes Engineering Team alongside the other plans.
const schemaMatch = learn.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
assert(schemaMatch, 'learn.html has Course schema');
const schema = JSON.parse(schemaMatch[1]);
assert.strictEqual(schema['@type'], 'Course');
const offers = Object.fromEntries(schema.offers.map((o) => [o.name, o]));
assert(offers.Learning && offers.Learning.price === '199', 'schema keeps Learning $199');
assert(offers['Engineering Pro'] && offers['Engineering Pro'].price === '599',
  'schema keeps Engineering Pro $599');
assert(offers['Engineering Team'] && offers['Engineering Team'].price === '1999' &&
  /\/checkout\/\?product=engineering_team$/.test(offers['Engineering Team'].url),
  'schema includes Engineering Team $1,999 with its checkout URL');

// 3D model count: academy lists 11 model cards (+ Grid Lab); no surface
// in this set may still claim 10/ten.
const academy = read('academy.html');
const modelCards = ['power3d.html', 'transformer-lab.html', 'explorer.html',
  'coilassembly.html', 'power500.html', 'coretopology.html', 'oltc.html',
  'bushing.html', 'windings.html', 'autotransformer.html', 'gsu.html'];
for (const card of modelCards) {
  assert(academy.includes('href="' + card + '"'), 'academy lists model card ' + card);
}
assert.strictEqual(modelCards.length, 11, 'academy model card count is 11');
for (const file of ['index.html', 'pricing.html', 'teams.html', 'tools.html',
  'for-manufacturers.html', 'academy.html', 'lib/checkout-gate.js']) {
  assert(!/\b(?:10|ten) (?:interactive|explodable) 3D/i.test(read(file)),
    file + ' no longer claims 10 interactive 3D models');
}

console.log('learn-pdh-affiliate.test.js OK');
