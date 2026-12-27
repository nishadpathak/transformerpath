#!/usr/bin/env node
/* Intel quick wins: CollectionPage/ItemList schema on intel.html, RSS items
 * linking to the TransformerPath record, the Intel Pro waitlist form, honest
 * archive copy, and region headings with stable anchors.
 * Run: node tests/intel-quick-wins.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = function (f) { return fs.readFileSync(path.join(root, f), 'utf8'); };
const { buildIntelSchema, injectIntelSchema, intelItems } = require('../lib/intel-schema');
const snap = require('../build-intel-feed-snapshot');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

/* --- Schema ------------------------------------------------------------ */
const intel = read('intel.html');
const ldBlocks = [...intel.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .map(function (m) { return JSON.parse(m[1]); });
check(ldBlocks.length >= 1, 'intel.html carries JSON-LD (' + ldBlocks.length + ' block(s), all valid JSON)');
const collection = ldBlocks.find(function (b) { return b['@type'] === 'CollectionPage'; });
check(!!collection, 'intel.html JSON-LD is a CollectionPage');
check(collection && collection.url === 'https://transformerpath.com/intel.html', 'CollectionPage url is the canonical intel page');
const list = collection && collection.mainEntity;
check(list && list['@type'] === 'ItemList' && list.itemListElement.length > 0, 'CollectionPage mainEntity is a non-empty ItemList');
const postIds = new Set([...intel.matchAll(/<article class="intel-post"[^>]*\bid="([^"]+)"/g)].map(function (m) { return m[1]; }));
check(list && list.itemListElement.every(function (it, i) {
  return it['@type'] === 'ListItem' && it.position === i + 1 && it.name &&
    it.url.indexOf('https://transformerpath.com/intel.html#') === 0 &&
    postIds.has(it.url.split('#')[1]);
}), 'every ItemList entry names a rendered intel-post anchor, in order');
check(list && list.numberOfItems === list.itemListElement.length, 'ItemList numberOfItems matches its entries');

/* The builder only lists rendered items and injection is idempotent, so the
 * build-time refresh in stamp-intel.js cannot duplicate or invent entries. */
const sample = '<head></head><body><article class="intel-post" id="p-a"><h3>First &amp; foremost</h3></article>' +
  '<article class="intel-post" id="p-a"><h3>Duplicate</h3></article></body>';
check(intelItems(sample).length === 1 && intelItems(sample)[0].headline === 'First & foremost',
  'schema builder dedupes posts and decodes headlines');
const once = injectIntelSchema(sample);
check(injectIntelSchema(once) === once && (once.match(/id="intel-ld"/g) || []).length === 1,
  'schema injection replaces in place, never duplicates');
check(buildIntelSchema('<head></head>').mainEntity === undefined,
  'no rendered items means no invented ItemList');
check(read('stamp-intel.js').indexOf('injectIntelSchema') !== -1,
  'stamp-intel refreshes the schema on every build');

/* --- RSS links to the record, source kept in the description ----------- */
const longSnippet = 'Shown on intel with a sourced summary that is long enough to mint a permanent item page for this dated record so the RSS entry can point at the canonical TransformerPath article rather than the hub page alone for readers.';
const doc = {
  Europe: { label: 'Europe', items: [
    { title: 'Anchored item', snippet: longSnippet, url: 'https://example.com/a', date_iso: '2026-12-04' },
    { title: 'Unanchored item', snippet: 'Not in the timeline.', url: 'https://example.com/b', date_iso: '2026-12-03' }
  ] }
};
const rss = snap.buildRss(doc, '2026-12-10', { 'https://example.com/a': 'p-news-example-a' });
check(rss.indexOf('<link>https://transformerpath.com/intel/2026/12/anchored-item/</link>') !== -1,
  'RSS item with a permanent page links to that canonical article');
check(rss.indexOf('<guid isPermaLink="true">https://transformerpath.com/intel/2026/12/anchored-item/</guid>') !== -1,
  'RSS guid matches the canonical article URL');
check(rss.indexOf('<link>https://transformerpath.com/intel.html</link>') !== -1,
  'RSS item without a permanent page links to intel.html, not off-site');
check(rss.indexOf(longSnippet) !== -1 && rss.indexOf('Not in the timeline.') !== -1,
  'RSS descriptions keep the full snippet without mid-word truncation');
check(rss.indexOf('Source: https://example.com/a') !== -1 && rss.indexOf('Source: https://example.com/b') !== -1,
  'RSS descriptions keep the source URL for attribution');
check(!/<link>https:\/\/example\.com/.test(rss), 'no RSS item link goes straight to the source');
const anchors = snap.anchorMapFromHtml(intel);
check(Object.keys(anchors).length > 0 &&
  Object.values(anchors).every(function (id) { return postIds.has(id); }),
  'anchor map is built from the rendered intel-posts (' + Object.keys(anchors).length + ' mapped)');
const feed = read('intel-feed.xml');
check(!/<link>https:\/\/(?!transformerpath\.com)/.test(feed),
  'published intel-feed.xml item links stay on transformerpath.com');
const feedItems = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(function (m) { return m[1]; });
check(feedItems.length === 20, 'published intel-feed.xml lists 20 items');
const intelDoc = JSON.parse(read('data/intel.json'));
const snippetsByTitle = {};
Object.keys(intelDoc).forEach(function (region) {
  ((intelDoc[region] && intelDoc[region].items) || []).forEach(function (it) {
    if (it && it.title) snippetsByTitle[it.title] = String(it.snippet || '').replace(/\s+/g, ' ').trim();
  });
});
function unescapeXml(s) {
  return String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
}
check(feedItems.every(function (item) {
  const title = unescapeXml((item.match(/<title>([^<]+)<\/title>/) || [])[1] || '');
  const link = (item.match(/<link>([^<]+)<\/link>/) || [])[1] || '';
  const guid = (item.match(/<guid[^>]*>([^<]+)<\/guid>/) || [])[1] || '';
  const desc = unescapeXml((item.match(/<description>([^<]*)<\/description>/) || [])[1] || '');
  const snippet = snippetsByTitle[title] || '';
  return /^https:\/\/transformerpath\.com\/intel\/\d{4}\/\d{2}\/[^/]+\/$/.test(link) &&
    guid === link &&
    snippet && desc.indexOf(snippet) === 0;
}), 'published RSS items use canonical /intel/YYYY/MM/slug/ links, matching guids, and complete descriptions');
check(!fs.existsSync(path.join(root, 'feed.xml')), 'stale feed.xml is retired');
check(read('_redirects').indexOf('/feed.xml  /intel-feed.xml  301!') !== -1, 'feed.xml 301s to intel-feed.xml');

/* --- Intel Pro waitlist ------------------------------------------------- */
const pro = read('intel-pro.html');
const form = (pro.match(/<form\b[^>]*name="intel-pro-waitlist"[\s\S]*?<\/form>/) || [''])[0];
check(!!form, 'intel-pro.html has the waitlist form');
['method="POST"', 'data-netlify="true"', 'data-netlify-honeypot="bot-field"',
 'name="form-name" value="intel-pro-waitlist"', 'name="bot-field"',
 'type="email" name="email" required'].forEach(function (needle) {
  check(form.indexOf(needle) !== -1, 'waitlist form has ' + needle);
});
check(/No confirmation email is sent for joining/.test(pro),
  'waitlist copy does not promise a confirmation email');
check(!/check your email to confirm/i.test(pro),
  'waitlist copy never tells joiners to confirm by email');
check(/no checkout for Intel Pro/i.test(pro) && !/checkout\?product=intel/.test(pro),
  'waitlist does not imply Intel Pro can be bought');
check(pro.indexOf("if(!r.ok) throw new Error('Failed')") !== -1 && pro.indexOf('intelProWaitlistError') !== -1,
  'waitlist thanks shows only after a successful post');

/* --- Archive copy honesty ---------------------------------------------- */
const archive = read('archive.html');
const entries = [...archive.matchAll(/\{ d:"(\d{4}-\d{2}-\d{2})"/g)].map(function (m) { return m[1]; });
check(entries.length === 17, 'archive lists 17 editions (' + entries.length + ' found)');
check(entries[0] === '2026-08-21' && entries[entries.length - 1] === '2026-06-18',
  'archive editions run 18 June to 21 August 2026');
check(!/Every daily briefing/.test(archive) && !/day by day/.test(archive),
  'archive no longer claims every daily briefing');
check(archive.indexOf('17 selected briefings, 18 June to 21 August 2026') !== -1 &&
  archive.indexOf('not a complete run of every briefing') !== -1,
  'archive copy states the real count, range and incompleteness');

/* --- Region headings / anchors ----------------------------------------- */
['region-gcc', 'region-india', 'region-europe', 'region-usa', 'region-china',
 'region-asia-pacific', 'region-latin-america', 'region-africa'].forEach(function (id) {
  check(intel.indexOf('<h2 class="region-h" id="' + id + '">') !== -1,
    'intel.html has an anchored region heading #' + id);
});
const regionIds = [...intel.matchAll(/<h2 class="region-h" id="([^"]+)">/g)].map(function (m) { return m[1]; });
check(new Set(regionIds).size === regionIds.length, 'region heading ids are unique (' + regionIds.length + ')');
check(intel.indexOf('summary.id = head.id || slug(head.textContent, n);') !== -1,
  'collapsible-section script keeps the stable heading id');
check(read('build_ssr.js').indexOf("'<h2 class=\"region-h\" id=\"' + id + '\">'") !== -1,
  'build_ssr emits anchored h2 region headings, so rebuilds keep them');

if (failed) process.exit(1);
console.log('intel quick-win checks passed');
