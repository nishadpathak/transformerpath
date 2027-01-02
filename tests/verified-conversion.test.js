#!/usr/bin/env node
'use strict';
const assert = require('assert');
const fs = require('fs');
const paid = require('../lib/paid-listings');

const verified = fs.readFileSync('verified.html', 'utf8');
const list = fs.readFileSync('list-company.html', 'utf8');
const makers = fs.readFileSync('manufacturers.html', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
const pricing = fs.readFileSync('pricing.html', 'utf8');

assert.ok(verified.indexOf('Free vs Verified vs Featured') !== -1);
const featuredCard = verified.slice(verified.indexOf('<h2>Featured Listing</h2>'), verified.indexOf('</div>', verified.indexOf('Featured Listing — $299/yr plus tax')));
assert.ok(featuredCard.indexOf('Coming soon') === -1);
assert.ok(verified.indexOf('data-feature="featured_placement"') !== -1);
assert.ok(verified.indexOf('not part of Featured Listing') !== -1);
assert.ok(list.indexOf('Free vs Verified vs Featured') !== -1);
assert.ok(verified.indexOf('href="/checkout/?product=verified_manufacturer"') !== -1);
assert.ok(verified.indexOf(paid.PAYMENT_LINKS.verified_manufacturer.url) === -1);
assert.ok(/never buys ranking|not a ranking boost|Unchanged/.test(verified));
assert.ok(list.indexOf('not a paid boost in organic ranking') !== -1);
assert.ok(verified.indexOf('Top placement') === -1);
assert.ok(list.indexOf('Top placement in category') === -1);
assert.ok(makers.indexOf('Get Verified') !== -1);
assert.ok(makers.indexOf('Claim this profile') !== -1);

const compact = paid.profileClaimBlockHtml({ companySlug: 'atlas-transformer', trackName: 'Atlas Transformer', compact: true });
assert.ok(compact.indexOf('Claim this profile') !== -1);
assert.ok(compact.indexOf('Get Verified') !== -1);
assert.ok(compact.indexOf('verified_manufacturer') !== -1);

assert.ok(index.indexOf('Christmas specials') === -1);
assert.ok(pricing.indexOf('Christmas specials') === -1);
assert.ok(index.indexOf('Featured + Verified — $599') === -1);
assert.ok(pricing.indexOf('Featured + Verified — $599') === -1);

console.log('verified conversion: PASS');
