#!/usr/bin/env node
/* Round 3: official websites on thin manufacturers, and 15 off-scope unlist. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label + (pass || !detail ? '' : ' :: ' + detail));
  if (!pass) failed++;
}

const OFF = [
  'dalian-huayi-electric-power-electric-appliances-co-ltd',
  'dalian-xinanyue-electric-power-equipment-co-ltd',
  'he-bei-zhong-kai-ming-tai-dian-li-ke-ji-you-xian-gong-si',
  'he-nan-ou-man-dian-qi-you-xian-gong-si',
  'hebei-tianhua-electric-technology-co-ltd',
  'henan-aomei-electric-co-ltd',
  'dalian-no-1-instrument-transformer-co-ltd',
  'hefei-fuhai-electronic-technology-co-ltd',
  'jiangyin-spark-electronic-technology-co-ltd',
  'shang-hai-hua-tong-hu-gan-qi-you-xian-gong-si',
  'shenzhen-chuangyin-technology-co-ltd',
  'wei-yuan-intelligent-electrical-shandong-co-ltd',
  'wenzhou-honly-instrument-co-ltd',
  'zheng-zhou-shi-kai-bei-te-hu-gan-qi-you-xian-gong-si',
  'youxing-electric-co-ltd'
];

const slugs = JSON.parse(fs.readFileSync(path.join(root, 'data/company-slugs.json'), 'utf8'));
const slugSet = {};
slugs.forEach(function (row) { slugSet[row.slug] = row; });
const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
OFF.forEach(function (slug) {
  check(slug + ' is unlisted', !slugSet[slug] && !fs.existsSync(path.join(root, 'manufacturers', slug, 'index.html')));
  check(slug + ' redirects to the manufacturer listings index', toml.indexOf('from = "/manufacturers/' + slug + '/"') !== -1 && toml.indexOf('to = "/manufacturer-listings.html"') !== -1);
});

const census = JSON.parse(fs.readFileSync(path.join(root, 'data/manufacturers.json'), 'utf8'));
function find(name) {
  for (const group of census) {
    for (const maker of group.makers || []) {
      if (maker[0] === name) return { country: group.country, maker: maker };
    }
  }
  return null;
}
const getraPower = find('GETRA Power');
const getra = find('Getra');
check('GETRA Power is a separate Italy profile on the official site', getraPower && getraPower.country === 'Italy' && getraPower.maker[2] === 'https://www.getra.it/' && getra && getra.maker[2] === 'https://www.getra.it/');
check('Tesar S.r.l. keeps its own page and gains the R&S website', find('Tesar S.r.l.') && find('Tesar (R&S Group)') && find('Tesar S.r.l.').maker[2] === 'https://the-rsgroup.com/tesar/');
check('Hainan Jinpan keeps its own page and gains the group website', find('Hainan Jinpan (Jinpan Group; Guilin, Yangzhou)') && find('Jinpan Smart Grid (JST)') && find('Hainan Jinpan (Jinpan Group; Guilin, Yangzhou)').maker[2] === 'https://www.jst.com.cn/');
check('Transfomax Transformator keeps its own page and gains the company website', find('Transfomax Transformator') && find('Transfomax (Trafomaks)') && find('Transfomax Transformator').maker[2] === 'https://www.transfomax.com/');

const stated = JSON.parse(fs.readFileSync(path.join(root, 'data/stated-profiles.json'), 'utf8'));
check('new stated profiles do not carry an untagged short description', !stated['beierbian-group-co-ltd'] || !stated['beierbian-group-co-ltd'].short_description);

if (failed) {
  console.error('THIN R3 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('THIN R3 OK');
