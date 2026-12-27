#!/usr/bin/env node
/* build-sitemap.js — sitemap from published HTML on disk.
 * Skips noindex, refresh stubs, iCloud conflict copies, admin/_partials,
 * fo-verify.html and yandex_3a60c13f0b62b4c1.html (verification files, served unchanged), and the legacy
 * /transformerpath/ copy (those URLs 301 or noindex).
 * lastmod is the content date from lib/sitemap-dates.js. Never the build clock.
 * Run: node build-sitemap.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const dates = require('./lib/sitemap-dates');
const { permanentMap } = require('./lib/site-redirects');
const manufacturerSitemap = require('./lib/manufacturer-sitemap');
const sitemapSplit = require('./lib/sitemap-split');

const ROOT = __dirname;
const SKIP_DIR = new Set([
  '.git', 'node_modules', '.cursor', 'admin', '_partials', 'functions', 'dist',
  'transformerpath', 'transformerpath-site', 'archive', '_private', '_docs', 'tests'
]);
const SKIP_FILE = new Set(['404.html', 'offline.html', 'admin.html', 'fo-verify.html', 'yandex_3a60c13f0b62b4c1.html']);
const ICLOUD = / \d+\.[^/]+$/;

function shouldSkipFile(name) {
  if (!name.endsWith('.html')) return true;
  if (name.charAt(0) === '_' || name.charAt(0) === '.') return true;
  if (SKIP_FILE.has(name)) return true;
  if (ICLOUD.test(name)) return true;
  return false;
}

function isIndexable(filePath) {
  let html = '';
  try { html = fs.readFileSync(filePath, 'utf8'); } catch (e) { return false; }
  if (/<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return false;
  if (/http-equiv=["']refresh["']/i.test(html)) return false;
  return true;
}

function toUrl(rel) {
  const posix = rel.split(path.sep).join('/');
  if (posix === 'index.html') return 'https://transformerpath.com/';
  if (posix.endsWith('/index.html')) {
    return 'https://transformerpath.com/' + posix.slice(0, -'index.html'.length);
  }
  return 'https://transformerpath.com/' + posix;
}

function walk(dir, out) {
  let names;
  try { names = fs.readdirSync(dir); } catch (e) { return; }
  for (const name of names) {
    if (SKIP_DIR.has(name)) continue;
    const p = path.join(dir, name);
    let st;
    try { st = fs.statSync(p); } catch (e) { continue; }
    if (st.isDirectory()) walk(p, out);
    else if (st.isFile() && !shouldSkipFile(name) && isIndexable(p)) {
      out.push({ rel: path.relative(ROOT, p).split(path.sep).join('/'), loc: toUrl(path.relative(ROOT, p)) });
    }
  }
}

function publicPath(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

/* Past event editions stay reachable from their series hub but leave the
 * sitemap: only active/upcoming editions and series hubs are submitted.
 * The end date comes from the canonical register, never the page title. */
const pastEventSlugsCache = {};
function pastEventSlugs(today) {
  const day = today || require('./lib/event-display').dubaiToday();
  if (pastEventSlugsCache[day]) return pastEventSlugsCache[day];
  const out = new Set();
  try {
    const canon = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'events-canonical.json'), 'utf8'));
    (canon.canonical_editions || []).forEach(function (ev) {
      const end = ev && (ev.end || ev.e);
      if (ev && ev.id && /^\d{4}-\d{2}-\d{2}$/.test(String(end || '')) && end < day) out.add(ev.id);
    });
  } catch (e) { /* no register: omit nothing */ }
  pastEventSlugsCache[day] = out;
  return out;
}
function isPastEventPage(rel, today) {
  const m = String(rel || '').match(/^events\/([a-z0-9-]+)\/index\.html$/);
  return !!(m && pastEventSlugs(today).has(m[1]));
}

function rowDecision(rel, lastmod) {
  if (isPastEventPage(rel)) return 'omit';
  if (lastmod) return 'include';
  if (String(rel || '').indexOf('tenders/') === 0) return 'omit';
  return 'missing';
}

function writeSitemap() {
  const dated = dates.load();
  const redirected = permanentMap(ROOT);
  const census = manufacturerSitemap.readCensus(ROOT);
  const published = new Set(census.published);
  const rows = [];
  walk(ROOT, rows);
  const seen = new Set();
  const unique = [];
  const missing = [];
  const omitted = [];
  let redirectSkips = 0;
  let groupSkips = 0;
  let futureCaps = 0;
  rows.sort(function (a, b) { return a.loc.localeCompare(b.loc); }).forEach(function (r) {
    if (seen.has(r.loc)) return;
    if (r.loc.indexOf('/transformerpath/') !== -1) return;
    seen.add(r.loc);
    if (redirected.has(publicPath(r.rel))) {
      redirectSkips++;
      return;
    }
    if (manufacturerSitemap.kindForRel(r.rel, published) === 'group') {
      groupSkips++;
      return;
    }
    const lastmod = dates.dateFor(r.rel, dated, dated.pages);
    const decision = rowDecision(r.rel, lastmod);
    if (decision === 'omit') {
      omitted.push(r.rel);
      return;
    }
    if (decision === 'missing') {
      missing.push(r.rel);
      return;
    }
    var top = r.rel.split('/')[0];
    var section = ['manufacturers','accessories','events','grids','directory','guides','intel','markets','tenders'].indexOf(top) !== -1 ? top
      : (/^intel(-|\.html)/.test(r.rel) ? 'intel'
        : (r.rel === 'markets.html' ? 'markets'
          : (r.rel === 'tenders.html' ? 'tenders' : 'core')));
    // A future lastmod (year-only source dates encoded as Dec 31) is an
    // invalid freshness signal; the page exists today, so cap at today.
    var capped = lastmod;
    var today = new Date().toISOString().slice(0, 10);
    if (capped > today) { capped = today; futureCaps++; }
    unique.push({ rel: r.rel, loc: r.loc, lastmod: capped, section: section });
  });
  /* Intel item pages: emit from the generator's own register
   * (data/intel-item-pages.json, rel -> source date) instead of relying
   * only on the disk walk and the date cache, which left
   * sitemap-intel.xml holding just the legacy archive URLs. The register
   * is written by build-intel-item-pages.js earlier in the build chain.
   * Rows the walk already found are kept; register rows fill the gaps. */
  try {
    const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'intel-item-pages.json'), 'utf8'));
    const have = {};
    unique.forEach(function (r) { have[r.loc] = 1; });
    let intelAdded = 0;
    Object.keys(reg.pages || {}).forEach(function (rel) {
      if (!/^intel\/\d{4}\/\d{2}\/[^/]+\/index\.html$/.test(rel)) return;
      const loc = toUrl(rel);
      if (have[loc]) return;
      if (redirected.has(publicPath(rel))) return;
      if (!fs.existsSync(path.join(ROOT, rel))) return;
      let lastmod = String(reg.pages[rel] || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) return;
      const today = new Date().toISOString().slice(0, 10);
      if (lastmod > today) lastmod = today;
      unique.push({ rel: rel, loc: loc, lastmod: lastmod, section: 'intel' });
      have[loc] = 1;
      intelAdded++;
    });
    if (intelAdded) console.log('sitemap added ' + intelAdded + ' Intel item pages from the register');
  } catch (e) { /* no register: walk rows only */ }
  if (omitted.length) {
    console.log('sitemap omitted ' + omitted.length + ' undated tender / past event pages:');
    omitted.forEach(function (m) { console.log('  ' + m); });
  }
  if (missing.length) {
    console.error('sitemap lastmod missing for ' + missing.length + ' pages (no source date, no cache):');
    missing.slice(0, 30).forEach(function (m) { console.error('  ' + m); });
    process.exit(1);
  }
  if (!dated.fromCache) {
    const cachePath = path.join(ROOT, 'data', 'sitemap-content-dates.json');
    const doc = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    const pages = {};
    unique.forEach(function (r) { pages[r.rel] = r.lastmod; });
    doc.pages = pages;
    fs.writeFileSync(cachePath, JSON.stringify(doc, null, 2) + '\n');
  }
  const planned = sitemapSplit.plan(unique, { bySection: true });
  const keep = {};
  planned.files.forEach(function (file) { keep[file.name] = 1; });
  planned.files.forEach(function (file) {
    fs.writeFileSync(path.join(ROOT, file.name), file.xml);
  });
  fs.readdirSync(ROOT).forEach(function (name) {
    if (/^sitemap-[a-z0-9-]+\.xml$/.test(name) && !keep[name]) fs.unlinkSync(path.join(ROOT, name));
  });
  const distinct = {};
  unique.forEach(function (r) { distinct[r.lastmod] = 1; });
  if (futureCaps) console.log('sitemap capped ' + futureCaps + ' future lastmod dates at today');
  if (redirectSkips) console.log('sitemap skipped ' + redirectSkips + ' URLs that 301');
  if (groupSkips) console.log('sitemap skipped ' + groupSkips + ' group or alias profiles that are not census companies');
  manufacturerSitemap.writeReport(ROOT);
  console.log('sitemap.xml wrote ' + unique.length + ' URLs as ' + planned.kind + ' (' + planned.files.length + ' file' + (planned.files.length === 1 ? '' : 's') + '), ' + Object.keys(distinct).length + ' distinct lastmod dates');
  return unique.length;
}

if (require.main === module) writeSitemap();
module.exports = writeSitemap;
module.exports.rowDecision = rowDecision;
module.exports.isPastEventPage = isPastEventPage;
module.exports.pastEventSlugs = pastEventSlugs;
