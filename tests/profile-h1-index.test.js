#!/usr/bin/env node
/* Manufacturer headings stay the company name. The directory uses one UAE
 * filter key. An official website is not also shown as an em dash. */
'use strict';
const fs = require('fs');
const assert = require('assert');
const tags = require('../lib/exhibitor-tags');
const ssr = require('../lib/directory-ssr');
const { accessoryCrawlLinks } = require('../lib/accessory-crawl-links');

const builder = fs.readFileSync('build-company-pages.js', 'utf8');
const h1 = builder.match(/'<h1>'[\s\S]*?'<\/h1>'/);
assert(h1, 'company page builder has an h1');
assert(!/\bFollow\b/.test(h1[0]), 'Follow is outside the h1');
assert(!/Exhibited at|Exhibiting at/.test(h1[0]), 'event lines are outside the h1');
assert(builder.indexOf('class="profile-follow"') > builder.indexOf("'</h1>'"), 'the follow control follows the heading');

const withSite = tags.block({ action: 'added', website: '—', products: 'Oil immersed' }, { officialWebsite: 'https://www.example.com/' });
assert(!withSite.includes('Website: —'), 'an official website is not repeated as an em dash');
const withoutSite = tags.block({ action: 'added', website: '—' }, {});
assert(withoutSite.includes('Website: —'), 'a missing website stays an em dash');

const counts = ssr.stats([
  { country: 'UAE', kind: 'manufacturer' },
  { country: 'United Arab Emirates', kind: 'manufacturer' },
  { country: 'India', kind: 'manufacturer' }
]).countryCounts;
assert.strictEqual(counts.UAE, 2);
assert.strictEqual(counts['United Arab Emirates'], undefined);
assert(fs.existsSync('manufacturers/uae.html'), 'the UAE filter uses the existing country page');

const client = fs.readFileSync('tp-directory.js', 'utf8');
assert(client.includes("s === 'United Arab Emirates') return 'UAE'"), 'the live filter uses the same UAE key');
assert(client.includes('country = countryKey(params.get(\'country\'))'), 'a United Arab Emirates query uses the UAE filter');
const vendors = fs.readFileSync('vendors.html', 'utf8');
assert(vendors.includes('countryKey(c.country)') && !vendors.includes('countries[c.country]'), 'the vendors script does not split UAE from United Arab Emirates');

const crawl = accessoryCrawlLinks([
  { name: 'Camtel A/S', public_slug: 'camtel-a-s', verification_status: 'unclaimed' },
  { name: 'Hidden', public_slug: 'hidden-co', verification_status: 'Unverified' }
]);
assert(crawl.includes('href="/accessories/camtel-a-s/"'), 'accessory names are real links');
assert(!crawl.includes('hidden-co'), 'unverified rows stay out of the crawl list');

const listing = fs.readFileSync('build-directory-batch.js', 'utf8');
assert(listing.includes('profileClaimBlockHtml') && listing.includes('omitClaimLink'), 'manufacturer listings keep Featured and Verified when the claim page is missing');

console.log('profile h1 and index checks passed');
