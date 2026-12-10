/* Missing-companies Batch 1 (10 Dec 2026): manufacturers, components/materials,
 * labs, services, logistics and machinery added from verified official websites,
 * plus service re-tags. Siemens Nuremberg stays a plant row grouped under
 * Siemens Energy (existing 301), not a separate company.
 * Run: node tests/companies-batch1-2026-12-10.test.js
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

const companies = read('data/companies.json').companies;
const bySlug = {};
companies.forEach(function (c) { bySlug[c.slug] = c; });
const census = read('data/manufacturers.json');
const makers = [];
census.forEach(function (g) { g.makers.forEach(function (m) { makers.push({ country: g.country, name: m[0], city: m[1], website: m[2], types: m[3] }); }); });
const accessories = read('data/accessories.json');
const labs = read('data/laboratories.json');
const services = read('data/services.json').services;
const logistics = read('data/logistics.json').companies;
const machinery = read('data/machinery.json');
const parents = read('data/company-parents.json');
const stated = read('data/stated-profiles.json');

function hasRole(slug, role) { return !!(bySlug[slug] && bySlug[slug].roles.indexOf(role) >= 0); }

/* Manufacturers: 12 new canonical companies + Nuremberg plant row. */
[
  'elsewedy-electric-indonesia', 'hyosung-hico-ltd', 'siemens-energy-charlotte',
  'siemens-energy-guangzhou', 'siemens-energy-jinan', 'siemens-energy-guanajuato',
  'prolec-ge-goldsboro', 'elsewedy-electric-pakistan', 'ge-vernova-monchengladbach',
  'hitachi-energy-bad-honnef', 'nile-transformers', 'armcoil-afrika'
].forEach(function (slug) {
  check(slug + ' is a canonical manufacturer with a website',
    hasRole(slug, 'Transformer Manufacturer') && /^https:\/\//.test(bySlug[slug].website || ''));
  check(slug + ' stated profile keeps unknowns explicit',
    !!(stated[slug] && /unknown|not claimed/i.test(stated[slug].short_description || '')));
});
check('Siemens Charlotte operating status is unknown, not claimed operating',
  /operating status at December 2026 is unknown/.test(stated['siemens-energy-charlotte'].short_description));
check('Nuremberg is a census plant row, not a separate canonical company',
  makers.some(function (m) { return m.name === 'Siemens Energy (Nuremberg)' && m.country === 'Germany'; }) &&
  !bySlug['siemens-energy-nuremberg']);
check('Nuremberg facility is grouped under Siemens Energy',
  read('data/facilities.json').facilities.some(function (f) { return f.id === 'fac:siemens-energy:nuremberg'; }));

/* Components / materials. */
[
  ['ngk-corporation-formerly-ngk-insulators', 'Component Manufacturer'],
  ['maclean-power-systems', 'Component Manufacturer'],
  ['aditya-birla-insulators', 'Component Manufacturer'],
  ['dalian-insulator-group-co-ltd', 'Component Manufacturer'],
  ['cedaspe-reinhausen-group', 'Component Manufacturer'],
  ['alfa-laval', 'Component Manufacturer'],
  ['morgan-schaffer', 'Component Manufacturer'],
  ['arcelormittal-electrical-steels', 'Material Supplier'],
  ['voestalpine', 'Material Supplier'],
  ['proterial-ltd', 'Material Supplier'],
  ['metglas-inc', 'Material Supplier'],
  ['elektrisola', 'Component Manufacturer'],
  ['prysmian-s-p-a', 'Material Supplier'],
  ['southwire-company-llc', 'Material Supplier'],
  ['exxonmobil-univolt-transformer-oil', 'Material Supplier'],
  ['calumet-inc', 'Material Supplier'],
  ['teijin-limited', 'Component Manufacturer'],
  ['transformer-protector-corp', 'Component Manufacturer']
].forEach(function (pair) {
  check(pair[0] + ' is a canonical ' + pair[1] + ' with a website',
    hasRole(pair[0], pair[1]) && /^https:\/\//.test(bySlug[pair[0]].website || ''));
});
function acc(slug) { return accessories.suppliers.find(function (s) { return s.slug === slug; }); }
check('electrical steel is non-grain-oriented, not labelled CRGO',
  acc('arcelormittal-electrical-steels').categories.indexOf('Electrical steel (non-grain-oriented)') >= 0 &&
  acc('voestalpine').categories.indexOf('CRGO (core steel)') === -1 &&
  /not claimed/.test(acc('arcelormittal-electrical-steels').description));
check('amorphous ribbon is not labelled CRGO',
  acc('metglas-inc').categories.indexOf('Amorphous core steel') >= 0 &&
  acc('proterial-ltd').categories.indexOf('CRGO (core steel)') === -1);
check('CEDASPE separate listing is consistent in note and Reinhausen description',
  /CEDASPE is listed separately/.test(accessories.note) &&
  /CEDASPE has its own linked listing/.test(acc('maschinenfabrik-reinhausen-mr-reinhausen-group').description));
check('Prysmian/Southwire do not claim a CTC range',
  /CTC range is unknown/.test(acc('prysmian-s-p-a').description) &&
  /CTC range is unknown/.test(acc('southwire-company-llc').description));

/* Labs. */
['sintef-energy-lab', 'rise-research-institutes-of-sweden', 'kema-labs-cesi-group-prague'].forEach(function (slug) {
  check(slug + ' is a canonical testing laboratory', hasRole(slug, 'Testing Laboratory'));
});
check('lab totals match records', labs.total_laboratories === labs.laboratories.length);
check('RISE city and transformer range stay unknown',
  labs.laboratories.find(function (l) { return l.id === 'lab:rise-research-institutes-of-sweden'; }).city === 'unknown');
check('SINTEF 420 kV is system voltage, not a claimed test maximum',
  labs.laboratories.find(function (l) { return l.id === 'lab:sintef-energy-lab'; }).max_voltage_kv === null);

/* Services, logistics, machinery. */
[
  'magnetech-industrial-services-inc', 'c-and-v-technologies',
  'zest-weg-group-africa-pty-ltd', 'interpole-arabia-company-llc'
].forEach(function (slug) {
  check(slug + ' is a canonical service provider', hasRole(slug, 'Transformer Service Provider'));
});
check('Interpole Arabia was already in services.json and is not duplicated',
  services.filter(function (s) { return s.id === 'srv:interpole-arabia'; }).length === 1);
[
  'edwards-moving-and-rigging', 'omega-morgan', 'al-faris-group', 'hareket', 'denzai',
  'vanguard-heavy-lift', 'bbc-chartering', 'biglift-shipping', 'allcargo-logistics'
].forEach(function (slug) {
  check(slug + ' is canonical logistics with a website',
    hasRole(slug, 'Logistics & Heavy Transport') && /^https:\/\//.test(bySlug[slug].website || ''));
});
check('logistics count grew by the 9 Batch 1 operators', logistics.length === 49, String(logistics.length));
['marsilli-s-p-a', 'tii-scheuerle', 'c-c-jensen-a-s'].forEach(function (slug) {
  check(slug + ' is a canonical machinery manufacturer', hasRole(slug, 'Machinery Manufacturer'));
});
check('machinery totals match records', machinery.total_machinery_records === machinery.machinery.length);

/* Re-tags: service role merges onto the existing canonical company. */
[
  'omicron-electronics-gmbh', 'qualitrol-company', 'megger-group-limited',
  'dynamic-ratings', 'camlin-energy-camlin-group'
].forEach(function (slug) {
  check(slug + ' gained the service role without a duplicate company',
    hasRole(slug, 'Transformer Service Provider') &&
    companies.filter(function (c) { return c.slug === slug; }).length === 1);
});
/* Manufacturers with verified repair/service also carry the service role. */
['nile-transformers', 'armcoil-afrika', 'elsewedy-electric-indonesia'].forEach(function (slug) {
  check(slug + ' is manufacturer + service provider',
    hasRole(slug, 'Transformer Manufacturer') && hasRole(slug, 'Transformer Service Provider'));
});

/* Parent links for subsidiaries/plants; Hitachi Bad Honnef via the group prefix. */
[
  ['elsewedy-electric-indonesia', 'elsewedy-electric-transformers'],
  ['elsewedy-electric-pakistan', 'elsewedy-electric-transformers'],
  ['hyosung-hico-ltd', 'hyosung-heavy-industries'],
  ['siemens-energy-charlotte', 'siemens-energy'],
  ['siemens-energy-guangzhou', 'siemens-energy'],
  ['siemens-energy-jinan', 'siemens-energy'],
  ['siemens-energy-guanajuato', 'siemens-energy'],
  ['prolec-ge-goldsboro', 'prolec-ge'],
  ['ge-vernova-monchengladbach', 'ge-vernova'],
  ['cedaspe-reinhausen-group', 'maschinenfabrik-reinhausen-mr-reinhausen-group'],
  ['morgan-schaffer', 'doble-engineering-company-esco-technologies'],
  ['metglas-inc', 'proterial-ltd'],
  ['zest-weg-group-africa-pty-ltd', 'weg']
].forEach(function (pair) {
  check(pair[0] + ' parent-links to ' + pair[1],
    parents.links.some(function (l) {
      return l.child_slug === pair[0] && l.parent_slug === pair[1] && /^https:\/\//.test(l.source_url || '');
    }));
});
check('Hitachi Bad Honnef is covered by the hitachi-energy- group parent rule',
  parents.groups.some(function (g) { return g.slug_prefix === 'hitachi-energy-' && g.parent_slug === 'hitachi-energy'; }));

/* No duplicates in the canonical set. */
const seen = {};
let dup = '';
companies.forEach(function (c) { if (seen[c.slug]) dup = c.slug; seen[c.slug] = 1; });
check('canonical company slugs are unique', !dup, dup);
check('canonical count is 2,001 after Batch 1 regeneration', companies.length === 2001, String(companies.length));

if (failed) {
  console.error('COMPANIES BATCH1 2026-12-10 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('COMPANIES BATCH1 2026-12-10 OK');
