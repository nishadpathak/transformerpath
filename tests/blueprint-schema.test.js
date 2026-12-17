'use strict';
/* Unified blueprint regression: every pillar carries its schema types,
 * prices match the payment config, FAQ schema mirrors visible text, and
 * supplied-error strings never appear (272 tenders, blanket refund policy,
 * EventCompleted, /pricing /3d /learn routes, smart-quote delimiters).
 * Verified facts: 267 tenders, census 2026-12-15, conditional refunds. */
const fs = require('fs');
const assert = require('assert');
const schema = require('../lib/seo-schema');
const seoHtml = require('../lib/seo-html');
const catalog = require('../lib/seo-catalog');
const links = require('../lib/paid-listings').PAYMENT_LINKS;

function read(p) { return fs.readFileSync(p, 'utf8'); }
function nodes(p) {
  const s = read(p);
  assert(!/“@type”|”@type”/.test(s), p + ': smart-quote JSON-LD delimiter');
  const blocks = schema.extractJsonLd(s);
  blocks.forEach(b => assert(!b.__invalid, p + ': invalid JSON-LD ' + (b.error || '')));
  return schema.flatten(blocks);
}
function types(p) { return new Set(nodes(p).map(n => n['@type'])); }
function has(p, t) { assert(types(p).has(t), p + ' missing schema type ' + t); }

/* Homepage: Organization + WebSite + OfferCatalog, prices from config. */
has('index.html', 'Organization'); has('index.html', 'WebSite'); has('index.html', 'OfferCatalog');
const catNode = nodes('index.html').find(n => n['@type'] === 'OfferCatalog');
const byName = {};
catNode.itemListElement.forEach(o => { byName[o.name] = o; });
assert.strictEqual(byName['Tenders CSV'].price, String(links.csv_tenders.amountCents / 100));
assert.strictEqual(byName['Tenders CSV'].url, 'https://transformerpath.com/data.html#csv_tenders');
assert.strictEqual(byName['Learning (12 months access)'].price, String(links.learning.amountCents / 100));
assert.strictEqual(byName['Engineering Pro'].price, String(links.engineering_pro.amountCents / 100));
catNode.itemListElement.forEach(o => {
  assert.strictEqual(o.priceCurrency, 'USD');
  assert(!/transformerpath\.com\/pricing"/.test(JSON.stringify(o)), 'supplied /pricing route');
  assert(/not a blanket guarantee/.test(o.description), o.name + ' conditional refund wording');
});
const homeVisible = read('index.html');
['$99', '$199', '$599', 'Tenders CSV', 'Engineering Pro'].forEach(t =>
  assert(homeVisible.includes(t), 'homepage visible text matches catalog: ' + t));
const org = schema.siteNodes()[0];
assert(/not a product certification/.test(org.description), 'org non-certification');
assert(/not a transformer factory or buyer/.test(org.description), 'org platform clarifier');

/* SEO pass: source OfferCatalog is stripped and re-stamped from catalog
 * draft, so dist carries exactly one, priced from config. */
const stripped = seoHtml.stripReplacedJsonLd(read('index.html'));
assert(!stripped.includes('OfferCatalog'), 'source catalog stripped for re-stamp');
const cat = catalog.create();
const homeDraft = catalog.draft('index.html', read('index.html'), cat);
assert(homeDraft.nodes.some(n => n['@type'] === 'OfferCatalog'), 'home draft stamps OfferCatalog');

/* 3D + calculator pillars. */
['power3d.html', 'explorer.html'].forEach(p => {
  has(p, 'WebApplication'); has(p, 'BreadcrumbList'); has(p, 'FAQPage');
  const app = nodes(p).find(n => n['@type'] === 'WebApplication');
  assert.strictEqual(app.isAccessibleForFree, true, p + ' free explorer');
  assert(/not a product certification/.test(app.description), p + ' non-certification');
});
has('calculator.html', 'SoftwareApplication'); has('calculator.html', 'FAQPage');

/* Learn + pricing pillars. */
has('learn.html', 'Course'); has('learn.html', 'Offer'); has('learn.html', 'BreadcrumbList');
const course = nodes('learn.html').find(n => n['@type'] === 'Course');
assert(course.offers.some(o => o.price === String(links.learning.amountCents / 100)), 'course Learning price');
assert(course.offers.some(o => o.price === String(links.engineering_pro.amountCents / 100)), 'course Pro price');
has('pricing.html', 'Product'); has('pricing.html', 'AggregateOffer'); has('pricing.html', 'Offer');
/* Pricing FAQ is visible markup; catalog draft must mirror it as FAQPage. */
const pricingDraft = catalog.draft('pricing.html', read('pricing.html'), cat);
const faqNode = pricingDraft.nodes.find(n => n['@type'] === 'FAQPage');
assert(faqNode, 'pricing draft FAQPage from visible FAQ');
assert(faqNode.mainEntity.length >= 6, 'pricing FAQ pairs mirrored: ' + faqNode.mainEntity.length);
const refundQ = faqNode.mainEntity.find(q => /refund/i.test(q.name));
assert(refundQ && /not substantially accessed/.test(refundQ.acceptedAnswer.text),
  'refund answer conditional, mirrored from visible text');

/* Directory + market pillars. */
['components.html', 'manufacturers.html', 'directory.html', 'markets/colombia/index.html'].forEach(p => {
  has(p, 'CollectionPage'); has(p, 'BreadcrumbList');
});
has('components.html', 'ItemList'); has('manufacturers.html', 'ItemList');

/* Guide pillar: TechArticle stamped by catalog draft (dist), FAQ in source. */
has('guides/factory-acceptance-tests/index.html', 'FAQPage');
const guideDraft = catalog.draft('guides/factory-acceptance-tests/index.html',
  read('guides/factory-acceptance-tests/index.html'), cat);
const tech = guideDraft.nodes.find(n => n['@type'] === 'TechArticle');
assert(tech, 'guide draft TechArticle');
assert(tech.about.some(a => a.name === 'IEC 60076-1'), 'guide IEC designation');

/* Events pillar: scheduled upcoming, concluded without invalid status. */
has('events/step-power-transformers-2027/index.html', 'Event');
const step = nodes('events/step-power-transformers-2027/index.html').find(n => n['@type'] === 'Event');
assert.strictEqual(step.eventStatus, 'https://schema.org/EventScheduled');
assert.strictEqual(step.startDate.slice(0, 10), '2027-03-03');
const meeSrc = read('events/middle-east-energy-2026/index.html');
assert(!meeSrc.includes('EventCompleted'), 'EventCompleted is not a schema.org value');
has('events/middle-east-energy-2026/index.html', 'Event');

/* Cross-link loop + supplied-error absence on pillar pages. */
const pillars = ['index.html', 'power3d.html', 'calculator.html', 'learn.html', 'pricing.html',
  'components.html', 'manufacturers.html', 'markets/colombia/index.html',
  'guides/factory-acceptance-tests/index.html', 'events/step-power-transformers-2027/index.html',
  'tenders.html', 'intel.html'];
const siteStats = JSON.parse(read('data/site-stats.json'));
pillars.forEach(p => {
  const s = read(p);
  assert(/rfq\.html/.test(s), p + ' links RFQ Board');
  assert(/guides\//.test(s), p + ' links guides');
  /* Tender counts are build-regenerated from the register and may grow
   * past the supplied stale figures (272 tracked / 17 open at the time);
   * what must never appear is a count that disagrees with site-stats. */
  for (const m of s.matchAll(/(\d+) open tenders/g)) {
    assert.strictEqual(Number(m[1]), siteStats.openTenders,
      p + ' open-tender count matches site-stats');
  }
  for (const m of s.matchAll(/(\d+) tenders tracked/g)) {
    assert.strictEqual(Number(m[1]), siteStats.tenders,
      p + ' tender count matches site-stats');
  }
  assert(!/14-day refund policy/.test(s), p + ' blanket refund wording');
  assert(!/href="https:\/\/transformerpath\.com\/(pricing|learn|3d)"/.test(s), p + ' invented route');
});

/* Gate wiring. */
assert(read('netlify.toml').includes('node tests/blueprint-schema.test.js'),
  'blueprint test wired into Netlify gate');

console.log('blueprint-schema: PASS');
