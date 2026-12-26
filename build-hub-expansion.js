#!/usr/bin/env node
/* build-hub-expansion.js — Workstream B hub families the census honestly
 * supports but no existing builder generates (2026-12-25).
 *
 * Publish rule (same gate as build-programmatic-seo.js, tightened to the
 * Workstream B brief): a hub is generated only with >=5 records, a unique
 * intro built from that hub's own data, a sortable table, a last-checked
 * date bound to data/site-stats.json ("updated"), and an FAQ where the
 * data supports real questions. Sparser families are skipped and logged.
 *
 * Families:
 *  1. Voltage-class hubs   /manufacturers/voltage/<band>/     (max-voltage
 *     band of the sourced directory record; only 167 of 1,140 manufacturer
 *     records carry a numeric maximum voltage — stated on every page)
 *  2. Additional type hubs /manufacturers/capability/<slug>/  (capability
 *     labels not covered by build-programmatic-seo.js CAPS)
 *  3. Special-transformer type hub + type×country combos
 *     /manufacturers/special-transformers/ and .../<country>/ (build-seo.js
 *     TYPE_HUBS covers only PT/DT/DRY; "special" is the 4th census type)
 *  4. Application hub      /manufacturers/application/renewable-energy/
 *     (the only application label in the census; data-centre / solar / BESS
 *     / traction / furnace have no census application field — traction and
 *     furnace are covered as type hubs from their capability labels, and
 *     data-centre/solar/BESS already have curated /applications/ pages)
 *  5. Tender-by-buyer hubs /tenders/buyer/<slug>/             (buyer string
 *     as stored in data/tenders.json; only buyers with >=5 tenders)
 *
 * Counts are read from data at build time, never hard-coded.
 * Run: node build-hub-expansion.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const HEAD = fs.readFileSync('_partials/header.html', 'utf8').trim().replace(/(href|src)="(?!https?:|mailto:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const dir = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8'));
const companies = dir.companies || [];
const mfr = companies.filter((c) => c.kind === 'manufacturer');
const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const CHECKED = stats.updated; // last-checked date bound to site-stats, never the build clock
const tenderData = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8'));
const tenders = tenderData.tenders || [];
const MIN = 5;

const typeHas = (c, k) => { const t = (c.transformer_types || {})[k]; return t && (t.__present || Object.keys(t).some((x) => x !== '__present')); };
const labelHas = (c, l) => (c.capability_labels || []).some((x) => String(x || '').toLowerCase() === l.toLowerCase());
const topCountries = (rows, n) => {
  const by = {};
  rows.forEach((c) => { const k = c.country || 'not stated'; by[k] = (by[k] || 0) + 1; });
  return Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, n || 3).map((k) => k + ' (' + by[k] + ')').join(', ');
};

const SORT_JS = '<script>document.querySelectorAll("table.sortable th[data-sort]").forEach(function(th){th.style.cursor="pointer";th.addEventListener("click",function(){var t=th.closest("table"),i=Array.prototype.indexOf.call(th.parentNode.children,th),rows=Array.prototype.slice.call(t.tBodies[0].rows),num=th.getAttribute("data-sort")==="num";rows.sort(function(a,b){var x=a.cells[i].textContent.trim(),y=b.cells[i].textContent.trim();if(num){x=parseFloat(x)||0;y=parseFloat(y)||0;return y-x}return x.localeCompare(y)});rows.forEach(function(r){t.tBodies[0].appendChild(r)})})});</script>';

function page({ url, title, desc, crumbs, body, faq }) {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.url ? { item: 'https://transformerpath.com' + c.url } : {}) })) },
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: 'https://transformerpath.com' + url, dateModified: CHECKED },
  ];
  if (faq && faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) });
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(title) + ' | TransformerPath</title><meta name="description" content="' + esc(desc) + '">' +
    '<link rel="canonical" href="https://transformerpath.com' + url + '"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0d1b2e">' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><link rel="stylesheet" href="/style.css?v=15"><link rel="stylesheet" href="/tp-nav.css?v=15">' +
    '<style>.p-wrap{max-width:980px;margin:0 auto;padding:42px 20px 90px}.p-wrap h1{color:var(--ink);font-size:2rem}.p-wrap table{width:100%;border-collapse:collapse;font-size:.9rem}.p-wrap td,.p-wrap th{padding:8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}.p-muted{color:var(--muted)}</style>' +
    ld.map((x) => '<script type="application/ld+json">' + JSON.stringify(x) + '</script>').join('') +
    '</head><body>' + HEAD + '<main id="main" tabindex="-1" class="p-wrap">' +
    '<nav aria-label="Breadcrumb" style="font-size:.85rem;color:var(--muted)">' + crumbs.map((c) => c.url ? '<a href="' + c.url + '" style="color:var(--accent)">' + esc(c.name) + '</a>' : esc(c.name)).join(' › ') + '</nav>' + body + '</main>' +
    '<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="color:var(--muted);font-size:.85rem">© 2026 TransformerPath. Directory and intelligence platform — not a transformer factory or buyer.</p></div></footer>' +
    SORT_JS + '<script src="/analytics.js?v=7" defer></script></body></html>\n';
}
function write(rel, html) { fs.mkdirSync(path.dirname(rel), { recursive: true }); fs.writeFileSync(rel, html); }

function companyTable(rows) {
  return '<table class="sortable"><thead><tr><th data-sort="text">Company</th><th data-sort="text">Country</th><th data-sort="num">Max voltage (kV)</th><th data-sort="num">Max MVA</th><th data-sort="text">Evidence</th><th data-sort="text">Last verified</th></tr></thead><tbody>' +
    rows.map((c) => '<tr><td>' + (fs.existsSync('manufacturers/' + c.slug + '/index.html') ? '<a href="/manufacturers/' + esc(c.slug) + '/" style="color:var(--accent)">' + esc(c.name) + '</a>' : esc(c.name)) + '</td><td>' + esc(c.country || 'not stated') + '</td><td>' + esc((c.voltage && c.voltage.value) || 'not stated') + '</td><td>' + esc((c.mva && c.mva.value) || 'not stated') + '</td><td>' + esc(c.evidence || 'UNKNOWN') + '</td><td>' + esc(c.last_verified || 'not stated') + '</td></tr>').join('') +
    '</tbody></table>';
}
function faqHtml(faq) {
  if (!faq || !faq.length) return '';
  return '<h2>Frequently asked questions</h2>' + faq.map((f) => '<h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p>').join('');
}
const built = [];
const skipped = [];
/* Per-page content date for the sitemap: the newest last_verified among the
 * page's own records (a real per-record data field), never the build clock.
 * Tender-buyer pages use the tender register's own "updated" field. */
function emit(family, rel, html, count, rows) {
  write(rel, html);
  let contentDate = null;
  if (family === 'tender-by-buyer') contentDate = tenderData.updated || null;
  else if (rows) rows.forEach((c) => { const d = String(c.last_verified || '').slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(d) && (!contentDate || d > contentDate)) contentDate = d; });
  built.push({ family, url: '/' + rel.replace(/index\.html$/, ''), rel, count, content_date: contentDate });
}

/* ── 1. Voltage-class hubs ─────────────────────────────────────────── */
const BANDS = [
  { slug: 'below-33-kv', title: 'Transformers Below 33 kV', test: (v) => v < 33 },
  { slug: '33-110-kv', title: '33–110 kV Class Transformers', test: (v) => v >= 33 && v < 110 },
  { slug: '110-220-kv', title: '110–220 kV Class Transformers', test: (v) => v >= 110 && v < 220 },
  { slug: '220-400-kv', title: '220–400 kV Class Transformers', test: (v) => v >= 220 && v < 400 },
  { slug: '400-500-kv', title: '400–500 kV Class Transformers', test: (v) => v >= 400 && v < 500 },
  { slug: '500-765-kv', title: '500–765 kV Class Transformers', test: (v) => v >= 500 && v < 765 },
  { slug: '765-kv-and-above', title: '765 kV and Above Transformers', test: (v) => v >= 765 },
];
const withVoltage = mfr.filter((c) => (c.voltage || {}).num != null);
for (const band of BANDS) {
  const rows = withVoltage.filter((c) => band.test(c.voltage.num)).sort((a, b) => b.voltage.num - a.voltage.num || a.name.localeCompare(b.name));
  if (rows.length < MIN) { skipped.push('voltage/' + band.slug + ' (' + rows.length + ')'); continue; }
  const url = '/manufacturers/voltage/' + band.slug + '/';
  const faq = [
    ['How many manufacturers list a maximum voltage in the ' + band.title.replace(/^Transformers /, '').replace(/ Class Transformers$/, '').replace(/ and Above Transformers$/, '+') + ' range?', 'As of ' + CHECKED + ', the TransformerPath census lists ' + rows.length + ' manufacturers whose sourced directory record states a maximum voltage in this band. Only ' + withVoltage.length + ' of ' + mfr.length + ' manufacturer records carry a numeric maximum voltage at all; the rest are not stated, never inferred.'],
    ['Is a listed maximum voltage proof a factory can build and test at that class?', 'No. The figure is the sourced directory field on the company record. Plant-level test capacity and utility approval must be verified separately with the manufacturer.'],
  ];
  const body = '<h1>' + esc(band.title) + ' (' + rows.length + ' manufacturers)</h1>' +
    '<p>As of ' + CHECKED + ', the TransformerPath census lists ' + rows.length + ' manufacturers with a sourced maximum voltage in this band, led by records in ' + esc(topCountries(rows)) + '. Only ' + withVoltage.length + ' of ' + mfr.length + ' manufacturer records state a numeric maximum voltage; manufacturers without a stated voltage are not placed in any band. Listing is not certification, ranking, plant-capability proof, or utility approval; payment never buys ranking or evidence.</p>' +
    companyTable(rows) + faqHtml(faq);
  emit('voltage-class', 'manufacturers/voltage/' + band.slug + '/index.html', page({
    url, title: band.title + ' Manufacturers', desc: rows.length + ' transformer manufacturers with a sourced maximum voltage in the ' + band.slug.replace(/-/g, ' ') + ' band, with country, MVA and evidence grade. Last checked ' + CHECKED + '.',
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: band.title }], body, faq,
  }), rows.length, rows);
}

/* ── 2. Additional type hubs (capability labels) ───────────────────── */
const EXTRA_TYPES = [
  { slug: 'hvdc-converter-transformers', title: 'HVDC Converter Transformer Manufacturers', label: 'Converter (HVDC) transformer' },
  { slug: 'instrument-transformers', title: 'Instrument Transformer Manufacturers', label: 'Instrument transformer' },
  { slug: 'shunt-reactors', title: 'Shunt Reactor Manufacturers', label: 'Shunt reactor' },
  { slug: 'pad-mounted-transformers', title: 'Pad-Mounted Transformer Manufacturers', label: 'Pad-mounted' },
  { slug: 'traction-transformers', title: 'Traction Transformer Manufacturers', label: 'Traction transformer' },
  { slug: 'furnace-transformers', title: 'Furnace Transformer Manufacturers', label: 'Furnace transformer' },
  { slug: 'autotransformers', title: 'Autotransformer Manufacturers', label: 'Autotransformer' },
  { slug: 'mobile-transformers', title: 'Mobile Transformer Manufacturers', label: 'Mobile transformer' },
  { slug: 'rectifier-transformers', title: 'Rectifier Transformer Manufacturers', label: 'Rectifier transformer' },
  { slug: 'pole-mounted-transformers', title: 'Pole-Mounted Transformer Manufacturers', label: 'Pole-mounted' },
];
const emittedTypes = [];
for (const t of EXTRA_TYPES) {
  const rows = mfr.filter((c) => labelHas(c, t.label)).sort((a, b) => a.name.localeCompare(b.name));
  if (rows.length < MIN) { skipped.push('capability/' + t.slug + ' (' + rows.length + ')'); continue; }
  emittedTypes.push(t);
  const url = '/manufacturers/capability/' + t.slug + '/';
  const faq = [
    ['How many ' + t.title.replace(/ Manufacturers$/, '').toLowerCase() + ' manufacturers does TransformerPath list?', 'As of ' + CHECKED + ', ' + rows.length + ' manufacturer records carry the sourced directory label “' + t.label + '”, with the largest groups in ' + topCountries(rows) + '.'],
    ['Does the label prove current production of this type?', 'No. The label is a sourced directory field; confirm the exact rating, standard and production slot directly with each manufacturer before an RFQ.'],
  ];
  const body = '<h1>' + esc(t.title) + ' (' + rows.length + ' tracked)</h1>' +
    '<p>As of ' + CHECKED + ', ' + rows.length + ' TransformerPath manufacturer records carry the sourced directory label “' + esc(t.label) + '”. The largest country groups are ' + esc(topCountries(rows)) + '. Sourced directory records only: listing is not certification, ranking, plant-capability proof, or utility approval.</p>' +
    companyTable(rows) + faqHtml(faq);
  emit('type (capability label)', 'manufacturers/capability/' + t.slug + '/index.html', page({
    url, title: t.title, desc: rows.length + ' manufacturers with the sourced directory label “' + t.label + '”, with country, voltage, MVA and evidence grade. Last checked ' + CHECKED + '.',
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: t.title }], body, faq,
  }), rows.length, rows);
}

/* Link the extra capability hubs from manufacturers.html (same pseo
 * inject pattern as build-programmatic-seo.js) so no hub is orphaned —
 * tests/seo-aeo.test.js requires every manufacturers/capability/ hub to
 * be linked from the directory page. */
(function injectCapabilityLinks() {
  const file = 'manufacturers.html';
  if (!emittedTypes.length || !fs.existsSync(file)) return;
  let s = fs.readFileSync(file, 'utf8');
  const html = '<section aria-label="More capability hubs" style="max-width:980px;margin:24px auto;padding:0 20px"><h2>More capability hubs</h2><p>' +
    emittedTypes.map((c) => '<a href="/manufacturers/capability/' + c.slug + '/" style="color:var(--accent);font-weight:700">' + esc(c.title) + '</a>').join(' · ') + '</p></section>';
  const block = '<!--pseo:capability-extra-->' + html + '<!--/pseo:capability-extra-->';
  if (s.includes('<!--pseo:capability-extra-->')) s = s.replace(/<!--pseo:capability-extra-->[\s\S]*?<!--\/pseo:capability-extra-->/, block);
  else if (s.includes('</main>')) s = s.replace('</main>', block + '</main>');
  else return;
  fs.writeFileSync(file, s);
})();

/* ── 3. Special-transformer type hub + type×country combos ────────── */
const special = mfr.filter((c) => typeHas(c, 'special')).sort((a, b) => a.name.localeCompare(b.name));
if (special.length >= MIN) {
  const url = '/manufacturers/special-transformers/';
  const byCountry = {};
  special.forEach((c) => { (byCountry[c.country || 'not stated'] = byCountry[c.country || 'not stated'] || []).push(c); });
  const comboLinks = Object.keys(byCountry).filter((k) => byCountry[k].length >= MIN).sort()
    .map((k) => '<a href="/manufacturers/special-transformers/' + slugify(k) + '/" style="color:var(--accent)">' + esc(k) + ' (' + byCountry[k].length + ')</a>').join(' · ');
  const faq = [
    ['How many special transformer manufacturers does TransformerPath list?', 'As of ' + CHECKED + ', ' + special.length + ' manufacturer records are classed as special transformers in the census, with the largest groups in ' + topCountries(special) + '.'],
    ['What counts as a special transformer here?', 'The census “special” class covers application-specific designs outside the power, distribution and dry-type classes — for example traction, furnace, rectifier and converter duty. Each record\'s own capability labels state the application; verify the exact duty with the manufacturer.'],
  ];
  const body = '<h1>Special Transformer Manufacturers (' + special.length + ' tracked)</h1>' +
    '<p>As of ' + CHECKED + ', the TransformerPath census classes ' + special.length + ' manufacturers as special-transformer makers — application-specific designs outside the power, distribution and dry-type classes. The largest country groups are ' + esc(topCountries(special)) + '. Sourced directory records only; listing is not a ranking.</p>' +
    (comboLinks ? '<p>By country (5+ records): ' + comboLinks + '</p>' : '') + companyTable(special) + faqHtml(faq);
  emit('type (special)', 'manufacturers/special-transformers/index.html', page({
    url, title: 'Special Transformer Manufacturers', desc: special.length + ' special transformer manufacturers (traction, furnace, rectifier, converter and other application-specific designs) with country, voltage and evidence grade. Last checked ' + CHECKED + '.',
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: 'Special Transformers' }], body, faq,
  }), special.length, special);
  Object.keys(byCountry).forEach((country) => {
    const rows = byCountry[country].slice().sort((a, b) => a.name.localeCompare(b.name));
    if (rows.length < MIN) { skipped.push('special×country/' + slugify(country) + ' (' + rows.length + ')'); return; }
    const url2 = '/manufacturers/special-transformers/' + slugify(country) + '/';
    const faq2 = [['How many special transformer manufacturers are listed in ' + country + '?', 'As of ' + CHECKED + ', ' + rows.length + ' census records classed as special transformers are based in ' + country + '.']];
    const body2 = '<h1>Special Transformers in ' + esc(country) + ' (' + rows.length + ' manufacturers)</h1>' +
      '<p>As of ' + CHECKED + ', ' + rows.length + ' TransformerPath manufacturer records based in ' + esc(country) + ' are classed as special transformers. Across the whole census, ' + special.length + ' records carry the special class, and ' + esc(topCountries(special, 1)) + ' is the largest country group. Sourced directory records only; listing is not a ranking.</p>' +
      companyTable(rows) + faqHtml(faq2);
    emit('type×country (special)', 'manufacturers/special-transformers/' + slugify(country) + '/index.html', page({
      url: url2, title: 'Special Transformer Manufacturers in ' + country, desc: rows.length + ' special transformer manufacturers in ' + country + ' with voltage, MVA and evidence grade. Last checked ' + CHECKED + '.',
      crumbs: [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: 'Special Transformers', url: '/manufacturers/special-transformers/' }, { name: country }], body: body2, faq: faq2,
    }), rows.length, rows);
  });
}

/* ── 4. Application hub (only census-supported application label) ──── */
const APP = { slug: 'renewable-energy', title: 'Transformers for Renewable Energy Applications', label: 'Renewable / application-specific transformer' };
{
  const rows = mfr.filter((c) => labelHas(c, APP.label)).sort((a, b) => a.name.localeCompare(b.name));
  if (rows.length >= MIN) {
    const url = '/manufacturers/application/' + APP.slug + '/';
    const faq = [
      ['How many manufacturers are listed for renewable-energy applications?', 'As of ' + CHECKED + ', ' + rows.length + ' manufacturer records carry the sourced directory label “' + APP.label + '”, with the largest groups in ' + topCountries(rows) + '.'],
      ['Why is there no data-centre or solar/BESS manufacturer hub here?', 'The census has no data-centre, solar or BESS application field, so a record-count hub cannot be built honestly from census data. Curated application pages for those sectors live under /applications/ and are labelled separately.'],
    ];
    const body = '<h1>' + esc(APP.title) + ' (' + rows.length + ' manufacturers)</h1>' +
      '<p>As of ' + CHECKED + ', ' + rows.length + ' TransformerPath manufacturer records carry the sourced directory label “' + esc(APP.label) + '”. The largest country groups are ' + esc(topCountries(rows)) + '. This is the only application hub generated from census labels: the census carries no data-centre, solar or BESS application field, so no count-based hub is claimed for those sectors (see the FAQ). Sourced directory records only; listing is not a ranking.</p>' +
      companyTable(rows) + faqHtml(faq);
    emit('application', 'manufacturers/application/' + APP.slug + '/index.html', page({
      url, title: APP.title, desc: rows.length + ' manufacturers with the sourced directory label “Renewable / application-specific transformer”, with country, voltage and evidence grade. Last checked ' + CHECKED + '.',
      crumbs: [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: APP.title }], body, faq,
    }), rows.length, rows);
  } else skipped.push('application/' + APP.slug + ' (' + rows.length + ')');
}

/* ── 5. Tender-by-buyer hubs ───────────────────────────────────────── */
const byBuyer = {};
tenders.forEach((t) => { if (t.buyer) (byBuyer[t.buyer] = byBuyer[t.buyer] || []).push(t); });
Object.keys(byBuyer).forEach((buyer) => {
  const rows = byBuyer[buyer].slice().sort((a, b) => String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')));
  if (rows.length < MIN) { skipped.push('tender-buyer/' + slugify(buyer) + ' (' + rows.length + ')'); return; }
  const url = '/tenders/buyer/' + slugify(buyer) + '/';
  const countries = [...new Set(rows.map((t) => t.country).filter(Boolean))].join(', ');
  const open = rows.filter((t) => ['OPEN', 'CLOSING_SOON'].includes(t.status)).length;
  const body = '<h1>Transformer Tenders from ' + esc(buyer) + ' (' + rows.length + ' records)</h1>' +
    '<p>As of ' + CHECKED + ', the TransformerPath tender register holds ' + rows.length + ' records naming ' + esc(buyer) + ' as buyer' + (countries ? ', covering ' + esc(countries) : '') + (open ? ', of which ' + open + ' are open or closing soon' : '') + '. Buyer names are shown exactly as stored in the register; similarly named buyers are not merged. Transformer scope is graded CONFIRMED / INFERRED / UNKNOWN on each record and is not a confirmed supply match unless graded CONFIRMED.</p>' +
    '<table class="sortable"><thead><tr><th data-sort="text">Tender / award</th><th data-sort="text">Country</th><th data-sort="text">Status</th><th data-sort="text">Scope</th><th data-sort="text">Deadline</th><th data-sort="text">Source</th></tr></thead><tbody>' +
    rows.map((t) => '<tr><td>' + (fs.existsSync('tenders/' + slugify(t.title) + '/index.html') ? '<a href="/tenders/' + esc(slugify(t.title)) + '/" style="color:var(--accent)">' + esc(t.title) + '</a>' : esc(t.title)) + '</td><td>' + esc(t.country || 'not stated') + '</td><td>' + esc(t.statusLabel || t.status || 'not stated') + '</td><td>' + esc(t.transformer_scope || 'UNKNOWN') + '</td><td>' + esc(t.deadline || 'not stated') + '</td><td>' + esc(t.source || 'not stated') + '</td></tr>').join('') +
    '</tbody></table>';
  emit('tender-by-buyer', 'tenders/buyer/' + slugify(buyer) + '/index.html', page({
    url, title: 'Transformer Tenders from ' + buyer, desc: rows.length + ' tender register records naming ' + buyer + ' as buyer, with country, status, scope grade and deadline. Last checked ' + CHECKED + '.',
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Tenders', url: '/tenders.html' }, { name: buyer }], body, faq: null,
  }), rows.length, rows);
});

fs.writeFileSync('data/hub-expansion-manifest.json', JSON.stringify({ generated_from: 'data/directory-index.json + data/tenders.json', last_checked_bound_to: 'data/site-stats.json updated=' + CHECKED, min_records: MIN, pages: built, skipped_below_gate: skipped }, null, 2) + '\n');
const byFamily = {};
built.forEach((b) => { byFamily[b.family] = (byFamily[b.family] || 0) + 1; });
console.log('hub-expansion built ' + built.length + ' pages:', JSON.stringify(byFamily));
built.forEach((b) => console.log('  ' + b.url + ' — ' + b.count + ' records'));
console.log('skipped below >=' + MIN + ' gate:', skipped.join('; ') || 'none');
