/* Directory push, 1 Jan 2027: Energy Support GmbH accessories listing.
 * Run: node tests/directory-grow-2027-01-01-energy-support.test.js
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
const publish = json('data/directory-publish.json');
const slug = 'energy-support-gmbh';
const row = accessories.find(function (r) { return r.slug === slug; });

check(slug + ' accessory row exists once', accessories.filter(function (r) { return r.slug === slug; }).length === 1);
check(slug + ' omits contact_flag and notes', row && !('contact_flag' in row) && !('notes' in row));
check(slug + ' keeps sourced identity fields', row && row.name === 'Energy Support GmbH' && row.country === 'Germany' && row.city === 'Neuss' && row.website === 'https://energy-support.de/');
check(slug + ' is an approved free listing', (publish.accessories || []).indexOf(slug) >= 0);
check(slug + ' omits phone, email and personal names', row && !row.email && !row.phone && !/\bElin\b/.test(JSON.stringify(row)));

const rel = 'accessories/' + slug + '/index.html';
check(slug + ' profile exists', exists(rel));
if (exists(rel)) {
  const html = read(rel);
  check(slug + ' profile is indexable and canonical', /content="index,follow"/.test(html) && html.includes('https://transformerpath.com/accessories/' + slug + '/'));
  check(slug + ' profile omits internal flags', !/contact_flag|do_not_contact|never_contact/i.test(html));
  check(slug + ' profile omits notes, phones, emails and personal names', !/\bnotes\b/i.test(html) && !/\+\d[\d\s().-]{6,}/.test(html) && !/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(html.replace(/hello@transformerpath\.com/g, '')) && !/\bElin\b/.test(html) && !/Nishad Pathak/i.test(html));
  check(slug + ' profile omits Dubai and UAE', !/\bDubai\b|\bUAE\b|United Arab Emirates/.test(html));
}

check('education Energy Support page still exists', exists('education/energy-support/index.html'));
if (exists('education/energy-support/index.html')) {
  const edu = read('education/energy-support/index.html');
  check('education Energy Support page stays the training profile', edu.includes('https://transformerpath.com/education/energy-support/') && /Energy Support/.test(edu));
}

const sitemap = read('sitemap-accessories.xml');
check('sitemap includes the accessories profile', sitemap.includes('<loc>https://transformerpath.com/accessories/' + slug + '/</loc>'));

if (failed) {
  console.error('DIRECTORY GROW 2027-01-01 ENERGY SUPPORT FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY GROW 2027-01-01 ENERGY SUPPORT OK');
