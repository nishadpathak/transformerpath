/* Indexation triage regression gate (2026-12-10).
 *
 * GSC baseline: 2,487 indexed / 3,168 not (2,019 discovered-not-indexed,
 * 1,003 crawled-not-indexed). Repo causes fixed here:
 *  - sitemap.xml was stale: 46 indexable profile pages missing, 2 noindex
 *    pages listed.
 *  - 495 sitemap URLs had no static inlink because hub cards render from
 *    JSON (events 380, logistics 34, services 25, education 20, …).
 *  - teams.html ($1,999 Engineering Team) had zero static inlinks.
 *  - search.html was indexable; event editions could ship a one-word
 *    meta description ("Europe").
 */
'use strict';
const fs = require('fs');
const path = require('path');
const staticLinks = require('../lib/static-directory-links');
const eventSeo = require('../lib/event-seo');

const ROOT = path.join(__dirname, '..');
let failed = 0;
function check(name, cond) {
  if (cond) console.log('  PASS  ' + name);
  else { failed++; console.error('  FAIL  ' + name); }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

const sitemap = read('sitemap.xml');
const locs = (sitemap.match(/<loc>([^<]+)<\/loc>/g) || [])
  .map(function (s) { return s.replace(/<\/?loc>/g, ''); });
const locSet = new Set(locs);
check('sitemap locs are unique', locSet.size === locs.length);
check('noindex accessories page is not in sitemap',
  !locSet.has('https://transformerpath.com/accessories/antelp-corporation-private-limited/') &&
  !locSet.has('https://transformerpath.com/accessories/saffron-transformer-components-pvt-ltd/'));
check('batch-1 profile pages are in sitemap',
  locSet.has('https://transformerpath.com/services/camlin-energy/') &&
  locSet.has('https://transformerpath.com/logistics/denzai/') &&
  locSet.has('https://transformerpath.com/manufacturers/hyosung-hico-ltd/') &&
  locSet.has('https://transformerpath.com/laboratories/sintef-energy-lab/') &&
  locSet.has('https://transformerpath.com/machinery/marsilli-spa/'));
check('search.html is noindex and out of sitemap',
  /name="robots" content="noindex,follow"/.test(read('search.html')) &&
  !locSet.has('https://transformerpath.com/search.html'));
check('no claim-listing URL is in sitemap',
  !locs.some(function (u) { return u.indexOf('/claim-listing/') !== -1; }));

/* Every indexable profile under these segments must be statically linked
 * from its hub, so the page is discoverable without JavaScript rendering. */
[
  ['education.html', 'education'],
  ['services.html', 'services'],
  ['logistics.html', 'logistics'],
  ['components.html', 'components'],
  ['case-studies.html', 'case-studies'],
  ['events.html', 'events']
].forEach(function (pair) {
  const hub = read(pair[0]);
  const items = staticLinks.collect(ROOT, pair[1]);
  const missing = items.filter(function (item) {
    return hub.indexOf('href="' + item.href + '"') === -1;
  });
  check(pair[0] + ' statically links all ' + items.length + ' indexable /' + pair[1] + '/ pages',
    items.length > 0 && missing.length === 0);
  if (missing.length) console.error('    missing: ' + missing.slice(0, 5).map(function (m) { return m.href; }).join(', '));
});

const topics = staticLinks.collect(ROOT, 'topics');
check('topic hubs exist', topics.length >= 6);
topics.forEach(function (topic) {
  const page = read('topics/' + topic.slug + '/index.html');
  const missing = topics.filter(function (other) {
    return page.indexOf('href="' + other.href + '"') === -1;
  });
  check('topics/' + topic.slug + ' links every topic hub', missing.length === 0);
});

const intelEditions = fs.readdirSync(ROOT).filter(function (f) { return /^intel-\d{4}-\d{2}-\d{2}\.html$/.test(f); });
const archive = read('archive.html');
check('archive.html statically links all ' + intelEditions.length + ' archived Intel editions',
  intelEditions.length > 0 && intelEditions.every(function (f) {
    return archive.indexOf('href="/' + f + '"') !== -1;
  }));

check('teams.html is linked from pricing.html', read('pricing.html').indexOf('href="/teams.html"') !== -1);
check('teams.html is linked from learn.html', read('learn.html').indexOf('href="/teams.html"') !== -1);

const fallback = eventSeo.editionMetaDescription({
  name: 'Example Expo 2027', description: 'Europe', date_status: 'CONFIRMED',
  start: '2027-05-04', end: '2027-05-06', city: 'Example City', country: 'Exampleland'
});
check('one-word event description gets a recorded-fields fallback',
  fallback.length >= 50 && fallback.indexOf('Example Expo 2027') === 0 &&
  fallback.indexOf('Example City') !== -1);
const real = 'A real organiser description that is comfortably longer than fifty characters.';
check('real event description is preserved',
  eventSeo.editionMetaDescription({ name: 'X', description: real }) === real);

/* Claim pages stay out of the index by design: every one is noindex. */
const claimFiles = [path.join(ROOT, 'claim-listing', 'index.html')].concat(
  fs.readdirSync(path.join(ROOT, 'claim-listing'), { withFileTypes: true })
    .filter(function (ent) { return ent.isDirectory(); })
    .map(function (ent) { return path.join(ROOT, 'claim-listing', ent.name, 'index.html'); })
    .filter(function (file) { return fs.existsSync(file); }));
const claimNoindex = claimFiles.filter(function (file) {
  return /name="robots" content="noindex/.test(fs.readFileSync(file, 'utf8'));
}).length;
check('all ' + claimFiles.length + ' claim pages are noindex', claimNoindex === claimFiles.length);

if (failed) {
  console.error('INDEXATION TRIAGE TESTS FAILED (' + failed + ')');
  process.exit(1);
}
console.log('INDEXATION TRIAGE TESTS OK');
