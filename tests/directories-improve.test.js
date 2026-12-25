/* Directories improvement gate: verified counts, natural claim copy,
 * no orphan claim pages, census vs public count labelling. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let failed = 0;
function check(name, ok, detail) {
  if (!ok) { failed++; console.error('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
const stats = JSON.parse(fs.readFileSync(path.join(root, 'data/site-stats.json'), 'utf8'));
const catalogSrc = fs.readFileSync(path.join(root, 'lib/seo-catalog.js'), 'utf8');
check('no stale 1,000+ manufacturer claim in seo catalog', !/1,000\+/.test(catalogSrc));
check('no stale 89-country claim in seo catalog', !/across 89 countries/.test(catalogSrc));
check('directory counts bound to site-stats', /stats\.manufacturers/.test(catalogSrc) && /manufacturingCountries/.test(catalogSrc));
check('verified counts are 1140/102', stats.manufacturers === 1140 && stats.manufacturingCountries === 102,
  stats.manufacturers + '/' + stats.manufacturingCountries);

const catalog = require('../lib/seo-catalog');
const index = JSON.parse(fs.readFileSync(path.join(root, 'data/claim-listing-index.json'), 'utf8'));
const seenT = {}, seenD = {};
let bad = 0;
Object.keys(index).forEach(function (slug) {
  const copy = catalog.claimListingCopy('claim-listing/' + slug + '/index.html');
  if (!copy || seenT[copy.title] || seenD[copy.description]) bad++;
  else if (/listing listing/i.test(copy.title) || /Unknown values are left blank/i.test(copy.description)) bad++;
  else if (copy.title.length > 70 || copy.description.length > 160 || copy.description.length < 60) bad++;
  else if (/\(transformer manufacturer, —\)/.test(copy.description)) bad++;
  seenT[copy.title] = slug; seenD[copy.description] = slug;
});
check('claim copy unique and natural for all listings', bad === 0, String(bad));

const dirs = fs.readdirSync(path.join(root, 'claim-listing'), { withFileTypes: true })
  .filter(function (e) { return e.isDirectory() && e.name !== 'received' && e.name !== 'not-found'; })
  .map(function (e) { return e.name; });
const orphans = dirs.filter(function (d) { return !index[d]; });
check('no orphan claim pages', orphans.length === 0, orphans.slice(0, 5).join(','));
const writer = fs.readFileSync(path.join(root, 'scripts/write-claim-listing-pages.js'), 'utf8');
check('claim writer prunes orphans in every mode', /Prune orphan claim pages/.test(writer));

const dqSrc = fs.readFileSync(path.join(root, 'build-data-quality.js'), 'utf8');
check('data-quality labels census vs public counts',
  /manufacturers_census_rows/.test(dqSrc) && /manufacturers_public/.test(dqSrc));
const healthSrc = fs.readFileSync(path.join(root, 'build-directory-health.js'), 'utf8');
check('directory-health labels census records', /census_records/.test(healthSrc) && /census_note/.test(healthSrc));

if (failed) { console.error('DIRECTORIES IMPROVE FAILED (' + failed + ')'); process.exit(1); }
console.log('DIRECTORIES IMPROVE OK');
