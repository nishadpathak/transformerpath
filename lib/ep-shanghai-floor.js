/* EP Shanghai 2026 floor block and profile stand lines.
 * The browser clock in Asia/Shanghai decides the tense. Through 5 Dec 2026
 * the wording is current. From 6 Dec 2026 it is past and the Featured link
 * is hidden. The HTML baked at build time is only the no-JavaScript fallback,
 * so a page built before the show ended still switches on a later visit.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'ep-shanghai-2026-floor.json');

function load(root) {
  const file = root ? path.join(root, 'data', 'ep-shanghai-2026-floor.json') : DATA_FILE;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function calendarDate(date, timeZone) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch (e) {
    /* China has no daylight-saving time. UTC+8 keeps the fallback on the
     * same calendar day as Asia/Shanghai when Intl is missing. */
    const shifted = timeZone === 'Asia/Shanghai' ? new Date(date.getTime() + 8 * 3600000) : date;
    return shifted.toISOString().slice(0, 10);
  }
}

function isPast(date, doc) {
  return calendarDate(date, doc.timezone) >= doc.cutoff;
}

function tagText(booth, past) {
  const verb = past ? 'Exhibited' : 'Exhibiting';
  return verb + ' at EP Shanghai 2026, stand ' + booth + ' (per published exhibitor list)';
}

function sortRows(rows) {
  return rows.slice().sort(function (a, b) {
    const ah = a.hall ? a.hall : '\uffff';
    const bh = b.hall ? b.hall : '\uffff';
    if (ah !== bh) return ah < bh ? -1 : 1;
    return String(a.booth).localeCompare(String(b.booth));
  });
}

const HEADING_NOW = 'Exhibiting here';
const HEADING_PAST = 'Exhibited at EP Shanghai 2026';

/* Runs as soon as the heading exists, then again once the Featured link
 * exists. A stale build still loses the present tense after 5 Dec. */
function clientDateFn() {
  return 'function epShDate(tz){try{return new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch(e){var d=new Date(Date.now()+(tz==="Asia/Shanghai"?8*3600000:0));return d.toISOString().slice(0,10);}}' +
    'function epShPast(el){return epShDate(el.getAttribute("data-tz"))>=el.getAttribute("data-cutoff");}';
}

function headingScript() {
  return '<script>(function(){' + clientDateFn() +
    'var h=document.getElementById("ep-shanghai-exhibiting-heading");if(!h)return;' +
    'h.textContent=h.getAttribute(epShPast(h)?"data-past-heading":"data-current-heading");})();</script>';
}

function ctaScript() {
  return '<script>(function(){' + clientDateFn() +
    'var c=document.getElementById("ep-shanghai-featured-cta");if(!c)return;' +
    'c.hidden=epShPast(c);})();</script>';
}

function standScript() {
  return '<script>(function(){' + clientDateFn() +
    'var p=document.currentScript&&document.currentScript.previousElementSibling;' +
    'if(!p||!p.classList||!p.classList.contains("ep-stand-tag"))p=document.querySelector(".ep-stand-tag");' +
    'if(!p)return;var a=p.querySelector("a");if(!a)return;' +
    'a.textContent=p.getAttribute(epShPast(p)?"data-past-label":"data-current-label");})();</script>';
}

function blockHtml(doc, now) {
  doc = doc || load();
  now = now || new Date();
  const past = isPast(now, doc);
  const rows = sortRows(doc.rows || []);
  const body = rows.map(function (row) {
    const label = esc(row.name);
    const href = esc(row.href);
    return '<tr><td data-label="Exhibitor"><a href="' + href + '">' + label + '</a></td>' +
      '<td data-label="Chinese name">' + esc(row.name_zh || '') + '</td>' +
      '<td data-label="Booth">' + esc(row.booth) + '</td>' +
      '<td data-label="Hall">' + esc(row.hall || '') + '</td></tr>';
  }).join('');
  const notes = rows.filter(function (row) { return row.note && row.note_href; }).map(function (row) {
    return '<p class="ep-floor-note">' + esc(row.note) + ' <a href="' + esc(row.note_href) + '" rel="noopener">Source</a></p>';
  }).join('');
  const css = '<style>#exhibiting-here{margin:16px 0 20px}#exhibiting-here table{width:100%;border-collapse:collapse}' +
    '#exhibiting-here th,#exhibiting-here td{text-align:left;vertical-align:top;padding:8px 6px;border-bottom:1px solid var(--border);overflow-wrap:anywhere}' +
    '#exhibiting-here a{overflow-wrap:anywhere}#exhibiting-here .ep-floor-cta{margin:12px 0 0}' +
    '#exhibiting-here .ep-floor-note{font-size:.85rem;color:var(--muted)}' +
    '@media(max-width:640px){#exhibiting-here table,#exhibiting-here tbody,#exhibiting-here tr,#exhibiting-here td{display:block;width:auto}' +
    '#exhibiting-here thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '#exhibiting-here tr{padding:8px 0;border-bottom:1px solid var(--border)}#exhibiting-here td{border:0;padding:2px 0}' +
    '#exhibiting-here td::before{content:attr(data-label);display:block;font-size:.72rem;color:var(--muted)}}</style>';
  return css + '<section id="exhibiting-here" aria-labelledby="ep-shanghai-exhibiting-heading">' +
    '<h2 id="ep-shanghai-exhibiting-heading" data-cutoff="' + esc(doc.cutoff) + '" data-tz="' + esc(doc.timezone) + '" data-current-heading="' + esc(HEADING_NOW) + '" data-past-heading="' + esc(HEADING_PAST) + '">' + esc(past ? HEADING_PAST : HEADING_NOW) + '</h2>' +
    headingScript() +
    '<p>Exhibitors per the <a href="' + esc(doc.list_url) + '" rel="noopener">published exhibitor list</a> (partial)</p>' +
    '<table><thead><tr><th>Exhibitor</th><th>Chinese name</th><th>Booth</th><th>Hall</th></tr></thead><tbody>' +
    body + '</tbody></table>' + notes +
    '<p id="ep-shanghai-featured-cta" class="ep-floor-cta" data-cutoff="' + esc(doc.cutoff) + '" data-tz="' + esc(doc.timezone) + '"' + (past ? ' hidden' : '') + '><a href="' + esc(doc.cta.href) + '">' + esc(doc.cta.label) + '</a></p>' +
    ctaScript() + '</section>';
}

function editionBlock(eventId) {
  if (eventId !== 'ep-shanghai-2026') return '';
  return blockHtml(load());
}

function standTagHtml(slug, doc, now) {
  if (!slug) return '';
  doc = doc || load();
  now = now || new Date();
  const row = (doc.stand_tags || []).find(function (item) { return item && item.slug === slug; });
  if (!row || !row.booth || row.booth === 'W5X01') return '';
  const current = tagText(row.booth, false);
  const pastLabel = tagText(row.booth, true);
  const visible = isPast(now, doc) ? pastLabel : current;
  return '<p class="ep-stand-tag" data-cutoff="' + esc(doc.cutoff) + '" data-tz="' + esc(doc.timezone) + '" data-current-label="' + esc(current) + '" data-past-label="' + esc(pastLabel) + '">' +
    '<a href="' + esc(doc.list_url) + '" rel="noopener">' + esc(visible) + '</a></p>' +
    standScript();
}

module.exports = {
  load: load,
  calendarDate: calendarDate,
  isPast: isPast,
  tagText: tagText,
  sortRows: sortRows,
  blockHtml: blockHtml,
  editionBlock: editionBlock,
  standTagHtml: standTagHtml,
  HEADING_NOW: HEADING_NOW,
  HEADING_PAST: HEADING_PAST
};
