/* The 4 Dec 2026 directory add-on: 10 new profiles and 11 field upgrades.
 * Run: node tests/directory-grow-2026-12-04.test.js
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

const accessories = read('data/accessories.json').suppliers;
const labs = read('data/laboratories.json').laboratories;
const education = read('data/education.json').providers;
const services = read('data/services.json').services;
const stated = read('data/stated-profiles.json');
const slugs = read('data/company-slugs.json');
const census = read('data/manufacturers.json');
const china = census.find(function (g) { return g.country === 'China'; });
const hong = china.makers.find(function (m) { return m[2] === 'https://www.hogn.com.cn/'; });

function acc(slug) { return accessories.find(function (s) { return s.slug === slug; }); }

check('Evergreen is an accessory, not a manufacturer', !!acc('evergreen-metal-works') && acc('evergreen-metal-works').website === 'https://evergreenmetal.co/');
check('Hebei Tianhua is a bushing accessory', acc('hebei-tianhua-electric-technology-co-ltd').categories.indexOf('Bushings (HV, LV)') >= 0);
check('Hebei Tianhua event line is past tense in the description', acc('hebei-tianhua-electric-technology-co-ltd').description.indexOf('Exhibited at EP Shanghai 2026, stand W5C56.') >= 0);
check('MTE uses the Swiss site', acc('mte-meter-test-equipment-ag').website === 'https://www.mte.ch/');
check('Tranfovia uses tranfovia.com and is not Trafovia', acc('tranfovia-ningbo-equipment-technology-co-ltd').website === 'https://tranfovia.com/' && !accessories.some(function (s) { return s.slug === 'tranfovia' && s.website === 'https://tranfovia.com/'; }));
check('the existing Trafovia listing is unchanged', accessories.some(function (s) { return s.slug === 'trafovia' && /trafovia\.com/.test(s.website || ''); }));
check('Xuchang keeps its description and adds the stand line', acc('xuchang-zhongcheng-insulation-materials-co-ltd').event_note === 'Exhibited at EP Shanghai 2026, stand N3K81.' && acc('xuchang-zhongcheng-insulation-materials-co-ltd').description.indexOf('established in 2007') >= 0);

const ea = education.find(function (p) { return p.id === 'edu:ea-technology-training'; });
check('EA Technology Training is a UK education profile', ea && ea.country === 'United Kingdom' && ea.city === 'Capenhurst' && ea.directory_publish === true);
check('EA Technology Shanghai lab is still a different record', labs.some(function (l) { return /shanghai/i.test(l.name) && /EA TECHNOLOGY/i.test(l.name); }));

const cic = labs.find(function (l) { return l.id === 'lab:cic-advanced-electricity-lab'; });
const stri = labs.find(function (l) { return l.id === 'lab:shenyang-transformer-research-institute-co-ltd'; });
check('CIC lab is published from the official page', cic && cic.profile_page === true && cic.website.indexOf('cic-ltd.com.tw') >= 0);
check('Shenyang institute is a lab, not a second XIHARI', stri && stri.website === 'https://www.ctn.cn/' && stri.city === 'Shenyang');

const xih = labs.find(function (l) { return l.id === 'lab:xian-high-voltage-apparatus-research-institute-co'; });
check('XIHARI gains a website, Xi\'an, and a public page', xih && xih.website === 'https://www.xihari.com/' && xih.city === "Xi'an" && xih.profile_page === true && xih.description.indexOf('Testing and inspection') === 0);

const bv = labs.find(function (l) { return l.id === 'lab:bureau-veritas'; });
check('Bureau Veritas is France, Courbevoie, founded 1828', bv && bv.country === 'France' && bv.city === 'Courbevoie' && bv.founded_year === '1828' && bv.website === 'https://group.bureauveritas.com/' && bv.description === '—');

check('Hongguang keeps the existing slug and the official site', hong && hong[0] === 'Hongguang Electrical Group Co., Ltd.' && hong[1] === 'Yueqing' && slugs.filter(function (s) { return s.slug === 'hongguang-electrical-co-ltd'; }).length === 1);
check('Hongguang short description names the group and the stand', stated['hongguang-electrical-co-ltd'].short_description.indexOf('Exhibited at EP Shanghai 2026, stand W5A21.') >= 0);

['beierbian-group-co-ltd', 'farady-electric-co-ltd', 'gongxin-electric-power-technology-co-ltd', 'guangxi-mingdian-electric-co-ltd', 'hebei-ansheng-electric-power-equipment-co-ltd', 'henan-tai-long-power-equipment-co-ltd', 'jiangsu-kelide-electric-co-ltd', 'jiangsu-xinhong-electrical-equipment-co-ltd'].forEach(function (slug) {
  const note = stated[slug] && stated[slug].event_note;
  check(slug + ' event note is past tense and not a renamed description', /^Exhibited at EP Shanghai 2026, stand [A-Z0-9]+\.$/.test(note || '') && !stated[slug].short_description);
});

const eden = services.find(function (s) { return s.id === 'srv:eden-transformer-oil-limited'; });
const rosh = services.find(function (s) { return s.id === 'srv:rosh-engineering-limited'; });
check('Eden is a UK oil service', eden && eden.city === 'Chatham' && eden.profile_page === true && !eden.founded_year);
check('Rosh is a UK repair service founded in 1981', rosh && rosh.city === 'Blaydon-on-Tyne' && rosh.founded_year === 1981);

['evergreen-metal-works', 'hebei-tianhua-electric-technology-co-ltd', 'mte-meter-test-equipment-ag', 'tranfovia-ningbo-equipment-technology-co-ltd'].forEach(function (slug) {
  check(slug + ' has no contact flag', !('contact_flag' in acc(slug)) && !('never_contact' in acc(slug)));
});
check('published JSON copy strips contact and outreach flags', fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8').indexOf('contact_flag') >= 0 && fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8').indexOf('never_contact') >= 0);
check('Hangzhou Kuanke was not added', !/kuanke/i.test(fs.readFileSync(path.join(root, 'data/accessories.json'), 'utf8') + fs.readFileSync(path.join(root, 'data/manufacturers.json'), 'utf8')));

if (failed) {
  console.error('DIRECTORY GROW 2026-12-04 FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY GROW 2026-12-04 OK');
