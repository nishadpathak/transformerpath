#!/usr/bin/env node
/* tests/seo-schema.test.js — JSON-LD rules and title windows.
 * Does not crawl the site. check-seo.js does that after the dist pass.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const schema = require('../lib/seo-schema');
const html = require('../lib/seo-html');
const { assignUnique, fitWindow } = require('../lib/seo-fit');
const catalog = require('../lib/seo-catalog');
const { sourceDate, matchEvent, learnSectionTitle } = catalog;
const eventSeo = require('../lib/event-seo');

let failed = 0;
function assert(cond, msg) {
  if (!cond) { failed++; console.error('  ✗ ' + msg); }
  else console.log('  ok — ' + msg);
}

const site = schema.siteNodes();
const org = site.find(function (n) { return n['@type'] === 'Organization'; });
const web = site.find(function (n) { return n['@type'] === 'WebSite'; });
assert(org && org.name === 'TransformerPath' && org.url === 'https://transformerpath.com/', 'site Organization');
assert(web && web.potentialAction['@type'] === 'SearchAction', 'WebSite SearchAction');
assert(web.potentialAction.target.urlTemplate === 'https://transformerpath.com/search.html?q={search_term_string}', 'search target uses q=');
assert(web.potentialAction['query-input'] === 'required name=search_term_string', 'query-input name');

const crumbs = schema.breadcrumbNode('https://transformerpath.com/events/wetex/', [
  { name: 'Home', item: 'https://transformerpath.com/' },
  { name: 'Events', item: 'https://transformerpath.com/events.html' },
  { name: 'WETEX', item: 'https://transformerpath.com/events/wetex/' }
]);
assert(crumbs.itemListElement.map(function (i) { return i.position; }).join(',') === '1,2,3', 'breadcrumb positions');

const plain = schema.entryNode('https://transformerpath.com/manufacturers/acme/', {
  name: 'Acme Electric', city: 'Menomonee Falls', country: 'USA', website: 'https://www.hubbell.com/acmeelectric/'
});
assert(plain['@type'] === 'Organization', 'entry without a street is Organization');
assert(plain.url === 'https://transformerpath.com/manufacturers/acme/', 'Organization url is the sourced profile');
assert(plain.sameAs && plain.sameAs[0] === 'https://www.hubbell.com/acmeelectric/', 'official URL is sameAs when sourced');
assert(plain.isPartOf && plain.isPartOf['@type'] === 'WebSite' && plain.isPartOf.name === 'TransformerPath', 'profile isPartOf TransformerPath WebSite');
assert(!plain.address.streetAddress && !plain.aggregateRating && !plain.review, 'no street, rating or review');
assert(plain.address.addressLocality === 'Menomonee Falls' && plain.address.addressCountry === 'US', 'city and ISO country only');

const local = schema.entryNode('https://transformerpath.com/accessories/example/', {
  name: 'Example Works', street: '1 Mill Road', city: 'Leeds', country: 'United Kingdom'
});
assert(local['@type'] === 'LocalBusiness' && local.address.streetAddress === '1 Mill Road', 'LocalBusiness only with a sourced street');

const orgStreet = schema.entryNode('https://transformerpath.com/manufacturers/prolec-ge/', {
  name: 'Prolec GE', street: 'Blvd. Carlos Salinas de Gortari km. 9.25', city: 'Apodaca', country: 'Mexico', asOrganization: true
});
assert(orgStreet['@type'] === 'Organization' && !orgStreet.address.streetAddress, 'Organization JSON-LD omits streetAddress');
assert(orgStreet.address.addressLocality === 'Apodaca' && orgStreet.address.addressCountry === 'MX', 'Organization JSON-LD keeps city and ISO country');

const noSite = schema.entryNode('https://transformerpath.com/manufacturers/x/', { name: 'No Site Co', country: 'India' });
assert(noSite.url === 'https://transformerpath.com/manufacturers/x/' && !noSite.sameAs, 'profile URL kept, missing website omitted from sameAs');

const seriesHub = schema.eventNode('https://transformerpath.com/events/ep-shanghai/', {
  name: 'EP Shanghai', description: 'Editions of EP Shanghai.', seriesHub: true, status: 'MONITORING', start: '', city: '', country: ''
});
assert(seriesHub['@type'] === 'CollectionPage' && !seriesHub.startDate && seriesHub['@type'] !== 'Event', 'a series hub is a CollectionPage without a date');
const confirmed = schema.eventNode('https://transformerpath.com/events/wetex/', {
  name: 'WETEX 2026 (28th edition)', status: 'CONFIRMED_UPCOMING',
  start: '2026-10-20', end: '2026-10-22', city: 'Dubai', country: 'UAE', venue: 'Dubai World Trade Centre'
});
assert(confirmed.eventStatus === 'https://schema.org/EventScheduled', 'confirmed event is EventScheduled');
assert(confirmed.startDate === '2026-10-20' && confirmed.endDate === '2026-10-22', 'confirmed dates copied from the record');
const zoned = schema.eventNode('https://transformerpath.com/events/ep-shanghai-2026/', {
  name: 'EP Shanghai 2026', status: 'CONFIRMED_UPCOMING',
  start: '2026-12-03', end: '2026-12-05', city: 'Shanghai', country: 'China',
  venue: 'Shanghai New International Expo Center', tz: 'Asia/Shanghai',
  organizer: 'Example Organiser'
});
assert(zoned.startDate === '2026-12-03' && zoned.endDate === '2026-12-05', 'date-only event keeps plain dates, no invalid date+offset ' + zoned.startDate);
assert(zoned.organizer && zoned.organizer.name === 'Example Organiser', 'organizer is copied');
assert(zoned.eventStatus === 'https://schema.org/EventScheduled', 'upcoming event stays scheduled');
const past = schema.eventNode('https://transformerpath.com/events/wetex-2025/', {
  name: 'WETEX 2025', status: 'COMPLETED',
  start: '2025-10-01', end: '2025-10-03', city: 'Dubai', country: 'UAE', venue: 'Dubai World Trade Centre'
});
assert(past.startDate === '2025-10-01' && !past.eventStatus, 'a past event keeps its date and is not marked upcoming ' + past.eventStatus);
const unconfirmedEdition = schema.eventNode('https://transformerpath.com/events/hannover-messe-2026/', {
  name: 'HANNOVER MESSE 2026', status: 'MONITORING', start: '2026-04-20', end: '2026-04-24',
  city: 'Hannover', country: 'Germany', venue: 'Hannover Exhibition Grounds', officialUrl: 'https://www.hannovermesse.de/'
});
assert(unconfirmedEdition["@type"] === "WebPage" && !unconfirmedEdition.startDate && unconfirmedEdition.about.name === 'HANNOVER MESSE 2026',
  'an edition without a confirmed date is a WebPage about the event, not an Event without startDate');
const noPlace = schema.eventNode('https://transformerpath.com/events/gcc-power-2027/', {
  name: 'GCC POWER 2027', status: 'CONFIRMED_UPCOMING', start: '2027-11-01', city: '', country: ''
});
assert(noPlace['@type'] === 'WebPage', 'an edition without a place is not an Event');
assert(schema.validateEventNode({ '@type': 'Event', name: 'x' }).indexOf('missing startDate') !== -1, 'Event without startDate fails validation');
const eventJsonld = require('../lib/event-jsonld');
const missingEdition = eventJsonld.editionUrl({
  id: 'no-such-edition-xyz',
  series_slug: 'no-such-series-xyz',
  official_url: 'https://example.com/show'
});
assert(missingEdition === 'https://example.com/show', 'a missing event page uses the official URL ' + missingEdition);
const realEdition = eventJsonld.editionUrl({
  id: 're-plus-2026',
  series_slug: 're-plus',
  official_url: 'https://www.re-plus.com/'
});
assert(realEdition === 'https://transformerpath.com/events/re-plus-2026/', 'an existing edition page is the event URL ' + realEdition);
const ssrList = '<head><script type="application/ld+json" id="events-ld">{"@context":"https://schema.org","@graph":[{"@type":"ItemList","@id":"https://transformerpath.com/events.html#events","itemListElement":[{"@type":"ListItem","item":{"@type":"Event","name":"Shown"}}]}]}</script></head>';
const strippedList = html.stripReplacedJsonLd(ssrList);
assert(strippedList.indexOf('ItemList') === -1 && strippedList.indexOf('"@type":"Event"') === -1, 'the SEO pass drops the SSR events list');
assert(confirmed.location['@type'] === 'Place' && confirmed.location.address['@type'] === 'PostalAddress', 'location is Place + PostalAddress');
assert(confirmed.location.address.addressLocality === 'Dubai' && !confirmed.location.address.streetAddress, 'location is city and country');
assert(confirmed.eventAttendanceMode === 'https://schema.org/OfflineEventAttendanceMode', 'in-person event is offline');
assert(!confirmed.image, 'brand image is not invented');
assert(schema.validateEventNode(confirmed).length === 0, 'confirmed event passes the structured-data checks');

const rich = schema.eventNode('https://transformerpath.com/events/adipec-2026/', {
  name: 'ADIPEC 2026', status: 'CONFIRMED_UPCOMING',
  start: '2026-11-02', end: '2026-11-05', city: 'Abu Dhabi', country: 'UAE',
  venue: 'ADNEC', organizer: 'dmG events', officialUrl: 'https://www.adipec.com/',
  image: 'https://transformerpath.com/brand/og-image.png'
});
assert(rich.organizer && rich.organizer['@type'] === 'Organization' && rich.organizer.name === 'dmG events', 'organizer is the recorded organisation');
assert(rich.offers && rich.offers.url === 'https://www.adipec.com/', 'offers.url is the official site');
assert(!rich.image, 'the site brand graphic is not used as the event image');
assert(schema.validateEventNode(rich).length === 0, 'rich event passes the structured-data checks ' + schema.validateEventNode(rich).join('; '));

const withImage = schema.eventNode('https://transformerpath.com/events/example-image/', {
  name: 'Shown', status: 'CONFIRMED_UPCOMING', start: '2026-11-02', end: '2026-11-05',
  city: 'Abu Dhabi', country: 'UAE', image: 'https://www.adipec.com/media/hero.jpg'
});
assert(withImage.image === 'https://www.adipec.com/media/hero.jpg', 'a real event image is kept');

const crumbsGraph = schema.graph([crumbs, rich]);
assert(schema.flatten([crumbsGraph]).some(function (n) { return n['@type'] === 'BreadcrumbList'; }), 'event graph keeps BreadcrumbList');
assert(schema.flatten([crumbsGraph]).some(function (n) { return n['@type'] === 'Event' && n.offers && n.offers.url === 'https://www.adipec.com/'; }), 'event graph keeps offers.url');

const cfp = schema.eventNode('https://transformerpath.com/events/ieee-pes-general-meeting-2027/', {
  name: 'IEEE PES General Meeting 2027', status: 'CONFIRMED_UPCOMING',
  start: '2027-07-25', end: '2027-07-29', city: 'San Francisco', country: 'USA',
  venue: 'Hilton San Francisco Union Square', organizer: 'IEEE Power & Energy Society',
  officialUrl: 'https://pes-gm.org/',
  deadlines: [{
    kind: 'call_for_papers',
    date: '2026-11-10',
    note: 'Full papers, maximum five pages, PES Authors Kit, online submission.',
    source_url: 'https://pes-gm.org/2027-san-francisco/2027-call-for-papers/'
  }]
});
assert(Array.isArray(cfp.offers) && cfp.offers[0].url === 'https://pes-gm.org/', 'conference offer keeps the official site');
const paperOffer = cfp.offers.find(function (o) { return o.name === 'Call for papers'; });
assert(paperOffer && paperOffer.validThrough === '2026-11-10', 'call for papers validThrough is the paper deadline');
assert(paperOffer && paperOffer.url === 'https://pes-gm.org/2027-san-francisco/2027-call-for-papers/', 'call for papers url is the official call page');
assert(paperOffer && paperOffer.description.indexOf('five pages') !== -1, 'call for papers offer describes the submission rule');
assert(schema.validateEventNode(cfp).length === 0, 'call for papers event passes the structured-data checks ' + schema.validateEventNode(cfp).join('; '));
assert(schema.paperDeadlineOffer({ deadlines: [{ kind: 'call_for_papers', date: '2026-11-10' }] }) === null, 'a paper deadline without an http source is omitted');

const projected = schema.eventNode('https://transformerpath.com/events/example/', {
  name: 'Projected Expo', status: 'DATE_TBC',
  start: '2027-05-11', end: '2027-05-13', city: 'Dubai', country: 'UAE', venue: 'Dubai Exhibition Centre',
  description: 'Date est. (recurring)'
});
assert(!projected.startDate && !projected.endDate, 'projected event has no firm date');
assert(String(projected.eventStatus || '').indexOf('EventScheduled') === -1, 'projected event is not EventScheduled');

const postponed = schema.eventNode('https://transformerpath.com/events/later/', {
  name: 'Later Show', status: 'POSTPONED', start: '2027-09-01', city: 'Vienna', country: 'Austria'
});
assert(!postponed.startDate && postponed['@type'] === 'WebPage', 'postponed event keeps no date and is not an Event without one');

const tbcVenue = schema.eventNode('https://transformerpath.com/events/hotel/', {
  name: 'Committee', status: 'VENUE_TBC', start: '2026-10-18', city: 'Fort Lauderdale', country: 'USA', venue: 'TBD conference hotel'
});
assert(String(tbcVenue.eventStatus || '').indexOf('EventScheduled') === -1 && !tbcVenue.startDate, 'venue-TBC is not scheduled');

const article = schema.newsArticleNode('https://transformerpath.com/intel.html', {
  id: 'p-news-example',
  headline: 'Kolektor Etra opens a hall',
  datePublished: '2026-10-08',
  publisher: 'Balkan Green Energy News',
  sourceUrl: 'https://balkangreenenergynews.com/example'
});
assert(article.datePublished === '2026-10-08', 'NewsArticle uses the source date');
assert(article.publisher.name === 'Balkan Green Energy News', 'publisher is the source outlet');
assert(article.author['@type'] === 'Organization' && article.author.name === 'Balkan Green Energy News', 'no person author is invented');
assert(schema.newsArticleNode('https://transformerpath.com/intel.html', { id: 'x', headline: 'No date', publisher: 'Desk' }) === null, 'undated item is not a NewsArticle');

const named = schema.newsArticleNode('https://transformerpath.com/intel.html', {
  id: 'p-by', headline: 'Signed piece', datePublished: '2026-09-02', publisher: 'Utility Dive', author: 'Ada Lovelace'
});
assert(named.author['@type'] === 'Person' && named.author.name === 'Ada Lovelace', 'a real author name is kept');

assert(sourceDate('8 Oct 2026') === '2026-10-08', 'card date parses to a day');
assert(sourceDate('Sep 2026') === '2026-09', 'month-only source date does not invent a day');
assert(sourceDate('') === '', 'blank date stays blank');

const titles = [
  { draft: 'Acme Electric | USA transformers', salt: 'acme-electric', pads: [' | TransformerPath'] },
  { draft: 'Acme Electric | USA transformers', salt: 'acme-electric-hubbell', pads: [' | TransformerPath'] }
];
assignUnique(titles, 'title', 50, 60);
assert(titles[0].title !== titles[1].title, 'duplicate titles are split');
assert(titles.every(function (t) { return t.title.length <= 65 && !/[—–-]\s+guide\b/.test(t.title); }), 'titles sit within 65 ' + titles.map(function (t) { return t.title; }).join(' / '));

const brandedShort = fitWindow('Acme Electric | TransformerPath', 50, 60, [' | TransformerPath']);
assert(brandedShort.length <= 65 && !/[—–-]\s+guide\b/.test(brandedShort), 'short branded title stays in window ' + brandedShort);
assert((brandedShort.match(/TransformerPath/g) || []).length === 1, 'short branded title keeps one brand: ' + brandedShort);
assert(!/\sprofile$/.test(brandedShort), 'short branded title is not padded with profile: ' + brandedShort);
assert(!/\| TransformerPath \| TransformerPath/.test(brandedShort), 'short branded title is not doubled: ' + brandedShort);

const gapTitle = fitWindow('Helsinki supplier record for this plant', 50, 60, [' | TransformerPath']);
assert(gapTitle.length <= 65 && !/[—–-]\s+guide\b/.test(gapTitle), 'mid-length title stays in window ' + gapTitle);
assert(!/\sprofile$/.test(gapTitle), 'mid-length title is not padded with profile: ' + gapTitle);
assert((gapTitle.match(/TransformerPath/g) || []).length <= 1, 'mid-length title has one brand: ' + gapTitle);

[
  'Dry-Type Transformers Manufacturers in Algeria | TransformerPath',
  'Power Transformers Manufacturers in Algeria',
  'Distribution Transformers Manufacturers in Dominican Republic'
].forEach(function (draft) {
  const fitted = fitWindow(draft, 12, 130, [' | TransformerPath']);
  const place = draft.replace(/\s+\|\s*TransformerPath$/, '').split(' ').pop();
  assert(fitted.length <= 65 || fitted.indexOf('| TransformerPath') === -1, 'country hub title drops the brand instead of cutting ' + fitted);
  assert(fitted.indexOf(place) !== -1, 'country hub title keeps the place ' + fitted);
  assert(!/\sin\s+\|/.test(fitted), 'country hub title does not drop the place ' + fitted);
  const brands = (fitted.match(/TransformerPath/g) || []).length;
  assert(brands <= 1 && (brands === 1 || (fitted + ' | TransformerPath').length > 65), 'country hub title has one brand when it fits ' + fitted);
});

const longTitle = fitWindow('Ahlstrom-Munksjö | Helsinki, Finland supplier', 50, 60, [' | TransformerPath']);
assert(longTitle.length <= 65, 'long title stays in window ' + longTitle.length + ' ' + longTitle);
assert(longTitle.indexOf('Ahlstrom-Munksjö') !== -1, 'long title keeps the company name: ' + longTitle);
assert(longTitle.indexOf('Finland') !== -1, 'long title keeps the country: ' + longTitle);
assert(longTitle.indexOf('TransformerP') === -1 || longTitle.indexOf('TransformerPath') !== -1, 'brand is not sliced: ' + longTitle);
assert(!/TransformerP(?!ath)/.test(longTitle), 'no partial TransformerPath in ' + longTitle);

[
  ['Henan Yaan Electrical Insulation Material Co., Ltd. | Xuchang, China supplier', 'Yaan'],
  ['TELK (Transformers and Electricals Kerala Ltd) | Angamaly, India supplier', 'TELK'],
  ['Von Roll (Superior Essex) | Breitenbach, Switzerland supplier', 'Von Roll'],
  ['Power Transformers Sales And Services (India) Private Limited | Coimbatore, India supplier', 'Power Transformers'],
  ['Tianjin Jingwei Power Technology Co., Ltd. | Tianjin, China supplier', 'Jingwei'],
  ['Hitachi Energy (Insulation & Components, Nanjangud — formerly Raman Boards) | Nanjangud, India supplier', 'Hitachi Energy'],
  ['Sam Dong Co., Ltd. / Sam Dong America | Eumseong, South Korea supplier', 'Sam Dong'],
  ['Tongling Jingda Special Magnet Wire Co., Ltd. (Jingda) | Tongling, China supplier', 'Jingda'],
  ['Elektromotoren und Gerätebau Barleben GmbH (EMB) | Barleben, Germany supplier', 'Elektromotoren'],
  ['Mehru Electrical & Mechanical Engineers Pvt. Ltd. | Bhiwadi, India supplier', 'Mehru Electrical'],
  ['Nuova Magrini Galileo / NMG Radiators | Bergamo, Italy supplier', 'Nuova Magrini Galileo']
].forEach(function (pair) {
  const fitted = fitWindow(pair[0], 12, 130, [' | TransformerPath']);
  assert(fitted.length <= 65 || fitted.indexOf('| TransformerPath') === -1, 'supplier title drops the brand instead of cutting ' + fitted);
  assert(fitted.indexOf(pair[1]) !== -1, 'supplier title keeps the name ' + pair[1] + ' in ' + fitted);
  assert(fitted.split('(').length === fitted.split(')').length, 'supplier title parens balance: ' + fitted);
  assert(!/[—–-]\s+(?:site guide|guide|transformer industry)/.test(fitted), 'supplier title has no template suffix: ' + fitted);
});

const learnPages = ['learn.html', 'engineer-track.html', 'academy.html', 'pricing.html', 'coretopology.html'];
for (let v = 0; v <= 19; v++) learnPages.push('books/volume-' + v + '/index.html');
learnPages.forEach(function (rel) {
  const source = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const draft = learnSectionTitle(rel, source);
  const fitted = fitWindow(draft, 12, 130, [' | TransformerPath']);
  assert(fitted.length <= 65 || fitted.indexOf('| TransformerPath') === -1, 'learn title drops the brand instead of cutting ' + rel + ' ' + fitted);
  assert((fitted.match(/TransformerPath/g) || []).length <= 1, 'learn title does not repeat the brand: ' + fitted);
  assert(!/\sprofile\b/.test(fitted), 'learn title is not padded with profile: ' + fitted);
  assert(!/\s(and|from|the|a|an|of|to|for)\s+\|/.test(fitted), 'learn title does not end on a dangling word: ' + fitted);
  assert(!/ series\b/.test(fitted), 'learn title does not use a series filler: ' + fitted);
  assert(!/[:;]$/.test(draft) && !/'s$/.test(draft), 'learn title does not end on punctuation or a possessive: ' + draft);
});

const desc = fitWindow('Short record.', 140, 160, [
  ' Only sourced census fields are shown.',
  ' Independent record on TransformerPath.'
]);
assert(desc.length >= 140 && desc.length <= 160, 'description window ' + desc.length);
assert(!/\.{3}/.test(desc), 'description is not padded with dots: ' + desc);

[
  'About TransformerPath',
  'Intel Archive | TransformerPath',
  'The TransformerPath Blog',
  'Contact TransformerPath',
  'Empire Wind 1 | TransformerPath',
  'Eskom / NTCSA | TransformerPath'
].forEach(function (draft) {
  const fitted = fitWindow(draft, 50, 60, [' | TransformerPath']);
  assert(fitted.length <= 65 && (fitted.match(/TransformerPath/g) || []).length === 1, 'short title stays in window ' + fitted);
  assert(!/\.{3}/.test(fitted), 'short title is not padded with dots: ' + fitted);
  assert((fitted.match(/TransformerPath/g) || []).length === 1, 'short title keeps one brand: ' + fitted);
});

const aboutDesc = fitWindow(
  'About TransformerPath — an independent global information platform for the transformer industry.',
  140,
  160,
  [' Only sourced fields are shown.', ' Independent record on TransformerPath.']
);
assert(aboutDesc.length >= 140 && aboutDesc.length <= 160, 'about description window ' + aboutDesc.length + ' ' + aboutDesc);
assert(!/\.{3}/.test(aboutDesc), 'about description is not padded with dots: ' + aboutDesc);

const bareDesc = fitWindow('TransformerPath — Hero 3D', 140, 160, []);
assert(bareDesc.length >= 140 && bareDesc.length <= 160, 'very short description still reaches the window ' + bareDesc.length + ' ' + bareDesc);
assert(!/\.{3}/.test(bareDesc), 'very short description is not padded with dots: ' + bareDesc);
let shortDescGap = '';
for (let n = 0; n <= 139 && !shortDescGap; n++) {
  const fitted = fitWindow('x'.repeat(n), 140, 160, []);
  if (fitted.length < 140 || fitted.length > 160 || /\.{3}/.test(fitted)) shortDescGap = n + ' -> ' + fitted.length + ' ' + fitted;
}
assert(!shortDescGap, 'every short description reaches 140–160 without dots: ' + shortDescGap);

const graph = schema.graph(site.concat([crumbs, plain, confirmed, article]));
const flat = schema.flatten([graph]);
assert(flat.some(function (n) { return n['@type'] === 'NewsArticle'; }), 'graph keeps NewsArticle');
assert(!JSON.stringify(graph).includes('aggregateRating'), 'graph has no rating');
assert(!JSON.stringify(graph).includes('hreflang'), 'schema graph does not emit hreflang');

const apostrophe = '<meta name="description" content="Xi\'an XD is listed in Xi\'an, Shaanxi, China. Only sourced census fields are shown on this TransformerPath manufacturer profile.">';
assert(html.metaContent(apostrophe, 'description').indexOf("Xi'an, Shaanxi") !== -1, 'description keeps apostrophes');
assert(html.metaContent(apostrophe, 'description').length > 80, 'description is not cut at the apostrophe');
const gccPage = 'GCC POWER 2026 / CIGRE 22nd Conference';
const gccRecords = [
  { n: 'GCC POWER 2026', s: '2026-10-15', v: 'Dubai (venue TBC)' },
  { n: 'GCC POWER 2026 / CIGRE 22nd Conference (Muscat)', s: '2026-11-02', v: 'JW Marriott Hotel Muscat' }
];
const gccHit = matchEvent(gccRecords, gccPage);
assert(gccHit && gccHit.s === '2026-11-02', 'event heading matches the longer unique record');
assert(matchEvent(gccRecords, 'GCC POWER 2026').n === 'GCC POWER 2026', 'exact shorter name stays on its own record');
assert(matchEvent([{ n: 'Show A 2026' }, { n: 'Show A 2026' }], 'Show A 2026') === null, 'duplicate names do not attach');

assert(html.isNoindex('<meta http-equiv="refresh" content="0; url=claim-profile.html">'), 'refresh alias is noindex');
assert(!html.isNoindex('<html><head><title>x</title></head></html>'), 'normal page stays indexable');

const { titleKeepingCountry } = require('../lib/seo-fit');
const seoCat = catalog.create();
// Validate the real FAQ source as well as the synthetic regression fixture.
const liveFaqSource = fs.readFileSync(path.join(__dirname, '..', 'faq.html'), 'utf8');
const liveFaqDraft = catalog.draft('faq.html', liveFaqSource, seoCat);
const liveFaqNodes = liveFaqDraft.nodes.filter(function (n) { return n['@type'] === 'FAQPage'; });
const liveFaqCount = (liveFaqSource.match(/<details\b[^>]*class=["']faq["']/gi) || []).length;
assert(liveFaqCount > 0 && liveFaqNodes.length === 1, 'real FAQ produces exactly one FAQPage');
assert(liveFaqNodes.length === 1 && liveFaqNodes[0].mainEntity.length === liveFaqCount,
  'real FAQ structured question count matches visible FAQ count');

// FAQ markup must mirror questions and answers present in visible page HTML.
const faqSource = '<html><body><h1>FAQ</h1><details class="faq"><summary>What is CRGO?</summary><div><p>CRGO is grain-oriented electrical steel.</p></div></details></body></html>';
const faqDraft = catalog.draft('faq.html', faqSource, seoCat);
const faqNode = faqDraft.nodes.find(function (n) { return n['@type'] === 'FAQPage'; });
assert(faqNode && faqNode.mainEntity.length === 1, 'FAQPage JSON-LD generated from visible FAQ');
assert(faqNode && faqNode.mainEntity[0].name === 'What is CRGO?', 'FAQ question matches visible summary');
assert(faqNode && faqNode.mainEntity[0].acceptedAnswer.text === 'CRGO is grain-oriented electrical steel.', 'FAQ answer matches visible paragraph');
const emptyFaq = catalog.draft('faq.html', '<h1>FAQ</h1>', seoCat);
assert(!emptyFaq.nodes.some(function (n) { return n['@type'] === 'FAQPage'; }), 'no fabricated FAQPage when answers absent');


let titleMiss = 0;
Object.keys(seoCat.companies).forEach(function (slug) {
  const c = seoCat.companies[slug];
  const place = require('../lib/country-display').countryInPhrase(c.country);
  // A dash in the census is missing data. Those titles name the company only.
  if (!c.indexable || !place) return;
  const t = titleKeepingCountry(c.name, c.country);
  const branded = t.indexOf('| TransformerPath') !== -1;
  if (!place || t.length > 65 && branded) titleMiss++;
  if (branded && t.indexOf(place) === -1) titleMiss++;
  if (/[—–-]\s+(?:site guide|guide)\b/.test(t)) titleMiss++;
});
assert(titleMiss === 0, 'every indexable manufacturer title keeps the country and stays within 65 characters');
const aktifTitle = titleKeepingCountry('Aktif Elektroteknik (Transformatör)', 'Türkiye');
assert(aktifTitle.indexOf('Aktif Elektroteknik (Transformatör)') === 0 && aktifTitle.length <= 65, 'parenthetical stays whole: ' + aktifTitle);
assert(aktifTitle.indexOf('Transforma ') === -1, 'title is not sliced inside Transformatör');
let openParen = 0;
let midWord = 0;
Object.keys(seoCat.companies).forEach(function (slug) {
  const c = seoCat.companies[slug];
  if (!c.indexable || !c.country) return;
  const t = titleKeepingCountry(c.name, c.country);
  if ((t.split('(').length) !== (t.split(')').length)) openParen++;
  const tail = ' in ' + require('../lib/country-display').countryInPhrase(c.country) + ' | TransformerPath';
  if (!t.endsWith(tail)) return;
  const head = t.slice(0, t.length - tail.length);
  const pieces = c.name.split(/[\s\-]+/).map(function (src) { return src.replace(/[().,/&]/g, ''); });
  head.split(/\s+/).forEach(function (word) {
    const bare = word.replace(/[().,/&-]/g, '');
    if (bare.length < 5 || pieces.indexOf(bare) !== -1) return;
    const hit = pieces.some(function (s) { return s.length > bare.length && s.indexOf(bare) === 0; });
    if (hit) midWord++;
  });
});
assert(openParen === 0, 'manufacturer titles do not leave an open parenthesis ' + openParen);
assert(midWord === 0, 'manufacturer titles do not slice a name mid-word ' + midWord);
const eventSearchSrc = fs.readFileSync(path.join(__dirname, '..', 'lib', 'event-search.js'), 'utf8');
assert(/typeof require === 'function' && require\.main === module/.test(eventSearchSrc), 'event search self-test is not evaluated in the browser');

const topicCrumbs = catalog.draft('topics/bushings/index.html', '<h1>Bushings</h1>', seoCat).crumbs;
assert(topicCrumbs.some(function (c) { return /\/topics\/bushings\/$/.test(c.item); }), 'topic hub breadcrumb keeps the hub URL');
assert(!topicCrumbs.some(function (c) { return /\/topics\/?$/.test(c.item); }), 'topic breadcrumb does not link a missing /topics/ index');

const prolec = catalog.draft('manufacturers/prolec-ge/index.html', '<h1>Prolec GE</h1>', seoCat);
const prolecOrg = prolec.nodes.find(function (n) { return n['@type'] === 'Organization' && n.name === 'Prolec GE'; });
assert(prolecOrg && prolecOrg.parentOrganization && prolecOrg.parentOrganization.name === 'GE Vernova', 'Prolec GE parentOrganization is GE Vernova');
assert(prolecOrg && prolecOrg['@type'] === 'Organization' && prolecOrg.address && !prolecOrg.address.streetAddress, 'sourced street is omitted from Organization JSON-LD');
assert(prolecOrg.address.addressCountry === 'MX' && /Apodaca/.test(prolecOrg.address.addressLocality || ''), 'Prolec Organization keeps city and country');
assert(!prolecOrg.logo, 'no logo is invented when the company has none');

const usa = catalog.draft('manufacturers/usa.html', '<h1>USA</h1>', seoCat);
const usaList = usa.nodes.find(function (n) { return n['@type'] === 'ItemList'; });
assert(usaList && usaList.numberOfItems > 0 && usaList.itemListElement[0].item['@type'] === 'Organization', 'USA country page has an ItemList of organizations');
const indiaPt = catalog.draft('manufacturers/power-transformers/india/index.html', '<h1>Power</h1>', seoCat);
const indiaList = indiaPt.nodes.find(function (n) { return n['@type'] === 'ItemList'; });
assert(indiaList && indiaList.numberOfItems > 0 && /India/.test(indiaPt.draftTitle), 'India power category page lists makers and keeps the country');
assert(fs.readFileSync('netlify.toml', 'utf8').indexOf('from = "/manufacturers"\n  to = "/manufacturers.html"\n  status = 301') !== -1, '/manufacturers 301s to /manufacturers.html');

const adipecTitle = eventSeo.eventProfileTitle({
  name: 'ADIPEC 2026', date_status: 'CONFIRMED', start: '2026-11-02', end: '2026-11-05', city: 'Abu Dhabi'
});
assert(adipecTitle === 'ADIPEC 2026 \u2013 Abu Dhabi, 2\u20135 Nov | TransformerPath', 'ADIPEC title ' + adipecTitle);
assert(adipecTitle.length <= 65 || adipecTitle.indexOf('| TransformerPath') === -1, 'ADIPEC title length ' + adipecTitle.length + ' ' + adipecTitle);
assert((adipecTitle.match(/TransformerPath/g) || []).length === 1, 'ADIPEC title has one brand');
assert(!/\| transformer event\b/i.test(adipecTitle) && !/\sprofile\b/i.test(adipecTitle), 'ADIPEC title drops the old suffix');

const noCity = eventSeo.eventProfileTitle({
  name: 'ADIPEC 2026', date_status: 'CONFIRMED', start: '2026-11-02', end: '2026-11-05'
});
assert(noCity.indexOf('Abu Dhabi') === -1 && /2\u20135 Nov/.test(noCity), 'missing city is omitted ' + noCity);
const unconfirmed = eventSeo.eventProfileTitle({
  name: 'ADIPEC 2027', date_status: 'PROJECTED', start: '2027-11-08', end: '2027-11-11', city: 'Abu Dhabi'
});
assert(!/Nov/.test(unconfirmed) && /Abu Dhabi/.test(unconfirmed), 'unconfirmed dates stay out of the title ' + unconfirmed);
const hubTitle = eventSeo.eventHubTitle('ADIPEC');
assert(hubTitle.indexOf('ADIPEC') === 0 && hubTitle.indexOf('editions') < 0 && !/[—–-]\s+guide\b/.test(hubTitle) && hubTitle.length <= 65, 'hub title ' + hubTitle);
assert(hubTitle.indexOf('editions') === -1, 'hub title does not append editions');
const apecBlurb = eventSeo.hubBlurb('IEEE APEC', [
  { name: 'IEEE APEC 2027 (New Orleans)', city: 'New Orleans' },
  { name: 'IEEE APEC 2026', city: 'San Antonio' }
]);
assert(apecBlurb === 'Editions of IEEE APEC on TransformerPath: IEEE APEC 2027 (New Orleans); IEEE APEC 2026 (San Antonio). Each year has its own page.', 'hub blurb does not repeat a city already in the name: ' + apecBlurb);
assert(hubTitle !== adipecTitle, 'hub title differs from the year page');
const acdcHub = eventSeo.eventHubTitle('ACDC China (24th IET AC & DC Power Transmission Conference)');
assert(acdcHub.indexOf('ACDC China') === 0 && (acdcHub.length <= 65 || acdcHub.indexOf('| TransformerPath') === -1), 'hub title keeps the name inside 65 characters: ' + acdcHub);
assert(acdcHub.indexOf('editions') === -1, 'hub title does not append editions');
const connectName = 'Transformer Connect: Uncovering the new operating reality of distribution grids';
const connectTitle = eventSeo.eventProfileTitle({
  name: connectName, date_status: 'CONFIRMED', start: '2026-11-11', end: '2026-11-11', city: 'Online'
});
assert(connectTitle.indexOf('Uncovering the new operating reality of distribution grids | Transformer Events | TransformerPath') !== -1, 'Hitachi edition title keeps the full name: ' + connectTitle);
assert(connectTitle.indexOf('2026') !== -1, 'Hitachi edition title keeps the year: ' + connectTitle);
assert(connectTitle.indexOf('reality of |') === -1, 'Hitachi edition title is not cut after of');
const connectHub = eventSeo.eventHubTitle(connectName);
assert(connectHub === connectName + ' | Transformer Events | TransformerPath', 'Hitachi hub title keeps the full name: ' + connectHub);
assert(connectHub.indexOf('editions') === -1, 'Hitachi hub title does not append editions');
assert(acdcHub.split('(').length === acdcHub.split(')').length, 'ACDC hub title stays balanced');

const eventsPage = fs.readFileSync(path.join(__dirname, '..', 'events.html'), 'utf8');
const eventsTitle = (eventsPage.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
assert((eventsTitle.match(/TransformerPath/g) || []).length === 1, 'events.html title has one brand: ' + eventsTitle);
assert(!/TransformerPath\s*\|\s*TransformerPath/.test(eventsTitle), 'events.html title is not doubled');
const doubled = fitWindow('Industry Events | TransformerPath | TransformerPath', 50, 60, [' | TransformerPath']);
assert((doubled.match(/TransformerPath/g) || []).length === 1, 'doubled brand collapses to one: ' + doubled);
assert(!/TransformerPath\s*\|\s*TransformerPath/.test(doubled), 'doubled brand string does not survive');
const dashed = fitWindow('Industry Events — TransformerPath', 50, 60, [' | TransformerPath']);
assert((dashed.match(/TransformerPath/g) || []).length === 1, 'em-dash brand is not doubled: ' + dashed);

assert(eventSeo.shouldNoindexEdition({ date_status: 'PROJECTED', end: '2028-06-08', description: 'US Coiltech. Date est. (annual, June).' }, '2026-10-15'), 'projected edition with no source is noindex');
assert(!eventSeo.shouldNoindexEdition({ date_status: 'CONFIRMED', start: '2026-11-02', description: 'US Coiltech. Date est. (annual, June).' }, '2026-10-15'), 'confirmed edition stays indexable');
assert(eventSeo.shouldNoindexEdition({
  date_status: 'PROJECTED',
  end: '2027-07-09',
  description: "Thailand's largest energy event. Provisional — annual July cadence at QSNCC, exact dates TBC."
}, '2026-10-15'), 'projected future edition with no source is noindex');
assert(!eventSeo.shouldNoindexEdition({
  date_status: 'PROJECTED',
  end: '2027-07-09',
  source_url: 'https://www.asew-expo.com/',
  description: "Thailand's largest energy event. Provisional — annual July cadence at QSNCC, exact dates TBC."
}, '2026-10-15'), 'a sourced edition with a real sentence stays indexable');
assert(!eventSeo.boilerplateOnly("Thailand's largest energy event. Provisional — annual July cadence at QSNCC, exact dates TBC."), 'a real sentence is not boilerplate-only');
assert(eventSeo.shouldNoindexEdition({
  date_status: null,
  end: '2026-10-22',
  description: "DEWA water, energy and environment expo with a recorded visitor count."
}, '2026-10-15'), 'unconfirmed future edition with no source is noindex');
assert(!eventSeo.shouldNoindexEdition({
  date_status: null,
  end: '2026-01-22',
  description: 'Largest networking event for power generation professionals in the Americas.'
}, '2026-10-15'), 'past unconfirmed edition with a real description stays indexable');

const reinhausen = fitWindow('Maschinenfabrik Reinhausen (MR / Reinhausen Group) | Regensburg, Germany supplier', 50, 60, [' | TransformerPath']);
assert(reinhausen.indexOf('Reinhausen') !== -1, 'accessory title keeps the company name ' + reinhausen);
assert(reinhausen.indexOf('Maschinenfabrik |') !== 0, 'accessory title does not keep only Maschinenfabrik ' + reinhausen);

const hydrogenRel = 'events/hydrogen-and-carbon-capture-technology-expo-mena-2027/index.html';
const hydrogenCopy = catalog.draft(hydrogenRel, fs.readFileSync(path.join(__dirname, '..', hydrogenRel), 'utf8'), seoCat);
assert(hydrogenCopy.lockedTitle, 'hydrogen expo title is locked');
assert(hydrogenCopy.draftTitle === 'Hydrogen & CCUS Expo MENA 2027, Abu Dhabi | TransformerPath', 'hydrogen expo title ' + hydrogenCopy.draftTitle);
assert(hydrogenCopy.draftDesc.length >= 140 && hydrogenCopy.draftDesc.length <= 160, 'hydrogen expo description window ' + hydrogenCopy.draftDesc.length);
assert(/[.!?]$/.test(hydrogenCopy.draftDesc) && hydrogenCopy.draftDesc.indexOf('Recorded dates') === -1, 'hydrogen expo description is a finished sentence');

const cited = ['manufacturers.html', 'tenders.html', 'accessories.html', 'faq.html', '404.html', 'learn.html'];
cited.forEach(function (rel) {
  const source = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const d = catalog.draft(rel, source, seoCat);
  assert(d.lockedTitle, rel + ' title is locked');
  assert(d.draftTitle.length >= 50 && d.draftTitle.length <= 60, rel + ' title window ' + d.draftTitle);
  assert(!/\brecord\b/i.test(d.draftTitle), rel + ' title has no record pad ' + d.draftTitle);
  assert(!/\sdirectory directory\b/i.test(d.draftTitle), rel + ' title does not repeat directory ' + d.draftTitle);
  assert(d.draftDesc.length >= 140 && d.draftDesc.length <= 160, rel + ' description window ' + d.draftDesc.length + ' ' + d.draftDesc);
  assert(/[.!?]$/.test(d.draftDesc), rel + ' description ends as a sentence ' + d.draftDesc);
  assert(!/\b(as|a|the|and|for|of|in|with|holds)\s*$/i.test(d.draftDesc), rel + ' description is not cut off ' + d.draftDesc);
});

const standardsPage = fs.readFileSync(path.join(__dirname, '..', 'standards.html'), 'utf8');
const standardsTitle = (standardsPage.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
assert(standardsTitle.indexOf('Standards') !== -1, 'standards.html title includes Standards: ' + standardsTitle);

const SHORT_STANDARDS = 'Transformer & Regulations Directory | TransformerPath';
const distStandards = path.join(__dirname, '..', 'dist', 'standards.html');
assert(fs.existsSync(distStandards), 'dist/standards.html exists after the SEO pass');
const distStandardsTitle = html.stripTags((fs.readFileSync(distStandards, 'utf8').match(/<title>([^<]*)<\/title>/i) || [])[1] || '');
assert(distStandardsTitle.indexOf('Standards') !== -1, 'dist/standards.html title includes Standards: ' + distStandardsTitle);
assert(distStandardsTitle !== SHORT_STANDARDS, 'dist/standards.html title keeps Standards: ' + distStandardsTitle);
assert(distStandardsTitle.length >= 50 && distStandardsTitle.length <= 60, 'dist/standards.html title is 50–60 characters: ' + distStandardsTitle.length + ' ' + distStandardsTitle);

const standardsDraft = catalog.draft('standards.html', standardsPage, seoCat);
const fittedStandards = fitWindow(standardsDraft.draftTitle, 50, 60, standardsDraft.padsTitle);
assert(fittedStandards.indexOf('Standards') !== -1, 'fitted standards draft keeps Standards: ' + fittedStandards);
assert(fittedStandards !== SHORT_STANDARDS, 'fitted standards draft is not the shortened directory title: ' + fittedStandards);

[
  ['dynamic-ratings-alarm-to-action-2026', '2026-11-17T09:00:00+08:00'],
  ['ica-copper-value-chain-transformers-2026', '2026-11-17T14:00:00+01:00'],
  ['dynamic-ratings-condition-monitoring-strategy-2026', '2026-12-08T14:00:00-06:00'],
  ['dynamic-ratings-asset-maintenance-strategies-2027', '2027-02-09T10:00:00-06:00']
].forEach(function (pair) {
  const rec = seoCat.events.filter(function (ev) { return ev && ev.id === pair[0]; })[0];
  assert(rec, pair[0] + ' is in the event data');
  const node = schema.eventNode('https://transformerpath.com/events/' + pair[0] + '/', eventSeo.editionInput(rec));
  assert(node.eventAttendanceMode === 'https://schema.org/OnlineEventAttendanceMode', pair[0] + ' is online');
  assert(node.location && node.location['@type'] === 'VirtualLocation' && /^https?:\/\//.test(node.location.url), pair[0] + ' has a VirtualLocation');
  assert(node.startDate === pair[1], pair[0] + ' start ' + node.startDate);
  assert(schema.validateEventNode(node).length === 0, pair[0] + ' validates ' + schema.validateEventNode(node).join('; '));
});
const monitor = seoCat.events.filter(function (ev) { return ev && ev.id === 'dynamic-ratings-condition-monitoring-strategy-2026'; })[0];
const monitorNode = schema.eventNode('https://transformerpath.com/events/dynamic-ratings-condition-monitoring-strategy-2026/', eventSeo.editionInput(monitor));
assert(monitorNode.endDate === '2026-12-09T10:00:00+08:00', 'second session is the end ' + monitorNode.endDate);

const archive = catalog.draft('intel-2026-07-05.html', fs.readFileSync('intel-2026-07-05.html', 'utf8'), seoCat);
assert(archive.draftTitle === 'Daily Intel briefing — 5 July 2026 | TransformerPath', 'archive title ' + archive.draftTitle);
assert(archive.draftTitle.length >= 50 && archive.draftTitle.length <= 60, 'archive title window');
assert(/published by TransformerPath/i.test(archive.draftDesc) && !/—\s+07\s+05/.test(archive.draftDesc), 'archive description names the publisher ' + archive.draftDesc);
assert(archive.draftDesc.length >= 140 && archive.draftDesc.length <= 160, 'archive description window ' + archive.draftDesc.length);

const hvdc = catalog.draft('applications/hvdc.html', fs.readFileSync('applications/hvdc.html', 'utf8'), seoCat);
assert(hvdc.draftTitle.indexOf('Transformers') !== -1 && !/[\u26A1]/.test(hvdc.draftTitle), 'HVDC title keeps Transformers and drops the emoji ' + hvdc.draftTitle);
const lead = catalog.draft('article-lead-times.html', fs.readFileSync('article-lead-times.html', 'utf8'), seoCat);
assert(/four/i.test(lead.draftTitle) && /lead times/i.test(lead.draftTitle), 'lead-time title keeps the number and the subject ' + lead.draftTitle);
const gccTitle = eventSeo.eventProfileTitle(seoCat.events.filter(function (ev) { return ev && ev.id === 'gcc-power-2025'; })[0] || { name: 'GCC POWER 2025 / CIGRE 21st Conference (Kuwait)', date_status: 'CONFIRMED', start: '2025-11-10', end: '2025-11-12', city: 'Kuwait City' });
assert((gccTitle.length <= 65 || gccTitle.indexOf('| TransformerPath') === -1) && gccTitle.indexOf('GCC POWER 2025') === 0, 'GCC title keeps the official name ' + gccTitle.length + ' ' + gccTitle);

const buchholzH1 = 'What Is a Buchholz Relay and What Does It Protect?';
const buchholzTitle = fitWindow(buchholzH1, 50, 60, [' | TransformerPath']);
assert(buchholzTitle.indexOf('Buchholz') !== -1 && buchholzTitle.length <= 65, 'Buchholz title keeps the subject ' + buchholzTitle);
const cutDesc = fitWindow('Bharat Heavy Electricals Ltd. is listed as a transformer accessory supplier for Bushings (HV, LV) in New Delhi, India. Listed IEEMA member supplying transformer bushings and related high-voltage equipment to utilities across the region and beyond.', 140, 160, []);
assert(cutDesc.length >= 140 && cutDesc.length <= 160, 'cut description window ' + cutDesc.length);
assert(/[.…]$/.test(cutDesc) && !/\btransformer$/.test(cutDesc), 'cut description does not stop mid-phrase ' + cutDesc);

/* Search Console, 19 Dec 2026: Dataset isPartOf must be a URL or a Dataset.
 * A WebSite object is "Invalid object type for field isPartOf". */
(function scanDatasetIsPartOf() {
  const files = ['tenders.html', 'manufacturers.html', 'directory.html', 'grids.html'];
  files.forEach(function (file) {
    const source = fs.readFileSync(file, 'utf8');
    const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
    let m;
    while ((m = re.exec(source))) {
      let data;
      try { data = JSON.parse(m[1]); } catch (e) { continue; }
      const nodes = [];
      (function walk(n) {
        if (Array.isArray(n)) return n.forEach(walk);
        if (!n || typeof n !== 'object') return;
        nodes.push(n);
        Object.values(n).forEach(walk);
      })(data);
      nodes.forEach(function (node) {
        const types = [].concat(node['@type'] || []);
        if (types.indexOf('Dataset') === -1 || node.isPartOf == null) return;
        const parts = [].concat(node.isPartOf);
        parts.forEach(function (v) {
          const ok = (typeof v === 'string' && /^https:\/\//.test(v)) ||
            (v && typeof v === 'object' && (v['@type'] === 'Dataset' || (Object.keys(v).length === 1 && v['@id'])));
          assert(ok, file + ' Dataset isPartOf is a URL or Dataset, not ' + JSON.stringify(v).slice(0, 80));
        });
      });
    }
  });
})();

if (failed) {
  console.error('\n' + failed + ' failed');
  process.exit(1);
}
console.log('\nseo schema tests passed');
