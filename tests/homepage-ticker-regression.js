#!/usr/bin/env node
/* tests/homepage-ticker-regression.js
 * Historical prices must stay out of the headline area, and the hero CTA
 * must not call a delayed briefing "today's".
 * Run: node tests/homepage-ticker-regression.js
 */
'use strict';
const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
let failures = [];
function check(label, pass, detail) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label + (pass || !detail ? '' : ' :: ' + detail));
  if (!pass) failures.push(label);
}
const shortcuts = (html.match(/<nav id="market-shortcuts"[^>]*>([\s\S]*?)<\/nav>/) || [])[1] || '';
check('quick access leads to sourced Intel and open bids', /href="intel\.html#latest"/.test(shortcuts) && /href="tenders\.html\?status=open"/.test(shortcuts));
check('material prices link is explicitly historical', /href="materials\.html">Historical material prices/.test(shortcuts));
check('no stale ticker or quoted prices in market shortcuts', !/const TICKER|closed 25 Aug/.test(html) && !/data-m|\$/.test(shortcuts));
check('dated material reference still exists on the page', /Historical market reference/.test(html) && /data-m-obs/.test(html));
check('static hero CTA does not say today’s briefing', !/Read today’s briefing/.test(html) && /Open the latest sourced briefing/.test(html));
check('a lagging source rewrites the hero CTA from the status reason', /Coverage is behind — open the latest briefing/.test(html) && /source_lag_/.test(html) && /hero-intel-cta/.test(html));
if (failures.length) {
  console.error('\n' + failures.length + ' homepage ticker check(s) failed');
  process.exit(1);
}
console.log('\nHomepage ticker checks passed.');
