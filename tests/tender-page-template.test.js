#!/usr/bin/env node
/* Individual tender page template: breadcrumb, scope badge + source stamps,
 * answer-first scope box, specs table with unstated fields labelled,
 * verify/guide links, hub + CSV/RFQ conversion. Also verifies the two
 * supplied samples (Serbia EPS GSU confirmed; Saudi Riyadh substation
 * inferred) against the Intel records they came from — they are Intel
 * items, not tender-register pages, and no Serbia market/tender page is
 * invented for them. */
'use strict';
const fs = require('fs');
const assert = require('assert');

const gen = fs.readFileSync('build-tenders.js', 'utf8');
assert(gen.includes('aria-label="Breadcrumb"'), 'visible breadcrumb');
assert(gen.includes('aria-current="page"'), 'final crumb plain text');
assert(gen.includes('Scope grade') && gen.includes('Source date') && gen.includes('Source checked'), 'scope + date stamps');
assert(gen.includes('Not stated in notice'), 'unstated fields labelled, never guessed');
assert(gen.includes('Key tender &amp; technical specs'), 'specs table heading');
assert(gen.includes('What to verify'), 'verify section');
for (const g of ['guides/transformer-inquiry/', 'guides/reading-a-transformer-nameplate/', 'guides/factory-acceptance-tests/']) {
  assert(gen.includes(g), 'guide link ' + g);
  assert(fs.existsSync(g + 'index.html'), 'guide target exists ' + g);
}
assert(gen.includes('data.html#csv_tenders'), 'Tenders CSV conversion link');
assert(gen.includes('refunds conditional, not a blanket guarantee'), 'conditional refund wording');
assert(!/14-day refund policy/.test(gen), 'no blanket 14-day refund claim');
const csv = require('../lib/paid-listings').PAYMENT_LINKS.csv_tenders;
assert(csv && csv.amountCents === 9900, 'Tenders CSV $99 from config');

// Supplied samples verified against Intel records.
const intel = JSON.parse(fs.readFileSync('data/intel-news.json', 'utf8'));
const serbia = intel.find((i) => /Nikola Tesla A/.test(i.title));
assert(serbia, 'Serbia Intel record exists');
assert(serbia.transformer_scope_confirmed === true, 'Serbia scope confirmed');
assert(/400 MVA, 225\/15 kV/.test(serbia.title + serbia.snippet), 'Serbia rating');
assert(/RSD 583,386,055/.test(serbia.snippet) && /24 months/.test(serbia.snippet), 'Serbia value/delivery');
assert(serbia.publication_date === '2026-12-16', 'Serbia source date');
const saudi = intel.find((i) => /security medical complex/i.test(i.title));
assert(saudi, 'Saudi Intel record exists');
assert(saudi.transformer_scope_confirmed === false, 'Saudi scope inferred, not confirmed');
assert(/132\/13\.8 kV/.test(saudi.title) && /no transformer count, MVA rating or manufacturer/.test(saudi.snippet), 'Saudi inferred rationale');
assert(/16 January 2027/.test(saudi.snippet) && /15 March 2027/.test(saudi.snippet), 'Saudi bid/award dates');
assert(saudi.publication_date === '2026-12-16', 'Saudi source date');
assert(!fs.existsSync('markets/serbia/index.html'), 'no invented Serbia market hub');

console.log('tender-page-template PASS');
