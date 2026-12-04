#!/usr/bin/env node
/* Titles keep grammar words, balanced brackets, and a single product word.
 * The SEO pass may run long official names. It does not bolt on guide suffixes.
 */
'use strict';
const fs = require('fs');
const html = require('../lib/seo-html');
const { titleKeepingCountry, presentTitle } = require('../lib/seo-fit');
const eventSeo = require('../lib/event-seo');
const { displayCountry, countryInPhrase } = require('../lib/country-display');
const { parseDeadline } = require('../lib/deadline');
const slots = require('../lib/production-slots');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

function defects(title) {
  const problems = [];
  if (title.split('(').length !== title.split(')').length) problems.push('unbalanced');
  if (/\b(transformers|transformer|manufacturers|editions|guide)\s+\1\b/i.test(title)) problems.push('doubled');
  if (/— (?:site )?guide\b|— transformer industry\b/.test(title)) problems.push('suffix');
  return problems;
}

const core = titleKeepingCountry('CORE Transformers', 'USA');
check('country form is USA', displayCountry('United States') === 'USA' && countryInPhrase('UAE') === 'the UAE');
check('company transformers is not doubled', core.indexOf('transformers transformers') < 0 && /CORE Transformers/.test(core), core);
check('core title has no defect', defects(core).length === 0, defects(core).join(','));

const hub = eventSeo.eventHubTitle('The Future of Robotics in Energy');
check('event series title uses the official name', hub.indexOf('The Future of Robotics in Energy') === 0 && hub.indexOf('editions') < 0, hub);
check('event series title has no defect', defects(hub).length === 0, hub + ' ' + defects(hub).join(','));

const longName = 'ACDC China (24th IET AC & DC Power Transmission Conference)';
const acdc = eventSeo.eventHubTitle(longName);
check('official parenthetical stays balanced', acdc.indexOf('ACDC China') === 0 && acdc.length <= 65 && defects(acdc).length === 0, acdc);

check('placeholder TED deadline is not a date', parseDeadline('2037-12-31') === '' && parseDeadline('Offer deadline 2037-12-31T23:59:00+01:00') === '');
check('a real deadline still parses', parseDeadline('2026-12-14') === '2026-12-14');
check('production slots ship with no invented dates', Object.keys(slots.load()).length === 0 && slots.profileHtml('anyone', {}) === '');
check('a stated slot renders the company wording', slots.profileHtml('maker', { maker: { date: '2026-12-01' } }).indexOf('stated by the company') > 0);

const samples = [
  'What is a shunt reactor and why is it used?',
  'Distribution transformers in Austria | TransformerPath',
  'Wagga Wagga substation | TransformerPath'
];
samples.forEach(function (title) {
  check('sample stays clean: ' + title, defects(title).length === 0, defects(title).join(','));
});
check('a doubled template word is caught', defects('CORE Transformers transformers in the USA').indexOf('doubled') >= 0);
check('an unmatched bracket is caught', defects('Blackhillock storage at 400 kV substation)').indexOf('unbalanced') >= 0);

const kingsine = fs.readFileSync('laboratories/kingsine-electric-automation-co-ltd/index.html', 'utf8');
const watts = fs.readFileSync('rental-emergency/watts-rental/index.html', 'utf8');
const kingsineName = html.h1(kingsine);
const wattsName = html.h1(watts);
check('a laboratory heading drops event badges',
  kingsineName === 'Kingsine Electric Automation Co., Ltd.' &&
  presentTitle(kingsineName) === 'Kingsine Electric Automation Co., Ltd. | TransformerPath',
  kingsineName);
check('a rental heading drops the sourced label',
  wattsName.indexOf('Sourced') < 0 && wattsName.indexOf('WATTS Rental') === 0,
  wattsName);

if (failed) {
  console.error('TITLE QUALITY FAILED (' + failed + ')');
  process.exit(1);
}
console.log('TITLE QUALITY OK');
