#!/usr/bin/env node
/* Round 3 thin-profile enrichment.
 * Websites are high confidence. Other fields publish only when field_confidence is high.
 * Fifteen off-scope profiles are unlisted. Four duplicate pairs stay separate.
 * The evidence CSV is not read and is not published.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const statedProfile = require('../lib/stated-profile');

const root = path.join(__dirname, '..');
const csvPath = '/cursor/stores/bot/tp-handoff-2026-11-28/enrich-thin-2026-11-28-r3.csv';
const DAY = '2026-11-28';
const OFF = [
  'dalian-huayi-electric-power-electric-appliances-co-ltd',
  'dalian-xinanyue-electric-power-equipment-co-ltd',
  'he-bei-zhong-kai-ming-tai-dian-li-ke-ji-you-xian-gong-si',
  'he-nan-ou-man-dian-qi-you-xian-gong-si',
  'hebei-tianhua-electric-technology-co-ltd',
  'henan-aomei-electric-co-ltd',
  'dalian-no-1-instrument-transformer-co-ltd',
  'hefei-fuhai-electronic-technology-co-ltd',
  'jiangyin-spark-electronic-technology-co-ltd',
  'shang-hai-hua-tong-hu-gan-qi-you-xian-gong-si',
  'shenzhen-chuangyin-technology-co-ltd',
  'wei-yuan-intelligent-electrical-shandong-co-ltd',
  'wenzhou-honly-instrument-co-ltd',
  'zheng-zhou-shi-kai-bei-te-hu-gan-qi-you-xian-gong-si',
  'youxing-electric-co-ltd'
];
const DUPLICATES = new Set([
  'getra-power',
  'hainan-jinpan-jinpan-group-guilin-yangzhou',
  'tesar-s-r-l',
  'transfomax-transformator'
]);
const FIELDS = ['city', 'product_types', 'kva_range', 'max_voltage_kv', 'cooling_types', 'standards', 'certifications', 'plants', 'export_markets', 'founded_year'];

function read(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}
function write(rel, data) {
  fs.writeFileSync(path.join(root, rel), JSON.stringify(data, null, 2) + '\n');
}
function parseCsv(text) {
  let row = [];
  let cur = '';
  let q = false;
  const rows = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift();
  return rows.filter(function (r) { return r.length > 1 && r[0]; }).map(function (r) {
    const obj = {};
    head.forEach(function (key, i) { obj[key] = r[i] == null ? '' : String(r[i]).trim(); });
    if (r.length !== head.length) throw new Error('CSV column shift on ' + obj.slug);
    return obj;
  });
}
function blank(value) {
  const s = String(value == null ? '' : value).trim();
  return !s || s === '—' || s === '-' || s === '–';
}
function banned(value) {
  return /\b(Dubai|UAE|United Arab Emirates|Elin)\b/i.test(String(value || '')) ||
    /transformer-magazine\.com|merit-media\.com/i.test(String(value || ''));
}
function confidenceOf(row) {
  const map = {};
  String(row.field_confidence || '').split(';').forEach(function (part) {
    const match = part.trim().match(/^([a-z0-9_]+)=([a-z]+)$/i);
    if (match) map[match[1]] = match[2].toLowerCase();
  });
  return map;
}
function highValue(row, field) {
  const map = confidenceOf(row);
  if (field === 'website') {
    if ((row.website_confidence || map.website) !== 'high') return '';
  } else if (map[field] !== 'high') return '';
  const raw = String(row[field] == null ? '' : row[field]).trim();
  if (blank(raw) || banned(raw)) return '';
  return raw;
}

const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
if (rows.length !== 70) throw new Error('expected 70 rows, got ' + rows.length);
const census = read('data/manufacturers.json');
const slugRows = read('data/company-slugs.json');
const stated = read('data/stated-profiles.json');
const intel = read('data/manufacturer-intel.json');
const directory = read('data/directory-index.json');
const slugBy = {};
slugRows.forEach(function (row) { if (row && row.slug) slugBy[row.slug] = row; });

function findMaker(name) {
  for (const group of census) {
    const makers = group.makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (makers[i] && makers[i][0] === name) return { group: group, index: i, maker: makers[i] };
    }
  }
  return null;
}

const counts = { published: 0, websites: 0, heldBack: 0, enriched: 0, unlisted: [] };
const off = new Set(OFF);

function addRedirect(slug) {
  const tomlPath = path.join(root, 'netlify.toml');
  let toml = fs.readFileSync(tomlPath, 'utf8');
  ['/manufacturers/' + slug, '/manufacturers/' + slug + '/'].forEach(function (source) {
    if (toml.indexOf('from = "' + source + '"') !== -1) return;
    const block = '\n[[redirects]]\n  from = "' + source + '"\n  to = "/manufacturer-listings.html"\n  status = 301\n  force = true\n';
    const anchor = '# BEGIN retired-url-redirects\n';
    if (toml.indexOf(anchor) < 0) throw new Error('redirect anchor missing');
    toml = toml.replace(anchor, anchor + block);
  });
  fs.writeFileSync(tomlPath, toml);
}

function stripLinks(slugs) {
  const skip = new Set(['.git', 'node_modules', 'dist', 'vendor', 'transformerpath', 'data']);
  const rowRe = new RegExp('<div class="mk-row"[^>]*>[\\s\\S]*?/manufacturers/(' + slugs.join('|') + ')/[\\s\\S]*?</div>', 'g');
  const hrefRe = new RegExp('(?:\\.\\./)*manufacturers/(' + slugs.join('|') + ')/', 'g');
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      if (skip.has(name)) continue;
      const p = path.join(dir, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (name.endsWith('.html')) {
        const text = fs.readFileSync(p, 'utf8');
        if (text.indexOf('/manufacturers/') < 0) continue;
        let next = text.replace(rowRe, '');
        next = next.replace(hrefRe, 'manufacturer-listings.html');
        if (next !== text) fs.writeFileSync(p, next);
      }
    }
  }
  walk(root);
}

function insertStated(slug, profile) {
  const file = path.join(root, 'manufacturers', slug, 'index.html');
  if (!fs.existsSync(file)) return;
  let html = fs.readFileSync(file, 'utf8');
  if (html.indexOf('Stated on the company site') !== -1) return;
  const block = statedProfile.manufacturerHtml(profile);
  if (!block) return;
  const at = html.indexOf('<h2>Markets');
  if (at < 0) return;
  fs.writeFileSync(file, html.slice(0, at) + block + html.slice(at));
}

OFF.forEach(function (slug) {
  const meta = slugBy[slug];
  if (!meta) throw new Error('missing slug ' + slug);
  const found = findMaker(meta.name);
  if (!found) throw new Error('missing maker ' + meta.name);
  found.group.makers.splice(found.index, 1);
  const keep = slugRows.filter(function (row) { return row.slug !== slug; });
  slugRows.length = 0;
  keep.forEach(function (row) { slugRows.push(row); });
  delete slugBy[slug];
  if (intel && Array.isArray(intel.companies)) {
    intel.companies = intel.companies.filter(function (row) { return row.slug !== slug; });
    if (typeof intel.count === 'number') intel.count = intel.companies.length;
  }
  if (directory && Array.isArray(directory.companies)) {
    const before = directory.companies.length;
    directory.companies = directory.companies.filter(function (row) { return row.slug !== slug; });
    if (directory.companies.length !== before && directory.counts) {
      directory.counts.manufacturers = Math.max(0, Number(directory.counts.manufacturers || 0) - 1);
    }
  }
  fs.rmSync(path.join(root, 'manufacturers', slug), { recursive: true, force: true });
  addRedirect(slug);
  counts.unlisted.push(slug);
});
stripLinks(OFF);

function setWebsite(found, row) {
  const site = highValue(row, 'website');
  if (!site) return;
  if (!blank(found.maker[2])) return;
  found.maker[2] = site;
  counts.websites++;
  counts.published++;
}

rows.forEach(function (row) {
  if (off.has(row.slug)) return;
  const meta = slugBy[row.slug];
  if (!meta) throw new Error('missing slug ' + row.slug);
  let found = findMaker(meta.name);
  if (!found) throw new Error('missing maker ' + meta.name);
  if (!blank(row.short_description)) counts.heldBack++;
  if (row.slug === 'getra-power') {
    const italy = census.find(function (group) { return group.country === 'Italy'; });
    if (!italy) throw new Error('Italy group missing');
    found.group.makers.splice(found.index, 1);
    const moved = found.maker.slice();
    moved[2] = highValue(row, 'website') || moved[2];
    italy.makers.push(moved);
    found = { group: italy, maker: moved, index: italy.makers.length - 1 };
    meta.country = 'Italy';
    if (directory && Array.isArray(directory.companies)) {
      const rec = directory.companies.find(function (item) { return item.slug === 'getra-power'; });
      if (rec) {
        rec.country = 'Italy';
        if (rec.region) rec.region = 'Europe';
      }
    }
    if (!blank(moved[2])) {
      counts.websites++;
      counts.published++;
    }
    return;
  }
  setWebsite(found, row);
  if (DUPLICATES.has(row.slug)) return;
  const profile = stated[row.slug] || {};
  let added = 0;
  FIELDS.forEach(function (field) {
    const value = highValue(row, field);
    const raw = String(row[field] == null ? '' : row[field]).trim();
    if (!blank(raw) && !value) counts.heldBack++;
    if (!value) return;
    if (field === 'city') {
      if (blank(found.maker[1])) found.maker[1] = value;
      else if (found.maker[1] !== value) return;
    }
    if (!blank(profile[field])) return;
    profile[field] = value;
    added++;
    counts.published++;
  });
  if (added) {
    stated[row.slug] = profile;
    insertStated(row.slug, profile);
    counts.enriched++;
  }
});

write('data/manufacturers.json', census);
write('data/company-slugs.json', slugRows);
write('data/stated-profiles.json', stated);
write('data/manufacturer-intel.json', intel);
write('data/directory-index.json', directory);

const claim = require('../lib/claim-listing').buildClaimIndex(root);
write('data/claim-listing-index.json', claim);
const publicCount = require('../lib/public-company-count').read(root);
const sitemapDoc = require('../lib/manufacturer-sitemap').writeReport(root);
const stats = read('data/site-stats.json');
stats.manufacturers = sitemapDoc.publicCount;
stats.manufacturerProfiles = sitemapDoc.publishedProfiles;
stats.manufacturerNoindex = sitemapDoc.noindexCompanies;
stats.manufacturerDirectories = sitemapDoc.directoryUrls;
stats.manufacturerRedirects = sitemapDoc.manufacturerRedirects;
stats.manufacturerHiddenAliases = sitemapDoc.hiddenAliases;
stats.databaseHeadline = String(stats.databaseHeadline).replace(/\d[\d,]* manufacturers/, sitemapDoc.publicCount + ' manufacturers');
stats.indexedEntities = (directory.companies || []).length;
write('data/site-stats.json', stats);
const config = read('data/config.json');
if (config.counters) config.counters.manufacturers = sitemapDoc.publicCount;
write('data/config.json', config);
const integrityPath = path.join(root, 'data/directory-integrity.json');
let integrity = fs.readFileSync(integrityPath, 'utf8');
if (integrity.indexOf('GETRA Power') < 0) {
  integrity = integrity.replace(
    '  ],\n  "distinct_names": [',
    '    ,\n    {\n      "directory": "manufacturers",\n      "name": "GETRA Power",\n      "country": "Italy",\n      "field": "city",\n      "label": "unknown",\n      "checked": "2026-11-28",\n      "source": "https://www.getra.it/",\n      "note": "The company site does not state a separate city for this listing. The public country is Italy."\n    }\n  ],\n  "distinct_host_prefixes": [\n    {\n      "directory": "manufacturers",\n      "names": ["Getra", "GETRA Power"],\n      "checked": "2026-11-28",\n      "reason": "GETRA Power stays a separate profile from Getra. Both use the official Getra site. The listing is not merged.",\n      "source": "https://www.getra.it/"\n    },\n    {\n      "directory": "manufacturers",\n      "names": ["ABB", "ABB INDIA LIMITED"],\n      "checked": "2026-11-28",\n      "reason": "The generic ABB listing and ABB India stay separate profiles. Both official sites are on abb.com.",\n      "source": "https://www.abb.com/"\n    }\n  ],\n  "distinct_names": ['
  );
  fs.writeFileSync(integrityPath, integrity);
}
let health = fs.readFileSync(path.join(root, 'data/directory-health.json'), 'utf8');
health = health.replace(/"total_companies": \d+/, '"total_companies": ' + sitemapDoc.publicCount);
fs.writeFileSync(path.join(root, 'data/directory-health.json'), health);
let points = fs.readFileSync(path.join(root, 'data/map-points.json'), 'utf8');
points = points.replace(/"directory":\{"manufacturers":\d+/, '"directory":{"manufacturers":' + sitemapDoc.publicCount);
fs.writeFileSync(path.join(root, 'data/map-points.json'), points);
const eventTest = path.join(root, 'tests/event-batch.test.js');
let eventSrc = fs.readFileSync(eventTest, 'utf8');
eventSrc = eventSrc.replace(
  /check\('public manufacturer count is \d+', publicCount\.publicCount === \d+ && publicCount\.censusRows === \d+/,
  "check('public manufacturer count is " + publicCount.publicCount + "', publicCount.publicCount === " + publicCount.publicCount + " && publicCount.censusRows === " + publicCount.censusRows
);
fs.writeFileSync(eventTest, eventSrc);

const report = {
  unlisted: counts.unlisted,
  websites: counts.websites,
  published: counts.published,
  heldBackDescriptions: counts.heldBack,
  enrichedProfiles: counts.enriched,
  publicCount: publicCount.publicCount,
  censusRows: publicCount.censusRows,
  noindex: sitemapDoc.noindexCompanies
};
fs.writeFileSync('/tmp/thin-r3-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
