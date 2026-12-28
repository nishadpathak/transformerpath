#!/usr/bin/env node
/* check-event-freshness.js — TransformerPath events freshness gate.
 *
 * PURPOSE
 *   Catches the two ways an events surface silently goes stale:
 *     1. PAST_AS_UPCOMING — a record still classified CONFIRMED_UPCOMING
 *        (or UPCOMING) whose recorded end date is already past, or a built
 *        edition page for such a record. A past event presented as
 *        upcoming is the exact failure answer engines quote back.
 *     2. NEXT_EDITION_NOTE — a series whose latest edition ended more
 *        than 30 days ago, which has no future edition recorded, and
 *        whose built series hub page does not carry the
 *        "Next edition: dates not yet announced" note. Without the note
 *        the hub reads as if the last edition were current.
 *
 *   Rules use only recorded fields and built files. Nothing is inferred
 *   from names or years. A GATE (exit 1 on a hard failure), narrow and
 *   conservative like check-event-integrity.js.
 *
 *   First run (2026-12-26, against the 2026-12-26 build): see the events
 *   AEO/GEO/SEO pack REPORT.md — recorded there, not duplicated here, so
 *   this header cannot drift from the measured result.
 *
 * Run: node check-event-freshness.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadEvents } = require('./lib/events-reader');
const { dubaiToday } = require('./lib/event-display');

const ROOT = __dirname;
const NOTE = 'Next edition: dates not yet announced';
const NOTE_GRACE_DAYS = 30;

function iso(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}

function main() {
  const today = dubaiToday();
  const events = loadEvents();
  const hard = [];
  const notes = [];

  /* Rule 1 — past date still classified or rendered as upcoming. */
  let rule1Checked = 0;
  events.forEach(function (ev) {
    const end = ev.end || ev.e;
    const lc = String(ev.lifecycle_status || ev.lifecycle || '').toUpperCase();
    if (!iso(end) || end >= today) return;
    if (lc !== 'CONFIRMED_UPCOMING' && lc !== 'UPCOMING') return;
    rule1Checked++;
    hard.push('PAST_AS_UPCOMING record ' + ev.id + ': lifecycle ' + lc + ' but end ' + end + ' < today ' + today);
    const page = path.join(ROOT, 'events', String(ev.id), 'index.html');
    if (fs.existsSync(page)) {
      hard.push('PAST_AS_UPCOMING page events/' + ev.id + '/index.html exists for an ended edition still classified ' + lc);
    }
  });

  /* Rule 2 — ended series, no future edition, hub missing the note. */
  const bySeries = {};
  events.forEach(function (ev) {
    const slug = ev.series_slug || ev.series;
    if (!slug) return;
    (bySeries[slug] = bySeries[slug] || []).push(ev);
  });
  let rule2Checked = 0, rule2Covered = 0, rule2NoPage = 0;
  Object.keys(bySeries).forEach(function (slug) {
    const list = bySeries[slug];
    const hasFuture = list.some(function (ev) { return iso(ev.end || ev.e) && (ev.end || ev.e) >= today; });
    if (hasFuture) return;
    const ends = list.map(function (ev) { return ev.end || ev.e; }).filter(iso).sort();
    if (!ends.length) return;
    const lastEnd = ends[ends.length - 1];
    if (daysBetween(lastEnd, today) <= NOTE_GRACE_DAYS) return;
    rule2Checked++;
    const page = path.join(ROOT, 'events', slug, 'index.html');
    if (!fs.existsSync(page)) { rule2NoPage++; return; }
    const html = fs.readFileSync(page, 'utf8');
    if (html.indexOf(NOTE) !== -1) rule2Covered++;
    else hard.push('NEXT_EDITION_NOTE events/' + slug + '/: latest edition ended ' + lastEnd +
      ' (' + daysBetween(lastEnd, today) + 'd ago), no future edition recorded, hub lacks "' + NOTE + '"');
  });
  if (rule2NoPage) notes.push(rule2NoPage + ' ended series have no built hub page (not checked for the note)');

  console.log('check-event-freshness: today ' + today + ' (Dubai); records ' + events.length +
    '; rule1 candidates ' + rule1Checked + '; rule2 series past grace ' + rule2Checked +
    ' (' + rule2Covered + ' carry the note)');
  notes.forEach(function (n) { console.log('  note: ' + n); });
  if (hard.length) {
    console.error('EVENT FRESHNESS FAILED — ' + hard.length + ' failure(s):');
    hard.forEach(function (h) { console.error('  ✗ ' + h); });
    process.exitCode = 1;
  } else {
    console.log('check-event-freshness: OK');
  }
}

main();
