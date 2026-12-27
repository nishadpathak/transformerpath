#!/usr/bin/env node
/* apply-events-data.js — merge the 2026-12-26 flagship data fill into
 * data/events.json.
 *
 * Input: data/events-fill-2026-12-26.json (committed alongside this script's
 * pack; it is the provenance record — every filled field carries its
 * official source_url and the fill's checked_at).
 *
 * Merge rules (fill-only, never overwrite):
 *   - organiser: filled only when the record's organiser is empty; also
 *     sets organiser_source_url + organiser_checked_at (fields that already
 *     exist on one record in the data, so no new schema is invented).
 *   - venue / city / country: filled only when empty or a TBC placeholder.
 *   - description: replaced only for entries flagged description_replace
 *     (the four name-only stubs); otherwise filled only when empty.
 *   - registration: set only when the record has none; the URL gains
 *     ?utm_source=transformerpath, matching the existing records.
 *   - deadlines: appended, de-duplicated on (kind, date).
 *   - stats cells: filled only when the cell is empty; the cell keeps the
 *     fill's as_of_edition + source_url, so a figure describing an earlier
 *     edition is labelled as that edition on the page.
 *   - key_exhibitors: set only when the record's list is empty.
 * Anything already present is left untouched and logged as a skip.
 *
 * Run from the repo root: node scripts/apply-events-data-2026-12-26.js
 * Afterwards run the normal chain (build-event-canonicalization.js
 * regenerates data/events-canonical.json from events.json wholesale, so
 * filled fields flow through) plus check-event-integrity.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data', 'events.json');
const FILL = path.join(ROOT, 'data', 'events-fill-2026-12-26.json');

const events = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
const byId = {};
events.forEach((e) => { byId[e.id] = e; });

function emptyVal(v) { return v == null || String(v).trim() === ''; }
function placeholder(v) { return emptyVal(v) || /tb[ac]\b|to be (confirmed|announced)|not yet published/i.test(String(v)); }
function withUtm(url) {
  const u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u) || /utm_source=/.test(u)) return u;
  return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'utm_source=transformerpath';
}

let filled = 0, skipped = 0, missing = 0;
const log = [];
(fill.events || []).forEach((entry) => {
  const rec = byId[entry.id];
  if (!rec) { missing++; log.push('MISSING RECORD ' + entry.id); return; }
  const set = entry.set || {};
  const checked = entry.checked_at || fill.generated_at || '';
  function doFill(label, apply) {
    if (apply()) { filled++; log.push(entry.id + ' +' + label); }
    else { skipped++; log.push(entry.id + ' SKIP ' + label + ' (already present)'); }
  }
  if (set.organiser && set.organiser.value) doFill('organiser', () => {
    if (!emptyVal(rec.organiser)) return false;
    rec.organiser = set.organiser.value;
    if (set.organiser.source_url) rec.organiser_source_url = set.organiser.source_url;
    if (checked) rec.organiser_checked_at = checked;
    return true;
  });
  ['venue', 'city', 'country'].forEach((k) => {
    if (set[k] && set[k].value) doFill(k, () => {
      if (!placeholder(rec[k])) return false;
      rec[k] = set[k].value;
      return true;
    });
  });
  if (set.description && set.description.value) {
    if (entry.description_replace) doFill('description(replace stub)', () => {
      rec.description = set.description.value;
      return true;
    });
    else doFill('description', () => {
      if (!emptyVal(rec.description)) return false;
      rec.description = set.description.value;
      return true;
    });
  }
  if (set.registration && set.registration.url) doFill('registration', () => {
    if (rec.registration && rec.registration.url) return false;
    rec.registration = {
      url: withUtm(set.registration.url),
      cost_note: set.registration.cost_note || null,
      free_for_qualified: set.registration.free_for_qualified == null ? null : !!set.registration.free_for_qualified
    };
    return true;
  });
  if (Array.isArray(set.deadlines) && set.deadlines.length) doFill('deadlines(+' + set.deadlines.length + ')', () => {
    const cur = Array.isArray(rec.deadlines) ? rec.deadlines : [];
    const seen = new Set(cur.map((d) => String(d.kind || '') + '|' + String(d.date || '')));
    let added = 0;
    set.deadlines.forEach((d) => {
      const key = String(d.kind || '') + '|' + String(d.date || '');
      if (seen.has(key)) return;
      seen.add(key);
      cur.push({ kind: d.kind || null, date: d.date || null, note: d.note || undefined, source_url: d.source_url || null });
      added++;
    });
    if (!added) return false;
    rec.deadlines = cur;
    return true;
  });
  if (set.stats) Object.keys(set.stats).forEach((k) => {
    const cell = set.stats[k];
    if (!cell || cell.value == null || cell.value === '') return;
    doFill('stats.' + k, () => {
      rec.stats = rec.stats || {};
      const cur = rec.stats[k];
      if (cur && cur.value != null && cur.value !== '') return false;
      rec.stats[k] = { value: cell.value, as_of_edition: cell.as_of_edition || null, source_url: cell.source_url || null };
      return true;
    });
  });
  if (Array.isArray(set.key_exhibitors) && set.key_exhibitors.length) doFill('key_exhibitors(+' + set.key_exhibitors.length + ')', () => {
    if (Array.isArray(rec.key_exhibitors) && rec.key_exhibitors.length) return false;
    rec.key_exhibitors = set.key_exhibitors.map((x) => ({ name: x.name, entity_slug: x.entity_slug || null, source_url: x.source_url || null }));
    return true;
  });
});

fs.writeFileSync(DATA, JSON.stringify(events, null, 2) + '\n');
console.log('events fill merged: ' + filled + ' fields filled, ' + skipped + ' skipped (already present), ' + missing + ' records not found.');
log.forEach((l) => console.log('  ' + l));
