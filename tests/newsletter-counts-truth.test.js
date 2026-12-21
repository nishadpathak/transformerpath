#!/usr/bin/env node
/* Truth-in-copy for the Daily Brief founding list (no email sender exists yet)
 * and scope-labelled headline counts.
 * Run: node tests/newsletter-counts-truth.test.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

const subscribe = read('subscribe.html');
const intel = read('intel.html');
const index = read('index.html');
const privacy = read('privacy.html');
const pricing = read('pricing.html');

/* --- Newsletter: founding list, no false confirmation/unsubscribe claims --- */
[subscribe, intel, index, privacy].forEach(function (html, i) {
  check(!/check your (email|inbox) to confirm/i.test(html), 'page ' + i + ' does not promise a confirmation email');
});
check(/founding list/i.test(subscribe) && /not yet sending/i.test(subscribe), 'subscribe page labels the founding list as not yet sending');
check(/no confirmation email is sent yet/i.test(subscribe), 'subscribe success copy is honest');
check(/founding list/i.test(intel) && /no confirmation email is sent yet/i.test(intel), 'intel box labels the founding list honestly');
check(/founding list/i.test(index) && !/one email each morning/i.test(index), 'homepage CTA does not promise a daily email');
check(!/unsubscribe in one click/i.test(privacy), 'privacy does not promise one-click unsubscribe');
check(!/An email-marketing platform \(subscriber lists/i.test(privacy), 'privacy does not claim an email-marketing platform');
check(/No email-marketing platform is in use yet/i.test(privacy), 'privacy states no sender is in use yet');
check(/founding waitlist/i.test(pricing) && /no newsletter placement is sold or delivered until it launches/i.test(pricing),
  'pricing labels newsletter sponsorship as a founding waitlist');
check(!/category\/market sponsor, newsletter sponsor\./i.test(pricing), 'pricing does not sell a newsletter sponsor slot as live');

/* Capture still works: same Netlify form name and fields. */
['name="subscribe"', 'data-netlify="true"', 'data-netlify-honeypot="bot-field"',
 'name="form-name" value="subscribe"', 'name="email"', 'name="name"', 'name="company"', 'name="interest"']
  .forEach(function (needle) {
    check(subscribe.includes(needle), 'subscribe form keeps ' + needle);
    check(intel.includes(needle), 'intel form keeps ' + needle);
  });

/* --- 3D models: academy lists 11 model cards + Grid Lab --- */
const academy = read('academy.html');
const modelCards = ['power3d.html', 'transformer-lab.html', 'explorer.html', 'coilassembly.html',
  'power500.html', 'coretopology.html', 'oltc.html', 'bushing.html', 'windings.html',
  'autotransformer.html', 'gsu.html'];
check(modelCards.every((href) => academy.includes('href="' + href + '"')), 'academy links all 11 3D model cards');
check(academy.includes('11+1') && academy.includes('grid-lab.html'), 'academy shows 11+1 (models + Grid Lab)');
['pricing.html', 'index.html', 'teams.html', 'for-manufacturers.html', 'tools.html', 'lib/checkout-gate.js']
  .forEach(function (f) {
    check(!/\b(10|ten|Ten) (interactive |explodable )?3D/.test(read(f)) && !/\bTen models\b/.test(read(f)),
      f + ' does not undercount 3D models as ten');
  });
check(pricing.includes('11 interactive 3D component models + Grid Lab'), 'pricing says 11 3D models + Grid Lab');

/* --- Tenders: open = deadline not passed as of the stats build date --- */
const stats = JSON.parse(read('data/site-stats.json'));
const tenders = JSON.parse(read('data/tenders.json')).tenders || [];
const { isPast, publishedDeadline } = require('../lib/deadline');
const asOf = new Date(String(stats.updated).slice(0, 10) + 'T00:00:00Z');
const openNow = tenders.filter((t) =>
  (t.status === 'OPEN' || t.status === 'CLOSING_SOON') && !isPast(publishedDeadline(t), asOf)).length;
check(stats.openTenders === openNow, 'site-stats openTenders excludes past deadlines (' + stats.openTenders + ' vs ' + openNow + ')');
check(read('build-site-stats.js').includes('isPast(publishedDeadline(t))'), 'build-site-stats derives open tenders deadline-aware');
check(read('build-tenders.js').includes('isExpiredOpen'), 'build-tenders moves past-deadline rows out of the open view');
const tendersPage = read('tenders.html');
check(tendersPage.includes('data-stat="openTenders">' + stats.openTenders + '<'), 'tenders page open fallback matches site-stats');
check(tendersPage.includes('"numberOfItems": ' + stats.openTenders) || tendersPage.includes('"numberOfItems":' + stats.openTenders),
  'tenders schema numberOfItems matches the open count');

/* --- Country/company counts are labelled by scope --- */
const directory = read('directory.html');
check(directory.includes('Countries and territories with directory records'), 'directory KPI labels its country scope');
check(/data-directory-stat="countries">\d+</.test(directory), 'directory KPI shows directory-record countries');
check(directory.includes('All Ecosystem <span class="badge-cnt">' + stats.indexedEntities + '</span>'), 'directory ecosystem total matches indexed entities (' + stats.indexedEntities + ')');
const vendors = read('vendors.html');
check(vendors.includes('Countries &amp; territories listed'), 'vendors labels its country scope');
check(/id="cntCountries">\s*<!--SSR:cntCountries-->\s*\d+/.test(vendors), 'vendors country count is rendered');
check(index.includes('Manufacturing Countries') && index.includes('National Grids Mapped'),
  'homepage labels 90 manufacturing countries vs 151 national grids');
const manufacturers = read('manufacturers.html');
check(manufacturers.includes('<small>Manufacturing countries</small>'), 'manufacturers KPI labels manufacturing countries');
check(/manufacturerProfiles">\d+<\/b> published profiles/.test(manufacturers),
  'published profiles are labelled by scope, not as the company total');
check(stats.manufacturers > stats.manufacturerProfiles && stats.indexedEntities > stats.manufacturers,
  'site-stats keeps company scopes distinct (makers / profiles / indexed)');
const namedCountries = require('../lib/public-company-count').namedCountryCount(JSON.parse(read('data/manufacturers.json')));
check(stats.manufacturingCountries === namedCountries && stats.countries === 151 && namedCountries !== stats.countries,
  'site-stats keeps country scopes distinct (' + namedCountries + ' manufacturing / 151 grid markets)');

/* --- Events: schema scope is labelled, visible count matches site-stats --- */
const events = read('events.html');
check(events.includes('Confirmed upcoming transformer industry events with published dates and venues'),
  'events schema name labels its confirmed-only scope');
const schemaItems = Number((events.match(/"numberOfItems":\s*(\d+)/) || [])[1]);
const schemaEvents = (events.match(/"@type":\s*"Event"/g) || []).length;
check(schemaItems === schemaEvents, 'events schema numberOfItems equals its Event nodes (' + schemaItems + ')');
check(events.includes('Showing ' + stats.upcomingEvents + ' upcoming events'),
  'events visible upcoming count matches site-stats (' + stats.upcomingEvents + ')');
check(read('lib/event-jsonld.js').includes('Confirmed upcoming transformer industry events'),
  'event JSON-LD generator labels the confirmed-only scope');

if (failed) { console.error(failed + ' newsletter/counts truth check(s) failed'); process.exit(1); }
console.log('newsletter + counts truth checks passed');
