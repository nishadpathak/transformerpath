#!/usr/bin/env node
/* Reply columns, request stage, record kinds, and the part path. */
'use strict';
const fs = require('fs');
const assert = require('assert');
const board = require('../lib/rfq-board');

let failed = 0;
function check(name, ok, detail) {
  if (ok) console.log('ok  ' + name);
  else {
    failed++;
    console.error('FAIL  ' + name + (detail ? ' — ' + detail : ''));
  }
}

var cited = {
  slug: 'cited-works',
  max_mva: {
    source_url: 'https://example.com/cited',
    checked_at: '2026-10-16',
    quote: 'production up to 1000 MVA',
    value: 1000,
    shown: '1000 MVA'
  },
  max_kv: {
    source_url: 'https://example.com/cited',
    checked_at: '2026-10-16',
    quote: 'production up to 800 kV',
    value: 800,
    shown: '800 kV'
  }
};
var statedOnly = { slug: 'stated-works', max_mva: { value: 500, shown: '500 MVA' } };
var replies = [
  { supplier: 'Listed Works', slug: 'listed-works', replied: false, deviations: 'No oil' },
  { supplier: 'Cited Works', slug: 'cited-works', replied: true, listing_tier: 'verified', deviations: 'Oil preservation differs', delivery: 'Ex works, week 40', commercial: 'Firm for 30 days', lead_time: '40 weeks' },
  { supplier: 'Featured Works', slug: 'featured-works', replied: true, listing_tier: 'pro', deviations: 'Vector group Dyn11 only', delivery: 'CIF named port', commercial: 'Prices in EUR', lead_time: '52 weeks' },
  { supplier: 'Silent Works', slug: 'silent-works', replied: true }
];
var columns = board.compareReplies({ rating: '100 MVA', voltage: '132 / 33 kV' }, replies, [cited, statedOnly, { slug: 'featured-works' }]);
check('only suppliers who replied are shown', columns.length === 2 && columns[0].supplier === 'Cited Works' && columns[1].supplier === 'Featured Works');
check('featured stays in reply order', columns[0].badges.indexOf('Featured') === -1 && columns[1].badges.indexOf('Featured') !== -1);
check('verified is a badge on the first reply', columns[0].badges.indexOf('Verified') !== -1 && columns[0].badges.indexOf('Featured') === -1);
check('cited MVA and kV can be checked', columns[0].mva.checked === true && columns[0].kv.checked === true);
check('a profile without a citation is not checked', board.compareReplies({ rating: '10 MVA', voltage: '33 kV' }, [
  { supplier: 'Stated Works', slug: 'stated-works', replied: true, deviations: 'None stated', delivery: 'Ex works', commercial: 'Budgetary' }
], [statedOnly])[0].mva.checked === false);
check('lead time is never checked', columns.every(function (col) { return col.lead_time.checked === false && col.lead_time.text.indexOf('Stated by the supplier') === 0; }));
check('kVA is converted before the MVA check', board.compareReplies({ rating: '1000 kVA' }, [
  { supplier: 'Cited Works', slug: 'cited-works', replied: true, deviations: 'None', delivery: 'Ex works', commercial: 'Firm' }
], [cited])[0].mva.checked === true);
var html = board.replyColumnsHtml(columns);
check('every reply uses the same column class', (html.match(/class="rfq-reply-col"/g) || []).length === 2);
check('buyer mail in a reply is redacted', board.compareReplies({}, [
  { supplier: 'Cited Works', slug: 'cited-works', replied: true, deviations: 'Mail buyer@example.com', delivery: 'Ex works', commercial: 'Firm' }
], [cited])[0].deviations.indexOf('@') === -1);

var buyer = {
  name: 'Amina Rahman',
  email: 'amina@acmetransformers.com',
  phone: '+1-202-555-0100',
  company: 'Acme Transformers',
  category: 'Power Transformer',
  rating: '100 MVA',
  voltage: '132 kV',
  country: 'Saudi Arabia',
  deadline: '2026-12-31',
  details: 'One 100 MVA unit. Contact amina@acmetransformers.com.',
  replies: []
};
var shown = board.publicRequest(buyer, '2026-10-15');
check('a new request is received and hides the buyer', shown.stage === 'received' && JSON.stringify(shown).indexOf('amina@') === -1 && JSON.stringify(shown).indexOf('555') === -1 && shown.company == null && shown.name == null);
check('an offer flag moves the stage to offered', board.stageOf(Object.assign({}, buyer, { offered: true }), '2026-10-15') === 'offered');
check('a real reply moves the stage to reply in', board.stageOf(Object.assign({}, buyer, { replies: replies.slice(1, 2) }), '2026-10-15') === 'reply in');
check('a past quote date closes the request', board.stageOf(buyer, '2027-01-02') === 'closed');
check('qualified match events reuse rfq_submitted', board.qualifiedMatchTrack('offered').event === 'rfq_submitted' && board.qualifiedMatchTrack('reply in').props.outcome === 'answered' && board.qualifiedMatchTrack('closed').props.outcome === 'closed' && board.qualifiedMatchTrack('received') == null);

check('public evidence, catalog evidence, an introduction, and a confirmed offer stay distinct',
  board.classifyItem({ evidence: 'CONFIRMED' }) === 'evidence-public' &&
  board.classifyItem({ evidence: 'COMPANY_REPORTED' }) === 'evidence-catalog' &&
  board.classifyItem({ evidence: 'INFERRED' }) === 'introduction' &&
  board.classifyItem(replies[1]) === 'confirmed-offer' &&
  board.kindLabel('evidence-public').label !== board.kindLabel('introduction').label &&
  board.kindLabel('confirmed-offer').label !== board.kindLabel('evidence-catalog').label);
check('the part path uses the component categories already on the form',
  board.categoriesForPath('part_or_surplus').indexOf('Bushings') !== -1 &&
  board.categoriesForPath('part_or_surplus').indexOf('Power Transformer') === -1 &&
  board.categoriesForPath('equipment').indexOf('Power Transformer') !== -1);

var page = fs.readFileSync('rfq.html', 'utf8');
var directory = fs.readFileSync('directory.html', 'utf8');
var centres = fs.readFileSync('applications/data-centres.html', 'utf8');
var builder = fs.readFileSync('build-applications.js', 'utf8');
check('rfq page has the reply layout, stages, kinds, both starts, and the part path',
  page.indexOf('id="replyCompare"') !== -1 &&
  page.indexOf('id="requestStages"') !== -1 &&
  page.indexOf('id="audience-start"') !== -1 &&
  page.indexOf('value="part_or_surplus"') !== -1 &&
  page.indexOf('data-request-path="component"') !== -1 &&
  page.indexOf('Evidence · public') !== -1 &&
  page.indexOf('Evidence · catalog') !== -1 &&
  page.indexOf('>Introduction<') !== -1 &&
  page.indexOf('Confirmed offer') !== -1);
check('directory page has separate buyer and seller starts',
  directory.indexOf('id="audience-start"') !== -1 &&
  directory.indexOf('data-track="rfq_started"') !== -1 &&
  directory.indexOf('data-track="supplier_claim_started"') !== -1 &&
  directory.indexOf('RFQ routing is coming soon') !== -1);
check('data centres keeps the three labels distinct',
  centres.indexOf('Evidence · public') !== -1 &&
  centres.indexOf('Evidence · catalog') !== -1 &&
  centres.indexOf('data-record-kind="introduction"') !== -1 &&
  centres.indexOf('id="confirmed-offers"') !== -1 &&
  centres.indexOf('EVIDENCED') === -1);
check('the application builder keeps those labels for data centres only',
  builder.indexOf("app.slug === 'data-centres'") !== -1 &&
  builder.indexOf('Evidence · public') !== -1 &&
  builder.indexOf('id="confirmed-offers"') !== -1);

assert.strictEqual(failed, 0);
console.log('\nrfq board: PASS');
