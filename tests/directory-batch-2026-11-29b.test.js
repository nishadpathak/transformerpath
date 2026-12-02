#!/usr/bin/env node
/* Batch 2: stated fields, legal names, country labels, and the four merges. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

const stated = JSON.parse(fs.readFileSync(path.join(root, 'data/stated-profiles.json'), 'utf8'));
check('Guangxi founded year is 2012', stated['guangxi-mingdian-electric-co-ltd'].founded_year === '2012');
check('Trafotaipu founded year is 1967', stated.trafotaipu.founded_year === '1967');
check('Hengli records 230 kV and 2003', stated['zhejiang-jiangshan-hengli-electric-co-ltd'].max_voltage_kv === '230' && stated['zhejiang-jiangshan-hengli-electric-co-ltd'].founded_year === '2003');
check('Uptegraff range is 15 MVA', stated['r-e-uptegraff-mfg'].kva_range === 'up to 15 MVA');

const slugs = JSON.parse(fs.readFileSync(path.join(root, 'data/company-slugs.json'), 'utf8'));
function slug(id) { return slugs.find(function (row) { return row.slug === id; }); }
check('Toshiba legal name keeps its slug', slug('toshiba-energy-systems').name === 'Toshiba Corporation');
const tiers = JSON.parse(fs.readFileSync(path.join(root, 'data/manufacturer-tiers.json'), 'utf8'));
check('Toshiba dossier uses the legal name', tiers.some(function (row) { return row.name === 'Toshiba Corporation' && row.site === 'https://www.global.toshiba/ww/company/energy.html'; }) && !tiers.some(function (row) { return row.name === 'Toshiba Energy Systems'; }));
check('PVJ country is India', slug('pvj-power-solutions-pvt-ltd').country === 'India');
check('merged slugs leave the census map', !slug('getra-power') && !slug('tesar-rands-group') && slug('tesar-gulf'));

const redirects = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
check('getra-power 301s in _redirects', redirects.indexOf('/manufacturers/getra-power/  /manufacturers/getra/  301') >= 0);
check('getra-power 301s in netlify.toml', toml.indexOf('from = "/manufacturers/getra-power/"') >= 0 && toml.indexOf('to = "/manufacturers/getra/"') >= 0);
const stub = fs.readFileSync(path.join(root, 'manufacturers/getra-power/index.html'), 'utf8');
check('getra-power page is a redirect stub', stub.indexOf('url=/manufacturers/getra/') >= 0 && stub.indexOf('<h1>') < 0);

const accessories = JSON.parse(fs.readFileSync(path.join(root, 'data/accessories.json'), 'utf8'));
let ppc = null;
let rus = null;
(function walk(node) {
  if (Array.isArray(node)) node.forEach(walk);
  else if (node && typeof node === 'object') {
    if (node.slug === 'ppc-insulators') ppc = node;
    if (node.name === 'Siemens Industry, Inc.' && String(node.website || '').indexOf('russelectric') >= 0) rus = node;
    Object.keys(node).forEach(function (key) { walk(node[key]); });
  }
})(accessories);
check('PPC legal name stays listed', ppc && ppc.name === 'PPC Austria Holding GmbH');
check('Russelectric website is the Siemens product page', rus && rus.website === 'https://www.siemens.com/en-us/products/russelectric/');

if (failed) {
  console.error('DIRECTORY BATCH FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY BATCH OK');
