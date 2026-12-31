#!/usr/bin/env node
/* Generate permanent /intel/YYYY/MM/<slug>/ pages from data/intel.json
 * plus the /intel/ archive index, and link the latest 50 from intel.html.
 * Idempotent; stale generated pages are removed. Run after build-intel-news. */
'use strict';
const fs = require('fs');
const path = require('path');
const { selectItems, renderItem, renderIndex, slugify } = require('./lib/intel-item-pages');

const doc = JSON.parse(fs.readFileSync('data/intel.json', 'utf8'));
const items = selectItems(doc);

/* Related links (2026-12-26, FIX-ALL Stream D). Census V4 section 2: every
 * Intel item sat at <=2 inlinks and item pages linked only to generic hubs.
 * Each item now links (a) to the directory profiles of the companies it
 * names and (b) to sibling items. Company matches are data-derived only:
 * the record's own buyer/awardee fields, plus census company names found
 * verbatim (word-boundary, normalised) in the title or summary, resolved
 * through data/company-slugs.json and only when the profile page exists.
 * Siblings: same country first, then same region, nearest in date first. */
function normName(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
const companyRows = (function () {
  try { return JSON.parse(fs.readFileSync('data/company-slugs.json', 'utf8')); }
  catch (e) { return []; }
})().filter(function (row) {
  return row && row.slug && row.name && normName(row.name).length >= 5 &&
    fs.existsSync('manufacturers/' + row.slug + '/index.html');
}).map(function (row) { return { slug: row.slug, name: row.name, norm: normName(row.name) }; })
  .sort(function (a, b) { return b.norm.length - a.norm.length; });
const utilitiesBySlug = Object.fromEntries((JSON.parse(fs.readFileSync('data/utility-listings.json', 'utf8')).companies || []).filter(row => row && row.slug && row.name && row.directory_publish === true).map(row => [row.slug, row]));
// Existing strategic profiles have fixed, verified canonical paths but are not
// extra utility-listings rows. Never create a duplicate utility identity.
for (const [slug,name] of Object.entries({'senelec':'Senelec','powergrid-grid-india-nldc':'POWERGRID (India)'})) {
  if (fs.existsSync('utilities/' + slug + '/index.html')) utilitiesBySlug[slug] = {slug,name};
}
const epcsBySlug = Object.fromEntries((JSON.parse(fs.readFileSync('data/epc-contractors.json','utf8')).companies || []).filter(row => row && row.slug && row.name && row.directory_publish === true).map(row => [row.slug,row]));
const rawByUrl = {};
Object.keys(doc || {}).forEach(function (region) {
  ((doc[region] || {}).items || []).forEach(function (it) { if (it && it.url) rawByUrl[it.url] = it; });
});
function companiesFor(it) {
  const raw = rawByUrl[it.url] || {};
  const named = [raw.awardee, raw.buyer].filter(Boolean).map(normName);
  const text = ' ' + normName(it.title + ' ' + it.snippet) + ' ';
  const out = [];
  companyRows.forEach(function (row) {
    if (out.length >= 6) return;
    if (named.indexOf(row.norm) !== -1 || text.indexOf(' ' + row.norm + ' ') !== -1) {
      if (!out.some(function (c) { return c.slug === row.slug; })) out.push({ slug: row.slug, name: row.name });
    }
  });
  (Array.isArray(raw.related_utility_slugs) ? raw.related_utility_slugs : []).forEach(function (slug) {
    const row = utilitiesBySlug[slug];
    // Utility profiles are generated later in the production build; only explicit publish-eligible canonical slugs qualify.
    if (row && /^[a-z0-9-]+$/.test(slug)) {
      out.push({ slug: slug, name: row.name, href: '/utilities/' + slug + '/' });
    }
  });
  (Array.isArray(raw.related_epc_slugs) ? raw.related_epc_slugs : []).forEach(function (slug) {
    const row = epcsBySlug[slug];
    if (row && /^[a-z0-9-]+$/.test(slug)) out.push({slug:slug,name:row.name,href:'/epc/' + slug + '/'});
  });
  return out;
}
function siblingsFor(it) {
  const pool = items.filter(function (o) { return o !== it; });
  const byProximity = function (a, b) {
    return Math.abs(new Date(a.date) - new Date(it.date)) - Math.abs(new Date(b.date) - new Date(it.date));
  };
  const sameCountry = it.country ? pool.filter(function (o) { return o.country === it.country; }).sort(byProximity) : [];
  const sameRegion = pool.filter(function (o) { return o.region === it.region && sameCountry.indexOf(o) === -1; }).sort(byProximity);
  return sameCountry.concat(sameRegion).slice(0, 5)
    .map(function (o) { return { path: o.path, title: o.title, date: o.date }; });
}

// Remove previously generated tree, then rewrite (keeps deletions honest).
fs.rmSync('intel', { recursive: true, force: true });
const manifest = {};
items.forEach(function (it) {
  const countrySlug = it.country ? slugify(it.country) : '';
  const countryHref = countrySlug && fs.existsSync('manufacturers/' + countrySlug + '.html')
    ? '/manufacturers/' + countrySlug + '.html' : '';
  fs.mkdirSync(path.dirname(it.rel), { recursive: true });
  fs.writeFileSync(it.rel, renderItem(it, countryHref, { companies: companiesFor(it), items: siblingsFor(it) }));
  manifest[it.rel] = it.date;
});
fs.mkdirSync('intel', { recursive: true });
fs.writeFileSync('intel-archive.html', renderIndex(items));
manifest['intel-archive.html'] = items.length ? items[0].date : '2026-12-12';
fs.writeFileSync('data/intel-item-pages.json', JSON.stringify({
  note: 'Generated by build-intel-item-pages.js. rel -> source date, for sitemap lastmod.',
  count: items.length,
  pages: manifest,
  source_items: items.map(it => ({url: it.url, title: it.title, date: it.date, path: it.path}))
}, null, 2) + '\n');

// Link latest 50 from intel.html (marker block, idempotent).
let intel = fs.readFileSync('intel.html', 'utf8');
intel = intel.replace(/<!--TP_INTEL_ITEM_PAGES-->[\s\S]*?<!--\/TP_INTEL_ITEM_PAGES-->/g, '');
const latest = items.slice(0, 50);
const block = '<!--TP_INTEL_ITEM_PAGES--><section aria-label="Latest Intel item pages" style="max-width:900px;margin:32px auto;padding:0 20px">' +
  '<h2>Latest Intel items</h2><ul>' +
  latest.map(function (it) {
    return '<li><time datetime="' + it.date + '">' + it.date + '</time> <a href="' + it.path + '">' +
      it.title.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</a></li>';
  }).join('') +
  '</ul><p><a href="/intel-archive.html">All Intel item pages</a></p></section><!--/TP_INTEL_ITEM_PAGES-->';
if (/<\/main>/i.test(intel)) intel = intel.replace(/<\/main>/i, block + '</main>');
else intel = intel.replace(/<\/body>/i, block + '</body>');
/* intel/ now exists, so intel.html is a directory-shadow page: its
 * links and assets must be root-absolute (tests/directory-relative-links.js). */
intel = require('./lib/shadow-asset-paths').rootAbsoluteAssets(intel);
fs.writeFileSync('intel.html', intel);
console.log('intel item pages: ' + items.length + ' + archive index; latest 50 linked from intel.html');
