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

/* TechArticle: url, proficiency, about, real guide dates (not 2026-12-16),
 * entity linking to the stamped Organization/BreadcrumbList nodes. */
const dates = JSON.parse(fs.readFileSync('data/guide-dates.json', 'utf8')).guides['factory-acceptance-tests'];
const guideHtml = fs.readFileSync('guides/factory-acceptance-tests/index.html', 'utf8');
const guideH1 = guideHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)[1].replace(/<[^>]+>/g, '').trim();
const tech = schema.techArticleNode('https://transformerpath.com/guides/factory-acceptance-tests/', {
  headline: guideH1,
  description: 'Which routine, type, and special tests IEC 60076-1 and IEEE C57.12.90 cover.',
  datePublished: dates.published, dateModified: dates.updated,
  about: ['Power transformer factory acceptance tests', 'IEC 60076-1', 'IEEE C57.12.90']
});
assert.strictEqual(tech.url, 'https://transformerpath.com/guides/factory-acceptance-tests/');
assert.strictEqual(tech['@id'], 'https://transformerpath.com/guides/factory-acceptance-tests/#article');
assert.strictEqual(tech.headline, 'Factory acceptance tests to name in the contract', 'headline equals visible H1');
assert.strictEqual(tech.proficiencyLevel, 'Intermediate');
assert.deepStrictEqual(tech.about.map(a => a.name),
  ['Power transformer factory acceptance tests', 'IEC 60076-1', 'IEEE C57.12.90']);
assert.strictEqual(tech.datePublished, dates.published);
assert.strictEqual(tech.dateModified, dates.updated);
assert.strictEqual(tech.dateModified, '2026-12-12', 'real editorial date, not supplied 2026-12-16');
assert.deepStrictEqual(tech.mainEntityOfPage,
  { '@type': 'WebPage', '@id': 'https://transformerpath.com/guides/factory-acceptance-tests/' });
assert.deepStrictEqual(tech.breadcrumb,
  { '@id': 'https://transformerpath.com/guides/factory-acceptance-tests/#breadcrumb' });
assert.deepStrictEqual(tech.publisher, { '@id': 'https://transformerpath.com/#organization' });
assert.strictEqual(tech.author.name, 'TransformerPath Team', 'author matches visible byline');
assert(/not a product certification/.test(tech.description), 'non-certification in schema description');
assert(guideHtml.includes('not a certification'), 'non-certification visible on page');
assert(guideHtml.includes('IEC 60076-1') && guideHtml.includes('IEEE C57.12.90'), 'about codes visible in guide');
assert(fs.readFileSync('lib/seo-catalog.js', 'utf8').includes(
  "'factory-acceptance-tests': ['Power transformer factory acceptance tests', 'IEC 60076-1', 'IEEE C57.12.90']"));
/* Graph the build stamps for the guide: Organization + BreadcrumbList +
 * TechArticle (+ FAQPage in source), @id links resolve within the graph. */
const catalog = require('../lib/seo-catalog');
const guideDraft = catalog.draft('guides/factory-acceptance-tests/index.html', guideHtml,
  catalog.create());
const draftNodes = guideDraft.nodes || [];
const draftTech = draftNodes.find(n => n['@type'] === 'TechArticle');
assert(draftTech, 'catalog draft stamps TechArticle');
assert.deepStrictEqual(draftTech.publisher, { '@id': 'https://transformerpath.com/#organization' });
assert.deepStrictEqual(draftTech.breadcrumb,
  { '@id': 'https://transformerpath.com/guides/factory-acceptance-tests/#breadcrumb' });
assert.strictEqual(draftTech.headline, guideH1);
assert.strictEqual(draftTech.dateModified, dates.updated);
assert(draftTech.about.some(a => a.name === 'Power transformer factory acceptance tests'));
assert(/not a product certification/.test(draftTech.description));
assert(nodes('guides/factory-acceptance-tests/index.html').some(n => n['@type'] === 'FAQPage'),
  'FAQPage kept in guide source');
/* DGA guide: specific about topic, not generic "Power transformers". */
const dgaHtml = fs.readFileSync('guides/dissolved-gas-analysis/index.html', 'utf8');
const dgaDraft = catalog.draft('guides/dissolved-gas-analysis/index.html', dgaHtml, catalog.create());
const dgaTech = (dgaDraft.nodes || []).find(n => n['@type'] === 'TechArticle');
assert(dgaTech, 'DGA catalog draft stamps TechArticle');
assert.deepStrictEqual(dgaTech.about.map(a => a.name),
  ['Power transformer dissolved-gas analysis', 'IEC 60599', 'IEEE C57.104']);
assert(dgaHtml.includes('IEC 60599') && dgaHtml.includes('IEEE C57.104'), 'DGA about codes visible');
assert.deepStrictEqual(dgaTech.publisher, { '@id': 'https://transformerpath.com/#organization' });
assert.deepStrictEqual(dgaTech.breadcrumb,
  { '@id': 'https://transformerpath.com/guides/dissolved-gas-analysis/#breadcrumb' });

/* Site-tests guide: about lists only standards named in visible text
 * (IEEE C57.152/C57.93, IEC 60076-1/-18); dates are the real guide dates,
 * not the supplied 2026-12-16; publisher/breadcrumb are @id refs that
 * resolve to nodes build-seo-pass always stamps in the same graph. */
const stDates = JSON.parse(fs.readFileSync('data/guide-dates.json', 'utf8')).guides['site-tests-before-energization'];
const st = schema.techArticleNode('https://transformerpath.com/guides/site-tests-before-energization/', {
  headline: 'Site tests before first energization', datePublished: stDates.published, dateModified: stDates.updated,
  about: ['Power transformers', 'IEEE C57.152', 'IEEE C57.93', 'IEC 60076-1', 'IEC 60076-18']
});
assert.strictEqual(st.datePublished, '2026-10-26');
assert.strictEqual(st.dateModified, '2026-12-12');
assert.deepStrictEqual(st.mainEntityOfPage, { '@type': 'WebPage', '@id': 'https://transformerpath.com/guides/site-tests-before-energization/' });
assert.deepStrictEqual(st.publisher, { '@id': 'https://transformerpath.com/#organization' });
assert.deepStrictEqual(st.breadcrumb, { '@id': 'https://transformerpath.com/guides/site-tests-before-energization/#breadcrumb' });
assert.strictEqual(schema.siteNodes()[0]['@id'], st.publisher['@id'], 'publisher ref resolves to Organization node');
const stHtml = fs.readFileSync('guides/site-tests-before-energization/index.html', 'utf8');
['IEEE C57.152', 'IEEE C57.93', 'IEC 60076-1', 'IEC 60076-18'].forEach(code =>
  assert(stHtml.includes(code), 'site-tests about code visible: ' + code));
assert(fs.readFileSync('lib/seo-catalog.js', 'utf8').includes(
  "'site-tests-before-energization': ['Power transformers', 'IEEE C57.152', 'IEEE C57.93', 'IEC 60076-1', 'IEC 60076-18']"));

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

/* Loading guide graph (supplied template audited): Organization/WebSite/
 * BreadcrumbList/TechArticle with @id cross-references, real guide dates
 * (published 2026-10-26, modified 2026-12-12 — not the supplied
 * 2026-12-16), headline = visible H1, about codes visible in the guide,
 * non-certification in the schema description, and the visible AEO
 * question/answer mirrored as FAQPage in the draft graph (the dist pass
 * strips source FAQPage, so the draft must re-emit it or it is lost). */
const loadingRel = 'guides/loading-above-nameplate/index.html';
const loadingSrc = fs.readFileSync(loadingRel, 'utf8');
const sharedCat = catalog.create();
const loadingDraft = catalog.draft(loadingRel, loadingSrc, sharedCat);
const loadingGraph = schema.graph(schema.siteNodes()
  .concat([schema.breadcrumbNode(loadingDraft.self, loadingDraft.crumbs)])
  .concat(loadingDraft.nodes));
const loadingNodes = schema.flatten([loadingGraph]);
const loadingUrl = 'https://transformerpath.com/guides/loading-above-nameplate/';
const org = loadingNodes.find(n => n['@type'] === 'Organization' && n['@id']);
assert.strictEqual(org['@id'], 'https://transformerpath.com/#organization');
assert.strictEqual(org.email, 'hello@transformerpath.com');
const loadingCrumbs = loadingNodes.find(n => n['@type'] === 'BreadcrumbList');
assert.strictEqual(loadingCrumbs['@id'], loadingUrl + '#breadcrumb');
assert.deepStrictEqual(loadingCrumbs.itemListElement.map(i => i.name),
  ['Home', 'Guides', 'Operation & Loading', 'Loading a transformer above its nameplate rating']);
loadingCrumbs.itemListElement.forEach(i => assert(existsFor(i.item), i.item));
const loadingTech = loadingNodes.find(n => n['@type'] === 'TechArticle');
assert.strictEqual(loadingTech['@id'], loadingUrl + '#article');
assert.strictEqual(loadingTech.headline, 'Loading a transformer above its nameplate rating');
assert.strictEqual(loadingTech.url, loadingUrl);
assert.deepStrictEqual(loadingTech.mainEntityOfPage, { '@type': 'WebPage', '@id': loadingUrl });
assert.deepStrictEqual(loadingTech.breadcrumb, { '@id': loadingUrl + '#breadcrumb' });
assert.deepStrictEqual(loadingTech.publisher, { '@id': 'https://transformerpath.com/#organization' });
assert.deepStrictEqual(loadingTech.isPartOf, { '@id': 'https://transformerpath.com/#website' });
assert.strictEqual(loadingTech.author.name, 'TransformerPath Team');
assert.strictEqual(loadingTech.proficiencyLevel, 'Intermediate');
assert.strictEqual(loadingTech.datePublished, '2026-10-26');
assert.strictEqual(loadingTech.dateModified, '2026-12-12');
assert.deepStrictEqual(loadingTech.about.map(a => a.name),
  ['Transformer loading above nameplate', 'IEC 60076-7', 'IEEE C57.91']);
assert(loadingSrc.includes('IEC 60076-7') && loadingSrc.includes('IEEE C57.91'),
  'loading about codes visible in guide');
assert(/not a product certification/.test(loadingTech.description),
  'loading schema description carries non-certification framing');
assert(!/2026-12-16/.test(JSON.stringify(loadingGraph)),
  'supplied 2026-12-16 dateModified not copied');
const loadingFaq = loadingNodes.find(n => n['@type'] === 'FAQPage');
assert(loadingFaq, 'guide FAQPage mirrored into draft graph');
assert.strictEqual(loadingFaq.mainEntity[0].name,
  'Can a transformer be loaded above its nameplate rating?');
assert(loadingFaq.mainEntity[0].acceptedAnswer.text.includes('IEC 60076-7 and IEEE C57.91'));
assert(loadingSrc.includes(loadingFaq.mainEntity[0].name), 'FAQ question visible in guide');
/* Every engineering guide keeps its FAQ through the dist strip. */
for (const slug of ['cooling-and-temperature-rise', 'dissolved-gas-analysis',
  'factory-acceptance-tests', 'frequency-response-analysis',
  'insulating-liquid-acceptance', 'reading-a-transformer-nameplate',
  'site-tests-before-energization', 'transformer-inquiry',
  'vector-group-and-paralleling']) {
  const rel = 'guides/' + slug + '/index.html';
  const d = catalog.draft(rel, fs.readFileSync(rel, 'utf8'), sharedCat);
  assert(d.nodes.some(n => n['@type'] === 'FAQPage'), slug + ' FAQPage in draft graph');
  const t = d.nodes.find(n => n['@type'] === 'TechArticle');
  assert(t && /not a product certification/.test(t.description),
    slug + ' TechArticle non-certification description');
}

console.log('json-ld-templates PASS');
