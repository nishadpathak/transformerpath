#!/usr/bin/env node
/* apply-events-ui.js — one-shot, idempotent UI patch of the static events
 * hub (events.html) for the 2026-12-26 events-ui pack:
 *
 *   1. Link /events-ui.css (the pack's stylesheet).
 *   2. Wrap the five stacked filter rows (search+sort, year/month, the
 *      develop pack's country row, region chips, theme chips) in one
 *      .ev-filterbar panel, and give the two chip rows visible group
 *      labels (Region / Theme) with matching ARIA grouping.
 *   3. Move the Featured-Event promo banner + the submit-event form from
 *      between the filters and the results to below the results grid —
 *      they pushed the first event card ~2 viewports down. The blocks
 *      move verbatim (ids, scripts and form wiring untouched).
 *   4. Month group headings in render() for the default soonest view,
 *      so a 147-card chronological list scans by month.
 *   5. An empty state with a working "Clear all filters" reset when a
 *      filter combination matches nothing (previously a silent blank).
 *
 * ORDERING: run AFTER scripts/apply-events-hub-2026-12-26.js (the
 * events-develop pack). This script refuses to run without that pack's
 * marker, because the country filter it wraps and the countryF state the
 * reset touches are inserted by it. Anchor-checked throughout: a missing
 * anchor aborts without writing.
 *
 *   node scripts/apply-events-ui-2026-12-26.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HUB = path.join(ROOT, 'events.html');
const MARKER = 'events-ui-2026-12-26';
const DEV_MARKER = 'events-develop-2026-12-26';

let html = fs.readFileSync(HUB, 'utf8');
if (html.indexOf(MARKER) >= 0) {
  console.log('events.html already patched (' + MARKER + '); nothing to do.');
  process.exit(0);
}
if (html.indexOf(DEV_MARKER) < 0) {
  console.error('events-develop hub patch (' + DEV_MARKER + ') not found — run apply-events-hub-2026-12-26.js first. Aborting, events.html untouched.');
  process.exit(1);
}

function mustReplace(anchor, replacement, label) {
  if (html.indexOf(anchor) < 0) {
    console.error('ANCHOR MISSING for ' + label + ' — aborting, events.html untouched.');
    process.exit(1);
  }
  html = html.replace(anchor, replacement);
  console.log('patched: ' + label);
}

/* ---- 1. Stylesheet link ---- */
mustReplace('<link rel="stylesheet" href="/tp-feedback.css?v=16">',
  '<link rel="stylesheet" href="/tp-feedback.css?v=16">\n<link rel="stylesheet" href="/events-ui.css?v=1">',
  'events-ui.css link');

/* ---- 2. Filter bar wrap + group labels ---- */
const FILTER_START = '<div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-bottom:16px">';
const PROMO_START = '<div class="container" style="max-width:860px;margin:0 auto 22px">';
const segStart = html.indexOf(FILTER_START);
const segEnd = html.indexOf(PROMO_START, segStart);
if (segStart < 0 || segEnd < 0) {
  console.error('ANCHOR MISSING for filter segment — aborting, events.html untouched.');
  process.exit(1);
}
let seg = html.slice(segStart, segEnd);
function segReplace(anchor, replacement, label) {
  if (seg.indexOf(anchor) < 0) {
    console.error('ANCHOR MISSING in filter segment for ' + label + ' — aborting, events.html untouched.');
    process.exit(1);
  }
  seg = seg.replace(anchor, replacement);
  console.log('patched: ' + label);
}
segReplace('<div class="filters" id="region-filters">',
  '<div class="ev-filter-group"><span class="ev-filter-label" id="ev-region-label">Region</span>' +
  '<div class="filters" id="region-filters" role="group" aria-labelledby="ev-region-label">',
  'region group open');
segReplace('<!-- TOPIC THEME FILTERS (TRACK 4) -->',
  '</div>\n    <!-- TOPIC THEME FILTERS (TRACK 4) -->',
  'region group close');
segReplace('<div class="filters" id="theme-filters" style="margin-top:8px">',
  '<div class="ev-filter-group"><span class="ev-filter-label" id="ev-theme-label">Theme</span>' +
  '<div class="filters" id="theme-filters" role="group" aria-labelledby="ev-theme-label">',
  'theme group open');
seg = seg.replace(/\s+$/, '') + '</div>\n  '; // close the theme group
html = html.slice(0, segStart) + '<div class="ev-filterbar">\n    ' + seg + '\n  </div>\n  ' + html.slice(segEnd);
console.log('patched: filter bar wrap');

/* ---- 3. Move promo + submit-event below the results ---- */
const blockStart = html.indexOf(PROMO_START);
const blockEnd = html.indexOf('    <div id="upNext" class="up-next"', blockStart);
if (blockStart < 0 || blockEnd < 0) {
  console.error('ANCHOR MISSING for promo/submit move — aborting, events.html untouched.');
  process.exit(1);
}
const block = html.slice(blockStart, blockEnd);
if (block.indexOf('id="submit-event"') < 0 || block.indexOf('listing-payment.js') < 0) {
  console.error('Promo/submit block does not contain the expected form + script — aborting, events.html untouched.');
  process.exit(1);
}
html = html.slice(0, blockStart) + html.slice(blockEnd);
const LINKS_MARKER = '<!-- tp-static-directory-links:start -->';
if (html.indexOf(LINKS_MARKER) < 0) {
  console.error('ANCHOR MISSING for static-links marker — aborting, events.html untouched.');
  process.exit(1);
}
html = html.replace(LINKS_MARKER, block.replace(/\s+$/, '') + '\n' + LINKS_MARKER);
console.log('patched: promo + submit-event moved below results');

/* ---- 4. Month group headings in render() ---- */
mustReplace('function render() {',
  'const EV_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];\nfunction render() {',
  'EV_MONTHS helper');
mustReplace('  const calendarGrid = document.getElementById("grid");\n  calendarGrid.innerHTML = cards.rows(upcomingTrade).map(rowCard).join("")',
  '  const calendarGrid = document.getElementById("grid");\n' +
  '  const upRows = cards.rows(upcomingTrade);\n' +
  '  let upHtml;\n' +
  '  if (sortF === "soonest" && monthF === "all") {\n' +
  '    let lastMk = "";\n' +
  '    upHtml = upRows.map(row => {\n' +
  '      const mk = String(row.ev.s || "").slice(0, 7);\n' +
  '      let head = "";\n' +
  '      if (mk && mk !== lastMk) { lastMk = mk; head = \'<h3 class="ev-month">\' + EV_MONTHS[+mk.slice(5, 7) - 1] + \' \' + mk.slice(0, 4) + \'</h3>\'; }\n' +
  '      return head + rowCard(row);\n' +
  '    }).join("");\n' +
  '  } else upHtml = upRows.map(rowCard).join("");\n' +
  '  calendarGrid.innerHTML = upHtml',
  'month group headings');

/* ---- 5. Empty state + clear-filters reset ---- */
mustReplace('  calendarGrid.dataset.eventsRendered = "true";',
  '  if (!list.length) calendarGrid.innerHTML = \'<div class="ev-empty"><p>No events match the current filters.</p><button type="button" class="btn btn-amber btn-sm" data-clear-filters="1">Clear all filters</button></div>\';\n' +
  '  calendarGrid.dataset.eventsRendered = "true";',
  'empty state');
mustReplace('if (qF) render();\nelse render();',
  'if (qF) render();\nelse render();\n' +
  'document.addEventListener("click", e => {\n' +
  '  const b = e.target.closest("[data-clear-filters]");\n' +
  '  if (!b) return;\n' +
  '  yearF = "all"; monthF = "all"; regionF = "all"; themeF = "all"; countryF = "all"; qF = ""; sortF = "soonest";\n' +
  '  const s = document.getElementById("event-search"); if (s) s.value = "";\n' +
  '  const y = document.getElementById("year-select"); if (y) y.value = "all";\n' +
  '  const m = document.getElementById("month-select"); if (m) m.value = "all";\n' +
  '  const so = document.getElementById("sort-select"); if (so) so.value = "soonest";\n' +
  '  const c = document.getElementById("country-select"); if (c) c.value = "all";\n' +
  '  document.querySelectorAll("#region-filters button").forEach(x => x.classList.toggle("on", x.dataset.r === "all"));\n' +
  '  document.querySelectorAll("#theme-filters button").forEach(x => x.classList.toggle("on", x.dataset.theme === "all"));\n' +
  '  render();\n' +
  '});',
  'clear-filters listener');

html = html.replace('</body>', '<!-- ' + MARKER + ' -->\n</body>');
fs.writeFileSync(HUB, html);
console.log('events.html UI patch complete.');
