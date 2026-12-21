'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { computeBreakeven, PILOT_PRICE_USD } = require('../breakeven-calculator.js');

assert.strictEqual(PILOT_PRICE_USD, 499);
// Spec example: AOV $50,000 x 10% = $5,000 profit => 0.0998 orders, ~10x cover.
const r = computeBreakeven({ averageOrderValue: 50000, grossMarginPct: 10, closeRatePct: 20, enquiriesWantedPerMonth: 5 });
assert.strictEqual(r.profitPerOrder, 5000);
assert.ok(Math.abs(r.ordersToCoverPilot - 0.0998) < 1e-9);
assert.ok(Math.abs(r.coversMultiple - 10.02004008016032) < 1e-9);
assert.ok(Math.abs(r.enquiriesToCoverPilot - 0.499) < 1e-9);
assert.strictEqual(r.ordersFromWantedEnquiries, 1);
// Blank/invalid inputs => no result, never a prefilled success number.
assert.strictEqual(computeBreakeven({}), null);
assert.strictEqual(computeBreakeven({ averageOrderValue: 0, grossMarginPct: 10 }), null);
assert.strictEqual(computeBreakeven({ averageOrderValue: 1000, grossMarginPct: 101 }), null);
assert.strictEqual(computeBreakeven({ averageOrderValue: 'x', grossMarginPct: 10 }), null);
// Close rate optional.
const r2 = computeBreakeven({ averageOrderValue: 10000, grossMarginPct: 25 });
assert.strictEqual(r2.profitPerOrder, 2500);
assert.strictEqual(r2.enquiriesToCoverPilot, null);

const disclaimer = 'This is arithmetic on numbers you entered. TransformerPath does not guarantee enquiries, orders, ranking or revenue. Payment buys visibility and verification labour.';
for (const page of ['marketing-partner.html', 'pricing.html']) {
  const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  assert.ok(html.includes('data-breakeven-calculator'), page + ' has calculator');
  assert.ok(html.includes(disclaimer), page + ' has verbatim disclaimer');
  assert.ok(html.includes('/breakeven-calculator.js'), page + ' loads calculator script');
  assert.ok(!/data-be-input="aov"[^>]*value=/.test(html), page + ' inputs not prefilled');
}
const pilot = fs.readFileSync(path.join(__dirname, '..', 'marketing-partner.html'), 'utf8');
assert.ok(pilot.includes('that month extends free until it is delivered'), 'risk-removal wording');
assert.ok(pilot.includes('We do not guarantee sales, leads, ranking or enquiry volume'), 'no-guarantee wording');
const dist = fs.readFileSync(path.join(__dirname, '..', 'build-dist.js'), 'utf8');
assert.ok(dist.includes("'breakeven-calculator.js'"), 'calculator ships in dist allowlist');
const js = fs.readFileSync(path.join(__dirname, '..', 'breakeven-calculator.js'), 'utf8');
assert.ok(js.includes('data-be-card'), 'shareable result card rendered');
assert.ok(js.includes('Screenshot and share'), 'card invites screenshot sharing');
assert.ok(js.includes('does not guarantee enquiries'), 'disclaimer on card itself');
assert.ok(!/rating|score/i.test(js.replace(/no company rating\/score/, '')), 'no fake company rating/score');
console.log('breakeven-calculator.test.js OK');
