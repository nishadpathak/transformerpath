#!/usr/bin/env node
/* tests/freshness-refresh.test.js — daily freshness automation.
 *
 * Two layers, both date-injectable so neither rots as the calendar moves:
 *   1. Unit rules on synthetic records as of a fixed day.
 *   2. Corpus agreement: applying the refresh to the canonical datasets
 *      as of site-stats.updated (tender deadlines as of the tenders.json
 *      generated_at instant) must be a no-op, and the recomputed counts
 *      must equal the published site-stats counters. If data is committed
 *      without a refresh, this fails instead of the site quietly going
 *      stale. It deliberately does NOT assert against the wall clock:
 *      committed data is expected to age between refreshes, and the daily
 *      build (netlify chain + daily-rebuild) is what rolls it over.
 */
'use strict';
const fs = require('fs');
const freshness = require('../lib/freshness-refresh');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

console.log('=== FRESHNESS REFRESH ===');
const DAY = '2026-12-10';
const NOW = Date.parse('2026-12-10T12:00:00Z');

// ── Events ────────────────────────────────────────────────────────────────
const events = [
  { id: 'past-confirmed', s: '2026-12-01', e: '2026-12-03', start: '2026-12-01', end: '2026-12-03', date_status: 'CONFIRMED', lifecycle_status: 'CONFIRMED_UPCOMING', d: 'show', v: 'Hall' },
  { id: 'past-unconfirmed', s: '2026-12-01', e: '2026-12-03', start: '2026-12-01', end: '2026-12-03', date_status: null, lifecycle_status: 'DATE_TBC', d: 'show', v: 'Hall' },
  { id: 'past-projected', s: '2026-12-01', e: '2026-12-03', start: '2026-12-01', end: '2026-12-03', date_status: 'PROJECTED', lifecycle_status: 'MONITORING', d: 'show', v: 'Hall' },
  { id: 'past-cancelled', s: '2026-12-01', e: '2026-12-03', start: '2026-12-01', end: '2026-12-03', date_status: 'CONFIRMED', lifecycle_status: 'CANCELLED', d: 'show', v: 'Hall' },
  { id: 'ends-today', s: '2026-12-09', e: '2026-12-10', start: '2026-12-09', end: '2026-12-10', date_status: 'CONFIRMED', lifecycle_status: 'CONFIRMED_UPCOMING', d: 'show', v: 'Hall' },
  { id: 'future', s: '2027-01-10', e: '2027-01-12', start: '2027-01-10', end: '2027-01-12', date_status: 'CONFIRMED', lifecycle_status: 'CONFIRMED_UPCOMING', d: 'show', v: 'Hall' },
  { id: 'already-completed', s: '2026-11-01', e: '2026-11-03', start: '2026-11-01', end: '2026-11-03', date_status: null, lifecycle_status: 'COMPLETED', d: 'show', v: 'Hall' },
];
const evReport = freshness.rollPastEvents(events, DAY);
const byId = {};
events.forEach((e) => { byId[e.id] = e; });
check('past confirmed event rolls to COMPLETED', byId['past-confirmed'].lifecycle_status === 'COMPLETED');
check('past unconfirmed event is held, not faked COMPLETED', byId['past-unconfirmed'].lifecycle_status === 'DATE_TBC');
check('past projected event is held, not faked COMPLETED', byId['past-projected'].lifecycle_status === 'MONITORING');
check('cancelled event is never rolled', byId['past-cancelled'].lifecycle_status === 'CANCELLED');
check('event ending today does not roll', byId['ends-today'].lifecycle_status === 'CONFIRMED_UPCOMING');
check('future event does not roll', byId['future'].lifecycle_status === 'CONFIRMED_UPCOMING');
check('already-COMPLETED import record is left alone', byId['already-completed'].lifecycle_status === 'COMPLETED');
check('held past events are reported', evReport.held.length === 3, JSON.stringify(evReport.held.map((h) => h.id)));
check('roll is idempotent', freshness.rollPastEvents(events, DAY).changed.length === 0);

// ── Tenders ───────────────────────────────────────────────────────────────
const tenders = [
  { tender_id: 'expired', status: 'CLOSING_SOON', deadline: '2026-12-07' },
  { tender_id: 'closing', status: 'OPEN', deadline: '2026-12-20' },
  { tender_id: 'open', status: 'CLOSING_SOON', deadline: '2027-02-01' },
  { tender_id: 'undated-open', status: 'OPEN', deadline: '' },
  { tender_id: 'awarded-past', status: 'AWARDED', deadline: '2026-11-01' },
  { tender_id: 'expected-past', status: 'EXPECTED', deadline: '2026-11-01' },
  { tender_id: 'instant-past', status: 'OPEN', close_at: '2026-12-10T10:00:00+01:00', deadline: '2026-12-10' },
];
const tReport = freshness.expireTenders(tenders, NOW);
const tById = {};
tenders.forEach((t) => { tById[t.tender_id] = t; });
check('past-deadline tender expires to CLOSED', tById.expired.status === 'CLOSED' && tById.expired.statusLabel === 'Closed' && tById.expired.statusGroup === 'Closed');
check('deadline within 14 days becomes CLOSING_SOON', tById.closing.status === 'CLOSING_SOON');
check('far deadline returns to OPEN', tById.open.status === 'OPEN');
check('open tender with no published deadline is held', tById['undated-open'].status === 'OPEN' && tReport.held.length === 1);
check('AWARDED stage knowledge is not overwritten by the clock', tById['awarded-past'].status === 'AWARDED');
check('EXPECTED stage knowledge is not overwritten by the clock', tById['expected-past'].status === 'EXPECTED');
check('close instant earlier today expires the tender', tById['instant-past'].status === 'CLOSED');
check('expiry is idempotent', freshness.expireTenders(tenders, NOW).changed.length === 0);

// ── isNew ─────────────────────────────────────────────────────────────────
const items = [
  { title: 'today', isNew: true, publication_date: '2026-12-10' },
  { title: 'six-days', isNew: true, publication_date: '2026-12-04' },
  { title: 'seven-days', isNew: true, publication_date: '2026-12-03' },
  { title: 'months-old', isNew: true, date_iso: '2026-10-14' },
  { title: 'undated', isNew: true },
  { title: 'future', isNew: true, publication_date: '2026-12-12' },
  { title: 'not-new', publication_date: '2026-12-10' },
];
const iReport = freshness.clearStaleIsNew(items, DAY);
check('isNew kept inside 7 days', items[0].isNew === true && items[1].isNew === true);
check('isNew cleared at 7 days and beyond', !items[2].isNew && !items[3].isNew);
check('undated isNew is cleared (newness unverifiable)', !items[4].isNew);
check('future-dated isNew is kept (not stale)', items[5].isNew === true);
check('clear counts are reported', iReport.cleared === 3 && iReport.kept === 3, JSON.stringify(iReport));

// ── Corpus agreement as of the published stamp ────────────────────────────
const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const asOf = stats.updated;
check('site-stats.updated is a calendar day', freshness.isDay(asOf), String(asOf));

const corpusEvents = JSON.parse(fs.readFileSync('data/events.json', 'utf8'));
const corpusEv = freshness.rollPastEvents(corpusEvents, asOf);
check('no event is due a COMPLETED roll as of ' + asOf, corpusEv.changed.length === 0,
  corpusEv.changed.slice(0, 5).map((c) => c.id).join(', '));

const tenderDoc = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8'));
const corpusTenders = tenderDoc.tenders || [];
const tenderNow = Date.parse((tenderDoc.stats && tenderDoc.stats.generated_at) || '');
check('tenders.json carries a generated_at instant', !Number.isNaN(tenderNow));
const corpusT = freshness.expireTenders(corpusTenders, tenderNow);
check('no tender is due reclassification as of its generated_at', corpusT.changed.length === 0,
  corpusT.changed.slice(0, 5).map((c) => c.tender_id + ' ' + c.from + '->' + c.to).join(', '));
check('tenders stats.by_status matches the rows',
  JSON.stringify(tenderDoc.stats.by_status) ===
  JSON.stringify(corpusTenders.reduce((m, t) => { m[t.status] = (m[t.status] || 0) + 1; return m; }, {})));

const intel = JSON.parse(fs.readFileSync('data/intel.json', 'utf8'));
let staleIntel = 0;
Object.keys(intel).forEach((region) => {
  if (intel[region] && Array.isArray(intel[region].items)) {
    staleIntel += freshness.clearStaleIsNew(intel[region].items, asOf).cleared;
  }
});
check('no stale isNew in data/intel.json as of ' + asOf, staleIntel === 0, String(staleIntel));
const intelNews = JSON.parse(fs.readFileSync('data/intel-news.json', 'utf8'));
check('no stale isNew in data/intel-news.json as of ' + asOf,
  freshness.clearStaleIsNew(intelNews, asOf).cleared === 0);

const counts = freshness.recomputeCounts(corpusEvents, corpusTenders, asOf);
Object.keys(counts).forEach((k) => {
  check('site-stats.' + k + ' matches canonical data as of ' + asOf,
    stats[k] === counts[k], stats[k] + ' vs ' + counts[k]);
});

// ── Build wiring ──────────────────────────────────────────────────────────
const toml = fs.readFileSync('netlify.toml', 'utf8');
const refreshAt = toml.indexOf('node scripts/refresh-freshness.js');
check('netlify build runs the freshness refresh', refreshAt >= 0);
check('refresh runs before intel injection, tenders and site-stats',
  refreshAt >= 0 &&
  refreshAt < toml.indexOf('node build-intel-news.js') &&
  refreshAt < toml.indexOf('node build-tenders.js') &&
  refreshAt < toml.indexOf('node build-site-stats.js'));
const builder = fs.readFileSync('build-site-stats.js', 'utf8');
check('site-stats builder cannot resurrect a zero open-tender count',
  /openTenders: TENDERS\.length \? openTenders/.test(builder) &&
  /upcomingEvents: EVENTS\.length \? upcomingEvents/.test(builder));

if (failed) {
  console.error('FRESHNESS REFRESH FAILED (' + failed + ')');
  process.exit(1);
}
console.log('FRESHNESS REFRESH PASS');
