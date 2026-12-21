#!/usr/bin/env node
/* tests/intel-clock-regression.js — competing-clock protection.
 *
 * Failure mode this guards: a desk rebuild with no new source discoveries
 * paints DATA CURRENT because build_at / last_successful_refresh moved.
 *
 * Simulate: latest_source_date frozen >72h ago, two rebuilds with different
 * build_at. Assert:
 *   - latest_source_date is unchanged across rebuilds
 *   - only build_at changes
 *   - public status never becomes DATA CURRENT from the rebuild alone
 *
 * Run: node tests/intel-clock-regression.js
 */
'use strict';
const { classifyIntelStatus, dayIso, formatDayUTC } = require('../lib/intel-freshness');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else {
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
    failed++;
  }
}

function daysAgoIso(n, from) {
  const t = new Date(from.getTime());
  t.setUTCDate(t.getUTCDate() - n);
  return t.toISOString().slice(0, 10);
}

console.log('=== INTEL CLOCK REGRESSION (no-new-source rebuild) ===');

const NOW = new Date('2026-09-30T16:00:00.000Z');
const SOURCE_FROZEN = daysAgoIso(5, NOW); // >72h, within coverage-lag window if claim allowed
const SOURCE_STALE = daysAgoIso(40, NOW);  // clearly stale
const BUILD_A = '2026-09-30T10:00:00.000Z';
const BUILD_B = '2026-09-30T18:00:00.000Z'; // later rebuild, same sources

// --- Case 1: frozen source >72h. GCC claim flag must not change the label. ---
const a1 = classifyIntelStatus({
  latestSourceIso: SOURCE_FROZEN,
  latestCheckedAt: SOURCE_FROZEN,
  buildAt: BUILD_A,
  dataCurrentClaimAllowed: false,
  now: NOW
});
const b1 = classifyIntelStatus({
  latestSourceIso: SOURCE_FROZEN,
  latestCheckedAt: SOURCE_FROZEN,
  buildAt: BUILD_B,
  dataCurrentClaimAllowed: false,
  now: NOW
});
const a1Allowed = classifyIntelStatus({
  latestSourceIso: SOURCE_FROZEN,
  latestCheckedAt: SOURCE_FROZEN,
  buildAt: BUILD_A,
  dataCurrentClaimAllowed: true,
  now: NOW
});

check('frozen source iso is a calendar day', !!dayIso(SOURCE_FROZEN), SOURCE_FROZEN);
check('rebuild A → B keeps latest_source_iso identical', a1.latest_source_iso === b1.latest_source_iso, a1.latest_source_iso + ' vs ' + b1.latest_source_iso);
check('rebuild A → B changes only build_at', a1.build_at === BUILD_A && b1.build_at === BUILD_B);
check('rebuild does not invent a newer source date', a1.latest_source_iso === SOURCE_FROZEN && b1.latest_source_iso === SOURCE_FROZEN);
check('status is never DATA CURRENT from a 5d source', a1.statusLabel !== 'DATA CURRENT' && b1.statusLabel !== 'DATA CURRENT', a1.statusLabel + '/' + b1.statusLabel);
check('status stable across rebuilds', a1.statusLabel === b1.statusLabel, a1.statusLabel + ' → ' + b1.statusLabel);
check('5d source keeps REFRESH DELAYED', a1.statusLabel === 'REFRESH DELAYED', a1.statusLabel);
check('GCC claim flag does not change the global label', a1.statusLabel === a1Allowed.statusLabel && a1.reason === a1Allowed.reason, a1.statusLabel + ' / ' + a1Allowed.statusLabel);
check('reason is age, not discovery_claim_disallowed', a1.reason === 'source_within_7d' && a1.reason !== 'discovery_claim_disallowed', a1.reason);

// --- Case 2: source >72h even if claim were allowed — still not CURRENT ---
const a2 = classifyIntelStatus({
  latestSourceIso: SOURCE_FROZEN,
  buildAt: BUILD_A,
  dataCurrentClaimAllowed: true,
  now: NOW
});
const b2 = classifyIntelStatus({
  latestSourceIso: SOURCE_FROZEN,
  buildAt: BUILD_B,
  dataCurrentClaimAllowed: true,
  now: NOW
});
check('>72h source is not DATA CURRENT even if claim allowed', a2.statusLabel !== 'DATA CURRENT', a2.statusLabel);
check('>72h rebuild still does not flip to DATA CURRENT', b2.statusLabel !== 'DATA CURRENT', b2.statusLabel);
check('>72h source date unchanged across rebuild', a2.latest_source_iso === b2.latest_source_iso && a2.latest_source_iso === SOURCE_FROZEN);

// --- Case 3: clearly stale source (40d) ---
const a3 = classifyIntelStatus({
  latestSourceIso: SOURCE_STALE,
  buildAt: BUILD_B,
  dataCurrentClaimAllowed: true,
  now: NOW
});
check('40d-old source → DATA STALE (not CURRENT)', a3.statusLabel === 'DATA STALE', a3.statusLabel);

// --- Case 4: fresh source CAN be CURRENT; rebuild next day without new source ages honestly ---
const FRESH = daysAgoIso(1, NOW);
const day0 = classifyIntelStatus({
  latestSourceIso: FRESH,
  buildAt: BUILD_A,
  dataCurrentClaimAllowed: true,
  now: NOW
});
const dayPlus = new Date(NOW.getTime() + 5 * 86400000); // +5 days, same frozen source
const day5 = classifyIntelStatus({
  latestSourceIso: FRESH,
  buildAt: dayPlus.toISOString(),
  dataCurrentClaimAllowed: true,
  now: dayPlus
});
check('1d-old source reads UPDATED with that calendar day', day0.statusLabel === 'UPDATED ' + formatDayUTC(FRESH), day0.statusLabel);
check('1d-old source is not DATA CURRENT', day0.statusLabel !== 'DATA CURRENT', day0.statusLabel);
check('UPDATED date is not blank', /^UPDATED \d{1,2} [A-Za-z]{3} \d{4}$/.test(day0.statusLabel), day0.statusLabel);
check('same source five days later is not CURRENT after rebuild', day5.statusLabel !== 'DATA CURRENT' && !/^UPDATED /.test(day5.statusLabel), day5.statusLabel);
check('source iso still the original fresh day after later rebuild', day5.latest_source_iso === FRESH);

const sameDay = classifyIntelStatus({
  latestSourceIso: daysAgoIso(0, NOW),
  buildAt: BUILD_A,
  dataCurrentClaimAllowed: false,
  now: NOW
});
check('same-day source reads Updated plus that calendar day', sameDay.statusLabel === 'Updated ' + formatDayUTC(daysAgoIso(0, NOW)), sameDay.statusLabel);
check('same-day label is not the words Updated today', sameDay.statusLabel !== 'Updated today');
check('same-day source does not mint DATA CURRENT', sameDay.statusLabel !== 'DATA CURRENT');
check('same-day source still has a calendar day', /^\d{1,2} [A-Za-z]{3} \d{4}$/.test(sameDay.latest_source_date), sameDay.latest_source_date);
check('GCC disallow flag does not force coverage delayed on a fresh source', sameDay.reason !== 'discovery_claim_disallowed', sameDay.reason);

const twoDay = classifyIntelStatus({
  latestSourceIso: daysAgoIso(2, NOW),
  dataCurrentClaimAllowed: false,
  now: NOW
});
check('2d source keeps DATA CURRENT', twoDay.statusLabel === 'DATA CURRENT', twoDay.statusLabel + ' ' + twoDay.reason);

/* Curated Intel items move the latest-sourced header: content/publication
 * day and a later source-publication day count; source_checked_at does not.
 * (Evening items reported 18 Dec 2026 sat behind a 17 Dec header because
 * curated dates were ignored.) */
const { computeIntelStatus } = require('../lib/intel-status');
const curatedStatus = computeIntelStatus({
  now: new Date('2026-12-19T17:00:00.000Z'),
  feed: { honesty: { latest_source_iso: '2026-12-17' }, posts: [] },
  intel: {},
  gcc: { candidates: [] },
  adapters: {},
  curated: [
    { url: 'https://example.com/a', date_iso: '2026-12-15', publication_date: '2026-12-15', source_publication_date: '2026-12-18', source_checked_at: '2026-12-19' },
    { url: 'https://example.com/b', date_iso: '2026-12-17', publication_date: '2026-12-17', source_checked_at: '2026-12-19' }
  ]
});
check('curated source-publication day moves latest sourced item', curatedStatus.latest_source_iso === '2026-12-18', curatedStatus.latest_source_iso);
check('source_checked_at never becomes latest sourced item', curatedStatus.latest_source_iso !== '2026-12-19');
check('source check clock still tracked separately', curatedStatus.latest_source_checked_at === '2026-12-19', curatedStatus.latest_source_checked_at);

if (failed) {
  console.error('\nINTEL CLOCK REGRESSION: FAIL (' + failed + ')');
  process.exit(1);
}
console.log('\nPASS — rebuild without new sources cannot mint DATA CURRENT');
