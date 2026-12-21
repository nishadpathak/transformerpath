#!/usr/bin/env node
/* UX nav/homepage order (2026-12-17): six primary dropdowns, homepage
 * hero -> census -> Intel preview -> roles -> guides/3D -> remaining.
 * Prices/counts must match real data, never supplied-but-unverified. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const header = fs.readFileSync('_partials/header.html', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
const paid = fs.readFileSync('lib/paid-listings.js', 'utf8');

// Prices are real products, not copy inventions.
for (const [key, cents] of [['csv_tenders', 9900]]) {
  assert.match(paid, new RegExp(key + ':\\s*\\{[^}]*amountCents:\\s*' + cents));
}
assert.ok(index.includes('Tenders CSV — $99'));
assert.ok(index.includes('Learning — $199'));
assert.ok(index.includes('Engineering Pro — $599'));

// Counts stay data-stat bound (build refreshes); supplied 272 tenders was
// wrong vs data/tenders.json (267 at edit time) and must not be hardcoded.
assert.ok(!index.includes('272 tenders'));
for (const stat of ['manufacturersPublicLabel', 'manufacturingCountries', 'tenders', 'countries', 'upcomingEvents']) {
  assert.ok(index.includes('data-stat="' + stat + '"'), stat);
}

// Nav parity between partial (synced site-wide at build) and homepage.
for (const label of ['Intel', 'Directory', 'Engineering', 'Learn', 'For Buyers', 'Pricing']) {
  assert.ok(header.includes('>' + label + '</a>'), 'header ' + label);
  assert.ok(index.includes('>' + label + '</a>'), 'index ' + label);
}
assert.ok(!header.includes('tpnav-more'));

// Homepage section order.
const order = [
  'class="hero-stage"',
  'Transformer market coverage',
  'Transformer Intel — At a Glance',
  'Built for Every Role',
  'id="practical-guides"',
  'id="explore3d"',
  'Everything in One Place',
];
let last = -1;
for (const marker of order) {
  const at = index.indexOf(marker);
  assert.ok(at > last, 'order: ' + marker);
  last = at;
}
// Census carries the CSV offer; guides carry calculator + plan band.
assert.ok(index.slice(index.indexOf('Transformer market coverage'), index.indexOf('Transformer Intel — At a Glance')).includes('Tenders CSV — $99'));
assert.ok(index.slice(index.indexOf('id="practical-guides"'), index.indexOf('Everything in One Place')).includes('Design Calculator'));

console.log('UX nav/homepage: six dropdowns, ordered sections, real $99/$199/$599, counts data-bound.');
