#!/usr/bin/env node
/* Live bugs found 2026-12-13: future-dated Intel (year-only sources
 * encoded as YYYY-12-31), manufacturers 89 vs 90/92 country counts and
 * per-country count mismatches, missing manufacturers freshness stamp. */
'use strict';
const fs = require('fs');
const { parseIntelDate, isPastDay } = require('../lib/intel-date');
const intelPages = require('../lib/intel-item-pages');
const pcc = require('../lib/public-company-count');
const geo = require('../lib/directory-geo');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); } else console.log('ok ' + msg);
}
const TODAY = new Date().toISOString().slice(0, 10);

/* --- Intel date precision --- */
let p = parseIntelDate('ZfK · 2026 [de]');
check(p.iso === '2026' && p.precision === 'year' && p.label === '2026',
  'year-only source encodes as YYYY, never YYYY-12-31');
p = parseIntelDate('Energía Estratégica · Ene 2026 [es]');
check(p.iso === '2026-01' && p.precision === 'month', 'Spanish month Ene 2026 parses as month precision');
p = parseIntelDate('Andina · 12 dic 2026 [es]');
check(p.iso === '2026-12-12' && p.precision === 'day', 'Spanish day date parses');
p = parseIntelDate('CEEC · 7 Dec 2026');
check(p.iso === '2026-12-07' && p.precision === 'day', 'English day date parses');
check(!isPastDay('2026', TODAY) && !isPastDay('2026-01', TODAY) && !isPastDay('2999-01-01', TODAY),
  'isPastDay rejects year/month encodings and future days');

/* No public Intel date may be a future calendar day. */
const intel = JSON.parse(fs.readFileSync('data/intel.json', 'utf8'));
let future = 0; let sentinel = 0;
Object.values(intel).forEach(function (bucket) {
  ((bucket && bucket.items) || []).forEach(function (it) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(it.date_iso || '') && it.date_iso > TODAY) future++;
    if (it.date_iso === '2026-12-31') sentinel++;
  });
});
check(future === 0, 'intel.json has no future-dated items (' + future + ')');
check(sentinel === 0, 'intel.json has no 2026-12-31 year sentinel');

const feed = JSON.parse(fs.readFileSync('data/intel-feed-ui.json', 'utf8'));
const feedFuture = (feed.posts || []).filter(function (post) {
  return /^\d{4}-\d{2}-\d{2}$/.test(post.dateIso || '') && post.dateIso > TODAY;
});
check(feedFuture.length === 0, 'intel-feed-ui has no future-dated posts (' + feedFuture.length + ')');
check((feed.posts || []).every(function (post) {
  return post.datePrecision !== 'year' || /^\d{4}$/.test(post.dateIso || '');
}), 'year-precision feed posts encode as YYYY');

const items = intelPages.selectItems(intel, TODAY);
check(items.length > 300, 'intel item pages still selected: ' + items.length);
check(items.every(function (it) { return it.date <= TODAY; }),
  'no intel item page is future-dated; latest is ' + (items[0] && items[0].date));
const synthetic = intelPages.selectItems({ RoW: { items: [
  { title: 'Year only item with a long enough snippet to qualify for a page here today now',
    snippet: Array(45).fill('word').join(' '), src: 'X · 2026', url: 'https://example.com/a', date_iso: '2026' },
  { title: 'Future day item with a long enough snippet to qualify for a page here today',
    snippet: Array(45).fill('word').join(' '), src: 'X · 31 Dec 2026', url: 'https://example.com/b', date_iso: '2026-12-31' }
] } }, '2026-12-13');
check(synthetic.length === 0, 'year-only and future-day items get no dated item page');

const intelHtml = fs.readFileSync('intel.html', 'utf8');
check(intelHtml.indexOf('datetime="2026-12-31"') === -1,
  'intel.html latest list has no 2026-12-31 entry');

/* --- Manufacturing country count: one sovereign definition --- */
const census = JSON.parse(fs.readFileSync('data/manufacturers.json', 'utf8'));
const countries = pcc.namedCountryCount(census);
const places = pcc.namedPlaceCount(census);
check(countries === 90, 'sovereign manufacturing countries = 90 (got ' + countries + ')');
check(places === 92, 'named place groups incl. Hong Kong/GCC = 92 (got ' + places + ')');
check(JSON.stringify(pcc.nonCountryPlaceNames(census).sort()) === JSON.stringify(['GCC', 'Hong Kong']),
  'non-country groups are GCC and Hong Kong');
check(!pcc.isManufacturingCountry('GCC') && !pcc.isManufacturingCountry('Hong Kong') &&
  !pcc.isManufacturingCountry('—') && pcc.isManufacturingCountry('Panama') &&
  pcc.isManufacturingCountry('Costa Rica'), 'isManufacturingCountry definition');

const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const cfg = JSON.parse(fs.readFileSync('data/config.json', 'utf8'));
check(stats.manufacturingCountries === countries, 'site-stats manufacturingCountries = ' + countries);
check(cfg.counters.manufacturingCountries === countries, 'config manufacturingCountries = ' + countries);

const manuf = fs.readFileSync('manufacturers.html', 'utf8');
check(manuf.indexOf('across ' + countries + ' countries') !== -1, 'manufacturers hero says ' + countries + ' countries');
check(manuf.indexOf('<b>' + countries + '</b><small>Manufacturing countries') !== -1,
  'manufacturers stat tile says ' + countries);
check(manuf.indexOf('across ' + countries + ' manufacturing countries') !== -1,
  'manufacturers showing line says ' + countries);
check(!/across (89|92) (manufacturing )?countries/.test(manuf), 'no stale 89/92 country claim on manufacturers.html');
const schemaMatch = manuf.match(/data-tp-directory-schema="1">([\s\S]*?)<\/script>/);
const schema = schemaMatch ? JSON.parse(schemaMatch[1]) : null;
const collection = schema && schema['@graph'][0];
check(!!collection && collection.description.indexOf('across ' + countries + ' countries') !== -1,
  'directory schema description says ' + countries + ' countries');
check(!!collection && collection.mainEntity.numberOfItems === places &&
  collection.mainEntity.itemListElement.length === places,
  'schema ItemList covers all ' + places + ' named place pages');
check(manuf.indexOf('sovereignCountries(list)') !== -1,
  'client-side stats use the sovereign-country definition');

/* --- Freshness stamp --- */
check(/Directory data as of <time data-stat="updated" datetime="\d{4}-\d{2}-\d{2}">/.test(manuf),
  'manufacturers.html carries a dated freshness stamp');
check(manuf.indexOf('not counted as countries') !== -1,
  'freshness stamp explains Hong Kong/GCC exclusion');

/* --- Per-country counts agree: board/jump/geo/country page --- */
const model = geo.loadModel();
const geoByCountry = {};
model.countries.forEach(function (row) { geoByCountry[row.country] = row.count; });
['Brazil', 'Germany', 'Colombia', 'Portugal', 'USA', 'Argentina', 'Peru', 'Mexico'].forEach(function (name) {
  const occurrences = manuf.match(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\((\\d+)\\)', 'g')) || [];
  const values = Array.from(new Set(occurrences.map(function (s) { return Number(s.match(/\d+/)[0]); })));
  check(values.length === 1 && values[0] === geoByCountry[name],
    name + ' count agrees everywhere on manufacturers.html: ' + values.join('/') +
    ' vs geo ' + geoByCountry[name]);
});
const brazilPage = fs.readFileSync('manufacturers/brazil.html', 'utf8');
check(brazilPage.indexOf('lead">' + geoByCountry.Brazil + ' manufacturer') !== -1,
  'Brazil country page lead count = ' + geoByCountry.Brazil);

if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('live bugs 2026-12-13 ok');
