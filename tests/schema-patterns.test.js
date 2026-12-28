#!/usr/bin/env node
/* Supplied schema patterns: Organization (manufacturer), Article
 * (tender/intel), Dataset (tenders/census), CollectionPage (country
 * markets), TechArticle (guides). Sourced fields only: no invented
 * address, capability, date, licence or author. */
'use strict';
const schema = require('../lib/seo-schema');
let failed = 0;
function assert(cond, msg) {
  if (!cond) { failed++; console.error('  ✗ ' + msg); }
  else console.log('  ok — ' + msg);
}

/* Organization — the supplied example shape, sourced values only. */
const org = schema.entryNode('https://transformerpath.com/manufacturers/example-transformer-works/', {
  name: 'Example Transformer Works', country: 'Germany',
  website: 'https://example-works.example/',
  description: 'Sourced manufacturer profile on TransformerPath covering power, distribution, or dry-type transformer capabilities and grid intelligence records.'
});
assert(org['@type'] === 'Organization' && org.name === 'Example Transformer Works', 'Organization name');
assert(org.url === 'https://transformerpath.com/manufacturers/example-transformer-works/', 'Organization url is the profile');
assert(org.address.addressCountry === 'DE' && !org.address.addressLocality && !org.address.streetAddress, 'ISO country only, no invented city/street');
assert(org.isPartOf['@type'] === 'WebSite' && org.isPartOf.url === 'https://transformerpath.com/', 'isPartOf TransformerPath WebSite');
assert(org.sameAs[0] === 'https://example-works.example/', 'official site is sameAs');
assert(schema.countryCode('GCC') === '' && schema.countryCode('Türkiye') === 'TR' && schema.countryCode('') === '', 'region is not coded as a country');

/* Article — tender record, sourced dates only. */
const art = schema.articleNode('https://transformerpath.com/tenders/example/', {
  headline: 'Example tender', description: 'Tracked record.',
  datePublished: '2026-12-01', dateModified: '2026-12-10',
  sourceUrl: 'https://portal.example/notice', aboutCountry: 'Saudi Arabia',
  articleSection: 'Transformer tenders'
});
assert(art['@type'] === 'Article' && art.datePublished === '2026-12-01' && art.dateModified === '2026-12-10', 'Article sourced dates');
assert(art.author.name === 'TransformerPath' && art.publisher.name === 'TransformerPath', 'brand author/publisher, no invented person');
assert(art.about.identifier === 'SA' && art.isBasedOn === 'https://portal.example/notice', 'about country + source');
const undated = schema.articleNode('https://transformerpath.com/tenders/x/', { headline: 'Undated', datePublished: 'Dec 2026', dateModified: '2026-02-30' });
assert(!undated.datePublished && !undated.dateModified, 'imprecise/invalid dates are omitted, never invented');
const intel = schema.newsArticleNode('https://transformerpath.com/intel/2026/12/x/', {
  id: 'item', headline: 'Intel item', datePublished: '2026-12-16', publisher: 'Source Outlet', sourceUrl: 'https://outlet.example/a'
});
assert(intel['@type'] === 'NewsArticle' && intel.isPartOf['@type'] === 'WebSite', 'intel NewsArticle isPartOf WebSite');
assert(intel.image === 'https://transformerpath.com/brand/og-image.png', 'intel NewsArticle carries the site image');

/* Dataset — tenders/census, accurate coverage, no licence claim. */
const ds = schema.datasetNode('https://transformerpath.com/tenders.html', {
  name: 'Register', description: '267 records across 68 countries.',
  dateModified: '2026-12-15', temporalCoverage: '2026-08-18/2027-02-05',
  spatialCoverage: '68 countries', variableMeasured: ['tender status', 'deadline']
});
assert(ds['@type'] === 'Dataset' && ds.temporalCoverage === '2026-08-18/2027-02-05' && ds.dateModified === '2026-12-15', 'Dataset coverage/dates');
assert(!ds.license && !ds.isAccessibleForFree && !ds.distribution, 'no invented licence/free/distribution');
/* Google's Dataset guide: isPartOf takes only a URL or a larger Dataset; the catalog goes in includedInDataCatalog (GSC "Invalid object type for field isPartOf", 19 Dec 2026). */
assert(!ds.isPartOf && ds.includedInDataCatalog && ds.includedInDataCatalog['@type'] === 'DataCatalog', 'Dataset names its DataCatalog in includedInDataCatalog, not isPartOf');
assert(schema.datasetNode('https://transformerpath.com/x', { name: 'No description' }) === null, 'Dataset needs a real description');

/* CollectionPage — country market. */
const col = schema.collectionPageNode('https://transformerpath.com/markets/germany/', {
  name: 'Transformer Industry — Germany', description: 'Market hub.', aboutCountry: 'Germany',
  items: [{ name: 'Example Works', url: 'https://transformerpath.com/manufacturers/example-works/' }, { name: 'No URL' }]
});
assert(col['@type'] === 'CollectionPage' && col.about.identifier === 'DE', 'CollectionPage about country');
assert(col.mainEntity.numberOfItems === 1 && col.mainEntity.itemListElement[0].position === 1, 'only listed profiles are items');

/* TechArticle — guides, sourced dates only. */
const tech = schema.techArticleNode('https://transformerpath.com/guides/cooling/', {
  headline: 'Cooling guide', description: 'Guide.', datePublished: '2026-10-26', dateModified: '2026-12-12'
});
assert(tech['@type'] === 'TechArticle' && tech.datePublished === '2026-10-26' && tech.isPartOf['@id'] === 'https://transformerpath.com/#website', 'TechArticle sourced dates + isPartOf @id ref');
assert(tech.publisher['@id'] === 'https://transformerpath.com/#organization', 'TechArticle publisher @id ref');
assert(tech.mainEntityOfPage['@type'] === 'WebPage' && tech.mainEntityOfPage['@id'] === 'https://transformerpath.com/guides/cooling/', 'TechArticle mainEntityOfPage WebPage @id');
assert(tech.breadcrumb['@id'] === 'https://transformerpath.com/guides/cooling/#breadcrumb', 'TechArticle breadcrumb @id ref');
const techUndated = schema.techArticleNode('https://transformerpath.com/guides/x/', { headline: 'X', datePublished: 'soon' });
assert(!techUndated.datePublished, 'TechArticle omits unsourced dates');

if (failed) { console.error(failed + ' failures'); process.exit(1); }
console.log('schema-patterns PASS');
