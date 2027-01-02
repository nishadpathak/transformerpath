#!/usr/bin/env node
'use strict';
/* TransformerPath Intel analysis pieces (data/intel-analysis.json).
 * Every piece must lead with numbers, state "Our view", say what buyers and
 * makers should do, carry caveats and name sources. The build fails otherwise.
 * Writes intel/analysis/<slug>/ pages and puts the latest three on intel.html. */
const fs = require('fs');
const path = require('path');
const { ensureLegalFooter } = require('../lib/legal-footer');
const ROOT = path.join(__dirname, '..');
const pieces = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/intel-analysis.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function check(p) {
  const bad = [];
  if (!/^[a-z0-9-]+$/.test(p.slug || '')) bad.push('slug');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || '') || p.date > today.slice(0, 10) && Date.parse(p.date) - Date.now() > 86400000) bad.push('date');
  if (!p.title) bad.push('title');
  if (!/\d/.test(p.lead || '')) bad.push('lead must carry numbers');
  ['view', 'buyers', 'makers', 'caveats', 'sources'].forEach(function (k) {
    if (!Array.isArray(p[k]) && !(k === 'sources' && p.table)) bad.push(k);
    else if (k !== 'sources' && !p[k].length) bad.push(k);
  });
  if (bad.length) throw new Error('intel-analysis ' + p.slug + ': ' + bad.join(', '));
}
pieces.forEach(check);
const list = pieces.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

const ul = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
const ext = function (url, label) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + '</a>'; };

function table(t) {
  if (!t) return '';
  const src = t.headers.indexOf('Source');
  return '<h2>The numbers</h2><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.92rem">' +
    '<caption style="text-align:left;padding-bottom:6px">' + esc(t.caption) + '</caption><thead><tr>' +
    t.headers.map(function (h) { return '<th scope="col" style="text-align:left;padding:6px 5px;border-bottom:1px solid var(--border)">' + esc(h) + '</th>'; }).join('') +
    '</tr></thead><tbody>' + t.rows.map(function (r) {
      return '<tr>' + r.map(function (c, i) {
        return '<td style="padding:6px 5px;border-bottom:1px solid var(--border)">' + (i === src ? ext(c, 'Listing') : esc(c)) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
}

function page(p) {
  const url = 'https://transformerpath.com/intel/analysis/' + p.slug + '/';
  return ensureLegalFooter('<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(p.title) + ' | TransformerPath Intel</title>' +
    '<meta name="description" content="' + esc(p.lead.slice(0, 155)) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/tp-nav.css">' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"></head>\n<body>' +
    '<a class="skip-link" href="#main">Skip to content</a>' +
    '<header><nav aria-label="Primary" style="padding:14px 20px"><a href="/">TransformerPath</a> · ' +
    '<a href="/intel.html">Daily Intel</a> · <a href="/manufacturers.html">Manufacturers</a> · ' +
    '<a href="/tenders.html">Tenders</a> · <a href="/events.html">Events</a></nav></header>' +
    '<main id="main" style="max-width:820px;margin:0 auto;padding:24px 20px 64px;line-height:1.65">' +
    '<p>' + esc(p.kicker) + '</p><h1>' + esc(p.title) + '</h1>' +
    '<p>TransformerPath Team · <time datetime="' + p.date + '">' + p.date + '</time></p>' +
    '<p style="font-size:1.1rem"><strong>' + esc(p.lead) + '</strong></p>' +
    table(p.table) +
    (p.sections || []).map(function (s) { return '<h2>' + esc(s.heading) + '</h2>' + ul(s.items); }).join('') +
    '<h2>Our view</h2>' + p.view.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') +
    '<h2>What buyers should do</h2>' + ul(p.buyers) +
    '<h2>What makers should do</h2>' + ul(p.makers) +
    '<h2>Where the data is thin</h2>' + ul(p.caveats) +
    ((p.sources || []).length ? '<h2>Sources</h2><ul>' + p.sources.map(function (s) { return '<li>' + ext(s.url, s.label) + '</li>'; }).join('') + '</ul>' : '') +
    ((p.related || []).length ? '<h2>Related on TransformerPath</h2><ul>' + p.related.map(function (l) { return '<li><a href="' + esc(l.href) + '">' + esc(l.label) + '</a></li>'; }).join('') + '</ul>' : '') +
    '</main></body></html>\n');
}

list.forEach(function (p) {
  const dir = path.join(ROOT, 'intel/analysis', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(p));
});

const START = '<!-- intel-analysis:start -->';
const END = '<!-- intel-analysis:end -->';
const block = START + '<div class="intel-analysis" style="margin:14px auto;max-width:72ch;text-align:left">' +
  '<h2 style="font-size:1.05rem;margin:0 0 8px">Our analysis</h2>' +
  list.slice(0, 3).map(function (p, i) {
    return '<div style="border-left:3px solid #f5a623;padding:2px 0 2px 12px;margin:0 0 10px">' +
      '<a href="/intel/analysis/' + p.slug + '/" style="font-weight:800">' + esc(p.title) + '</a>' +
      (i === 0 ? '<div style="font-size:.9rem;opacity:.85;margin-top:4px">' + esc(p.view[0]) + '</div>' : '') +
      '</div>';
  }).join('') + '</div>' + END;

const file = path.join(ROOT, 'intel.html');
let html = fs.readFileSync(file, 'utf8');
if (html.includes(START)) html = html.slice(0, html.indexOf(START)) + block + html.slice(html.indexOf(END) + END.length);
else {
  const at = html.indexOf('<form class="intel-subscribe"');
  if (at === -1) throw new Error('intel-analysis: anchor missing in intel.html');
  html = html.slice(0, at) + block + '\n    ' + html.slice(at);
}
fs.writeFileSync(file, html);
console.log('wrote ' + list.length + ' intel analysis piece(s)');
