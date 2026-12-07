#!/usr/bin/env node
/* Browser regression for the actual Directory entry page; no external requests.
 * npm install --no-save --no-package-lock playwright
 * npx playwright install chromium
 * node tests/directory-filters.browser.js [alternative-directory-index.json]
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.TP_PLAYWRIGHT_PACKAGE || 'playwright');
const { directoryLayout } = require('../lib/directory-layout');
const { directoryRoot } = require('../lib/directory-ssr');

const root = path.join(__dirname, '..');
const index = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root, 'data/directory-index.json'), 'utf8'));
const makeFixture = (id, record) => ({
  id, name: 'Directory test fixture, not a real supplier', kind: 'component_supplier',
  evidence: 'UNKNOWN', certs: [], factories: [], ...record
});
index.companies = index.companies.concat([
  makeFixture('test:cert-string', { country: '', certs: 'QA TEST 91; QA TEST 92' }),
  makeFixture('test:unknown-dash', { country: '—' }),
  makeFixture('test:slots', { country: 'USA', open_production_slot: true }),
  makeFixture('test:pad-noise', { name: 'Paddington Mountain control fixture' })
]);
const render = directoryLayout(fs.readFileSync(path.join(root, 'directory.html'), 'utf8')).replace(
  /<!--SSR:directoryRoot-->[\s\S]*?<!--\/SSR:directoryRoot-->/,
  directoryRoot(index.companies)
);
const host = 'http://transformerpath-directory.test';
const total = index.companies.length;
const knownAcme = 'Acme Electric (Hubbell)';
const variants = ['pad mount', 'pad-mounted', 'padmounted'];

async function run() {
  const byEnv = process.env.TP_DIRECTORY_BROWSER_EXECUTABLE;
  const browser = await chromium.launch(byEnv ? { executablePath: byEnv, args: ['--no-sandbox', '--disable-dev-shm-usage'] } : {});
  try {
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      try {
        let release, releaseOptional, rejectIndex = false;
        const load = new Promise((r) => { release = r; });
        const optional = new Promise((r) => { releaseOptional = r; });
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          if (url.origin !== host) return route.abort();
          if (url.pathname === '/directory.html') return route.fulfill({ contentType: 'text/html', body: render });
          if (url.pathname === '/data/directory-index.json') {
            await load;
            return route.fulfill({ status: rejectIndex ? 500 : 200, contentType: 'application/json', body: JSON.stringify(index) });
          }
          if (url.pathname === '/data/company-availability.json') {
            await optional;
            return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
          }
          if (['/tp-directory.js','/style.css','/tp-nav.css'].includes(url.pathname)) return route.fulfill({ path: path.join(root, url.pathname.slice(1)) });
          return route.abort();
        });
        await page.goto(host + '/directory.html?utm_source=test#dirQ', { waitUntil: 'domcontentloaded' });
        const count = page.locator('.dir-results-status');
        const search = page.locator('#dirQ');
        const titles = page.locator('.dir-list .kg-card-title');
        await search.fill('Acme Electric');
        release();
        // A slow optional request must not prevent the primary search.
        await count.getByText('Showing 1 of 1 match', { exact: true }).waitFor();
        await titles.getByText(knownAcme, { exact: true }).waitFor();
        assert.equal(new URL(page.url()).searchParams.get('q'), 'Acme Electric');
        assert.equal(new URL(page.url()).hash, '#dirQ');
        assert.equal(new URL(page.url()).searchParams.get('utm_source'), 'test');
        assert.equal(await titles.first().getAttribute('href'), '/manufacturers/acme-electric-hubbell/');
        const rfq = new URL(await page.locator('.dir-list [data-track="rfq_started_directory"]').getAttribute('href'), host);
        assert.equal(rfq.pathname, '/rfq.html');
        assert.equal(rfq.searchParams.get('company'), knownAcme);
        releaseOptional();
        await page.reload({ waitUntil: 'domcontentloaded' });
        await count.getByText('Showing 1 of 1 match', { exact: true }).waitFor();
        await titles.getByText(knownAcme, { exact: true }).waitFor();
        assert.equal(await search.inputValue(), 'Acme Electric');
        assert.equal(new URL(page.url()).pathname, '/directory.html');

        let padNames;
        for (const q of variants) {
          await search.fill(q);
          const names = await titles.allTextContents();
          assert(names.length > 0 && names.length < total, 'has recorded pad-mount evidence results');
          assert(!names.includes('Paddington Mountain control fixture'));
          if (padNames) assert.deepEqual(names, padNames, 'normalizes spaced, hyphenated and unspaced forms');
          else padNames = names;
        }
        if (width === 390) console.log('Pad-mount variants: ' + padNames.length + ' matches');
        await search.fill('qa test 92');
        assert.deepEqual(await titles.allTextContents(), ['Directory test fixture, not a real supplier']);
        assert.match(await page.locator('.dir-list .kg-card-specs').textContent(), /QA TEST 91, QA TEST 92/);
        await search.fill('impossible directory term qwzr');
        await count.getByText('No matches', { exact: true }).waitFor();
        await page.locator('#btnResetEmpty').click();
        assert.equal(await search.inputValue(), '');
        assert.match(await count.textContent(), new RegExp('of ' + total + ' matches$'));
        assert.equal(await page.locator('.dir-list .kg-card').count(), 60);

        const country = page.locator('#dirCountry');
        const options = await country.locator('option').allTextContents();
        assert.equal(options[0], 'All locations');
        const countryGroup = country.locator('optgroup[label^="Countries and territories ("]');
        const cc = await countryGroup.locator('option').count();
        assert.equal(await countryGroup.getAttribute('label'), 'Countries and territories (' + cc + ')');
        assert.equal(await countryGroup.locator('option[value="GCC"]').count(), 0);
        const regionRows = index.companies.filter((c) => /^(?:gcc|gulf cooperation council)$/i.test(String(c.country || '').trim()));
        assert(regionRows.length > 0);
        assert.equal(await country.locator('optgroup[label="Regions"] option[value="GCC"]').textContent(), 'GCC region (' + regionRows.length + ')');
        await country.selectOption('GCC');
        const expected = regionRows.map(c => c.name).sort();
        assert.deepEqual((await titles.allTextContents()).sort(), expected);
        assert.equal(new URL(page.url()).searchParams.get('country'), 'GCC');
        await page.reload({waitUntil:'domcontentloaded'});
        await page.locator('#dirCountry[data-directory-countries-ready]').waitFor();
        assert.equal(await country.inputValue(), 'GCC');
        assert.deepEqual((await titles.allTextContents()).sort(), expected);
        assert.equal(options.filter((name) => name.startsWith('Country not recorded')).length, 1);
        assert(!options.some((name) => /^(?:\s*|— )\(\d+\)$/.test(name)));
        await country.selectOption('Country not recorded');
        assert.match(await page.locator('.dir-list .kg-card-loc').first().textContent(), /^Country not recorded/);
        assert.equal(new URL(page.url()).searchParams.get('country'), 'Country not recorded');
        await page.locator('[data-toggle="slots"]').click();
        await page.locator('#dirClear').click();
        assert.equal(new URL(page.url()).searchParams.has('slots'), false);
        assert.equal(new URL(page.url()).searchParams.has('country'), false);
        assert.equal(await country.inputValue(), '');
        assert.match(await count.textContent(), new RegExp('of ' + total + ' matches$'));

        await page.goto(host + '/directory.html?q=Acme%20Electric&country=United%20States&kind=manufacturer&type=dry_type&evidence=INFERRED');
        await page.locator('#dirCountry[data-directory-countries-ready]').waitFor();
        await titles.getByText(knownAcme, { exact: true }).waitFor();
        assert.equal(await country.inputValue(), 'USA');
        assert.equal(await page.locator('#dirType').inputValue(), 'dry_type');
        assert.equal(await page.locator('#dirEv').inputValue(), 'INFERRED');

        rejectIndex = true;
        await page.goto(host + '/directory.html?q=Acme%20Electric');
        await count.getByText(/Search is unavailable/).waitFor();
        assert.match(await count.textContent(), /unfiltered directory preview/);
        assert.equal(await titles.count(), 60, 'static fallback stays available, transparently unfiltered');
        assert.deepEqual(errors, []);
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
  console.log('Directory browser regression passed: named/product results, slow and failed data, country/reset/URL, and RFQ preference on mobile and desktop');
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
