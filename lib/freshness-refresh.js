#!/usr/bin/env node
/* lib/freshness-refresh.js — date-driven lifecycle rolls, pure and injectable.
 *
 * The audit found systemic staleness because nothing recomputed date-driven
 * state between curated edits: past events still labelled upcoming, tender
 * "open" counts including deadlines already passed, intel isNew flags months
 * old, and site-stats counters copied forward. scripts/refresh-freshness.js
 * applies these functions to the canonical datasets; tests inject a fixed
 * date so the rules are verified without depending on the wall clock.
 *
 * Honesty rules (never fake a state the data does not support):
 *   - An event rolls to COMPLETED only when lib/event-status resolves it
 *     COMPLETED (confirmed end date before today). A past event whose dates
 *     were never confirmed stays MONITORING/DATE_TBC and is reported as held,
 *     not promoted to a completed occurrence.
 *   - CANCELLED/POSTPONED/REJECTED records are never rolled.
 *   - A tender expires only from OPEN/CLOSING_SOON and only via its published
 *     deadline (lib/deadline). Stage knowledge (AWARDED, EVALUATION,
 *     EXPECTED, FRAMEWORK, ...) is never overwritten by the clock, and an
 *     open row with no published deadline is held, not guessed closed.
 *   - isNew means "published within the last week" — the same <7-day rule
 *     build-tenders.js uses for its NEW badge. Older, undated, or
 *     unparseable-date items lose the flag; future-dated items keep it
 *     (they are not stale, whatever else is wrong with them).
 */
'use strict';

const { resolveStatus, isUpcoming } = require('./event-status');
const { publishedDeadline, classifyOpenDeadline } = require('./deadline');

const NEW_MAX_AGE_DAYS = 7;

const TENDER_STATUS_LABEL = {
  OPEN: 'Open', CLOSING_SOON: 'Closing soon', CLOSED: 'Closed',
};
const TENDER_STATUS_GROUP = {
  OPEN: 'Open', CLOSING_SOON: 'Open', CLOSED: 'Closed',
};
const NEVER_ROLL = new Set(['CANCELLED', 'POSTPONED', 'REJECTED_NO_EVIDENCE', 'RESEARCH_REQUIRED']);

function isDay(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === s;
}
function dayDiff(fromDay, toDay) {
  return Math.round((Date.parse(toDay + 'T00:00:00Z') - Date.parse(fromDay + 'T00:00:00Z')) / 86400000);
}

/* Roll past events to COMPLETED in place. Returns { changed, held } where
 * held lists past events that are not COMPLETED and must not be faked into
 * it (unconfirmed/projected dates, cancellations, ...). */
function rollPastEvents(events, today) {
  const changed = [];
  const held = [];
  (events || []).forEach((ev) => {
    if (!ev || typeof ev !== 'object') return;
    const end = String(ev.e || ev.end || '');
    if (!isDay(end) || end >= today) return;
    if (ev.lifecycle_status === 'COMPLETED') return;
    const resolved = resolveStatus(ev, { today }).key;
    if (resolved === 'COMPLETED' && !NEVER_ROLL.has(ev.lifecycle_status)) {
      changed.push({ id: ev.id || ev.n || ev.name || '', from: ev.lifecycle_status || null, to: 'COMPLETED', end });
      ev.lifecycle_status = 'COMPLETED';
    } else {
      held.push({ id: ev.id || ev.n || ev.name || '', lifecycle: ev.lifecycle_status || null, resolved, end, date_status: ev.date_status || null });
    }
  });
  return { changed, held };
}

/* Reclassify OPEN/CLOSING_SOON tenders against their published deadline at
 * nowMs. Returns { changed, held } — held rows are open with no published
 * deadline, so the clock alone cannot expire them. */
function expireTenders(tenders, nowMs) {
  const changed = [];
  const held = [];
  (tenders || []).forEach((t) => {
    if (!t || (t.status !== 'OPEN' && t.status !== 'CLOSING_SOON')) return;
    const deadline = publishedDeadline(t);
    if (!deadline) {
      held.push({ tender_id: t.tender_id || '', status: t.status, reason: 'no published deadline' });
      return;
    }
    const next = classifyOpenDeadline(deadline, nowMs);
    if (next !== t.status) {
      changed.push({ tender_id: t.tender_id || '', from: t.status, to: next, deadline });
      t.status = next;
      t.statusLabel = TENDER_STATUS_LABEL[next];
      t.statusGroup = TENDER_STATUS_GROUP[next];
    }
  });
  return { changed, held };
}

function itemDay(it) {
  const raw = it && (it.publication_date || it.date_iso || it.event_date);
  const day = String(raw || '').slice(0, 10);
  return isDay(day) ? day : null;
}

/* Clear stale isNew flags in place. Returns { cleared, kept } counts. */
function clearStaleIsNew(items, today) {
  let cleared = 0;
  let kept = 0;
  (items || []).forEach((it) => {
    if (!it || !it.isNew) return;
    const day = itemDay(it);
    if (day && dayDiff(day, today) < NEW_MAX_AGE_DAYS) { kept++; return; }
    delete it.isNew;
    cleared++;
  });
  return { cleared, kept };
}

/* The date-sensitive site-stats counters, recomputed from canonical data.
 * Definitions match build-site-stats.js exactly; that builder remains the
 * full recompute (manufacturers, awards, ...) and runs after this refresh
 * in the Netlify build chain. */
function recomputeCounts(events, tenders, today) {
  const countStatus = (statuses) => tenders.filter((t) => statuses.indexOf(t.status) >= 0).length;
  return {
    events: events.length,
    upcomingEvents: events.filter((ev) => isUpcoming(ev, today)).length,
    tenders: tenders.length,
    openTenders: countStatus(['OPEN', 'CLOSING_SOON']),
    preAward: countStatus(['EXPECTED', 'OPEN', 'CLOSING_SOON', 'EVALUATION']),
    tendersPreAward: countStatus(['EVALUATION', 'EXPECTED', 'UNDATED']),
    tendersAwarded: countStatus(['AWARDED']),
    tendersCountries: new Set(tenders.map((t) => t.country).filter(Boolean)).size,
  };
}

module.exports = {
  NEW_MAX_AGE_DAYS,
  isDay,
  dayDiff,
  rollPastEvents,
  expireTenders,
  clearStaleIsNew,
  recomputeCounts,
};
