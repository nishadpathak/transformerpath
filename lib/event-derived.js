'use strict';
/* Self-consistency derivation for event edition pages.
 *
 * An edition page can hold rich detail — an exhibitor directory section
 * (data/event-directory.json) and an organiser-published speaker list
 * (record.speakers) — while its stats cells and "Key exhibitors" section
 * still read "Not yet published by organiser", because stats and
 * key_exhibitors are separate fields nobody filled. CWIEME Berlin 2027
 * was the emblem: 19 exhibitors with booth numbers and 21 speakers on the
 * page, and a stats block claiming counts were unpublished.
 *
 * This module derives the two counts that are already on the page —
 * exhibitors listed and speakers listed — and lets the renderers use them
 * when the recorded stats cells are empty. Derived values are always
 * labelled "(listed on this page)": they count what TransformerPath
 * lists, never the event's total scale. Recorded stats always win.
 */

/* Exhibitor rows for one edition from data/event-directory.json sections. */
function directoryEntriesFor(directorySections, eventId) {
  const block = directorySections && directorySections[eventId];
  return block && Array.isArray(block.entries) ? block.entries.filter((r) => r && r.name) : [];
}

/* The exhibitor names a page already shows: the directory section when it
 * exists, otherwise the record's key_exhibitors list. */
function listedExhibitors(ev, directoryEntries) {
  if (directoryEntries && directoryEntries.length) {
    return directoryEntries.map((r) => ({ name: r.name, booth: r.booth || '', href: r.href || '' }));
  }
  const key = Array.isArray(ev && ev.key_exhibitors) ? ev.key_exhibitors.filter((x) => x && x.name) : [];
  return key.map((x) => ({ name: x.name, booth: '', href: x.entity_slug ? '/manufacturers/' + x.entity_slug + '/' : '' }));
}

function listedSpeakers(ev) {
  return Array.isArray(ev && ev.speakers) ? ev.speakers.filter((s) => s && s.name) : [];
}

/* Derived counts for cells the record leaves empty.
 * Returns { exhibitors: n|null, speakers: n|null } — null when nothing is
 * listed either, so the renderer keeps the honest unpublished label. */
function derivedCounts(ev, directoryEntries) {
  const ex = listedExhibitors(ev, directoryEntries);
  const sp = listedSpeakers(ev);
  return {
    exhibitors: ex.length ? ex.length : null,
    speakers: sp.length ? sp.length : null
  };
}

const STAT_LABELS = { exhibitors: 'exhibitors', visitors: 'visitors', speakers: 'speakers', countries: 'countries', area_sqm: 'm\u00b2' };

/* One-line counts summary for the confirmed-vs-pending table: recorded
 * stats first, derived counts filling the gaps, each derived value
 * labelled. '' when nothing is recorded or listed. */
function statsLineWithDerived(ev, directoryEntries) {
  const s = (ev && ev.stats) || {};
  const derived = derivedCounts(ev, directoryEntries);
  const bits = Object.keys(STAT_LABELS).map(function (k) {
    const cell = s[k];
    if (cell && cell.value != null && cell.value !== '') {
      return cell.value + ' ' + STAT_LABELS[k] + (cell.as_of_edition ? ' (edition ' + cell.as_of_edition + ')' : '');
    }
    if (derived[k] != null) return derived[k] + ' ' + STAT_LABELS[k] + ' listed on this page';
    return '';
  }).filter(Boolean);
  return bits.join(', ');
}

module.exports = { directoryEntriesFor, listedExhibitors, listedSpeakers, derivedCounts, statsLineWithDerived, STAT_LABELS };
