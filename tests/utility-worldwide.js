// Run with node tests/utility-worldwide.js after build-utilities.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('utilities.html', 'utf8');
const markets = require('../data/grids.json');
const listings = require('../data/utility-listings.json').companies;
const keys = [...html.matchAll(/data-grid-key="([^"]+)" data-search=/g)].map(m => m[1]);
assert.deepEqual(keys, markets.flatMap((m,i) => m.grids.map((_,j) => i + '-' + j)));
const seen = new Set();
for (const row of listings.filter(r => r.directory_publish)) {
  assert(!seen.has(row.slug), row.slug);
  seen.add(row.slug);
  assert(html.includes('utilities/' + row.slug + '/'), row.slug);
  assert(fs.existsSync('utilities/' + row.slug + '/index.html'), row.slug);
}
