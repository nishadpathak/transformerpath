'use strict';
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync('workspace-hub/index.html', 'utf8');
const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const paid = require('../lib/paid-listings.js');
const listings = paid.PAYMENT_LINKS;
function price(key) {
  const row = listings[key];
  assert(row && row.amountCents, 'missing paid listing ' + key);
  return row.amountCents / 100;
}
// Counts match site-stats, dated, no stale figures
assert(html.includes('data-stat="manufacturers">' + stats.manufacturers + '</span> manufacturers'));
assert(html.includes('data-stat="manufacturingCountries">' + stats.manufacturingCountries + '</span> manufacturing countries'));
assert(html.includes('data-stat="tenders">' + stats.tenders + '</span> tracked tenders'));
assert(html.includes('data-stat="awards">' + stats.awards + '</span> awards'));
assert(html.includes('data-stat="countries">' + stats.countries + '</span> national grids'));
assert(html.includes('data-stat="upcomingEvents">' + stats.upcomingEvents + '</span> upcoming events'));
assert(html.includes('data-stat="updated" datetime="' + stats.updated + '">' + stats.updated + '</time>'), 'stats date shown and bound');
assert(!/\b272\b/.test(html), 'no stale 272');
// Prices match payment config
assert(html.includes('Tenders CSV — $' + price('csv_tenders')));
assert(html.includes('Learning — $' + price('learning')));
assert(html.includes('Engineering Pro — $' + price('engineering_pro')));
assert(html.includes('Verified Profile — $' + price('verified_manufacturer')));
assert(html.includes('Featured Listing ($' + price('featured_listing') + '/yr plus tax)'));
assert(html.includes('Component Sponsor ($' + price('component_sponsor') + '/mo plus tax)'));
// Honest entitlements: no invented alerts/templates/sync/Pro unlocks
assert(/Not included yet: email deadline alerts/.test(html));
assert(/Engineering Pro does not add them/.test(html));
assert(/cloud-saved briefs not yet|reusable cloud templates/.test(html));
assert(/do not sync between devices yet/.test(html));
assert(/server-verified entitlement token/.test(html));
assert(/not proof of purchase/.test(html));
assert(/never paywalled/i.test(html));
assert(/not a transformer factory, buyer, broker or certification body/.test(html));
assert(/not IEC\/IEEE product certification/.test(html));
assert(/payment never buys ranking/.test(html));
// Refund conditional, no blanket guarantee
assert(/Refunds are conditional, not a blanket guarantee/.test(html));
assert(!/14-day (money-back )?guarantee/i.test(html.replace('not a blanket guarantee', '')));
// Data model + provenance
for (const k of ['country_slug', 'capability_slug', 'standard_code', 'tender_id',
  'source_date', 'source_checked_date', 'transformer_scope_grade', 'scope_rationale']) {
  assert(html.includes(k), 'missing key ' + k);
}
// Wiring
assert(fs.readFileSync('build-dist.js', 'utf8').includes("'workspace-hub'"), 'dist allowlist');
assert(fs.readFileSync('tools.html', 'utf8').includes('href="/workspace-hub/"'), 'tools card');
assert(fs.readFileSync('sitemap-core.xml', 'utf8').includes('https://transformerpath.com/workspace-hub/'), 'sitemap');
assert(fs.readFileSync('netlify.toml', 'utf8').includes('tests/workspace-hub.test.js'), 'build gate');
// Link targets exist
for (const p of ['tools/tender-tracker/index.html', 'tools/quote-equalizer/index.html',
  'ai-lab/index.html', 'book/index.html', 'data.html', 'pricing.html', 'rfq.html',
  'manufacturers.html', 'markets.html', 'workspace.html', 'terms.html']) {
  assert(fs.existsSync(p), 'missing target ' + p);
}
// State summary: counts only, no values leaked
const { summarize } = require('../workspace-hub/workspace.js');
const store = { _d: {
  'tp-tender-watchlist-v1': JSON.stringify([{ id: 'x', note: 'secret note' }]),
  'tp-tender-views-v1': JSON.stringify([{ name: 'gcc' }]),
  'tp-quote-equalizer': JSON.stringify({ quotes: [{ price: 123 }] }),
  'tp-book-bookmarks-v1': JSON.stringify({ a: 1, b: 2 }),
  'tp-learn-progress-v1': JSON.stringify({ visited: { l1: 1 } }),
  'tp-course-access': JSON.stringify({ plan: 'learning', expiry: 9999999999999 })
}, getItem(k) { return this._d[k] || null; } };
const s = summarize(store);
assert.deepStrictEqual(s, { watchlist: 1, savedViews: 1, hasQuoteComparison: true,
  bookBookmarks: 2, lessonsVisited: 1, hasLocalAccessRecord: true });
assert(!JSON.stringify(s).includes('secret'), 'no entered values in summary');
console.log('workspace-hub PASS');
