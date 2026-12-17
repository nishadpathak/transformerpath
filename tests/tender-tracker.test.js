#!/usr/bin/env node
/* Tender Scope & Deadline Tracker: schema nulls, dedupe, classification, QA. */
'use strict';
const fs = require('fs');
const T = require('../lib/tender-tracker');
let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

/* Classification: substation-only is inferred, explicit supply is confirmed */
check('substation notice is inferred, not confirmed',
  T.suggestScope('132/13.8 kV main substation, transformer bay included').grade === 'inferred');
check('explicit GSU supply is confirmed',
  T.suggestScope('EPS tenders supply of one 400 MVA, 225/15 kV generator step-up transformer').grade === 'confirmed');
check('no transformer context is unknown',
  T.suggestScope('Road resurfacing contract').grade === 'unknown');
check('GSU type classified', T.classifyType('400 MVA generator step-up transformer') === 'GSU');

/* Schema nulls: unstated stays null, never 0 or guessed */
const bare = T.normalize({ tender_id: 'T-x', title: 'Substation works', country: 'Serbia', transformer_scope: 'INFERRED', source_urls: ['https://example.gov/n'] }, 'tender');
check('unstated MVA/units/value/deadline are null',
  bare.mva_rating === null && bare.unit_count === null && bare.estimated_value === null && bare.bid_deadline_at === null);
check('year-only deadline is not guessed',
  T.normalize({ tender_id: 'T-y', title: 'x', deadline: '2027', source_urls: [] }, 'tender').bid_deadline_at === null);
const gsu = T.normalize({ tender_id: 'T-z', title: 'One 400 MVA, 225/15 kV GSU transformer', quantity: '1', transformer_scope: 'CONFIRMED', publication_date: '2026-12-16', last_verified: '2026-12-16', source_urls: ['https://example.gov/g'] }, 'tender');
check('explicit MVA and units parsed', gsu.mva_rating === 400 && gsu.unit_count === 1);
check('source and checked dates kept separate', gsu.source_date === '2026-12-16' && gsu.source_checked_date === '2026-12-16');

/* Dedupe: award merges into tender, lots sharing a URL do not merge */
const merged = T.dedupe([
  T.normalize({ tender_id: 'T-1', title: 'Grid package', transformer_scope: 'INFERRED', source_urls: ['https://example.gov/a'] }, 'tender'),
  T.normalize({ award_id: 'AW-1', tender_id: 'T-1', title: 'Grid package', awardee: 'EPC Co', contract_value: 'EUR 5', transformer_scope: 'INFERRED', source_urls: ['https://example.gov/a'] }, 'award'),
  T.normalize({ tender_id: 'T-2', title: 'Grid package lot 2', transformer_scope: 'INFERRED', source_urls: ['https://example.gov/a'] }, 'tender')
]);
check('award dedupes into tender, separate lot kept', merged.records.length === 2 && merged.duplicate_groups.length === 1);
check('award enrichment survives merge', merged.records[0].awardee === 'EPC Co' && merged.records[0].record_type === 'award');

/* QA: missing source blocks; scope mismatch queues for human review */
const checked = T.qa([
  T.normalize({ tender_id: 'T-a', title: 'No source substation', transformer_scope: 'INFERRED', source_urls: [] }, 'tender'),
  T.normalize({ tender_id: 'T-b', title: 'Supply of 50 MVA power transformer', transformer_scope: 'UNKNOWN', source_urls: ['https://example.gov/b'] }, 'tender')
], '2026-12-15');
check('missing source is blocking and excluded', checked.summary.errors === 1 && checked.publishable.length === 1);
check('scope mismatch queues review, stored grade kept',
  checked.queue.some(q => q.rule === 'scope_classification_mismatch') && checked.publishable[0].transformer_scope_grade === 'unknown');

/* Real registers: verified counts, no double-counting awards */
const p = T.pipeline(
  JSON.parse(fs.readFileSync('data/tenders.json', 'utf8')),
  JSON.parse(fs.readFileSync('data/awards.json', 'utf8')));
check('ingested at least 267 tenders + 74 awards', p.stages.ingested >= 341, String(p.stages.ingested));
check('dedupe merges award duplicates', p.stages.after_dedupe >= 267 && p.stages.duplicates_merged >= 74);
check('missing-source records blocked', p.stages.publishable === p.stages.after_dedupe - p.qa.summary.errors && p.qa.summary.errors >= 1);
const grades = {};
p.records.forEach(r => { grades[r.transformer_scope_grade] = (grades[r.transformer_scope_grade] || 0) + 1; });
check('confirmed scope count preserved (49)', grades.confirmed === 49, JSON.stringify(grades));
check('no record invents MVA where unstated', p.records.every(r => r.mva_rating === null || r.mva_rating > 0));
check('every publishable record has provenance', p.records.every(r => r.source_urls.length && r.source_checked_date));

/* Filters + CSV provenance */
const confirmed = T.filterRecords(p.records, { scope: 'confirmed' }, '2026-12-17');
check('confirmed filter returns 49', confirmed.length === 49);
const upcoming = T.filterRecords(p.records, { status: 'upcoming_deadline' }, '2026-12-17');
check('upcoming deadlines are dated and sorted', upcoming.length > 0 &&
  upcoming.every(r => r.bid_deadline_at >= '2026-12-17') &&
  upcoming[0].bid_deadline_at <= upcoming[upcoming.length - 1].bid_deadline_at);
const csv = T.toCsv(confirmed.slice(0, 2), p.as_of);
check('CSV carries provenance columns and as-of', csv.split('\n')[0].includes('source_checked_date') && csv.includes(p.as_of));
check('CSV nulls are empty, not 0', !/,0,/.test(T.toCsv([bare], '2026-12-15').split('\n')[1]));

/* Page wiring */
const page = fs.readFileSync('tools/tender-tracker/index.html', 'utf8');
check('page states scope grades and not-stated rule', /confirmed/.test(page) && /inferred/.test(page) && /not stated/.test(page));
check('page documents ingestion/dedupe/classification/QA', /Ingest/.test(page) && /Dedupe/.test(page) && /Classify/.test(page) && /QA/.test(page));
check('page does not claim blanket refund', !/14-day refund policy/.test(page) && /conditional/.test(page));
check('tools index links tracker', fs.readFileSync('tools.html', 'utf8').includes('/tools/tender-tracker/'));
check('sitemap lists tracker', fs.readFileSync('sitemap-core.xml', 'utf8').includes('https://transformerpath.com/tools/tender-tracker/'));
check('dist allowlist ships tracker lib', fs.readFileSync('build-dist.js', 'utf8').includes('lib/tender-tracker.js'));

console.log(failed ? 'tender-tracker FAIL (' + failed + ')' : 'tender-tracker PASS');
process.exit(failed ? 1 : 0);
