'use strict';
const fs = require('fs'); const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const { ANSWERS } = require('../lib/aeo-answers');
const pay = require('../lib/csv-pay');
// Answer-first: visible block + FAQ schema match, no smart-quote delimiters
for (const [slug, { q, a }] of Object.entries(ANSWERS)) {
  const html = fs.readFileSync(path.join(root, 'guides', slug, 'index.html'), 'utf8');
  assert(html.includes('data-aeo-answer'), slug + ' answer block');
  assert(html.includes('<h2>' + q + '</h2>'), slug + ' question heading visible');
  assert(html.includes('not a product certification'), slug + ' non-certification');
  const m = html.match(/<script type="application\/ld\+json" data-aeo-faq>([\s\S]*?)<\/script>/);
  assert(m, slug + ' FAQ schema');
  assert(!/[“”]/.test(m[1]), slug + ' no smart quotes in JSON-LD');
  const faq = JSON.parse(m[1]);
  assert.strictEqual(faq['@type'], 'FAQPage');
  assert.strictEqual(faq.mainEntity[0].name, q);
  assert.strictEqual(faq.mainEntity[0].acceptedAnswer.text, a);
}
// FAT supplied question
assert(ANSWERS['factory-acceptance-tests'].q.includes('routine and site tests'));
// Remaining-guide rewrites: supplied lead + 3-row comparison table visible
const rewrites = {
  'reading-a-transformer-nameplate': 'does not promise by itself',
  'transformer-inquiry': 'Why it matters before quoting',
  'cooling-and-temperature-rise': 'IEC vs. IEEE rise limits',
  'vector-group-and-paralleling': 'Risk when mismatched',
  'site-tests-before-energization': 'Purpose before first energization',
  'frequency-response-analysis': 'Factory / commissioning baseline',
  'loading-above-nameplate': 'IEC 60076-7 &amp; IEEE C57.91'
};
for (const [slug, marker] of Object.entries(rewrites)) {
  const entry = ANSWERS[slug];
  assert(entry.table && entry.table.rows.length === 3, slug + ' table rows');
  const html = fs.readFileSync(path.join(root, 'guides', slug, 'index.html'), 'utf8');
  assert(html.includes('<table'), slug + ' table visible');
  assert(html.includes(marker), slug + ' table marker: ' + marker);
  for (const row of entry.table.rows) for (const c of row)
    assert(html.includes(c.replace(/&/g, '&amp;')), slug + ' cell visible: ' + c);
}
// Product/Offer schema prices come from config, refund conditional
const builder = fs.readFileSync(path.join(root, 'build-data-page.js'), 'utf8');
assert(builder.includes('productSchema') && builder.includes('spec.amountUsd'));
assert(builder.includes('not a blanket guarantee'));
for (const id of Object.keys(pay.LINKS)) assert(pay.LINKS[id].amountUsd > 0, id);
// IndexNow key file + dist allowlist + dry-run guard
const { KEY } = require('../scripts/indexnow-submit');
assert.strictEqual(fs.readFileSync(path.join(root, KEY + '.txt'), 'utf8').trim(), KEY);
assert(fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8').includes(KEY + '.txt'));
const submit = fs.readFileSync(path.join(root, 'scripts/indexnow-submit.js'), 'utf8');
assert(submit.includes('dry-run') && submit.includes('key file not live'));
// Linking blueprint QA: guide -> capability hub (descriptive, target exists),
// pricing -> free sample tender/country/guide/3D, hubs not orphaned
for (const [slug, entry] of Object.entries(ANSWERS)) {
  assert(entry.cap, slug + ' capability link');
  const html = fs.readFileSync(path.join(root, 'guides', slug, 'index.html'), 'utf8');
  assert(html.includes('href="' + entry.cap[0] + '">' + entry.cap[1]), slug + ' cap anchor');
  const target = entry.cap[0].endsWith('/') ? path.join(root, entry.cap[0], 'index.html') : path.join(root, entry.cap[0]);
  assert(fs.existsSync(target), slug + ' cap target exists ' + entry.cap[0]);
  assert(!/>click here</i.test(html) && !/>read more</i.test(html), slug + ' no generic anchors');
}
const pricing = fs.readFileSync(path.join(root, 'pricing.html'), 'utf8');
for (const href of ['/tenders/category/open-transformer-tenders/', '/markets/saudi-arabia/', '/guides/factory-acceptance-tests/', '/power3d.html', '/calculator.html', '/terms.html', 'mailto:hello@transformerpath.com'])
  assert(pricing.includes('href="' + href), 'pricing links ' + href);
const makers = fs.readFileSync(path.join(root, 'manufacturers.html'), 'utf8');
for (const hub of fs.readdirSync(path.join(root, 'manufacturers', 'capability')))
  assert(makers.includes('/manufacturers/capability/' + hub + '/'), 'capability hub linked from directory: ' + hub);
const markets = fs.readFileSync(path.join(root, 'markets.html'), 'utf8');
for (const hub of fs.readdirSync(path.join(root, 'markets')))
  if (fs.statSync(path.join(root, 'markets', hub)).isDirectory())
    assert(markets.includes('/markets/' + hub + '/'), 'country hub linked from markets index: ' + hub);
// No stale 272 tenders claim in new copy
assert(!JSON.stringify(ANSWERS).includes('272'));
console.log('seo-aeo PASS');
