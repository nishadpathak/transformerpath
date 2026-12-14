#!/usr/bin/env node
/* Directory and country listings are readable without JavaScript. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ssr = require('../lib/directory-ssr');

const index = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8'));
const companies = index.companies || [];
const view = ssr.vendors(companies);
assert.strictEqual(view.total, companies.length);
assert(view.total > 0, 'directory index has companies');
assert(view.listHtml.indexOf('class="vnd-card"') >= 0, 'vendor rows are prerendered');
assert(view.listHtml.indexOf('Loading suppliers') < 0, 'vendor list is not a loading placeholder');
assert(view.countryOptions.indexOf('<option value="">All Countries</option>') === 0, 'country select keeps the all-countries option');
const empty = ssr.vendorCard({ name: '', country: '', kind: 'manufacturer' });
assert(empty.indexOf('—') >= 0, 'missing vendor fields render an em dash');

const root = ssr.directoryRoot(companies, JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8')));
assert(root.indexOf('class="dir-list"') >= 0, 'directory list is prerendered');
assert(root.indexOf('class="dir-controls"') >= 0, 'directory controls exist for the script');
assert(root.includes('Showing ' + Math.min(60, companies.length) + ' of ' + companies.length + ' directory records'), 'SSR distinguishes visible rows from the index total');
assert(root.includes('class="dir-results-status" role="status" tabindex="-1"'), 'results count can receive keyboard focus after paging');
assert(root.includes('if interactive filters are unavailable'), 'fallback explains the static result limit');
assert(root.indexOf('Loading the directory index') < 0, 'directory is not a loading placeholder');
assert((root.match(/class="kg-card"/g) || []).length === Math.min(60, companies.length), 'directory shows the first page of rows');
const makerCard = ssr.directoryCard({ kind: 'manufacturer', slug: 'bemag-transformer', name: 'Bemag Transformer', country: 'Canada', evidence: 'UNKNOWN' });
assert(makerCard.includes('href="/manufacturers/bemag-transformer/"'), 'manufacturer profile links work from the slash alias');
assert(makerCard.indexOf('href="/claim-listing/bemag-transformer/"') >= 0, 'manufacturer cards link to the claim page');
const labCard = ssr.directoryCard({ kind: 'testing_laboratory', slug: 'some-lab', name: 'Some Lab', country: 'Canada', evidence: 'UNKNOWN' });
assert(labCard.indexOf('claim-listing') < 0, 'non-manufacturer cards do not use the manufacturer claim form');
const { sourcingOnHold } = require('../lib/sourcing-holds');
const heldSlug = 'transtech-transformers-llc';
assert(sourcingOnHold(heldSlug) && !sourcingOnHold('transtech-other-llc') && !sourcingOnHold('bemag-transformer'));
const heldCard = ssr.directoryCard({kind:'manufacturer',slug:heldSlug,name:'Transtech Transformers LLC',country:'UAE',website:'https://example.test',factories:[{}],sourcing_on_hold:true});
assert(heldCard.includes('data-sourcing-hold') && heldCard.includes('/manufacturers/'+heldSlug+'/'));
assert(!/Start RFQ|Claim this listing|kg-spec-pill fac|example.test/.test(heldCard));
const flexible = ssr.directoryRoot([
  { name: 'Empty country fixture', country: '', kind: 'component_supplier', certs: 'QA test A; QA test B' },
  { name: 'Dash country fixture', country: '—', kind: 'component_supplier' },
  { name: 'First USA fixture', country: 'USA', kind: 'manufacturer' },
  { name: 'Second USA fixture', country: 'United States', kind: 'manufacturer' },
  { name: 'Region-only fixture', country: 'GCC', kind: 'service_repair' }
]);
assert(flexible.includes('All locations') && flexible.includes('Countries and territories (1)') && flexible.includes('USA (2)'));
assert(flexible.includes('<optgroup label="Regions"><option value="GCC">GCC region (1)</option></optgroup>'));
assert(!flexible.match(/Countries and territories \(1\)[^]*?value="GCC"[^]*?<\/optgroup><optgroup label="Regions">/), 'GCC is never a country option');
assert(flexible.includes('<option value="Country not recorded">Country not recorded (2)</option>'));
assert(!/<option value="">\s*\(\d+\)/.test(flexible), 'missing country never becomes a blank option');
assert(flexible.includes('QA test A, QA test B'), 'legacy string certifications are readable');
assert(flexible.includes('as a supplier preference'), 'RFQ links explain prefill rather than promising a match');
const auditedRows = [
  {name:'OEM', country:'United States', kind:'manufacturer', repair_scope:{location:'USA',scope:'Fixture',source:'https://example.com/repair'}},
  {name:'On hold', country:'USA', kind:'manufacturer', sourcing_on_hold:true, repair_scope:{location:'USA',scope:'Fixture',source:'https://example.com/repair'}},
  {name:'Service', country:'Gulf Cooperation Council', kind:'service_repair'},
  {name:'Lab', country:'India', kind:'testing_laboratory'},
  {name:'Machine shop', country:'unknown', kind:'machinery_manufacturer'},
  {name:'Component', country:'Country not recorded', kind:'component_supplier'}
];
const audited = ssr.directoryRoot(auditedRows, {manufacturingCountries:500, indexedEntities:600, manufacturers:700});
const cover = require('../tp-directory').coverage(auditedRows);
assert.deepStrictEqual({...cover.stats}, {
  countries:2, manufacturerCountries:1, indexedEntities:6, manufacturers:'2',
  component_supplier:1, machinery_manufacturer:1, testing_laboratory:1, service_repair:2,
  transport_logistics:0, industry_association:0
});
assert(audited.includes('Countries and territories (2)'));
assert(audited.includes('data-directory-stat="countries">2<') && audited.includes('data-directory-stat="indexedEntities">6<'));
assert(audited.includes('data-set-kind="service_repair">🛠️ Service & Repair <span class="badge-cnt">2</span>'));
assert(audited.includes('Country not recorded (2)'));
assert.strictEqual(ssr.directoryStatsHtml('<span data-directory-stat="manufacturerCountries">9</span>', auditedRows), '<span data-directory-stat="manufacturerCountries">1</span>');
const yule=companies.find((c)=>c.slug==='andrew-yule-and-co');
assert(yule && yule.sources.capability_source==='https://www.andrewyule.com/transformers.php');
const yuleCard=ssr.directoryCard(yule);
assert(yuleCard.includes('href="https://www.andrewyule.com/transformers.php" target="_blank" rel="noopener">Capability source</a>'));
assert(!yuleCard.includes('Provenance: https://'));
const invalidSource=ssr.directoryCard({name:'Fixture',kind:'manufacturer',sources:{capability_source:'https://bad url'},provenance_type:'PUBLIC_SOURCE'});
assert(!invalidSource.includes('href="https://bad url"'));


execFileSync(process.execPath, ['build_ssr.js', 'vendors.html'], { stdio: 'inherit' });
execFileSync(process.execPath, ['build_ssr.js', 'directory.html'], { stdio: 'inherit' });
const vendors = fs.readFileSync('vendors.html', 'utf8');
const directory = fs.readFileSync('directory.html', 'utf8');
execFileSync(process.execPath, ['build_ssr.js', 'vendors.html'], { stdio: 'inherit' });
execFileSync(process.execPath, ['build_ssr.js', 'directory.html'], { stdio: 'inherit' });
assert.strictEqual(fs.readFileSync('vendors.html', 'utf8'), vendors, 'vendor prerender is idempotent');
assert.strictEqual(fs.readFileSync('directory.html', 'utf8'), directory, 'directory prerender is idempotent');

assert(vendors.indexOf('id="vndVisibleCount"') >= 0, 'visible count element remains');
assert(vendors.indexOf('<!--SSR:vndVisibleCount-->\n' + view.total + '\n') >= 0, 'static vendor count is the index total');
assert(vendors.indexOf('<!--SSR:cntTotal-->\n' + view.total + '\n') >= 0, 'static organisation count is the index total');
assert(!/id="vndVisibleCount"[^>]*>\s*0\s*</.test(vendors), 'static HTML does not say 0 listed');
assert(vendors.indexOf('Loading suppliers from the unified database') < 0, 'vendor loading text is gone');
const vendorList = vendors.slice(vendors.indexOf('<!--SSR:vndList-->'), vendors.indexOf('<!--/SSR:vndList-->'));
assert((vendorList.match(/class="vnd-card"/g) || []).length === Math.min(75, companies.length), 'vendor page includes listing rows');
assert(vendors.indexOf('while (selCountry.options.length > 1)') >= 0, 'script replaces prerendered country options');

assert(directory.indexOf('Loading the directory index') < 0, 'directory loading text is gone');
assert(directory.indexOf('class="dir-list"') >= 0, 'directory rows are in the page');
assert(directory.indexOf(companies[0].name) >= 0, 'first directory record is in the static HTML');

const searchStart = directory.indexOf('id="dirQ"');
const firstResults = directory.indexOf('class="dir-list"');
assert(searchStart > 0 && searchStart < firstResults, 'search precedes results');
assert(firstResults < directory.indexOf('data-featured-slot="directory"'), 'paid promotion does not interrupt sourcing');
assert(firstResults < directory.indexOf('Directory coverage and evidence'), 'coverage detail follows results');
assert(directory.includes('href="#dirLanding"') && directory.includes('id="dirLanding"'), 'role browsing stays reachable');
execFileSync(process.execPath, ['build_ssr.js', 'manufacturers.html'], { stdio: 'inherit' });
const manufacturers = fs.readFileSync('manufacturers.html', 'utf8');
assert(manufacturers.indexOf('href="#search"') < manufacturers.indexOf('id="census-method"'), 'manufacturer search jump precedes methodology');

const countryFiles = fs.readdirSync('manufacturers').filter(function (name) { return name.endsWith('.html'); });
assert(countryFiles.length > 80, 'country listing pages are present');
countryFiles.forEach(function (name) {
  const html = fs.readFileSync(path.join('manufacturers', name), 'utf8');
  if (name === 'bahrain.html') {
    assert(html.includes('content="noindex,follow"'), 'Bahrain has a noindex fallback');
    assert(!html.includes('class="mk-row"'), 'Bahrain has no unverified manufacturer rows');
    assert(/^\/manufacturers\/bahrain\.html\s+\/markets\/gcc\/\s+302!/m.test(fs.readFileSync('_redirects', 'utf8')), 'Bahrain redirects to GCC market evidence');
    return;
  }
  const count = html.match(/(\d+)\s+manufacturers?\s+listed/i);
  assert(count && Number(count[1]) > 0, name + ' has a non-zero manufacturer count');
  assert(html.indexOf('mk-row') >= 0, name + ' has listing rows without JavaScript');
});

console.log('directory ssr tests passed');
