#!/usr/bin/env node
/* Internal linking / breadcrumb clusters: manufacturers, tenders,
 * countries, guides. Parent crumbs must exist; final crumb is self;
 * related blocks are 3-6 descriptive anchors. */
'use strict';
const fs = require('fs');
const catalog = require('../lib/seo-catalog');
const html = require('../lib/seo-html');

let failed = 0;
function assert(cond, msg) {
  if (!cond) { failed++; console.error('  ✗ ' + msg); }
  else console.log('  ok — ' + msg);
}
const cat = catalog.create();
function draftOf(rel) {
  return catalog.draft(rel, fs.readFileSync(rel, 'utf8'), cat);
}
function check(rel, label) {
  const d = draftOf(rel);
  const names = d.crumbs.map(c => c.name);
  assert(names[0] === 'Home', label + ' crumb starts Home: ' + names.join(' > '));
  d.crumbs.slice(0, -1).forEach(c => {
    const pathOnly = c.item.replace('https://transformerpath.com', '').split('#')[0] || '/';
    assert(pathOnly === '/' || !!cat.published[pathOnly],
      label + ' parent crumb exists ' + c.item);
  });
  assert(d.related.length >= 3 && d.related.length <= 6,
    label + ' related 3-6 (' + d.related.length + ')');
  d.related.forEach(l => {
    assert(!/click here|read more|see details/i.test(l.text),
      label + ' descriptive anchor "' + l.text + '"');
    const pathOnly = l.href.split('#')[0];
    assert(pathOnly === '/' || !!cat.published[pathOnly],
      label + ' related target exists ' + l.href);
  });
  return d;
}

const maker = check('manufacturers/abb/index.html', 'manufacturer');
assert(maker.crumbs[1].name === 'Manufacturers' && maker.crumbs.length >= 3,
  'manufacturer trail Home > Manufacturers > [Country] > ABB');

const market = check('markets/saudi-arabia/index.html', 'market');
assert(market.crumbs.map(c => c.name).join('>') === 'Home>Markets>Saudi Arabia',
  'market trail Home > Markets > Saudi Arabia');
assert(market.related.some(l => l.text === 'Saudi Arabia transformer tenders'),
  'market links Saudi Arabia transformer tenders');
assert(market.related.some(l => /Saudi Arabia transformer manufacturers/.test(l.text)),
  'market links Saudi manufacturers');

const guide = check('guides/factory-acceptance-tests/index.html', 'guide');
assert(guide.crumbs.map(c => c.name).join('>').indexOf('Home>Guides>Testing & Diagnostics>') === 0,
  'guide trail Home > Guides > Testing & Diagnostics > guide');
assert(guide.related.some(l => l.href === '/guides/site-tests-before-energization/'),
  'guide lifecycle next is site tests');
assert(guide.related.some(l => l.href === '/manufacturers.html') &&
  guide.related.some(l => l.href === '/tenders.html'),
  'guide links manufacturers and tenders pillars');

/* A real tender page from the data file (slug = slugify(title)). */
const tenderSlug = Object.keys(cat.tenders).find(slug =>
  fs.existsSync('tenders/' + slug + '/index.html') &&
  cat.tenders[slug].country === 'Saudi Arabia');
assert(!!tenderSlug, 'found a Saudi tender page on file');
if (tenderSlug) {
  const tender = check('tenders/' + tenderSlug + '/index.html', 'tender');
  assert(tender.crumbs[1].name === 'Tenders', 'tender trail Home > Tenders > Country > title');
  assert(tender.related.some(l => l.href.indexOf('/guides/') === 0),
    'tender links an engineering guide');
  assert(tender.related.some(l => l.href === '/rfq.html'), 'tender links RFQ board');
}

/* Honest scope: an inferred/unknown-scope tender must not claim a
 * manufacturer match; its country link is market context. */
const unknownSlug = Object.keys(cat.tenders).find(slug =>
  fs.existsSync('tenders/' + slug + '/index.html') &&
  String(cat.tenders[slug].transformer_scope || '').toUpperCase() !== 'CONFIRMED' &&
  cat.tenders[slug].country &&
  cat.published['/manufacturers/' +
    String(cat.tenders[slug].country).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html']);
if (unknownSlug) {
  const d = draftOf('tenders/' + unknownSlug + '/index.html');
  const countryLink = d.related.find(l => /^\/manufacturers\/[^/]+\.html$/.test(l.href));
  assert(!countryLink || /market and substation context/.test(countryLink.text),
    'unknown-scope tender country anchor is market context, not a match');
}

/* Serbia GSU: an Intel item, not a tender/market page. It must link
 * country context that exists (no invented /markets/serbia/) and the
 * FAT + inquiry guides for a generator step-up scope. */
const serbiaTitle = 'Serbia: EPS tenders one 400 MVA, 225/15 kV generator step-up transformer for Nikola Tesla A, bids due 16 Dec 2026';
const serbiaRel = 'intel/2026/12/serbia-eps-tenders-one-400-mva-225-15-kv-generator/index.html';
const serbiaHtml = '<html><head><title>' + serbiaTitle + '</title></head><body><main><h1>' +
  serbiaTitle + '</h1></main></body></html>';
const serbiaCrumbs = catalog.crumbsFor(serbiaRel, serbiaTitle, cat);
assert(serbiaCrumbs[1].name === 'Intel', 'Serbia GSU crumb Home > Intel > Serbia > title');
assert(serbiaCrumbs.some(c => c.name === 'Serbia' &&
  c.item === 'https://transformerpath.com/manufacturers/serbia.html'),
  'Serbia crumb points at existing Serbia manufacturers page');
const serbiaRelated = catalog.relatedFor(serbiaRel, 'intel-item', cat, serbiaHtml);
assert(serbiaRelated.length >= 3 && serbiaRelated.length <= 6,
  'Serbia GSU related 3-6 (' + serbiaRelated.length + ')');
assert(serbiaRelated.some(l => l.href === '/guides/factory-acceptance-tests/'),
  'Serbia GSU links IEC 60076-1 factory acceptance tests');
assert(serbiaRelated.some(l => l.href === '/guides/transformer-inquiry/'),
  'Serbia GSU links write-the-inquiry guide');
assert(!serbiaRelated.some(l => /markets\/serbia/.test(l.href)),
  'no invented /markets/serbia/ link');

/* Visible trail: final item plain text with aria-current, parents linked. */
const rendered = html.ensureCrumbs(
  '<html><body><main id="main"><h1>X</h1></main></body></html>', guide.crumbs);
assert(/aria-label="Breadcrumb"/.test(rendered) && /aria-current="page"/.test(rendered),
  'visible breadcrumb with aria-current final item');
assert(!/<a[^>]*>Factory acceptance/.test(rendered), 'final crumb is not a self-link');

/* Guide cluster anchors exist on the guides hub. */
const guidesIndex = fs.readFileSync('guides/index.html', 'utf8');
['ratings-specs', 'testing-diagnostics', 'operation-loading'].forEach(id => {
  assert(guidesIndex.indexOf('id="' + id + '"') !== -1, 'guides hub anchor #' + id);
});

if (failed) { console.error('internal-linking: ' + failed + ' failures'); process.exit(1); }
console.log('internal-linking PASS');
