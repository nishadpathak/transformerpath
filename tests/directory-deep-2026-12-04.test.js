/* The 4 Dec 2026 deepen batch: 20 section profiles and one accessory field upgrade.
 * Run: node tests/directory-deep-2026-12-04.test.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { failed++; console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); }
}
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function json(rel) { return JSON.parse(read(rel)); }
const leak = /never_contact|do_not_contact|contact_flag|outreach_flag|\bDubai\b|\bUAE\b|United Arab Emirates/i;

const urls = [
  ['logistics/barnhart-crane-and-rigging/index.html', 'Memphis', 'index,follow'],
  ['logistics/emmert-international/index.html', 'Clackamas', 'index,follow'],
  ['logistics/wagenborg/index.html', 'Delfzijl', 'index,follow'],
  ['logistics/jumbo-maritime/index.html', 'Schiedam', 'index,follow'],
  ['logistics/sal-heavy-lift/index.html', 'sal.global', 'index,follow'],
  ['logistics/felbermayr-transport-und-hebetechnik/index.html', 'Wels', 'index,follow'],
  ['logistics/mammoet/index.html', 'Location: —', 'index,follow'],
  ['logistics/deugro-group/index.html', '1924', 'index,follow'],
  ['laboratories/veiki-vnl-budapest/index.html', 'vnl.hu', 'index,follow'],
  ['laboratories/keri-changwon/index.html', 'Changwon', 'index,follow'],
  ['laboratories/cpri-bengaluru/index.html', 'Bengaluru', 'index,follow'],
  ['laboratories/kinectrics/index.html', 'Toronto', 'index,follow'],
  ['laboratories/kema-labs-arnhem/index.html', 'Arnhem', 'index,follow'],
  ['machinery/highvolt-pruftechnik-dresden/index.html', 'Dresden', 'index,follow'],
  ['machinery/heinrich-georg-gmbh-maschinenfabrik/index.html', 'Germany', 'index,follow'],
  ['machinery/tuboly-astronic-ag/index.html', 'Tuboly-Astronic', 'index,follow'],
  ['machinery/lae-s-r-l/index.html', 'LAE', 'index,follow'],
  ['services/baron-usa/index.html', '1975', 'index,follow'],
  ['services/enervac/index.html', 'Cambridge', 'index,follow'],
  ['services/globecore/index.html', 'Poltava', 'index,follow'],
  ['accessories/dynamic-ratings/index.html', 'Sussex', 'noindex,follow']
];
const sitemap = read('sitemap.xml');
urls.forEach(function (row) {
  const html = read(row[0]);
  check(row[0] + ' exists with its sourced fact', html.indexOf(row[1]) >= 0 && html.indexOf(row[2]) >= 0);
  check(row[0] + ' has no outreach or place flag', !leak.test(html));
  const loc = 'https://transformerpath.com/' + row[0].replace(/index\.html$/, '');
  if (row[2] === 'index,follow') check(row[0] + ' is in the sitemap', sitemap.indexOf('<loc>' + loc + '</loc>') >= 0);
});

const mammoet = json('data/logistics.json').companies.find(function (row) { return row.id === 'log:mammoet'; });
const deugro = json('data/logistics.json').companies.find(function (row) { return row.id === 'log:deugro-group'; });
const kema = json('data/laboratories.json').laboratories.find(function (row) { return row.id === 'lab:kema-labs-arnhem'; });
const georg = json('data/machinery.json').machinery.find(function (row) { return row.slug === 'heinrich-georg-gmbh-maschinenfabrik'; });
const tuboly = json('data/machinery.json').machinery.find(function (row) { return row.slug === 'tuboly-astronic-ag'; });
const lae = json('data/machinery.json').machinery.find(function (row) { return row.slug === 'lae-s-r-l'; });
const baron = json('data/services.json').services.find(function (row) { return row.id === 'srv:baron-usa'; });
check('Mammoet, deugro and Baron stay without an invented headquarters', mammoet.city === '' && mammoet.country === '' && deugro.city === '' && deugro.country === '' && baron.city === '' && baron.country === '');
check('the 6 Dec file sourced the headquarters it states', kema.country === 'Netherlands' && georg.city === 'Kreuztal' && tuboly.city === 'Dottikon' && tuboly.country === 'Switzerland' && lae.city === 'Lugo (RA)' && lae.country === 'Italy');

const serviceMammoet = json('data/services.json').services.find(function (row) { return row.id === 'srv:mammoet'; });
const accessoryLae = json('data/accessories.json').suppliers.find(function (row) { return row.name === 'LAE S.r.l.'; });
const laeMachine = json('data/machinery.json').machinery.find(function (row) { return row.id === 'mach:lae-vertical-winding-tov'; });
const tubolyMachine = json('data/machinery.json').machinery.find(function (row) { return row.id === 'mach:tuboly-foil-winding-fmt'; });
const georgMachine = json('data/machinery.json').machinery.find(function (row) { return row.id === 'mach:georg-slitting-sl'; });
check('services Mammoet country is blank', serviceMammoet.country === '' && serviceMammoet.city === '');
check('accessory LAE place is blank', accessoryLae.country === '' && accessoryLae.state === '' && accessoryLae.city === '');
check('sibling product rows do not keep an unsourced place', laeMachine.country === '' && laeMachine.city === '' && tubolyMachine.country === '' && tubolyMachine.city === '' && georgMachine.city === '' && georgMachine.country === 'Germany');

function indexed(slug) {
  return json('data/directory-index.json').companies.find(function (row) { return row.slug === slug; });
}
function company(slug) {
  return json('data/companies.json').companies.find(function (row) { return row.slug === slug; });
}
const indexMammoet = indexed('mammoet');
const companyMammoet = company('mammoet');
check('public Mammoet has no country or city', indexMammoet.country === '' && indexMammoet.headquarters === '' && companyMammoet.headquarters.country === '' && companyMammoet.headquarters.city === '');
const indexDeugro = indexed('deugro') || indexed('deugro-group');
const companyDeugro = company('deugro') || company('deugro-group');
check('public deugro has no headquarters', indexDeugro.country === '' && indexDeugro.headquarters === '' && companyDeugro.headquarters.country === '' && companyDeugro.headquarters.city === '');
const indexLae = indexed('lae-s-r-l');
const companyLae = company('lae-s-r-l');
check('public LAE uses the sourced Lugo address', indexLae.country === 'Italy' && indexLae.headquarters === 'Lugo (RA), Italy' && companyLae.headquarters.country === 'Italy' && companyLae.headquarters.city === 'Lugo (RA)');
const indexKema = indexed('kema-labs-arnhem');
const companyKema = company('kema-labs-cesi-group-arnhem');
check('public KEMA keeps Arnhem and the sourced country', indexKema.headquarters.indexOf('Arnhem') === 0 && companyKema.headquarters.city === 'Arnhem' && companyKema.headquarters.country === 'Netherlands');
check('pre-existing Mammoet and LAE pages remain', fs.existsSync(path.join(root, 'services/mammoet/index.html')) && fs.existsSync(path.join(root, 'accessories/lae-s-r-l/index.html')));

const map = json('data/map-points.json');
const mapText = JSON.stringify(map.items);
check('map has no unsourced Mammoet or LAE place', !/Lugagnano|Utrecht/.test(mapText) && !map.items.some(function (pin) { return pin.n === 'MAMMOET' && pin.c === 'UAE'; }) && !map.items.some(function (pin) { return /deugro/i.test(pin.n || '') && pin.c === 'Germany' && pin.city === 'Frankfurt'; }));
check('blank-country rows are unmapped', ['MAMMOET', 'Mammoet', 'deugro'].every(function (name) {
  return map.unmapped.rows.some(function (row) { return row.n === name && row.reason === 'no-country'; });
}));

const dyn = json('data/accessories.json').suppliers.find(function (row) { return row.slug === 'dynamic-ratings'; });
check('Dynamic Ratings is Sussex, USA', dyn.city === 'Sussex' && dyn.country === 'USA' && dyn.description.indexOf('Melbourne') < 0);
check('Kinectrics India page is still a different profile', fs.existsSync(path.join(root, 'laboratories/kinectrics-india-private-limited/index.html')));
check('HIGHVOLT is not the Indian High Volt listing', !fs.existsSync(path.join(root, 'machinery/high-volt-electricals/index.html')) || read('machinery/highvolt-pruftechnik-dresden/index.html').indexOf('Dresden') >= 0);
check('no second Baron or GlobeCore profile was created', !fs.existsSync(path.join(root, 'services/baron-usa-baron-purification/index.html')) && !fs.existsSync(path.join(root, 'services/globe-core-gmbh/index.html')));
check('Hangzhou Kuanke was not added', !/kuanke/i.test(read('data/accessories.json') + read('data/manufacturers.json')));

const flags = /never_contact|do_not_contact|contact_flag|outreach_flag/;
['data/laboratories.json', 'data/logistics.json', 'data/machinery.json', 'data/services.json', 'data/accessories.json'].forEach(function (rel) {
  check(rel + ' has no outreach flag', !flags.test(read(rel)));
});

if (failed) {
  console.error('DIRECTORY DEEP 2026-12-04 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY DEEP 2026-12-04 OK');
