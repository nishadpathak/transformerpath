#!/usr/bin/env node
/* 28 Nov 2026 handoff: stated fields, section moves, and upcoming stands. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label + (pass || !detail ? '' : ' :: ' + detail));
  if (!pass) failed++;
}
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }

const intel = JSON.parse(read('data/manufacturer-intel.json'));
const acutran = intel.companies.find(function (row) { return row.slug === 'acutran-transformers'; });
const stated = JSON.parse(read('data/stated-profiles.json'));
check('Acutran keeps the supplied range and voltage', stated['acutran-transformers'] && stated['acutran-transformers'].kva_range === '10 VA - 3 MVA' && stated['acutran-transformers'].max_voltage_kv === '34.5');
check('company pages read the stated-profile file', read('build-company-pages.js').indexOf('data/stated-profiles.json') >= 0);
const intelBuilder = read('build-manufacturer-intel.js');
const attachAt = intelBuilder.indexOf('rec.stated_profile = STATED_PROFILES');
check('stated text does not clear sourced completeness gaps', attachAt >= 0 && intelBuilder.slice(attachAt, attachAt + 250).indexOf('missing_fields') < 0);
const acutranPage = read('manufacturers/acutran-transformers/index.html');
check('Acutran page shows the stated block', acutranPage.indexOf('Stated on the company site') >= 0 && acutranPage.indexOf('34.5 kV') >= 0 && acutranPage.indexOf('tp-prov-tick') < 0);

const makers = JSON.parse(read('data/manufacturers.json'));
function maker(name) {
  let found = null;
  makers.forEach(function (group) {
    (group.makers || []).forEach(function (row) {
      if (row[0] === name) found = { country: group.country, types: String(row[3] || '') };
    });
  });
  return found;
}
check('WishPower is filed under China', maker('WishPower') && maker('WishPower').country === 'China');
check('Pearl Electric is filed under China', maker('Pearl Electric Co., Ltd.') && maker('Pearl Electric Co., Ltd.').country === 'China');
check('PFIFFNER is filed under Switzerland', maker('PFIFFNER Group') && maker('PFIFFNER Group').country === 'Switzerland');
['Metelx Technologies', 'RITZ Instrument Transformers', 'I Current Transformer', 'ELEQ', 'PFIFFNER Group'].forEach(function (name) {
  const row = maker(name);
  check(name + ' is tagged as an instrument transformer', row && row.types.split(',').indexOf('IT') >= 0, row && row.types);
});

const accessories = JSON.parse(read('data/accessories.json')).suppliers;
check('DILO is no longer an accessory', !accessories.some(function (row) { return /dilo/i.test(row.name); }));
check('MARS-ENERGO is no longer an accessory', !accessories.some(function (row) { return /mars-energo/i.test(row.name); }));
const toml = read('netlify.toml');
check('DILO redirects to the accessories index', /from = "\/accessories\/dilo-armaturen-und-anlagen-gmbh\/"[\s\S]{0,80}to = "\/accessories.html"[\s\S]{0,40}status = 301/.test(toml));
check('Prime redirects to the EPC profile', toml.indexOf('from = "/accessories/prime-electrical-contracting-co-llc/"') >= 0 && toml.indexOf('to = "/epc/prime-electrical-contracting-co-llc/"') >= 0);

check('DieleXLab profile is an unclaimed lab', read('laboratories/dielexlab/index.html').indexOf('index,follow') >= 0 && read('laboratories/dielexlab/index.html').indexOf('Unclaimed') >= 0);
const kubler = read('logistics/spedition-kubler-gmbh/index.html');
check('Kübler logistics profile uses the supplied description', kubler.indexOf('German heavy-haul forwarder') >= 0 && kubler.indexOf('tp-prov-tick') < 0);
check('the new events list exhibitors', read('events/em-power-europe-2027/index.html').indexOf('Exhibiting at EM-Power Europe 2027') >= 0 && read('events/ieee-pes-td-2028/index.html').indexOf('Exhibiting at IEEE PES T&amp;D 2028') >= 0);

const badges = JSON.parse(read('data/event-badges.json'));
const skipped = ['cwieme-shanghai-2026', 'energetab-2026', 'enlit-europe-2026'];
const fresh = badges.companies.filter(function (row) {
  return (row.history || []).some(function (entry) { return entry.event === 'ieee-pes-td-2028' && entry.stand; });
});
check('IEEE PES T&D 2028 stands are on profiles', fresh.length > 100, String(fresh.length));
check('skipped 2026 shows were not added by this batch', fresh.every(function (row) {
  return !(row.history || []).some(function (entry) { return skipped.indexOf(entry.event) >= 0 && entry.year === 2028; });
}));

const blocked = /transformer-magazine\.com|merit-media\.com|\bElin\b/;
check('the Acutran stated block does not cite a blocked source', !blocked.test(acutranPage.slice(acutranPage.indexOf('Stated on the company site'), acutranPage.indexOf('Stated on the company site') + 800)));

if (failed) {
  console.error('HANDOFF FAILED (' + failed + ')');
  process.exit(1);
}
console.log('HANDOFF OK');
