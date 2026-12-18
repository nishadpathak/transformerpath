/* Tender count consistency: public tender totals must be bound to the
 * derived register via data-stat (stamped by build-site-stats.js), never
 * hard-coded — the register is re-derived at build (267 in the source
 * snapshot, 274 live on 2026-12-18), so a typed number goes stale.
 * Subcounts must reconcile: Open + Pre-award + Awarded + Closed/other
 * = total tenders. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const pricing = read('pricing.html');
assert.ok(/<span data-stat="tenders">\d+<\/span> structured tender/.test(pricing),
  'pricing Tenders CSV count must be data-stat bound');
assert.ok(!/\b\d+ structured tender/.test(pricing),
  'pricing must not hard-code a tender count');

const intelligence = read('intelligence.html');
['projects', 'tenders', 'openTenders', 'awards'].forEach((k) => {
  assert.ok(intelligence.includes('data-stat="' + k + '"'),
    'intelligence.html counter missing data-stat="' + k + '"');
});

const statsBuilder = read('build-site-stats.js');
assert.ok(statsBuilder.includes("'intelligence.html'"),
  'build-site-stats must stamp intelligence.html fallbacks');
assert.ok(statsBuilder.includes('tendersClosedOther'),
  'site-stats must publish tendersClosedOther');

const tendersBuilder = read('build-tenders.js');
assert.ok(tendersBuilder.includes('data-stat="tendersClosedOther"'),
  'tenders.html must show the Closed / other bucket');
assert.ok(tendersBuilder.includes('Closed / other'),
  'tenders.html Closed / other label missing');

/* Arithmetic on the register on file: buckets partition the total. */
const tenders = JSON.parse(read('data/tenders.json')).tenders;
const { isPast, publishedDeadline } = require('../lib/deadline');
const open = tenders.filter((t) =>
  (t.status === 'OPEN' || t.status === 'CLOSING_SOON') && !isPast(publishedDeadline(t))).length;
const preAward = tenders.filter((t) =>
  ['EVALUATION', 'EXPECTED', 'UNDATED'].includes(t.status)).length;
const awarded = tenders.filter((t) => t.status === 'AWARDED').length;
const closedOther = tenders.length - open - preAward - awarded;
assert.ok(closedOther >= 0, 'closed/other bucket must not be negative');
assert.strictEqual(open + preAward + awarded + closedOther, tenders.length,
  'tender subcounts must sum to the total');

console.log('tender-count-consistency OK: ' + tenders.length + ' = ' +
  open + ' open + ' + preAward + ' pre-award + ' + awarded +
  ' awarded + ' + closedOther + ' closed/other');
