'use strict';
/* LATAM SEO/AEO: answer-first country blocks, local terms, scope grading,
 * cross-links, hreflang pairs, CollectionPage+Place+BreadcrumbList and
 * STEP/FIEE Event JSON-LD validated against data/events.json. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const latam = require('../lib/latam-seo-aeo');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean.startsWith('/')) return true;
  const rel = clean.slice(1);
  return fs.existsSync(path.join(root, rel)) ||
    fs.existsSync(path.join(root, rel, 'index.html')) ||
    fs.existsSync(path.join(root, rel.replace(/\/$/, '') + '.html'));
};

/* Country answer-first blocks */
const expect = {
  colombia: ['60 Hz', 'SIN', 'UPME', 'SECOP II', 'banco de autotransformadores', 'STEP 2027', 'Medellín, 3–5 Mar 2027'],
  argentina: ['50 Hz', 'SADI', 'CAMMESA', 'Transener', 'transformador de potencia'],
  brazil: ['60 Hz', 'SIN', 'Compras.gov.br', 'transformador de potência', 'FIEE Smart Future 2027', '14–17 Sep 2027'],
  chile: ['50 Hz', 'SEN', 'Mercado Público', 'transformador a seco'],
  peru: ['60 Hz', 'SEACE', 'COES'],
  mexico: ['60 Hz', 'CFE', 'transformador de distribución']
};
for (const [slug, terms] of Object.entries(expect)) {
  const html = latam.countryBlock(slug, slug);
  for (const term of terms) assert(html.includes(term), slug + ' missing ' + term);
  for (const term of ['Confirmed', 'Inferred', 'Unknown', 'not a confirmed transformer order',
    '/markets/south-america/', '/directory/region/latin-america/es/', '/directory/region/latin-america/pt-br/',
    '/tenders/countries.html', '/tenders/country/' + slug + '/',
    '/guides/transformer-inquiry/', '/guides/vector-group-and-paralleling/',
    '/guides/factory-acceptance-tests/', '/guides/dissolved-gas-analysis/',
    'Tenders CSV ($' + Math.round(PAYMENT_LINKS.csv_tenders.amountCents / 100) + ')',
    'Learning ($' + Math.round(PAYMENT_LINKS.learning.amountCents / 100) + ')',
    'Engineering Pro ($' + Math.round(PAYMENT_LINKS.engineering_pro.amountCents / 100) + ')',
    '/rfq.html', 'not a blanket guarantee', 'not a product certification']) {
    if (slug === 'mexico' && term === '/markets/south-america/') continue;
    assert(html.includes(term), slug + ' block missing ' + term);
  }
  for (const href of [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])) {
    assert(exists(href), slug + ' dead link ' + href);
  }
}
assert.strictEqual(latam.countryBlock('germany', 'Germany'), '', 'non-LATAM gets no block');

/* Regional blocks in 3 languages */
for (const lang of ['en', 'es', 'pt-BR']) {
  const html = latam.regionalBlock(lang);
  for (const term of ['60 Hz', '50 Hz', 'SADI', '/markets/south-america/', '/tenders/countries.html',
    '/events/step-power-transformers-2027/', '/events/fiee-smart-future-2027/', 'banco de autotransformadores']) {
    assert(html.includes(term), lang + ' regional missing ' + term);
  }
}

/* STEP + FIEE Event JSON-LD validated against the sourced register */
for (const [key, id] of [['step', 'step-power-transformers-2027'], ['fiee', 'fiee-smart-future-2027']]) {
  const rec = latam.eventRecord(id);
  const node = latam.eventNode(key);
  assert(rec && node, key + ' record/node');
  const roundTrip = JSON.parse(JSON.stringify(node));
  assert.strictEqual(roundTrip['@type'], 'Event');
  assert.strictEqual(roundTrip.name, rec.name);
  assert.strictEqual(roundTrip.startDate, rec.start);
  assert.strictEqual(roundTrip.endDate, rec.end);
  assert.strictEqual(roundTrip.location.name, rec.venue);
  assert.strictEqual(roundTrip.location.address.addressLocality, rec.city);
  assert.strictEqual(roundTrip.location.address.addressCountry, key === 'step' ? 'CO' : 'BR', key + ' ISO addressCountry');
  assert.strictEqual(roundTrip.isPartOf['@type'], 'EventSeries', key + ' series');
  assert(!('offers' in roundTrip), key + ' must not invent ticket offers');
  if (rec.organiser) {
    assert.strictEqual(roundTrip.organizer.name, rec.organiser, key + ' organizer from register');
    assert(!/^transformerpath$/i.test(roundTrip.organizer.name), key + ' TP is never the organizer');
  } else {
    assert(!('organizer' in roundTrip), key + ' organizer unstated in register, not invented');
  }
}
assert.strictEqual(latam.eventRecord('step-power-transformers-2027').start, '2027-03-03');
assert.strictEqual(latam.eventRecord('step-power-transformers-2027').end, '2027-03-05');
assert.strictEqual(latam.eventRecord('fiee-smart-future-2027').start, '2027-09-14');
assert.strictEqual(latam.eventRecord('fiee-smart-future-2027').end, '2027-09-17');

/* CollectionPage + Place + BreadcrumbList shapes */
const coll = latam.collectionNode('https://transformerpath.com/markets/south-america/', 'T', 'D', 'South America', [latam.eventNode('step')]);
assert.strictEqual(coll['@graph'][0]['@type'], 'CollectionPage');
assert.strictEqual(coll['@graph'][0].about['@type'], 'Place');
assert.strictEqual(coll['@graph'][1]['@type'], 'Event');
const crumbs = latam.breadcrumbNode([['Home', '/'], ['Markets', '/markets.html'], ['South America', '/markets/south-america/']]);
assert.deepStrictEqual(crumbs.itemListElement.map((i) => i.position), [1, 2, 3]);

/* Wiring: generators, not just committed pages */
assert(read('build-markets.js').includes('latamSeo.countryBlock(m.slug, m.name)'), 'build-markets wires country block');
assert(read('build-markets.js').includes('latamSeo.eventNode'), 'build-markets wires Event schema');
assert(read('lib/buyer-regional-hubs.js').includes("latamSeo.regionalBlock('en')"), 'south-america wires regional block');
assert(read('lib/latam-hub.js').includes('latamSeo.regionalBlock(lang)'), 'latam hub wires localized block');

/* South America committed page (not regenerated by Netlify) carries it all */
const sa = read('markets/south-america/index.html');
for (const term of ['Argentina', 'CAMMESA', '60 Hz SIN', '50 Hz SADI', 'STEP 2027', 'FIEE Smart Future 2027',
  '/tenders/countries.html', 'CollectionPage', 'BreadcrumbList', '"@type":"Event"',
  'https://transformerpath.com/markets/south-america/']) {
  assert(sa.includes(term), 'south-america page missing ' + term);
}
for (const m of sa.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);

/* hreflang: reciprocal on the trilingual LATAM hub and root language hubs;
 * English-only country markets must not claim non-equivalent alternates. */
for (const p of ['directory/region/latin-america/index.html', 'directory/region/latin-america/es/index.html',
  'directory/region/latin-america/pt-br/index.html']) {
  const html = read(p);
  for (const lang of ['en', 'es', 'pt-BR', 'x-default']) {
    assert(html.includes('hreflang="' + lang + '"'), p + ' missing hreflang ' + lang);
  }
  assert(/rel="canonical"/.test(html), p + ' canonical');
}
for (const p of ['es/index.html', 'pt-br/index.html']) {
  const html = read(p);
  assert(html.includes('hreflang="es"') && html.includes('hreflang="pt-BR"'), p + ' reciprocal hreflang');
}

/* No blanket refund claim anywhere in the new copy */
for (const html of [latam.countryBlock('colombia', 'Colombia'), latam.regionalBlock('en'), sa]) {
  assert(!/14-day refund policy/.test(html), 'blanket refund phrasing must not appear');
}


/* Execution pack: rollout priorities 1-6 with per-country focus */
const rollout = [['colombia',1,'UPME'],['brazil',2,'FIEE'],['chile',3,'mining'],['peru',4,'mining'],['argentina',5,'50 Hz'],['mexico',6,'nearshoring']];
for (const [slug, n, term] of rollout) {
  assert.strictEqual(latam.COUNTRIES[slug].priority, n, slug + ' priority');
  const html = latam.countryBlock(slug, slug);
  assert(html.includes('LATAM rollout priority ' + n + ' of 6'), slug + ' priority rendered');
  assert(html.includes(term), slug + ' focus ' + term);
}
assert(latam.countryBlock('peru', 'Peru').includes('/guides/cooling-and-temperature-rise/'), 'peru cooling guide');
assert(latam.countryBlock('argentina', 'Argentina').includes('/guides/vector-group-and-paralleling/'), 'argentina vector guide');
assert(latam.countryBlock('mexico', 'Mexico').includes('IEC vs IEEE/ANSI'), 'mexico standards basis');

/* Bilingual EN/ES snippets: all three topics, both languages, lang-tagged */
assert.strictEqual(latam.BILINGUAL_SNIPPETS.length, 3);
for (const lang of ['en', 'es']) {
  const html = latam.bilingualBlock(lang);
  for (const term of ['To confirm', 'Por confirmar', 'IEC 60076-1', 'IEEE C57.12.90',
    'circulating currents', 'corrientes circulantes', 'not a product certification',
    'no certificación de producto', 'lang="en"', 'lang="es"']) {
    assert(html.includes(term), lang + ' bilingual missing ' + term);
  }
}
assert(latam.regionalBlock('en').includes('latam-bilingual'), 'en regional bilingual');
assert(latam.regionalBlock('es').includes('latam-bilingual'), 'es regional bilingual');
assert(!latam.regionalBlock('pt-BR').includes('latam-bilingual'), 'pt-BR keeps Portuguese routes only');

/* Spanish STEP 2027 AEO: register dates/venue/checked, unpublished fields,
 * config prices, conditional refund, no blanket policy */
const stepEs = latam.stepSpanishBlock();
for (const term of ['Seminario de Transformadores de Potencia', '3 al 5 de marzo de 2027',
  'Hotel InterContinental Medellín', '2026-12-17', 'Consulte el sitio oficial del organizador', 'Power Transformer Engineering S.A.S. (PTE)',
  'no constituye certificación de producto',
  'Tenders CSV ($' + Math.round(PAYMENT_LINKS.csv_tenders.amountCents / 100) + ')',
  'Learning ($' + Math.round(PAYMENT_LINKS.learning.amountCents / 100) + ')',
  'Engineering Pro ($' + Math.round(PAYMENT_LINKS.engineering_pro.amountCents / 100) + ')',
  'Reembolsos condicionales', 'no es una garantía general', '/rfq.html']) {
  assert(stepEs.includes(term), 'step es missing ' + term);
}
assert(!/política de reembolso de 14 días/.test(stepEs), 'no blanket Spanish refund claim');
assert(latam.countryBlock('colombia', 'Colombia').includes('step-2027-es'), 'colombia carries Spanish STEP');
assert(latam.regionalBlock('es').includes('step-2027-es'), 'es regional carries Spanish STEP');
assert(read('lib/step-locale.js').includes('stepSpanishBlock()'), 'STEP es guide wires AEO block');
assert(read('events/step-power-transformers-2027/es/index.html').includes('Seminario de Transformadores de Potencia'), 'committed STEP es page carries AEO');
assert(sa.includes('latam-bilingual') && sa.includes('Por confirmar'), 'committed south-america carries bilingual');


/* LATAM/STEP promo copy EN/ES + AVO guardrail: no unverified client claim,
 * no TP-as-organizer, no blanket refund in STEP/LATAM surfaces */
for (const [lang, terms] of [['en', ['connects Latin American', 'To confirm', 'not a product certification', 'Guía de STEP 2027 en español']],
                             ['es', ['conecta a ingenieros', 'Por confirmar', 'no constituye certificación de producto']]]) {
  const promo = latam.latamStepPromoBlock(lang);
  for (const term of terms) assert(promo.includes(term), lang + ' promo missing ' + term);
  assert(promo.includes('Tenders CSV ($' + Math.round(PAYMENT_LINKS.csv_tenders.amountCents / 100) + ')'), lang + ' promo price bound');
}
assert(latam.countryBlock('colombia', 'Colombia').includes('latam-step-en'), 'colombia EN promo');
assert(latam.countryBlock('colombia', 'Colombia').includes('latam-step-es'), 'colombia ES promo');
assert(latam.regionalBlock('en').includes('latam-step-en'), 'en regional promo');
assert(latam.regionalBlock('es').includes('latam-step-es'), 'es regional promo');
const stepRec = latam.eventRecord('step-power-transformers-2027');
assert.strictEqual(stepRec.organiser, 'Power Transformer Engineering S.A.S. (PTE)');
assert(stepRec.organiser_source_url.includes('step-latam.com'), 'organiser sourced');
assert.strictEqual(stepRec.organiser_checked_at, '2026-12-17');
assert(!stepRec.programme && !stepRec.deadlines, 'programme/deadlines stay unpublished');
for (const p of ['events/step-power-transformers-2027/index.html',
                 'events/step-power-transformers-2027/es/index.html',
                 'events/step-power-transformers/index.html',
                 'markets/colombia/index.html']) {
  const html = read(p);
  assert(!/\bAVO\b/.test(html), p + ' must not claim unverified AVO');
  assert(!/"organizer":\{[^}]*"name":"TransformerPath"/.test(html), p + ' TP not organizer');
  assert(!/14-day refund policy/.test(html), p + ' no blanket refund');
}
assert(read('events/step-power-transformers-2027/index.html').includes('Power Transformer Engineering S.A.S. (PTE)'), 'EN page names PTE organiser');
assert(read('markets/colombia/index.html').includes('latam-step-en'), 'committed colombia promo');

console.log('latam-seo-aeo PASS');
