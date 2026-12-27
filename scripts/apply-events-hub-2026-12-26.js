#!/usr/bin/env node
/* apply-events-hub.js — one-shot, idempotent patch of the static events hub
 * (events.html) for the 2026-12-26 events-develop pack:
 *
 *   1. Country filter — a Country <select> beside the region chips, wired
 *      into the hub's existing render() pipeline (region filter untouched).
 *      Options are populated client-side from the hub's own EVENTS array,
 *      so the list can never drift from the data on the page.
 *   2. Deadline + long-range countdown chips on hub cards — a compact
 *      EVENT_DEADLINES map is built from data/events.json at apply time
 *      and injected next to render(); cards show the earliest future
 *      deadline, and a countdown chip for confirmed events more than
 *      31 days out (the window the existing relative label does not cover).
 *   3. Event-alerts capture form — the shared Netlify form markup from
 *      lib/event-alerts.js, inserted above the results count. Capture
 *      only; copy states alerts have not started sending.
 *
 * Run from the repo root AFTER lib/event-alerts.js is in place:
 *   node scripts/apply-events-hub-2026-12-26.js
 * Every step is anchor-checked and marker-guarded: a missing anchor aborts
 * with a non-zero exit instead of writing a half-patched file.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HUB = path.join(ROOT, 'events.html');
const MARKER = 'events-develop-2026-12-26';

let html = fs.readFileSync(HUB, 'utf8');
if (html.indexOf(MARKER) >= 0) {
  console.log('events.html already patched (' + MARKER + '); nothing to do.');
  process.exit(0);
}

function mustReplace(anchor, replacement, label) {
  if (html.indexOf(anchor) < 0) {
    console.error('ANCHOR MISSING for ' + label + ' — aborting, events.html untouched.');
    process.exit(1);
  }
  html = html.replace(anchor, replacement);
  console.log('patched: ' + label);
}

/* ---- 1. CSS for the chips ---- */
mustReplace('.badge-soon { display:inline-block;',
  '.deadline-chip { display:inline-block; background:rgba(245,166,35,.16); border:1px solid var(--accent); color:var(--ink); font-size:.78rem; font-weight:700; padding:3px 10px; border-radius:999px; }\n' +
  '  .countdown-chip { display:inline-block; background:#fee2e2; color:#b91c1c; font-size:.78rem; font-weight:800; text-transform:uppercase; letter-spacing:.5px; padding:3px 10px; border-radius:999px; }\n' +
  '  .ev-chip-row { margin:2px 0 8px; display:flex; gap:6px; flex-wrap:wrap; }\n' +
  '  .ev-chip-row:empty { display:none; }\n' +
  '  .badge-soon { display:inline-block;',
  'chip CSS');

/* ---- 2. Country select markup (before the region chip row) ---- */
const countryRow = '<div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; margin:0 auto 10px; max-width:860px">\n' +
  '      <label style="display:flex; align-items:center; gap:8px; font-size:.88rem; color:var(--muted); font-weight:600">Country\n' +
  '        <select id="country-select" style="padding:8px 14px; border:1px solid var(--border); border-radius:999px; background:var(--card); color:var(--text); font-size:.88rem; font-weight:600; cursor:pointer">\n' +
  '          <option value="all">All Countries</option>\n' +
  '        </select>\n' +
  '      </label>\n' +
  '    </div>\n    ';
mustReplace('<div class="filters" id="region-filters">', countryRow + '<div class="filters" id="region-filters">', 'country select markup');

/* ---- 3. Alerts capture form above the results count ---- */
const { alertsFormHtml } = require(path.join(ROOT, 'lib', 'event-alerts'));
const alertsSection = alertsFormHtml({ region: '', eventId: '', heading: 'Event alerts' });
mustReplace('<p style="text-align:center; color:var(--muted); font-size:.88rem" id="count">',
  '<div style="max-width:860px;margin:0 auto 18px">' + alertsSection + '</div>\n    ' +
  '<p style="text-align:center; color:var(--muted); font-size:.88rem" id="count">',
  'alerts form');

/* ---- 4. Filter state + render() wiring ---- */
mustReplace('let yearF = "all", regionF = "all", themeF = "all", monthF = "all", qF = "", sortF = "soonest";',
  'let yearF = "all", regionF = "all", themeF = "all", monthF = "all", countryF = "all", qF = "", sortF = "soonest";',
  'countryF state');
mustReplace('if (regionF !== "all") list = list.filter(ev => ev.r === regionF);',
  'if (regionF !== "all") list = list.filter(ev => ev.r === regionF);\n  if (countryF !== "all") list = list.filter(ev => ev.co === countryF);',
  'render() country filter');

/* ---- 5. Deadline map + chip helpers, injected before render() ---- */
const events = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'events.json'), 'utf8'));
const dlMap = {};
events.forEach((e) => {
  const rows = (Array.isArray(e.deadlines) ? e.deadlines : [])
    .filter((d) => d && /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || '')))
    .map((d) => ({ k: String(d.kind || ''), d: String(d.date) }));
  if (rows.length) dlMap[e.id] = rows;
});
const helpers = '/* ' + MARKER + ': deadline data + chip helpers (map built from data/events.json at patch time). */\n' +
  'const EVENT_DEADLINES = ' + JSON.stringify(dlMap) + ';\n' +
  'const DL_LABELS = { call_for_papers: "Call for papers closes", abstract: "Abstract deadline", early_bird: "Early-bird ends", registration_close: "Registration closes", registration_opens: "Registration opens", "Registration opens": "Registration opens" };\n' +
  'function deadlineChipHtml(ev) {\n' +
  '  const rows = (EVENT_DEADLINES[ev.id] || []).filter(d => d && /^\\d{4}-\\d{2}-\\d{2}$/.test(d.d) && relDays(d.d) >= 0).sort((a, b) => a.d.localeCompare(b.d));\n' +
  '  if (!rows.length) return \'\';\n' +
  '  const d = rows[0];\n' +
  '  const days = relDays(d.d);\n' +
  '  const when = days === 0 ? \'today\' : fmt(d.d);\n' +
  '  const rel = days > 0 && days <= 60 ? \' \\u00b7 in \' + days + \' day\' + (days === 1 ? \'\' : \'s\') : \'\';\n' +
  '  return \'<span class="deadline-chip">\' + (DL_LABELS[d.k] || \'Deadline\') + \' \' + when + rel + \'</span>\';\n' +
  '}\n' +
  'function countdownChipHtml(ev) {\n' +
  '  if (datesNotConfirmed(ev) || isLiveNow(ev)) return \'\';\n' +
  '  const d = relDays(ev.s);\n' +
  '  if (!(d > 31)) return \'\'; // the dates line already labels the near window\n' +
  '  return \'<span class="countdown-chip">In \' + d + \' days</span>\';\n' +
  '}\n';
mustReplace('function render() {', helpers + 'function render() {', 'deadline map + chip helpers');

/* ---- 6. Chip row inside eventCard ---- */
mustReplace('<div class="dates">${dateLabel(ev)}${relLabel(ev)}</div>',
  '<div class="dates">${dateLabel(ev)}${relLabel(ev)}</div>\n      <div class="ev-chip-row">${countdownChipHtml(ev)}${deadlineChipHtml(ev)}</div>',
  'card chip row');

/* ---- 7. Country select population + listener (before the year listener) ---- */
const countryInit = '(function () {\n' +
  '  var sel = document.getElementById("country-select");\n' +
  '  if (!sel) return;\n' +
  '  var seen = {};\n' +
  '  EVENTS.filter(isUpcomingEvent).forEach(function (ev) { if (ev.co) seen[ev.co] = true; });\n' +
  '  Object.keys(seen).sort().forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o); });\n' +
  '  sel.addEventListener("change", function (e) { countryF = e.target.value; render(); });\n' +
  '})();\n';
mustReplace('document.getElementById("year-select").addEventListener("change", e => { yearF = e.target.value; render(); });',
  countryInit + 'document.getElementById("year-select").addEventListener("change", e => { yearF = e.target.value; render(); });',
  'country select init');

html = html.replace('</body>', '<!-- ' + MARKER + ' -->\n</body>');
fs.writeFileSync(HUB, html);
console.log('events.html patched: ' + Object.keys(dlMap).length + ' events carry deadlines in the injected map.');
