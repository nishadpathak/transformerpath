'use strict';
/* Supplied JSON-LD templates, audited against the real site: smart-quote
 * delimiters are invalid JSON and must never be emitted; supplied URLs
 * /search, /pricing, /learn, /components/oltc-suppliers and
 * /tenders/serbia/... do not exist here and must not be used. */
const fs = require('fs');
const assert = require('assert');
const schema = require('../lib/seo-schema');
const html = require('../lib/seo-html');

function blocks(file) {
  const s = fs.readFileSync(file, 'utf8');
  return [...s.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m => { assert(!/[“”]/.test(m[1]), file + ': smart quote in JSON-LD'); return JSON.parse(m[1]); });
}
function nodes(file) { return schema.flatten(blocks(file)); }
function existsFor(url) {
  const path = url.replace('https://transformerpath.com', '').split('#')[0].split('?')[0];
  if (path === '/' || path === '') return fs.existsSync('index.html');
  if (path.endsWith('/')) return fs.existsSync(path.slice(1) + 'index.html');
  return fs.existsSync(path.slice(1)) || fs.existsSync(path.slice(1) + '/index.html');
}

/* Smart-quote delimiters (as supplied) are not JSON; emission straightens. */
assert.throws(() => JSON.parse('{“@type”: “Organization”}'));
const emitted = html.stripReplacedJsonLd('<script type="application/ld+json">{"@type":"WebPage","name":"“x”"}</script>');
assert(!/[“”]/.test(emitted), 'emitted JSON-LD straightens smart quotes');

/* Organization + WebSite/SearchAction: real search path, not /search. */
const site = schema.siteNodes();
assert.strictEqual(site[0]['@type'], 'Organization');
assert.strictEqual(site[0].email, 'hello@transformerpath.com');
const tpl = site[1].potentialAction.target.urlTemplate;
assert.strictEqual(tpl, 'https://transformerpath.com/search.html?q={search_term_string}');
assert(existsFor(tpl.split('?')[0]));
assert(!fs.existsSync('search/index.html') && !fs.existsSync('pricing/index.html'));

/* TechArticle: url, proficiency, about, real guide dates (not 2026-12-16). */
const dates = JSON.parse(fs.readFileSync('data/guide-dates.json', 'utf8')).guides['factory-acceptance-tests'];
const tech = schema.techArticleNode('https://transformerpath.com/guides/factory-acceptance-tests/', {
  headline: 'Factory Acceptance Tests', datePublished: dates.published, dateModified: dates.updated,
  about: ['Power transformers', 'IEC 60076-1', 'IEEE C57.12.90']
});
assert.strictEqual(tech.url, 'https://transformerpath.com/guides/factory-acceptance-tests/');
assert.strictEqual(tech.proficiencyLevel, 'Intermediate');
assert.deepStrictEqual(tech.about.map(a => a.name), ['Power transformers', 'IEC 60076-1', 'IEEE C57.12.90']);
assert.strictEqual(tech.datePublished, '2026-10-26');
const guideHtml = fs.readFileSync('guides/factory-acceptance-tests/index.html', 'utf8');
assert(guideHtml.includes('IEC 60076-1') && guideHtml.includes('IEEE C57.12.90'), 'about codes visible in guide');
assert(fs.readFileSync('lib/seo-catalog.js', 'utf8').includes("'factory-acceptance-tests': ['Power transformers', 'IEC 60076-1', 'IEEE C57.12.90']"));

/* CollectionPage market: Country (Place subtype) + identifier, dateModified,
 * unordered ItemList. Capability hub slug is the real one. */
const col = schema.collectionPageNode('https://transformerpath.com/markets/saudi-arabia/', {
  name: 'Saudi Arabia Transformer Market, Grids & Tenders', aboutCountry: 'Saudi Arabia',
  dateModified: '2026-12-15', items: [{ name: 'Example', url: 'https://transformerpath.com/manufacturers/' }]
});
assert.strictEqual(col.about['@type'], 'Country');
assert.strictEqual(col.about.identifier, 'SA');
assert.strictEqual(col.dateModified, '2026-12-15');
assert.strictEqual(col.mainEntity.itemListOrder, 'https://schema.org/ItemListUnordered');
assert(fs.readFileSync('build-markets.js', 'utf8').includes('dateModified: STATS.updated'));
assert(fs.existsSync('manufacturers/capability/oltc-tap-changers/index.html'));
assert(!fs.existsSync('components/oltc-suppliers/index.html'), 'supplied OLTC URL does not exist');
assert(fs.readFileSync('build-programmatic-seo.js', 'utf8').includes('ItemListUnordered'));

/* Tender Article: sourced dates only; Serbia EPS is an Intel record, so the
 * supplied /tenders/serbia/... URL must not be invented. */
const art = schema.articleNode('https://transformerpath.com/tenders/example/', {
  headline: 'EPS 400 MVA, 225/15 kV GSU', datePublished: '2026-12-16', dateModified: '2026-12-16', aboutCountry: 'Serbia'
});
assert.strictEqual(art.about.identifier, 'RS');
assert(!fs.existsSync('tenders/serbia/eps-400-mva-225-15-kv-gsu-nikola-tesla-a/index.html'));
assert(fs.readFileSync('build-tenders.js', 'utf8').includes('seoSchema.articleNode'));

/* BreadcrumbList: sequential positions, parent items resolve. */
const crumbs = schema.breadcrumbNode('https://transformerpath.com/markets/saudi-arabia/', [
  { name: 'Home', item: 'https://transformerpath.com/' },
  { name: 'Markets', item: 'https://transformerpath.com/markets.html' },
  { name: 'Saudi Arabia', item: 'https://transformerpath.com/markets/saudi-arabia/' }
]);
assert.deepStrictEqual(crumbs.itemListElement.map(i => i.position), [1, 2, 3]);
crumbs.itemListElement.forEach(i => assert(existsFor(i.item), i.item));

/* Offers: prices equal payment config; URLs absolute and resolve;
 * refund wording conditional, never a blanket 14-day guarantee. */
const paid = fs.readFileSync('lib/paid-listings.js', 'utf8');
const cents = k => Number(paid.match(new RegExp(k + ':\\s*\\{[^}]*amountCents:\\s*(\\d+)'))[1]) / 100;
const pricing = nodes('pricing.html');
const byName = n => pricing.find(x => x.name === n);
assert.strictEqual(Number(byName('TransformerPath Tenders CSV').offers.price), cents('csv_tenders'));
assert.strictEqual(Number(byName('TransformerPath Data CSVs').offers.lowPrice), cents('csv_awards'));
assert.strictEqual(Number(byName('TransformerPath Data CSVs').offers.highPrice), cents('csv_bundle'));
const learnOffers = nodes('learn.html').find(x => x['@type'] === 'Course').offers;
assert.strictEqual(Number(learnOffers[0].price), cents('learning'));
assert.strictEqual(Number(learnOffers[1].price), cents('engineering_pro'));
for (const f of ['index.html', 'pricing.html', 'data.html', 'learn.html']) {
  for (const n of nodes(f)) {
    for (const u of [n.url, n.offers && n.offers.url].filter(Boolean)) {
      assert(u.startsWith('https://transformerpath.com/'), f + ' relative schema url ' + u);
      assert(existsFor(u), f + ' schema url does not resolve: ' + u);
    }
    const desc = String(n.description || '');
    assert(!/14-day refund policy/.test(desc), f + ': blanket refund claim');
  }
}
assert(byName('TransformerPath Tenders CSV').description.includes('not a blanket guarantee'));

console.log('json-ld-templates PASS');
