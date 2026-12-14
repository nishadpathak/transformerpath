/* TTC-7 directory and template fixes.
 * Run: node tests/ttc7-directory-template-fixes.test.js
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
function read(rel) { return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')); }
function html(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }

const companies = read('data/companies.json').companies;
const by = {};
companies.forEach(function (row) { by[row.slug] = row; });
function role(slug, name) {
  return !!(by[slug] && by[slug].roles.indexOf(name) >= 0);
}

check('Yuhe is one China manufacturer',
  role('chongqing-yuhe-electric-power-equipment-co-ltd', 'Transformer Manufacturer') &&
  by['chongqing-yuhe-electric-power-equipment-co-ltd'].headquarters.country === 'China' &&
  by['chongqing-yuhe-electric-power-equipment-co-ltd'].website === 'https://www.yoheep.com/en/about-us.html');
const yuheStated = read('data/stated-profiles.json')['chongqing-yuhe-electric-power-equipment-co-ltd'];
check('Yuhe stated profile keeps one entity and leaves certifications blank',
  yuheStated && /trading as Yohe/.test(yuheStated.short_description) &&
  /not copied/.test(yuheStated.short_description) && !yuheStated.certifications &&
  yuheStated.max_voltage_kv === '35' && String(yuheStated.founded_year) === '2011' &&
  /Julong Avenue/.test(yuheStated.plants) && /Juye Avenue/.test(yuheStated.plants));
check('Yuhe page does not publish a sister-company certificate',
  !/ISO\s*9001|OHSAS/.test(html('manufacturers/chongqing-yuhe-electric-power-equipment-co-ltd/index.html')));

[
  ['aqua-tech-polymers', 'Material Supplier'],
  ['precise-electricals', 'Component Manufacturer'],
  ['shankar-brazing-works', 'Component Manufacturer'],
  ['gurukrupa-enterprise', 'Material Supplier'],
  ['navkar-transcore-pvt-ltd', 'Material Supplier'],
  ['cmsa', 'Material Supplier'],
  ['rhm-international', 'Component Manufacturer'],
  ['cm-tap-changer', 'Component Manufacturer'],
  ['nantong-baiwei-electric-co-ltd', 'Material Supplier']
].forEach(function (pair) {
  check(pair[0] + ' is a canonical ' + pair[1], role(pair[0], pair[1]) && /^https:\/\//.test(by[pair[0]].website || ''));
});
check('Gurukrupa Enterprise stays in Vadodara',
  by['gurukrupa-enterprise'].headquarters.city === 'Vadodara');
check('CM Tap Changer is also a service provider',
  role('cm-tap-changer', 'Transformer Service Provider'));

[
  ['modern-transformers-pvt-ltd', 'Transformer Manufacturer'],
  ['ganelec', 'Transformer Manufacturer'],
  ['transformer-manufacturers-pty-ltd', 'Transformer Manufacturer'],
  ['transformer-technologies-llc', 'Transformer Service Provider'],
  ['transformer-lifecycle-services-llc', 'Transformer Service Provider'],
  ['transformer-service-inc', 'Transformer Service Provider'],
  ['acore-filtration', 'Machinery Manufacturer'],
  ['henque-1579-pty-ltd', 'Transformer Service Provider'],
  ['sd-crt', 'Transformer Service Provider']
].forEach(function (pair) {
  check(pair[0] + ' is a canonical ' + pair[1], role(pair[0], pair[1]));
});
check('Transformer Manufacturers (Pty) Ltd also carries the service role',
  role('transformer-manufacturers-pty-ltd', 'Transformer Service Provider'));
check('Elsewedy Electric Indonesia stays a separate company',
  role('elsewedy-electric-indonesia', 'Transformer Manufacturer') &&
  by['elsewedy-electric-indonesia'].id !== by['elsewedy-electric-transformers'].id);

check('Emerald Transformer is in companies.json',
  role('emerald-transformer', 'Transformer Manufacturer') &&
  by['emerald-transformer'].headquarters.country === 'USA');

const federal = by['federal-power-transformers-llc'];
const federalDir = read('data/directory-index.json').companies.find(function (row) {
  return row.slug === 'federal-power-transformers-llc';
});
const federalPage = html('manufacturers/federal-power-transformers-llc/index.html');
check('Federal Power country is GCC in companies.json and the directory index',
  federal.headquarters.country === 'GCC' && federalDir.country === 'GCC');
check('Federal Power page shows GCC and does not show UAE',
  /GCC/.test(federalPage) && !/UAE|United Arab Emirates/.test(federalPage.replace(/<script[\s\S]*?<\/script>/g, ' ')));

const xinyaAcc = read('data/accessories.json').suppliers.find(function (row) {
  return /xinya/i.test(row.slug || '');
});
check('Xinya accessory slug matches the canonical company slug',
  xinyaAcc && xinyaAcc.slug === 'jiangsu-xinya-high-voltage-testing-equipment-co-ltd' &&
  by['jiangsu-xinya-high-voltage-testing-equipment-co-ltd']);
check('old Xinya laboratory path redirects to the accessory profile',
  /\/laboratories\/jiang-su-xinya-high-voltage-testing-equipment-co-ltd\/\s+\/accessories\/jiangsu-xinya-high-voltage-testing-equipment-co-ltd\//.test(html('_redirects')));

function meta(rel) {
  return (html(rel).match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
}
[
  'laboratories/kingsine-electric-automation-co-ltd/index.html',
  'laboratories/kaidi-zhengda/index.html',
  'laboratories/samgor-shanghai-jiu-zhi-electric/index.html',
  'accessories/jiangsu-xinya-high-voltage-testing-equipment-co-ltd/index.html'
].forEach(function (rel) {
  const text = meta(rel);
  check(rel + ' meta ends on a sentence', /[.!?]$/.test(text) && !/\sbefore$/.test(text), text);
});

const metaLib = require('../lib/meta-description');
const clipped = metaLib.metaDescription('—', metaLib.profileFallback({
  name: 'Kingsine Electric Automation Co., Ltd.',
  category: 'transformer testing laboratory listing',
  city: '—',
  country: 'China'
}));
check('long fallback is cut at a sentence', /[.!?]$/.test(clipped) && clipped.indexOf('before shortlisting') === -1, clipped);

const fresh = [
  'data/accessories.json', 'data/services.json', 'data/machinery.json', 'data/stated-profiles.json'
].map(function (rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }).join('\n');
check('new public records do not publish contact_flag', fresh.indexOf('contact_flag') === -1);
check('Yuhe record does not publish a phone number or a personal name from the contact page',
  !/\+86|Peter Hu|Nicole Liang/.test(JSON.stringify(yuheStated)));

if (failed) {
  console.error('TTC-7 TESTS FAILED (' + failed + ')');
  process.exit(1);
}
console.log('TTC-7 TESTS OK');
