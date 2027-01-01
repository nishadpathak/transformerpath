#!/usr/bin/env node
/* Run after build-affiliate-cards.js. */
'use strict';
const fs = require('fs');
const assert = require('assert');
const { PARTNERS, PAGES, card, stamp, START } = require('../build-affiliate-cards.js');

const analytics = fs.readFileSync('analytics.js', 'utf8');
const subIdRule = new RegExp('^(?:guides|knowledge|markets)_[a-z0-9_]{1,80}_(?:qima|pdh_pro|volza|ctc|stallcup)$');
assert(analytics.includes('(?:guides|knowledge|markets)_[a-z0-9_]{1,80}_(?:qima|pdh_pro|volza|ctc|stallcup)'), 'analytics keeps the new sub-ids');
assert(analytics.includes('activities|guides|knowledge|markets'), 'analytics keeps the new placements');

for (const [file, key, placement, subId] of PAGES) {
  const html = fs.readFileSync(file, 'utf8');
  assert(subIdRule.test(subId), 'sub-id shape: ' + subId);
  assert.strictEqual(html.split(START).length - 1, 1, file + ' has one affiliate card');
  assert(html.includes('href="' + PARTNERS[key].url + '"'), file + ' links the partner');
  assert(html.indexOf('Affiliate disclosure:') < html.indexOf('href="' + PARTNERS[key].url + '"'), file + ' discloses before the link');
  assert.strictEqual(stamp(html, card(key, placement, subId), file), html, file + ' stamping twice changes nothing');
}
console.log('affiliate-cards.test.js OK');
