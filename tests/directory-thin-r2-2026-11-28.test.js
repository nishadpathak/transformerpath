#!/usr/bin/env node
/* Round 2 thin profiles publish a field only when the handoff marks it high. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label + (pass || !detail ? '' : ' :: ' + detail));
  if (!pass) failed++;
}

const stated = JSON.parse(fs.readFileSync(path.join(root, 'data/stated-profiles.json'), 'utf8'));

const wescor = stated['wescor-transformer'];
check('Wescor publishes the high-confidence standard only', wescor && wescor.standards === 'ANSI C57' && !wescor.kva_range && !wescor.founded_year);
const ganz = stated['ganz-transformers-and-electric-rotating-machines'];
check('Ganz omits the medium voltage and the 1844 founding year', ganz && ganz.kva_range === '40 MVA - 600 MVA' && !ganz.max_voltage_kv && !ganz.founded_year && !/1844/.test(JSON.stringify(ganz)));
check('Sihui does not publish its medium ratings', !stated['sihui-instrument-transformer-works']);

const census = JSON.parse(fs.readFileSync(path.join(root, 'data/manufacturers.json'), 'utf8'));
let sihui = '';
let savio = '';
let refor = false;
census.forEach(function (group) {
  (group.makers || []).forEach(function (maker) {
    if (maker[0] === 'Sihui Instrument Transformer Works') sihui = maker[3];
    if (maker[0] === 'Savio Transformers') savio = maker[3];
    if (maker[0] === 'Refortrafo') refor = true;
  });
});
check('Sihui and Savio are tagged as instrument transformers', sihui === 'IT' && savio.split(',').indexOf('IT') !== -1, sihui + '/' + savio);
check('Refortrafo is no longer in the manufacturer census', refor === false);

const labs = JSON.parse(fs.readFileSync(path.join(root, 'data/laboratories.json'), 'utf8')).laboratories;
const nemko = labs.find(function (row) { return row.id === 'lab:nemko'; });
check('Nemko keeps the high-confidence city and not the medium founding year', nemko && nemko.city === 'Lysaker' && !nemko.founded_year);

const power = fs.readFileSync(path.join(root, 'manufacturers/powerstar-electricals-limited/index.html'), 'utf8');
check('Powerstar publishes the high rating and founding year', power.indexOf('5 MVA - 100 MVA') !== -1 && power.indexOf('Founded 2010') !== -1);
check('Powerstar does not publish the medium voltage or export claim', power.indexOf('220') === -1 && power.indexOf('27+') === -1);

const core = fs.readFileSync(path.join(root, 'services/core-energy-electromechanical-works/index.html'), 'utf8');
check('Core Energy is repair and service without medium ratings or UAE', core.indexOf('repair') !== -1 && core.indexOf('250 MVA') === -1 && core.indexOf('400 kV') === -1 && !/\b(Dubai|UAE|United Arab Emirates)\b/.test(core));
const reforPage = fs.readFileSync(path.join(root, 'services/refortrafo/index.html'), 'utf8');
check('Refortrafo is described as repair, not manufacture', /repair and reform service/.test(reforPage) && reforPage.indexOf('Manufacturer of') === -1);

const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
check('old accessory and manufacturer URLs redirect', toml.indexOf('from = "/accessories/powerstar-electricals-limited/"') !== -1 && toml.indexOf('from = "/manufacturers/refortrafo/"') !== -1 && toml.indexOf('to = "/services/core-energy-electromechanical-works/"') !== -1);
const parents = JSON.parse(fs.readFileSync(path.join(root, 'data/company-parents.json'), 'utf8'));
check('SGB-SMIT Czech cross-links to the group profile', parents.links.some(function (link) {
  return link.child_slug === 'sgb-smit-czech' && link.parent_slug === 'sgb-smit-group' && link.source_url === 'https://www.sgbczechtrafo.cz';
}));
check('the evidence file is not in the repo', !fs.existsSync(path.join(root, 'enrich-thin-2026-11-28-r2-evidence.csv')));

if (failed) {
  console.error('THIN R2 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('THIN R2 OK');
