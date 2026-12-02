/* EP Shanghai 2026 floor block and profile stand lines.
 * The heading and the Featured link switch on the calendar date in
 * Asia/Shanghai. Through 5 Dec 2026 the show is current. From 6 Dec 2026
 * the heading is past tense and the Featured link is hidden.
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
    return date.toISOString().slice(0, 10);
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

function dateFlipScript() {
  return '<script>(function(){function today(tz){try{return new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}}' +
    'var root=document.getElementById("exhibiting-here");if(!root)return;' +
    'if(today(root.getAttribute("data-tz"))<root.getAttribute("data-cutoff"))return;' +
    'var h=document.getElementById("ep-shanghai-exhibiting-heading");' +
    'if(h)h.textContent=h.getAttribute("data-past-heading");' +
    'var c=document.getElementById("ep-shanghai-featured-cta");if(c)c.hidden=true;})();</script>';
}

function blockHtml(doc) {
  doc = doc || load();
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
  return css + '<section id="exhibiting-here" data-cutoff="' + esc(doc.cutoff) + '" data-tz="' + esc(doc.timezone) + '" aria-labelledby="ep-shanghai-exhibiting-heading">' +
    '<h2 id="ep-shanghai-exhibiting-heading" data-past-heading="Exhibited at EP Shanghai 2026">Exhibiting here</h2>' +
    '<p>Exhibitors per the <a href="' + esc(doc.list_url) + '" rel="noopener">published exhibitor list</a> (partial)</p>' +
    '<table><thead><tr><th>Exhibitor</th><th>Chinese name</th><th>Booth</th><th>Hall</th></tr></thead><tbody>' +
    body + '</tbody></table>' + notes +
    '<p id="ep-shanghai-featured-cta" class="ep-floor-cta"><a href="' + esc(doc.cta.href) + '">' + esc(doc.cta.label) + '</a></p>' +
    '</section>' + dateFlipScript();
}

function editionBlock(eventId) {
  if (eventId !== 'ep-shanghai-2026') return '';
  return blockHtml(load());
}

function standTagHtml(slug, doc) {
  if (!slug) return '';
  doc = doc || load();
  const row = (doc.stand_tags || []).find(function (item) { return item && item.slug === slug; });
  if (!row || !row.booth || row.booth === 'W5X01') return '';
  const current = tagText(row.booth, false);
  const past = tagText(row.booth, true);
  return '<p class="ep-stand-tag" data-cutoff="' + esc(doc.cutoff) + '" data-tz="' + esc(doc.timezone) + '" data-past-label="' + esc(past) + '">' +
    '<a href="' + esc(doc.list_url) + '" rel="noopener">' + esc(current) + '</a></p>' +
    '<script>(function(){var p=document.querySelector(".ep-stand-tag");if(!p)return;var today;try{today=new Intl.DateTimeFormat("en-CA",{timeZone:p.getAttribute("data-tz"),year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch(e){today=new Date().toISOString().slice(0,10);}if(today<p.getAttribute("data-cutoff"))return;var a=p.querySelector("a");if(a)a.textContent=p.getAttribute("data-past-label");})();</script>';
}

module.exports = {
  load: load,
  calendarDate: calendarDate,
  isPast: isPast,
  tagText: tagText,
  sortRows: sortRows,
  blockHtml: blockHtml,
  editionBlock: editionBlock,
  standTagHtml: standTagHtml
};
