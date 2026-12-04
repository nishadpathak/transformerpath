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
check('blank city and country stay blank', mammoet.city === '' && mammoet.country === '' && deugro.city === '' && deugro.country === '' && kema.country === '' && georg.city === '' && tuboly.city === '' && tuboly.country === '' && lae.city === '' && lae.country === '' && baron.city === '' && baron.country === '');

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
