'use strict';
/* Events SEO/AEO: answer-first edition leads, confirmed-vs-pending tables,
 * question headings, series-hub template (STEP sample), Event/BreadcrumbList
 * JSON-LD with ISO country + EventSeries, past-edition handling and sitemap
 * exclusion. Facts are read from data/events-canonical.json; prices from
 * lib/paid-listings.js config. Refund wording stays conditional. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const aeo = require('../lib/event-aeo');
const schema = require('../lib/seo-schema');
const eventSeo = require('../lib/event-seo');
const latam = require('../lib/latam-seo-aeo');
const sitemap = require('../build-sitemap');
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
const price = (k) => '$' + Math.round(PAYMENT_LINKS[k].amountCents / 100);
const TODAY = '2026-12-17';
const canon = JSON.parse(read('data/events-canonical.json')).canonical_editions;
const byId = (id) => canon.find((e) => e.id === id);
const step = byId('step-power-transformers-2027');
const sasg = byId('saudi-smart-grid-2026');
const elenex = byId('saudi-elenex-2027');
assert(step && sasg && elenex, 'sample records exist');

/* STEP 2027 edition: answer-first lead + confirmed/pending + related links */
const stepBlock = aeo.editionBlock(step, TODAY, {
  marketHref: '/markets/colombia/', marketName: 'Colombia',
  seriesSlug: 'step-power-transformers', seriesName: 'STEP — Power Transformers Seminar'
});
for (const term of [
  'When and where is STEP 2027 — Power Transformers Seminar taking place?',
  'takes place on 3–5 March 2027 at Hotel InterContinental Medellín, Medellín, Colombia',
  'checked 17 Dec 2026', 'Power Transformer Engineering S.A.S. (PTE)', 'not a product certification', 'does not sell tickets',
  'What details are confirmed vs. still pending from the organiser?',
  'Not yet published by organiser',
  'Which TransformerPath markets, guides, and tools connect to this event?',
  '/markets/colombia/', '/events/step-power-transformers/', '/events.html',
  '/manufacturers.html', '/components.html',
  '/guides/factory-acceptance-tests/', '/guides/dissolved-gas-analysis/',
  '/guides/insulating-liquid-acceptance/', '/guides/transformer-inquiry/',
  'Tenders CSV (' + price('csv_tenders') + ')', 'Learning (' + price('learning') + ')',
  'Engineering Pro (' + price('engineering_pro') + ')', '/rfq.html',
  'not a blanket guarantee',
  'Featured Event (' + price('featured_event') + ') placement is shown only after review',
  'Featured Exhibitor is planned at ' + price('featured_exhibitor') + ' and checkout is not open'
]) assert(stepBlock.includes(term), 'STEP block missing ' + term);
assert(!stepBlock.includes('14-day refund policy'), 'no blanket refund phrasing');
for (const href of [...stepBlock.matchAll(/href="([^"]+)"/g)].map((m) => m[1])) {
  assert(exists(href), 'STEP block dead link ' + href);
}
assert.strictEqual(aeo.statusLabel(step, TODAY), 'Scheduled');

/* Past edition: completed, never upcoming (SASG 26 ended 16 Dec 2026) */
assert.strictEqual(aeo.statusLabel(sasg, TODAY), 'Completed');
const sasgLead = aeo.editionLead(sasg, TODAY);
assert(sasgLead.includes('took place on 14–16 December 2026'), 'SASG past tense: ' + sasgLead);
assert(sasgLead.includes('completed edition'), 'SASG completed label');
assert(!/takes place/.test(sasgLead), 'SASG not upcoming');
assert(aeo.confirmedVsPending(sasg, TODAY).includes('Technical Sessions'), 'SASG programme from record');

/* Saudi Elenex 2027: scheduled, recorded stats shown, programme pending */
assert.strictEqual(aeo.statusLabel(elenex, TODAY), 'Scheduled');
const elenexBlock = aeo.editionBlock(elenex, TODAY, { marketHref: '/markets/saudi-arabia/', marketName: 'Saudi Arabia' });
assert(elenexBlock.includes('takes place on 1–4 November 2027'), 'Elenex dates');
assert(elenexBlock.includes('160+ exhibitors'), 'Elenex recorded stats');
assert(elenexBlock.includes('/markets/saudi-arabia/'), 'Elenex market hub');

/* Projected / TBA: no invented confirmed dates */
const projected = { name: 'Future Expo 2028', date_status: 'PROJECTED', start: '2028-05-01', end: '2028-05-03', city: 'Dubai', country: 'UAE' };
assert(aeo.editionLead(projected, TODAY).includes('not confirmed'), 'projected labelled');
assert(!aeo.editionLead(projected, TODAY).includes('1–3 May 2028'), 'projected exact dates not stated as fact');
const tba = { name: 'Mystery Summit', date_status: 'TBA' };
assert(aeo.editionLead(tba, TODAY).includes('not yet published by organiser'), 'TBA labelled');
assert.strictEqual(aeo.statusLabel(tba, TODAY), 'Dates not yet published');

/* Series hub template with STEP sample */
const stepSeries = canon.filter((e) => e.series_slug === 'step-power-transformers');
const seriesHtml = aeo.seriesBlock('STEP — Power Transformers Seminar', stepSeries, TODAY,
  { marketHref: '/markets/colombia/', marketName: 'Colombia' });
for (const term of [
  'next scheduled edition is STEP 2027 — Power Transformers Seminar on 3–5 March 2027',
  'Sourced event series hub', 'not a product certification',
  'Tracked editions', 'Upcoming and scheduled editions',
  '/events/step-power-transformers-2027/', 'Scheduled',
  '/markets/colombia/', 'Tenders CSV (' + price('csv_tenders') + ')', '/rfq.html',
  'not a blanket guarantee'
]) assert(seriesHtml.includes(term), 'STEP series missing ' + term);
const meta = aeo.seriesMetaDescription('STEP — Power Transformers Seminar', stepSeries);
assert(meta.length >= 120 && meta.length <= 160, 'series meta length ' + meta.length + ': ' + meta);

/* Series table splits upcoming vs past with Completed labels */
const mixed = aeo.seriesBlock('Mixed Series', [step, sasg], TODAY, {});
assert(mixed.includes('Past editions') && mixed.includes('Completed'), 'past split + Completed');
assert(mixed.indexOf('Upcoming and scheduled editions') < mixed.indexOf('Past editions'), 'upcoming first');

/* JSON-LD: Event + ISO country + EventSeries; hub is CollectionPage */
const node = schema.eventNode('https://transformerpath.com/events/step-power-transformers-2027/',
  eventSeo.editionInput(step));
assert.strictEqual(node['@type'], 'Event');
assert.strictEqual(node.startDate, '2027-03-03');
assert.strictEqual(node.endDate, '2027-03-05');
assert.strictEqual(node.eventStatus, 'https://schema.org/EventScheduled');
assert.strictEqual(node.eventAttendanceMode, 'https://schema.org/OfflineEventAttendanceMode');
assert.strictEqual(node.location.name, 'Hotel InterContinental Medellín');
assert.strictEqual(node.location.address.addressLocality, 'Medellín');
assert.strictEqual(node.location.address.addressCountry, 'CO', 'ISO country, not full name');
assert.strictEqual(node.isPartOf['@type'], 'EventSeries');
assert.strictEqual(node.isPartOf.name, 'STEP — Power Transformers Seminar');
assert.strictEqual(node.isPartOf.url, 'https://transformerpath.com/events/step-power-transformers/');
assert.strictEqual(node.organizer.name, 'Power Transformer Engineering S.A.S. (PTE)', 'organizer is PTE from register, never TransformerPath');
assert(!node.offers || node.offers.price == null, 'no invented ticket price');
const hubNode = schema.eventNode('https://transformerpath.com/events/step-power-transformers/',
  eventSeo.hubInput('STEP — Power Transformers Seminar', meta));
assert.strictEqual(hubNode['@type'], 'CollectionPage', 'series hub is CollectionPage, not dateless Event');

/* LATAM Event node carries the same ISO + series fixes */
const latamNode = latam.eventNode('step');
assert.strictEqual(latamNode.location.address.addressCountry, 'CO');
assert.strictEqual(latamNode.isPartOf.name, 'STEP — Power Transformers Seminar');

/* Generated STEP pages: visible Home breadcrumb matches JSON-LD trail,
 * self-canonical, answer-first block present. */
for (const [file, url, crumbs] of [
  ['events/step-power-transformers/index.html', 'https://transformerpath.com/events/step-power-transformers/', 3],
  ['events/step-power-transformers-2027/index.html', 'https://transformerpath.com/events/step-power-transformers-2027/', 4]
]) {
  const html = read(file);
  assert(html.includes('<link rel="canonical" href="' + url + '">'), file + ' self-canonical');
  assert(html.includes('>Home</a> ›'), file + ' visible Home breadcrumb');
  const graphs = [...html.matchAll(/application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  const flat = graphs.flatMap((g) => g['@graph'] || [g]);
  const crumb = flat.find((n) => n['@type'] === 'BreadcrumbList');
  assert(crumb, file + ' BreadcrumbList');
  assert.strictEqual(crumb.itemListElement.length, crumbs, file + ' breadcrumb depth');
  crumb.itemListElement.forEach((item, i) => assert.strictEqual(item.position, i + 1, file + ' position'));
  assert.strictEqual(crumb.itemListElement[0].name, 'Home');
  assert.strictEqual(crumb.itemListElement[crumbs - 1].item, url, file + ' breadcrumb ends at canonical');
}
const stepPage = read('events/step-power-transformers-2027/index.html');
assert(stepPage.includes('When and where is STEP 2027'), 'edition page question heading');
assert(stepPage.includes('/markets/colombia/'), 'edition page country hub link');
const hubPage = read('events/step-power-transformers/index.html');
assert(hubPage.includes('Tracked editions') && hubPage.includes('CollectionPage'), 'hub template + schema');

/* Sitemap: past editions omitted, upcoming + hubs kept */
assert.strictEqual(sitemap.isPastEventPage('events/saudi-smart-grid-2026/index.html', TODAY), true);
assert.strictEqual(sitemap.isPastEventPage('events/step-power-transformers-2027/index.html', TODAY), false);
assert.strictEqual(sitemap.isPastEventPage('events/step-power-transformers/index.html', TODAY), false);
// 2026-12-26 sitemap-completion policy: past editions are indexable,
// self-canonical pages and are now OFFERED (dated by their content/register
// dates); rowDecision no longer omits them. isPastEventPage still detects them.
assert.strictEqual(sitemap.rowDecision('events/saudi-smart-grid-2026/index.html', '2026-12-01'), 'include');

/* Concluded vs upcoming: Middle East Energy 2026 (concluded) vs 2027.
 * Concluded editions stay indexed historical records with past-tense
 * framing and a direct link to the next CONFIRMED edition. */
const mee26 = byId('middle-east-energy-2026');
const mee27 = byId('middle-east-energy-2027');
const mee28 = byId('middle-east-energy-2028');
assert(mee26 && mee27 && mee28, 'MEE records exist');
assert.strictEqual(aeo.statusLabel(mee26, TODAY), 'Completed');
assert.strictEqual(aeo.editionHeading(mee26, TODAY),
  'When and where was Middle East Energy 2026 (50th edition) held?');
assert.strictEqual(aeo.editionHeading(step, TODAY),
  'When and where is STEP 2027 — Power Transformers Seminar taking place?');
const meeSeries = canon.filter((e) => e.series_slug === 'middle-east-energy');
const nxt = aeo.nextConfirmedEdition(meeSeries, TODAY, mee26.id);
assert.strictEqual(nxt.id, 'middle-east-energy-2027', 'next confirmed skips TBA 2028');
assert.strictEqual(aeo.nextConfirmedEdition([mee26, mee28], TODAY, mee26.id), null,
  'projected/TBA never presented as next confirmed');
const meeBlock = aeo.editionBlock(mee26, TODAY, {
  seriesSlug: 'middle-east-energy', seriesName: 'Middle East Energy', nextEdition: nxt
});
for (const term of [
  'held?', 'took place on 1–3 September 2026', 'completed edition',
  'historical reference record', 'What was recorded for this concluded edition?',
  'Next confirmed edition:', '/events/middle-east-energy-2027/',
  '11–13 May 2027', 'recorded venue differs',
  '/events/middle-east-energy/', '/laboratories.html',
  '/rental-emergency.html', '/power3d.html', 'not a product certification',
  'placement is shown only after review'
]) assert(meeBlock.includes(term), 'MEE concluded block missing ' + term);
assert(!meeBlock.includes('before booking'), 'concluded edition has no booking prompt');
assert(!meeBlock.includes('taking place?'), 'concluded edition not framed as upcoming');
for (const href of [...meeBlock.matchAll(/href="([^"]+)"/g)].map((m) => m[1])) {
  assert(exists(href), 'MEE block dead link ' + href);
}
/* No next confirmed edition: stated plainly, never guessed */
const orphanBlock = aeo.editionBlock(sasg, TODAY, { seriesSlug: 'saudi-smart-grid', seriesName: 'SASG', nextEdition: null });
assert(orphanBlock.includes('no next confirmed edition is currently recorded'), 'orphan concluded wording');
assert(orphanBlock.includes('historical reference record'), 'orphan historical framing');
/* Concluded confirmed edition stays indexable (not deleted/noindexed) */
assert.strictEqual(eventSeo.shouldNoindexEdition(mee26, TODAY), false, 'concluded confirmed stays indexed');
/* Schema: concluded keeps past dates + place, no invalid EventCompleted,
 * and is not marked EventScheduled as if upcoming. EventStatusType has
 * five members; EventCompleted is not one of them. */
const meeNode = schema.eventNode('https://transformerpath.com/events/middle-east-energy-2026/',
  eventSeo.editionInput(mee26));
assert.strictEqual(meeNode['@type'], 'Event');
assert(String(meeNode.startDate).startsWith('2026-09-01'), 'concluded startDate retained');
assert(String(meeNode.endDate).startsWith('2026-09-03'), 'concluded endDate retained');
assert.strictEqual(meeNode.eventStatus, undefined, 'concluded omits eventStatus');
assert.strictEqual(meeNode.isPartOf.url, 'https://transformerpath.com/events/middle-east-energy/');
assert.deepStrictEqual(schema.validateEventNode(meeNode), [], 'concluded node validates');
const bogus = Object.assign({}, meeNode, { eventStatus: 'https://schema.org/EventCompleted' });
assert(schema.validateEventNode(bogus).some((e) => e.includes('EventStatusType')),
  'validator rejects invalid EventCompleted');

/* Wiring: generators use the AEO layer; gate runs this test */
assert(read('build-events.js').includes('require(' + "'./lib/event-aeo')"), 'build-events wiring');
assert(read('build-events.js').includes('eventAeo.seriesBlock'), 'series block wired');
assert(read('build-events.js').includes('eventAeo.editionLead'), 'edition lead wired');
assert(read('build-events.js').includes('eventAeo.editionHeading'), 'edition heading wired');
assert(read('build-events.js').includes('eventAeo.nextConfirmedEdition'), 'next confirmed edition wired');
assert(read('lib/seo-catalog.js').includes('seriesMetaDescription'), 'seo pass hub meta wired');
assert(read('netlify.toml').includes('tests/events-seo-aeo.test.js'), 'netlify gate wired');

console.log('events-seo-aeo PASS');
