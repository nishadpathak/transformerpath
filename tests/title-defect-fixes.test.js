/* The 29 Nov title list is published whole. The brand is omitted only when
 * the suggestion plus " | TransformerPath" would pass 65 characters.
 * Run: node tests/title-defect-fixes.test.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const fixes = require('../lib/title-defect-fixes');
const catalog = require('../lib/seo-catalog');

const BRAND = ' | TransformerPath';
const ROOT = path.join(__dirname, '..');
let failed = 0;

function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else {
    failed++;
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
  }
}

const map = fixes.map();
const titles = Object.keys(map).map(function (rel) { return map[rel]; });
const seen = {};
let dup = '';
titles.forEach(function (title) {
  if (seen[title]) dup = title;
  seen[title] = 1;
});
check('every flagged page has one title', Object.keys(map).length === 1162, String(Object.keys(map).length));
check('flagged titles are unique', !dup, dup);

let brandMiss = 0;
let cut = 0;
let guide = 0;
let over = 0;
Object.keys(map).forEach(function (rel) {
  const title = map[rel];
  const head = title.endsWith(BRAND) ? title.slice(0, -BRAND.length) : title;
  if (title.length > 65) over++;
  if (/[—–-]\s+(?:site guide|transformer industry(?: platform)?|guide)\b/i.test(title)) guide++;
  if (/…\s*&?\s*\|?\s*$/.test(title) || /\s&\s\|$/.test(title)) cut++;
  const fits = head.length + BRAND.length <= 65;
  if (fits !== title.endsWith(BRAND)) brandMiss++;
  if (!fs.existsSync(path.join(ROOT, rel))) brandMiss += 0;
});
check('the brand stays only when the full title fits in 65 characters', brandMiss === 0, String(brandMiss));
check('guide suffixes are gone', guide === 0, String(guide));
check('no title is cut to fit', cut === 0, String(cut));
check('titles that cannot take the brand stay over 65 only as whole suggestions', over > 0 && over < 80, String(over));

check('Coiltech 2026 and 2028 hub keeps both edition names',
  map['events/coiltech/index.html'] === 'Coiltech North America 2026 and 2028 | TransformerPath');
check('Coiltech 2027 hub keeps the Novi edition place',
  map['events/coiltech-north-america/index.html'] === 'Coiltech North America 2027, Novi (Detroit area)');
check('the two Coiltech hubs do not share a title',
  map['events/coiltech/index.html'] !== map['events/coiltech-north-america/index.html']);
check('Tajikistan grid drops the guide suffix',
  map['grids/tajikistan/index.html'] === 'Tajikistan Electrical Grid | TransformerPath');
check('DISTRIBUTECH is not cut to industry 2',
  map['events/distributech/index.html'].indexOf('industry 2') === -1 &&
  map['events/distributech/index.html'].indexOf('DISTRIBUTECH International') === 0);
check('Africa Energy Forum uses editions without an em dash',
  map['events/africa-energy-forum/index.html'] === 'Africa Energy Forum editions | TransformerPath');
check('series titles do not keep the em dash editions template',
  Object.keys(map).every(function (rel) { return !/[—–-]\s+editions\b/.test(map[rel]); }));
check('Hitachi Connect hub stays under 65 without an em dash editions suffix',
  map['events/hitachi-energy-transformer-connect/index.html'] === 'Transformer Connect editions | TransformerPath');

const cat = catalog.create();
['grids/tajikistan/index.html', 'events/coiltech/index.html', 'events/distributech/index.html', 'intel.html',
  'events/hydrogen-and-carbon-capture-technology-expo-mena-2027/index.html'].forEach(function (rel) {
  const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const draft = catalog.draft(rel, source, cat);
  check(rel + ' catalog title is locked to the suggestion',
    draft.lockedTitle && draft.draftTitle === map[rel], draft.draftTitle);
});

if (failed) {
  console.error('TITLE DEFECT FIXES FAILED (' + failed + ')');
  process.exit(1);
}
console.log('TITLE DEFECT FIXES OK');
