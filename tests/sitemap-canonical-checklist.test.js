#!/usr/bin/env node
/* Sitemap + canonical checklist (2026-12-17):
 * - section sitemaps incl. markets/tenders, index lastmod = section max
 * - every loc https apex, lowercase, no query, unique, lastmod not future
 * - sitemap-listed source pages are indexable + self-canonical
 * - search/filter surface noindex; robots points at the index
 * - capability hubs have unique titles/descriptions
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}
const today = new Date().toISOString().slice(0, 10);

const index = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const sections = [...index.matchAll(/<loc>https:\/\/transformerpath\.com\/(sitemap-[a-z0-9-]+\.xml)<\/loc>(?:<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>)?/g)]
  .map(m => ({ name: m[1], lastmod: m[2] || null }));
for (const want of ['sitemap-guides.xml', 'sitemap-markets.xml', 'sitemap-manufacturers.xml', 'sitemap-tenders.xml']) {
  check('index lists ' + want, sections.some(s => s.name === want));
}
check('every index entry has lastmod', sections.every(s => s.lastmod), JSON.stringify(sections));

let rows = [];
for (const s of sections) {
  const xml = fs.readFileSync(path.join(ROOT, s.name), 'utf8');
  const entries = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)]
    .map(m => ({ loc: m[1], lastmod: m[2], section: s.name }));
  check(s.name + ' non-empty', entries.length > 0);
  const max = entries.reduce((a, e) => (e.lastmod > a ? e.lastmod : a), '');
  check(s.name + ' index lastmod = section max (' + max + ')', s.lastmod === max, s.lastmod);
  rows = rows.concat(entries);
}
check('locs unique', new Set(rows.map(r => r.loc)).size === rows.length);
check('all locs https apex, lowercase, no query',
  rows.every(r => /^https:\/\/transformerpath\.com\//.test(r.loc) && !r.loc.includes('?') &&
    !/[A-Z]/.test(r.loc.replace('https://transformerpath.com', ''))));
check('no future lastmod', rows.every(r => r.lastmod <= today),
  rows.filter(r => r.lastmod > today).map(r => r.loc).join(', '));
check('markets section only markets', rows.filter(r => r.section === 'sitemap-markets.xml')
  .every(r => /\/markets(\.html|\/)/.test(r.loc)));
check('tenders section only tenders', rows.filter(r => r.section === 'sitemap-tenders.xml')
  .every(r => /\/tenders(\.html|\/)/.test(r.loc)));
check('guides section only guides', rows.filter(r => r.section === 'sitemap-guides.xml')
  .every(r => /\/guides(\.html|\/)/.test(r.loc)));

// Self-canonical + indexable where the source page exists in the repo
// (intel item pages are build-generated; dist gate covers those).
let checked = 0; const bad = [];
for (const r of rows) {
  const p = r.loc.replace('https://transformerpath.com/', '');
  const file = p === '' ? 'index.html' : (p.endsWith('/') ? p + 'index.html' : p);
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) continue;
  checked++;
  const html = fs.readFileSync(full, 'utf8');
  if (/name=["']robots["'][^>]*noindex/i.test(html)) bad.push(r.loc + ' noindex-listed');
  const c = html.match(/rel=["']canonical["'][^>]*href=["']([^"']+)["']/) ||
    html.match(/href=["']([^"']+)["'][^>]*rel=["']canonical["']/);
  if (!c) bad.push(r.loc + ' missing canonical');
  else if (c[1] !== r.loc) bad.push(r.loc + ' canonical->' + c[1]);
}
check('source pages self-canonical + indexable (' + checked + ' checked)', bad.length === 0, bad.slice(0, 5).join('; '));

const search = fs.readFileSync(path.join(ROOT, 'search.html'), 'utf8');
check('search page noindex,follow', /name="robots" content="noindex,follow"/.test(search));
check('search not in sitemap', !rows.some(r => r.loc.includes('/search')));
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
check('robots.txt declares sitemap index', robots.includes('Sitemap: https://transformerpath.com/sitemap.xml'));

// Capability hubs: unique title + description (not keyword-swapped duplicates)
const capDir = path.join(ROOT, 'manufacturers', 'capability');
if (fs.existsSync(capDir)) {
  const titles = new Set(); const descs = new Set(); let hubs = 0;
  for (const slug of fs.readdirSync(capDir)) {
    const f = path.join(capDir, slug, 'index.html');
    if (!fs.existsSync(f)) continue;
    hubs++;
    const html = fs.readFileSync(f, 'utf8');
    const t = (html.match(/<title>([^<]+)<\/title>/) || [])[1];
    const d = (html.match(/name="description" content="([^"]+)"/) || [])[1];
    if (t) titles.add(t);
    if (d) descs.add(d);
  }
  check('capability hubs unique titles (' + hubs + ')', titles.size === hubs);
  check('capability hubs unique descriptions (' + hubs + ')', descs.size === hubs);
}

if (failed) { console.error('SITEMAP CANONICAL CHECKLIST FAILED (' + failed + ')'); process.exit(1); }
console.log('SITEMAP CANONICAL CHECKLIST OK (' + rows.length + ' URLs, ' + sections.length + ' sections)');
