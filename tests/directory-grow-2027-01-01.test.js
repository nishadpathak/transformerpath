/* Directory push, 1 Jan 2027: 18 new profiles and 1 field upgrade.
 * Run: node tests/directory-grow-2027-01-01.test.js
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
function exists(rel) { return fs.existsSync(path.join(root, rel)); }

const accessories = json('data/accessories.json').suppliers;
const makers = json('data/manufacturer-listings.json').companies;
const epc = json('data/epc-contractors.json').companies;
const services = json('data/services.json').services;
const publish = json('data/directory-publish.json');

function acc(slug) { return accessories.find(function (r) { return r.slug === slug; }); }
function maker(slug) { return makers.find(function (r) { return r.slug === slug; }); }
function epcRow(slug) { return epc.find(function (r) { return r.slug === slug; }); }

const newAccessories = [
  'kalta-tech-india-private-limited',
  'high-voltage-industry',
  'shanghai-jiscore',
  'sida',
  'r-c-parikh-and-company',
  'govik-industries-private-limited',
  'indian-cork-industries'
];
newAccessories.forEach(function (slug) {
  const row = acc(slug);
  check(slug + ' accessory row exists once', accessories.filter(function (r) { return r.slug === slug; }).length === 1);
  check(slug + ' omits contact_flag and notes', row && !('contact_flag' in row) && !('notes' in row));
  check(slug + ' is an approved free listing', (publish.accessories || []).indexOf(slug) >= 0);
  const rel = 'accessories/' + slug + '/index.html';
  check(slug + ' profile exists', exists(rel));
  if (!exists(rel)) return;
  const html = read(rel);
  check(slug + ' profile is indexable and canonical', /content="index,follow"/.test(html) && html.includes('https://transformerpath.com/accessories/' + slug + '/'));
  check(slug + ' profile omits internal flags', !/contact_flag|do_not_contact|never_contact|elints/i.test(html));
});

const prabha = acc('prabha-bidyut-opc-pvt-ltd');
check('Prabha Bidyut keeps identity fields', prabha && prabha.name === 'Prabha Bidyut (OPC) Pvt. Ltd.' && prabha.country === 'India' && prabha.city === 'Delhi' && prabha.website === 'https://prabhabidyut.com');
check('Prabha Bidyut description and product types were upgraded', prabha && /in-house facility/.test(prabha.description) && /flexible links and connectors/.test(prabha.product_types || '') && !/supplying and trading transformer insulation materials and fittings/.test(prabha.description));
check('Prabha profile shows the upgraded description', /in-house facility/.test(read('accessories/prabha-bidyut-opc-pvt-ltd/index.html')));

check('Kalta and Shanghai Jiscore publish at the approved slug', acc('kalta-tech-india-private-limited').publish_at_slug === true && acc('shanghai-jiscore').publish_at_slug === true);

['dongguan-jinbao-electromechanical-co-ltd', 'klr-transformers', 'muskaan-power-infrastructure-ltd', 'cse-power'].forEach(function (slug) {
  const row = maker(slug);
  check(slug + ' manufacturer listing exists once', makers.filter(function (r) { return r.slug === slug; }).length === 1);
  check(slug + ' omits contact_flag and notes', row && !('contact_flag' in row) && !('notes' in row) && row.directory_publish === true);
  const rel = 'manufacturers/' + slug + '/index.html';
  check(slug + ' manufacturer profile exists', exists(rel));
  if (!exists(rel)) return;
  const html = read(rel);
  check(slug + ' manufacturer profile is indexable', /content="index,follow"/.test(html) && html.includes('https://transformerpath.com/manufacturers/' + slug + '/'));
});

['air-conditioning-electrical-engg-est-aceco', 'geco-mechanical-electrical', 'butec', 'energy-china-ceec', 'powerchina', 'site-technology'].forEach(function (slug) {
  const row = epcRow(slug);
  check(slug + ' EPC row exists once', epc.filter(function (r) { return r.slug === slug; }).length === 1);
  check(slug + ' omits contact_flag and notes', row && !('contact_flag' in row) && !('notes' in row) && row.directory_publish === true);
  const rel = 'epc/' + slug + '/index.html';
  check(slug + ' EPC profile exists', exists(rel));
  if (!exists(rel)) return;
  const html = read(rel);
  check(slug + ' EPC profile is indexable', /content="index,follow"/.test(html) && html.includes('https://transformerpath.com/epc/' + slug + '/'));
  check(slug + ' EPC profile omits Dubai and UAE', !/\bDubai\b|\bUAE\b|United Arab Emirates/.test(html));
});

const site = epcRow('site-technology');
check('Site Technology HQ country and city stay blank', site && site.country === '' && site.city === '');
check('Site Technology profile does not invent a headquarters', /Location: —/.test(read('epc/site-technology/index.html')));

const hviService = services.find(function (r) { return r.id === 'srv:high-voltage-industry'; });
check('High Voltage Industry is in services under the same slug', !!hviService && hviService.city === 'Dammam' && hviService.country === 'Saudi Arabia' && hviService.profile_page === true);
check('High Voltage Industry service profile exists', exists('services/high-voltage-industry/index.html') && /content="index,follow"/.test(read('services/high-voltage-industry/index.html')));
check('High Voltage Industry accessory profile exists', exists('accessories/high-voltage-industry/index.html'));

check('Sydney Contracting Engineers was left unchanged', epc.filter(function (r) { return r.slug === 'sydney-contracting-engineers'; }).length === 1);

const sitemap = read('sitemap-core.xml') + read('sitemap-accessories.xml') + read('sitemap-manufacturers.xml');
[
  'https://transformerpath.com/accessories/kalta-tech-india-private-limited/',
  'https://transformerpath.com/accessories/prabha-bidyut-opc-pvt-ltd/',
  'https://transformerpath.com/manufacturers/dongguan-jinbao-electromechanical-co-ltd/',
  'https://transformerpath.com/epc/air-conditioning-electrical-engg-est-aceco/',
  'https://transformerpath.com/accessories/high-voltage-industry/',
  'https://transformerpath.com/services/high-voltage-industry/',
  'https://transformerpath.com/accessories/shanghai-jiscore/',
  'https://transformerpath.com/accessories/sida/',
  'https://transformerpath.com/epc/geco-mechanical-electrical/',
  'https://transformerpath.com/epc/butec/',
  'https://transformerpath.com/epc/energy-china-ceec/',
  'https://transformerpath.com/epc/powerchina/',
  'https://transformerpath.com/epc/site-technology/',
  'https://transformerpath.com/manufacturers/klr-transformers/',
  'https://transformerpath.com/manufacturers/muskaan-power-infrastructure-ltd/',
  'https://transformerpath.com/manufacturers/cse-power/',
  'https://transformerpath.com/accessories/r-c-parikh-and-company/',
  'https://transformerpath.com/accessories/govik-industries-private-limited/',
  'https://transformerpath.com/accessories/indian-cork-industries/'
].forEach(function (url) {
  check('sitemap includes ' + url, sitemap.includes('<loc>' + url + '</loc>'));
});

check('public JSON omits the internal batch label', !/elints-contacted/i.test(read('data/accessories.json') + read('data/epc-contractors.json') + read('data/manufacturer-listings.json') + read('data/services.json')));

if (failed) {
  console.error('DIRECTORY GROW 2027-01-01 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY GROW 2027-01-01 OK');
