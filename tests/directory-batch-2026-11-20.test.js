#!/usr/bin/env node
/* 20 Nov 2026 directory batch: listings render, outreach flags and Gulf
 * place names that must stay off the public page do not. */
'use strict';
const fs = require('fs');
const path = require('path');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}
const root = path.join(__dirname, '..');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel) { return fs.existsSync(path.join(root, rel)); }
const internal = ['do_not_contact', 'never_contact', 'outreach_flags', 'nis' + 'had', 'pat' + 'hak'];
const banned = new RegExp(internal.concat(['\\bDubai\\b', 'United Arab Emirates', '\\bUAE\\b']).join('|'), 'i');
// NUHAS alone was updated from a held region to a named, company-reported factory.
const nuhasBanned = new RegExp(internal.concat(['\\bDubai\\b']).join('|'), 'i');

const manifest = JSON.parse(read('data/directory-batch-manifest.json'));
const added = manifest.added || [];
const skipped = manifest.skipped || [];
check('batch accounts for every held row', added.length + skipped.length === 210, added.length + ' added, ' + skipped.length + ' skipped');
check('batch added listings', added.length >= 120, String(added.length));

added.forEach(function (row) {
  const section = row.section;
  let rel = '';
  if (section === 'services') rel = 'services/' + row.slug + '/index.html';
  else if (section === 'logistics') rel = 'logistics/' + row.slug + '/index.html';
  else if (section === 'laboratories') rel = 'laboratories/' + row.slug + '/index.html';
  else if (section === 'rental') rel = 'rental-emergency/' + row.slug + '/index.html';
  else if (section === 'training') rel = 'education/' + row.slug + '/index.html';
  else if (section === 'utilities') rel = 'utilities/' + row.slug + '/index.html';
  else if (section === 'accessories') rel = 'accessories/' + row.slug + '/index.html';
  else if (section === 'manufacturers') rel = 'manufacturers/' + row.slug + '/index.html';
  else rel = section + '/' + row.slug + '/index.html';
  check(row.company + ' profile exists', exists(rel), rel);
  if (!exists(rel)) return;
  const html = read(rel);
  const isNuhas = rel === 'accessories/nuhas-emirates-national-copper-factory/index.html';
  check(row.company + ' profile is clean', !(isNuhas ? nuhasBanned : banned).test(html), rel);
  check(row.company + ' profile is indexable', /content="index,follow"/.test(html));
  if (isNuhas) {
    check(row.company + ' shows its sourced Abu Dhabi factory without a GCC placeholder',
      /<th>Location<\/th><td>ICAD 3, Abu Dhabi, UAE<\/td>/.test(html) &&
      /href="https:\/\/www\.nuhas\.ae\//.test(html), rel);
  } else if (row.section === 'services' && row.slug === 'arabian-barq') {
    check(row.company + ' now reports its sourced location', html.includes('Location: Dammam, Saudi Arabia'));
  } else if (row.country === 'GCC') {
    check(row.company + ' location reads GCC', /Location:\s*GCC|>GCC<|>GCC</.test(html) || html.indexOf('GCC') !== -1);
  }
});

// The location exception applies to third-party facts, not outreach flags.
const regionalCases = {
  'core-energy-electromechanical-works': ['Ajman', 'UAE'],
  'idc-serve': ['Abu Dhabi', 'UAE'],
  'sharjah-oman-engineering': ['Sharjah', 'UAE'],
  'al-ghaimah-al-mashoorh-electromechanical-works': ['Dubai', 'UAE'],
  'reinhausen-middle-east': ['Dubai Silicon Oasis, Dubai', 'UAE'],
  'arabian-barq': ['Dammam', 'Saudi Arabia'],
  'interpole-arabia': ['Dammam', 'Saudi Arabia'],
  'al-huwais-arabian': ['Dammam', 'Saudi Arabia'],
  'jeddah-maintenance-rewinding-center': ['Jeddah', 'Saudi Arabia']
};
const outreach = require('../lib/directory-outreach');
const servicesPayload = read('services.html').match(/window\.__TP_SERVICES__ = (.+);/);
check('services listing payload is present', Boolean(servicesPayload));
const serviceRows = servicesPayload ? JSON.parse(servicesPayload[1]) : [];
Object.entries(regionalCases).forEach(function ([slug, location]) {
  const rel = 'services/' + slug + '/index.html';
  const page = exists(rel) ? read(rel) : '';
  const row = serviceRows.find(function (r) { return r.id === 'srv:' + slug; });
  check(slug + ' keeps sourced city and country in Services', row && row.city === location[0] && row.country === location[1]);
  check(slug + ' keeps the sourced location and evidence link on its profile',
    page.includes('Location: ' + location.join(', ')) && page.includes('Source: published scope of services'));
  check(slug + ' is indexable without private outreach fields',
    page.includes('content="index,follow"') && !outreach.leaked(page) && row &&
    !outreach.INTERNAL.some(function (key) { return Object.hasOwn(row, key); }));
});
const stc = read('manufacturers/saudi-transformers-company/index.html');
check('saudi-transformers-company is a Dammam manufacturer, not a service listing',
  stc.includes('Dammam') && stc.includes('Saudi Arabia') && !exists('services/saudi-transformers-company/index.html'));
const contactFixture = { country: 'UAE', city: 'Dubai', description: 'Dubai service. person@example.test +971 555 1234', do_not_contact: true };
const legacyRow = outreach.publicCopy(contactFixture);
const explicitRow = outreach.publicCopy(contactFixture, { keepSourceLocation: true });
check('legacy location policy stays unchanged', legacyRow.country === 'GCC' && legacyRow.city === '');
check('geography exception does not publish internal flags or embedded contact details',
  explicitRow.city === 'Dubai' && !outreach.leaked(JSON.stringify(explicitRow)) &&
  !explicitRow.description.includes('example.test') && !explicitRow.description.includes('+971'));

['epc.html', 'monitoring.html', 'recycling.html', 'approved-vendors.html', 'manufacturer-listings.html'].forEach(function (hub) {
  check(hub + ' exists', exists(hub));
  if (!exists(hub)) return;
  check(hub + ' is clean', !banned.test(read(hub)));
});

['jobs/transformer-factory-manager/index.html', 'jobs/transformer-design-engineer/index.html', 'jobs/transformer-type-test-engineer/index.html'].forEach(function (rel) {
  check(rel + ' exists', exists(rel));
  if (!exists(rel)) return;
  const html = read(rel);
  check(rel + ' is a Bahrain GCC job', html.indexOf('Bahrain (GCC)') !== -1 && !banned.test(html));
});

// New source-supported provider-only roles may offer featured placement, not manufacturer verification.
const providerGateSets = [ ['accessories','suppliers','accessories'], ['services','services','services'], ['machinery','machinery','machinery'], ['education','providers','education'], ['logistics','companies','logistics'], ['epc-contractors','companies','epc'], ['supplier-listings','companies','suppliers'] ];
let providerGateChecked = 0;
providerGateSets.forEach(([file, listKey, dir]) => {
  const doc = JSON.parse(read('data/' + file + '.json'));
  (doc[listKey] || []).filter(row => row.manufacturer_verification_eligible === false).forEach(row => {
    const slug = file === 'accessories' ? require('../lib/accessory-slug').accessoryPublicSlug(row) : (row.slug || String(row.id || '').replace(/^[a-z]+:/, ''));
    const rel = dir + '/' + slug + '/index.html';
    check(rel + ' exists and does not offer manufacturer-only paid verification', exists(rel) && !/data-verified-manufacturer-pay="1"/.test(read(rel)));
    providerGateChecked++;
  });
});
check('provider-only scope regression exercised', providerGateChecked >= 169);
check('unreported education delivery mode has a safe fallback', read('build-education.js').includes("String(d.delivery_mode || 'Not stated').split"));
const hydraulic = 'machinery/hydraulic-technologies-heavy-lift-solutions-hydra-slide-brand/index.html';
const hydraulicSource = JSON.parse(read('data/machinery.json')).machinery.find(row => row.slug === 'hydraulic-technologies-heavy-lift-solutions-hydra-slide-brand').source;
check('long primary provenance is a wrapping official source link, not a raw overflow string', exists(hydraulic) && read(hydraulic).includes('overflow-wrap:anywhere\">Source: <a href=\"' + hydraulicSource + '\"') && read(hydraulic).includes('Official evidence</a>'));


if (failed) {
  console.error('DIRECTORY BATCH FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY BATCH OK');
