'use strict';
const assert = require('assert');
const { readiness, organizationSchema } = require('../lib/directory-readiness');
const s = organizationSchema({ name: 'A <B>', url: 'https://transformerpath.com/laboratories/a/',
  website: 'https://example.com', city: 'Arnhem', country: 'Netherlands',
  section: 'Laboratories', sectionUrl: 'https://transformerpath.com/laboratories.html' });
assert(s.includes('application/ld+json') && s.includes('BreadcrumbList'));
assert(!s.includes('A <B>'), 'schema escapes <');
const r = readiness({ companies: [{ headquarters: { country: 'X', city: '' }, website: 'w',
  capabilities: ['c'], roles: ['r'], sources: {}, facility_ids: ['f1'] }],
  facilityCity: { f1: 'Plant City' }, specs: [], labs: [], machinery: [],
  pages: { laboratories: { pages: 1, schema: 1, claim: 1, canonical: 1, noindex: 0 } },
  integrity: { exact_duplicate_groups: 0, implausible_mva: 0 } });
assert.strictEqual(r.identity.city_hq, 0);
assert.strictEqual(r.identity.city_on_file, 100, 'plant city counts as city on file, not HQ');
assert(r.weighted_readiness_pct < 90, 'thin evidence cannot reach 90');
console.log('directory-readiness.test.js OK', r.weighted_readiness_pct);
