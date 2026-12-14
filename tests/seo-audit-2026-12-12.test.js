#!/usr/bin/env node
/* External SEO audit 2026-12-12 fixes: buyer-first snippets, guide
 * TechArticle/byline/H2s, intel item pages, section sitemaps, headings. */
'use strict';
const fs = require('fs');
const catalog = require('../lib/seo-catalog');
const schema = require('../lib/seo-schema');
const intelPages = require('../lib/intel-item-pages');
const split = require('../lib/sitemap-split');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); } else console.log('ok ' + msg);
}

const cat = catalog.create();
const atlas = catalog.draft('manufacturers/atlas-transformer/index.html',
  fs.readFileSync('manufacturers/atlas-transformer/index.html', 'utf8'), cat);
check(!/Claim this free profile|Featured placement|get Verified/.test(atlas.draftDesc),
  'manufacturer snippet has no claim/Featured/Verified upsell: ' + atlas.draftDesc);
check(/official website/.test(atlas.draftDesc), 'manufacturer snippet mentions official website');

const canada = catalog.draft('manufacturers/canada.html',
  fs.readFileSync('manufacturers/canada.html', 'utf8'), cat);
check(/^\d+ transformer manufacturers listed in Canada/.test(canada.draftDesc),
  'country snippet leads with real count: ' + canada.draftDesc);
check(/Atlas Transformer/.test(canada.draftDesc), 'country snippet names listed makers');

const guide = catalog.draft('guides/dissolved-gas-analysis/index.html',
  fs.readFileSync('guides/dissolved-gas-analysis/index.html', 'utf8'), cat);
const tech = guide.nodes.find(function (n) { return n['@type'] === 'TechArticle'; });
check(!!tech, 'guide has TechArticle node');
check(tech && tech.author.name === 'TransformerPath Team', 'guide author is brand desk');
check(tech && tech.datePublished === '2026-10-26' && tech.dateModified === '2026-12-12',
  'guide dates are real recorded dates');
const guideHtml = fs.readFileSync('guides/dissolved-gas-analysis/index.html', 'utf8');
check(/guide-byline/.test(guideHtml) && /TransformerPath Team/.test(guideHtml), 'guide visible byline');
check((guideHtml.match(/<h2/g) || []).length >= 5, 'guide has section H2s');

const site = schema.siteNodes();
check(site[0].sameAs.indexOf('https://x.com/transformerpath') !== -1, 'Organization sameAs includes X');

const items = intelPages.selectItems(JSON.parse(fs.readFileSync('data/intel.json', 'utf8')));
check(items.length >= 300, 'intel item pages selected: ' + items.length);
check(items.every(function (it) { return /^\/intel\/\d{4}\/\d{2}\/[a-z0-9-]+\/$/.test(it.path); }),
  'intel item paths are permanent dated URLs');
check(new Set(items.map(function (it) { return it.path; })).size === items.length, 'intel item paths unique');
const rendered = intelPages.renderItem(items[0], '');
check(/tp-intel-date/.test(rendered) && /original source/.test(rendered), 'intel item page carries source/date');

const planned = split.plan([
  { loc: 'https://transformerpath.com/', lastmod: '2026-12-11', section: 'core' },
  { loc: 'https://transformerpath.com/events/x/', lastmod: '2026-12-11', section: 'events' },
  { loc: 'https://transformerpath.com/guides/y/', lastmod: '2026-12-12', section: 'guides' }
], { bySection: true });
check(planned.kind === 'index', 'section sitemap is an index');
check(planned.files.some(function (f) { return f.name === 'sitemap-events.xml'; }), 'events sitemap section');
check(planned.files.some(function (f) { return f.name === 'sitemap-guides.xml'; }), 'guides sitemap section');

const manuf = fs.readFileSync('manufacturers.html', 'utf8');
check(/<div class="ctry-head"><span class="flag">[^<]*<\/span><h2/.test(manuf),
  'manufacturers country sections are H2');
const enlit = require('../lib/event-enlit-registration');
const hub = enlit.registration({ id: 'enlit-europe-2027', date_status: 'CONFIRMED', city: 'Paris', start: '2027-11-16', end: '2027-11-18' }, '2026-12-12', 'events_hub');
check(/^<aside/.test(hub) && !/<h2/.test(hub), 'featured event on hub is aside, not H2');

if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('seo audit 2026-12-12 ok');
