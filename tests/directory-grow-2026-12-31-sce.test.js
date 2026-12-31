/* Sydney Contracting Engineers EPC listing, 31 Dec 2026.
 * Run: node tests/directory-grow-2026-12-31-sce.test.js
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

const rows = JSON.parse(read('data/epc-contractors.json')).companies;
const row = rows.find(function (r) { return r.slug === 'sydney-contracting-engineers'; });
check('JSON has exactly one Sydney Contracting Engineers row', rows.filter(function (r) { return r.slug === 'sydney-contracting-engineers'; }).length === 1);
check('listing identity and civil category', row && row.name === 'Sydney Contracting Engineers Pty Ltd' && row.category === 'Substation civil works' && row.category !== 'Substation EPC');
check('listing location fields', row && row.country === 'Australia' && row.state === 'New South Wales' && row.city === 'Artarmon');
check('listing website and free publish flag', row && row.website === 'https://scecorp.au/' && row.directory_publish === true);
check('JSON omits contact_flag and notes', row && !('contact_flag' in row) && !('notes' in row));
check('JSON copy stays on civil substation works', row && /earthworks, foundations, concrete plinths, drainage, service pathways, access works, structural interfaces and reinstatement/.test(row.description) && !/commission|energis|electrical installation|electrical design|transformer manufactur/i.test(row.description + ' ' + (row.product_types || '') + ' ' + row.category));

const profileRel = 'epc/sydney-contracting-engineers/index.html';
check('profile exists', fs.existsSync(path.join(root, profileRel)));
const profile = fs.existsSync(path.join(root, profileRel)) ? read(profileRel) : '';
check('profile is indexable and canonical', /content="index,follow"/.test(profile) && profile.includes('https://transformerpath.com/epc/sydney-contracting-engineers/'));
check('profile shows civil category, Artarmon NSW location, and unclaimed status', profile.includes('Substation civil works') && profile.includes('Artarmon, New South Wales, Australia') && !profile.includes('Artarmon, NSW, New South Wales') && /Unclaimed directory listing/.test(profile));
const profileMain = (profile.match(/<main[\s\S]*<\/main>/) || [''])[0];
check('profile omits contact_flag, notes, and electrical claims', profileMain && !/contact_flag|"notes"|commission|energis|electrical installation|electrical design|transformer manufactur/i.test(profileMain));
check('profile has no personal names from the company site', !/\b(Frank|Nick|Farshid|Sahar|Adriana|MANESH)\b/.test(profile));

const hub = read('epc.html');
check('EPC hub lists the new profile', hub.includes('/epc/sydney-contracting-engineers/') && hub.includes('Substation civil works') && hub.includes('Artarmon, New South Wales, Australia') && !hub.includes('Artarmon, NSW, New South Wales'));
check('EPC hub payload omits contact_flag and notes', !/contact_flag|"notes"/.test(hub));

const sitemap = read('sitemap-core.xml');
check('sitemap includes the profile URL', sitemap.includes('<loc>https://transformerpath.com/epc/sydney-contracting-engineers/</loc>'));

if (failed) {
  console.error('DIRECTORY GROW 2026-12-31 SCE FAILED (' + failed + ')');
  process.exit(1);
}
console.log('DIRECTORY GROW 2026-12-31 SCE OK');
