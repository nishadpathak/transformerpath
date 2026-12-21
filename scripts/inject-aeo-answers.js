#!/usr/bin/env node
/* Inject answer-first AEO block + matching FAQPage JSON-LD into guides.
 * Idempotent via data-aeo-answer marker. Run after guide edits. */
'use strict';
const fs = require('fs');
const path = require('path');
const { ANSWERS } = require('../lib/aeo-answers');
const root = path.join(__dirname, '..');
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
let changed = 0;
for (const slug of Object.keys(ANSWERS)) {
  const file = path.join(root, 'guides', slug, 'index.html');
  if (!fs.existsSync(file)) throw new Error('missing guide ' + slug);
  let html = fs.readFileSync(file, 'utf8');
  const { q, a, table, cap } = ANSWERS[slug];
  let tableHtml = '';
  if (table) {
    const cell = 'style="border:1px solid var(--border);padding:8px 10px;text-align:left;vertical-align:top"';
    tableHtml = '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;margin:10px 0"><thead><tr>' +
      table.head.map(h => '<th scope="col" ' + cell + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
      table.rows.map(r => '<tr>' + r.map((c, i) => (i === 0 ? '<th scope="row" ' + cell + '>' + esc(c) + '</th>' : '<td ' + cell + '>' + esc(c) + '</td>')).join('')).join('') +
      '</tbody></table></div>';
  }
  const block = '<section data-aeo-answer class="guide-card"><h2>' + esc(q) + '</h2><p><strong>' + esc(a) +
    '</strong></p>' + tableHtml + '<p>Apply it: ' + (cap ? '<a href="' + cap[0] + '">' + esc(cap[1]) + '</a> · ' : '') + '<a href="/tenders.html">open transformer tenders</a> · <a href="/manufacturers.html">transformer manufacturer directory</a> · <a href="/calculator.html">transformer design calculator</a> · <a href="/rfq.html">post a free transformer RFQ</a></p><p><em>Established engineering practice and standards designations — not a product certification or formal engineering sign-off.</em></p></section>';
  const schema = '<script type="application/ld+json" data-aeo-faq>' + JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: [{ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }]
  }) + '</script>';
  html = html.replace(/<section data-aeo-answer[\s\S]*?<\/section>\n?/, '');
  html = html.replace(/<script type="application\/ld\+json" data-aeo-faq>[\s\S]*?<\/script>\n?/, '');
  const note = html.match(/<p class="guide-note"[^>]*>[\s\S]*?<\/p>/);
  if (!note) throw new Error('guide-note anchor missing in ' + slug);
  html = html.replace(note[0], note[0] + '\n' + block);
  html = html.replace('</head>', schema + '\n</head>');
  fs.writeFileSync(file, html);
  changed++;
}
console.log('aeo answers injected into ' + changed + ' guides');
