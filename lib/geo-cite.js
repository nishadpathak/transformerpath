'use strict';
/* GEO cite-this + answer-first blocks (Workstream A, 2026-12-25).
 * Reusable components for AI-citation surfaces:
 *  - citeThis(): ready-made citation text + permanent URL + as-of date.
 *    The date is bound to data/site-stats.json `updated`, exactly like
 *    lib/directory-geo.js, so it can never go stale silently.
 *  - answerFaq(): dated answer-first lead (first 40-60 words are the direct
 *    numeric answer) + visible FAQ section mirrored exactly in FAQPage
 *    JSON-LD, following the lib/aeo-answers.js pattern.
 *  - datasetScript(): schema.org Dataset JSON-LD built through the existing
 *    lib/seo-schema.js datasetNode() so field rules stay in one place.
 * Facts are always supplied by the caller from its own data model; this
 * module invents no counts, dates, licences or download URLs. */
const fs = require('fs');
const path = require('path');
const seoSchema = require('./seo-schema');

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
let DATE_ISO = '';
let DATE_LONG = '';
try {
  const stats = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'site-stats.json'), 'utf8'));
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(stats.updated || ''))) {
    DATE_ISO = String(stats.updated);
    const p = DATE_ISO.split('-');
    DATE_LONG = Number(p[2]) + ' ' + MONTHS_LONG[Number(p[1]) - 1] + ' ' + p[0];
  }
} catch (e) { DATE_ISO = ''; DATE_LONG = ''; }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* opts: { title, url (absolute), fact (one dated quotable sentence) } */
function citeThis(opts) {
  if (!DATE_LONG || !opts || !opts.url || !opts.title) return '';
  const text = opts.title + '. TransformerPath. ' + (opts.fact ? opts.fact + ' ' : '') +
    'Permanent link: ' + opts.url + ' (data as of ' + DATE_LONG + ').';
  return '<aside class="geo-cite" data-cite-this="1" style="border:1px solid var(--border);border-radius:12px;padding:14px 16px;margin:22px 0;background:var(--card)">' +
    '<h2 style="font-size:1rem;margin:0 0 6px">Cite this page</h2>' +
    '<p class="geo-cite-text" style="margin:0;font-size:.92rem;line-height:1.55">' + esc(text) + '</p>' +
    '<p style="margin:8px 0 0;font-size:.85rem">Permanent URL: <a href="' + esc(opts.url) + '">' + esc(opts.url) + '</a> · Data as of <time datetime="' + DATE_ISO + '">' + DATE_LONG + '</time></p>' +
    '</aside>';
}

/* opts: { lead, pairs: [{q,a}] } — lead is the dated answer-first paragraph;
 * pairs render visibly and are mirrored verbatim in FAQPage JSON-LD. */
function answerFaq(opts) {
  if (!opts) return { lead: '', faq: '' };
  const lead = opts.lead
    ? '<p class="lead geo-answer" data-geo-answer="1">' + esc(opts.lead) + '</p>' : '';
  const pairs = (opts.pairs || []).filter(function (p) { return p && p.q && p.a; });
  if (!pairs.length) return { lead: lead, faq: '' };
  const faqHtml = '<section data-geo-faq class="geo-faq"><h2>Frequently asked questions</h2>' +
    pairs.map(function (p) { return '<h3>' + esc(p.q) + '</h3><p>' + esc(p.a) + '</p>'; }).join('') + '</section>';
  const schema = '<script type="application/ld+json" data-geo-faq>' + JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: pairs.map(function (p) {
      return { '@type': 'Question', name: p.q, acceptedAnswer: { '@type': 'Answer', text: p.a } };
    })
  }) + '</script>';
  return { lead: lead, faq: faqHtml + '\n' + schema };
}

/* ds: same shape as seo-schema datasetNode() input. Returns a script tag
 * or '' when the caller did not supply name+description. */
function datasetScript(pageUrl, ds) {
  const node = seoSchema.datasetNode(pageUrl, ds);
  if (!node) return '';
  return '<script type="application/ld+json" data-geo-dataset="1">' +
    JSON.stringify(Object.assign({ '@context': 'https://schema.org' }, node)) + '</script>';
}

module.exports = {
  DATE_ISO: DATE_ISO, DATE_LONG: DATE_LONG, esc: esc,
  citeThis: citeThis, answerFaq: answerFaq, datasetScript: datasetScript
};
