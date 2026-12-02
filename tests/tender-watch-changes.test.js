#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { snapshots } = require('../lib/tender-watch');

const base = {
  title: 'Fictional test fixture',
  country: 'Test country',
  buyer: 'Test buyer',
  official_reference: 'Fixture-1',
  status: 'OPEN',
  statusLabel: 'Open',
  source_verified: true,
  official_procurement_url: 'https://ted.europa.eu/en/notice/-/detail/750000-2026',
  close_at: '2026-12-10T08:00:00+01:00',
  deadline: '2026-12-10',
  last_verified: '2026-12-02'
};
function snap(row) { return snapshots([row], () => 'fixture').get(row); }
const before = snap(base);
assert.ok(before.id);
assert.equal(before.observedDay, '', 'A generated last_verified day alone is not source evidence');
assert.equal(snap({ ...base, title: 'Corrected title' }).id, before.id);
assert.notEqual(snap({ ...base, buyer: 'Second buyer' }).id, before.id);
assert.equal(snap({ ...base, source_verified: false }), undefined);
assert.equal(snap({ ...base, official_procurement_url: 'https://tenderimpulse.com/fixture' }), undefined);
assert.equal(snap({ ...base, official_procurement_url: 'https://misleading@ted.europa.eu/' }), undefined);
assert.equal(snap({ ...base, official_reference: '', official_procurement_url: 'https://ted.europa.eu/en/' }), undefined);
const noReference = { ...base, official_reference: '' };
assert.equal(snap(noReference).id, snap({ ...noReference, official_procurement_url: base.official_procurement_url.replace('/en/', '/fr/') }).id);
assert.equal(snap({ ...base, close_at: '', deadline_raw: '', deadline: '2026-12-10' }).deadline, '');
assert.equal(snap({ ...base, status: 'CLOSED' }).phase, 'Recorded deadline has passed');
assert.equal(snapshots([base, { ...base, title: 'Duplicate' }], () => 'fixture').size, 0, 'Ambiguous same reference must not join records');

const context = { window: {}, URL, document: { readyState: 'loading', addEventListener() {} } };
vm.runInNewContext(fs.readFileSync('tp-watchlist.js', 'utf8'), context);
const changes = context.window.TP_WATCHLIST.tenderChanges;
const diff = (a, b) => JSON.parse(JSON.stringify(changes(a, b)));
assert.deepEqual(diff(before, before), []);
assert.deepEqual(diff(before, null), []);
assert.deepEqual(diff(before, snap({ ...base, status: 'CLOSED', statusLabel: 'Closed' })), []);
assert.deepEqual(diff(before, snap({ ...base, close_at: '2026-12-10T07:00:00Z' })), []);
assert.deepEqual(diff(before, snap({ ...base, close_at: '' })), []);
assert.equal(diff(before, snap({ ...base, close_at: '2026-12-10T08:30:00+01:00' })).length, 1);
assert.match(diff(snap({ ...base, close_at: '', deadline_raw: '2026-12-10' }), before)[0].text, /official time/);
assert.equal(diff({ ...before, observedDay: '2026-12-04' }, { ...before, deadline: '2026-12-11', observedDay: '2026-12-03' }).length, 0);
assert.deepEqual(diff(before, snap({ ...base, status: 'AWARDED', awardee: '' })), []);
assert.deepEqual(diff(before, snap({ ...base, status: 'AWARDED', awardee: 'Fictional awarded firm' })), []);
const named = snap({ ...base, status: 'AWARDED', awardee: 'Fictional awarded firm', award_basis: 'TED award notice 750000-2026 records the award.' });
assert.match(diff(before, named)[0].text, /^Named award now recorded/);
assert.equal(diff(before, named)[0].source, base.official_procurement_url);

const evt = { type: 'corrigendum', date: '2026-12-02', reference: 'AM-01', source_url: 'https://ted.europa.eu/en/notice/-/detail/750001-2026' };
const after = snap({ ...base, status_events: [
  { type: 'submission_deadline', date: evt.date, source_url: evt.source_url },
  { ...evt, source_url: 'https://tenderimpulse.com/fixture' },
  { ...evt, date: '2026-02-30' },
  evt,
  { ...evt, source_url: evt.source_url.replace('/en/', '/fr/') }
] });
assert.equal(after.events.length, 1);
assert.equal(diff(before, after)[0].source, evt.source_url);
assert.equal(diff(after, after).length, 0);

const board = fs.readFileSync('tenders.html', 'utf8');
assert.match(board, /My tender watchlist/);
assert.match(board, /No email or background checking/);
assert.match(board, /data-tender-watch="/);
assert.match(board, /tp-watchlist\.js\?v=9/);
console.log('Tender watch: official identity, source eligibility, changes, stale versions, no false calendar closure and generated board verified.');
