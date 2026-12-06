#!/usr/bin/env node
'use strict';

// Run after build-intel-news, build-tenders, build-tender-countries,
// build-tender-products and build-intel-feed-ui.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { classifyOpenDeadline } = require('../lib/deadline');
const { slugify } = require('../lib/tender-sitemap');
const { isOfficialProcurementUrl, sourceLabel, portalZone } = require('../lib/tender-sources');
const read = (file) => fs.readFileSync(file, 'utf8');
const board = read('tenders.html');
const open = board.slice(board.indexOf('id="openView"'), board.indexOf('id="pipelineView"'));
const data = require('../data/tenders.json').tenders;
const posts = require('../data/intel-feed-ui.json').posts;
const news = require('../data/intel-news.json');

const cases = [
  { id: 'CEZB260110000', slug: 'china', date: '2026-12-25T11:00:00+08:00', utc: '2026-12-25T03:00:00.000Z', zone: 'Asia/Shanghai', dubai: '07:00' },
  { id: '5002005875', slug: 'india', date: '2026-12-28T11:00:00+05:30', utc: '2026-12-28T05:30:00.000Z', zone: 'Asia/Kolkata', dubai: '09:30' }
];
cases.forEach((example) => {
  const rows = data.filter((row) => (row.official_reference || row.procurement_id) === example.id);
  assert.equal(rows.length, 1, example.id + ' has one canonical tender');
  const [row] = rows;
  assert.equal(data.filter((item) => item.official_procurement_url === row.official_procurement_url).length, 1);
  assert.equal(row.close_at, example.date);
  assert.equal(new Date(row.close_at).toISOString(), example.utc);
  assert.equal(row.portal_timezone, example.zone);
  assert.equal(portalZone(row.official_procurement_url), example.zone);
  assert.equal(row.transformer_scope, 'CONFIRMED');
  assert.ok(isOfficialProcurementUrl(row.official_procurement_url));
  assert.equal(classifyOpenDeadline(row.close_at, new Date(example.utc).valueOf() - 1000), 'CLOSING_SOON');
  assert.equal(classifyOpenDeadline(row.close_at, example.utc), 'CLOSED');

  const path = '/tenders/' + slugify(row.title) + '/';
  const detail = read(path.slice(1) + 'index.html');
  assert.ok(detail.includes('https://transformerpath.com' + path));
  assert.ok(detail.includes(row.official_procurement_url));
  assert.ok(detail.includes('11:00'));
  assert.ok(detail.includes(example.dubai));
  assert.ok(detail.includes(example.zone));
  assert.ok(read('tenders/country/' + example.slug + '/index.html').includes('href="' + path + '"'));
  assert.ok(read('tenders/product/power-transformer/index.html').includes('href="' + path + '"'));

  const current = new Date();
  if (['OPEN', 'CLOSING_SOON'].includes(row.status) ||
      (current > new Date('2026-12-04') && current < new Date(row.close_at))) {
    const boardMatch = open.split('<div class="t-row"').find((part) => part.includes('data-ref="' + example.id + '"'));
    assert.ok(boardMatch && boardMatch.includes('11:00') && boardMatch.includes(example.dubai) && boardMatch.includes(example.zone));
  }
  const sourcePost = news.filter((item) => item.tender_id === example.id);
  assert.equal(sourcePost.length, 1);
  assert.equal(sourcePost[0].tender_watch, false, 'Do not also derive a tender from the Intel story');
  const matchingPosts = posts.filter((p) => p.url === row.official_procurement_url);
  assert.equal(matchingPosts.length, 1, 'Do not duplicate the Intel story');
  assert.equal(matchingPosts[0].tenderRecordHref, path);
});
const china = data.find((row) => row.official_reference === cases[0].id);
assert.equal(sourceLabel(china.official_procurement_url), 'CHN Energy procurement portal');
[
  'https://www.chnenergybidding.com.cn/bidweb/',
  'https://www.chnenergybidding.com.cn/bidweb/001/001002/3.html',
  china.official_procurement_url.replace('.com.cn/', '.com.cn.example.org/'),
  china.official_procurement_url.replace('https:', 'http:'),
  china.official_procurement_url + '?other=1'
].forEach((url) => assert.equal(isOfficialProcurementUrl(url), false));
console.log('PASS — two source-checked tender records, exact cutoffs, official-only China notice links and deduped Intel handoff');
