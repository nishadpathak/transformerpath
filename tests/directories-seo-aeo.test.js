'use strict';
/* Directories SEO/AEO: answer-first blocks on all directory hubs,
 * counts bound to census/rental register, prices from config,
 * verification boundaries, blueprint links, canonical/schema hygiene. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const lib = require('../lib/directories-aeo');
const { PAYMENT_LINKS } = require('../lib/paid-listings');

function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(href) {
  const p = href.split('#')[0].split('?')[0].replace(/^\//, '');
  if (!p) return true;
  return fs.existsSync(path.join(root, p)) ||
    fs.existsSync(path.join(root, p, 'index.html')) ||
    fs.existsSync(path.join(root, p.replace(/\/$/, '') + '.html'));
}

assert.strictEqual(lib.HUBS.length, 10, 'ten directory hubs');
assert.strictEqual(lib.STATS.manufacturers, 1142);
assert.strictEqual(lib.STATS.manufacturingCountries, 102);
const rentalRecords = JSON.parse(read('data/rental-emergency-providers.json')).companies;
assert.strictEqual(lib.RENTAL.companies.length, rentalRecords.length, 'rental register count follows source records');
assert.ok(rentalRecords.length >= 21, 'prior documented rental coverage retained');
assert.strictEqual(new Set(rentalRecords.map(row => row.id)).size, rentalRecords.length, 'rental identities are unique');
assert.ok(lib.STATS.updated >= '2026-12-15', 'census date bound, not invented');
// Census label/dateModified derive from site-stats.updated, never hard-coded
// (a fixed "15 Dec 2026" label drifted behind the 19 Dec census).
assert.strictEqual(lib.UPDATED, lib.STATS.updated, 'UPDATED bound to site-stats.updated');
assert.ok(lib.CENSUS_LABEL.endsWith(lib.STATS.updated.slice(0, 4)), 'census label year bound');
assert.ok(!/const (UPDATED|CENSUS_LABEL) = '/.test(read('lib/directories-aeo.js')), 'census date not hard-coded');
// Keep the indexed OEM-card geography separate from the broader census.
const indexedRows = JSON.parse(read('data/directory-index.json')).companies;
const { countryKey, isCountry } = require('../tp-directory');
const indexedManufacturerCountries = new Set(indexedRows.filter(row => row.kind === 'manufacturer').map(row => countryKey(row.country)).filter(isCountry)).size;
const directoryHtml = read('directory.html');
assert.ok(directoryHtml.includes('data-directory-stat="manufacturerCountries">' + indexedManufacturerCountries + '</span> indexed countries and territories'), 'directory manufacturer card bound to indexed OEM geography');
assert.ok(directoryHtml.includes(lib.STATS.manufacturers + ' manufacturer companies across ' + lib.STATS.manufacturingCountries + ' manufacturing countries in the census'), 'directory narrative preserves the wider manufacturing census');
assert.ok(read('directory.html').includes('data-stat="rentalProviders">' + lib.RENTAL.companies.length + '<'), 'directory rental card bound to rental register');
assert.strictEqual(lib.STATS.rentalProviders, lib.RENTAL.companies.length, 'site-stats rentalProviders equals rental register');

for (const h of lib.HUBS) {
  const html = read(h.file);
  assert.strictEqual((html.match(/directories-aeo:start/g) || []).length, 1, h.file + ' single block');
  assert.strictEqual((html.match(/directories-aeo-schema:start/g) || []).length, 1, h.file + ' single FAQ schema');
  // answer-first: block right after H1, lead visible + in FAQ schema
  const blockAt = html.indexOf('directories-aeo:start');
  assert.ok(blockAt > html.indexOf('</h1>') && blockAt - html.indexOf('</h1>') < 40, h.file + ' block leads after H1');
  const escLead = h.lead.replace(/&/g, '&amp;');
  assert.ok(html.includes(escLead), h.file + ' visible lead');
  for (const [q, a] of lib.qa(h)) {
    assert.ok(html.includes(q.replace(/&/g, '&amp;')), h.file + ' question: ' + q);
    assert.ok(html.includes(JSON.stringify(a).slice(1, -1).replace(/&/g, '&amp;')) ||
      html.includes(a.replace(/&/g, '&amp;')), h.file + ' answer mirrored: ' + q);
  }
  assert.ok(html.includes('What should you verify when shortlisting'), h.file + ' verify heading');
  assert.ok(html.includes('How do IEC and IEEE/ANSI requirements shape selection?'), h.file + ' standards heading');
  assert.ok(html.includes('not an endorsement, compliance audit, or product certification'), h.file + ' boundary');
  assert.ok(html.includes('payment never buys ranking'), h.file + ' payment-blind');
  assert.ok(html.includes('census ' + lib.CENSUS_LABEL), h.file + ' census stamp');
  assert.ok(!/14-day refund policy/.test(html.slice(blockAt, html.indexOf('directories-aeo:end'))), h.file + ' no blanket refund');
  assert.ok(html.includes('not a blanket guarantee'), h.file + ' conditional refund');
  // prices from config
  for (const key of ['csv_tenders', 'learning', 'engineering_pro']) {
    assert.ok(html.includes('$' + Math.round(PAYMENT_LINKS[key].amountCents / 100)), h.file + ' price ' + key);
  }
  // blueprint links exist + labelled
  for (const [href, label] of h.links) {
    assert.ok(exists(href), h.file + ' link target exists: ' + href);
    assert.ok(html.includes('href="' + href + '"'), h.file + ' links ' + href);
    assert.ok(html.includes(label.replace(/&/g, '&amp;')), h.file + ' label ' + label);
  }
  // canonical self-referencing + schema types present, JSON-LD parses
  assert.ok(html.includes('rel="canonical" href="' + h.url + '"'), h.file + ' self canonical');
  assert.ok(/"@type"\s*:\s*"CollectionPage"/.test(html), h.file + ' CollectionPage');
  assert.ok(/"@type"\s*:\s*"BreadcrumbList"/.test(html), h.file + ' BreadcrumbList');
  assert.ok(/"@type"\s*:\s*"FAQPage"/.test(html), h.file + ' FAQPage');
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    JSON.parse(m[1]); // throws on smart-quote delimiters etc.
  }
  // stamp idempotent + survives regeneration (fresh page without block)
  assert.strictEqual(lib.stamp(html, h.file), html, h.file + ' stamp idempotent');
  const fresh = '<html><head></head><body><main><h1>X</h1><p>lead</p></main></body></html>';
  const stamped = lib.stamp(fresh, h.file);
  assert.ok(stamped.includes('directories-aeo:start') && stamped.includes('FAQPage'), h.file + ' stamps regenerated page');
  assert.strictEqual(lib.stamp(stamped, h.file), stamped, h.file + ' regenerated stamp idempotent');
}
assert.strictEqual(lib.stamp('<html></html>', 'index.html'), '<html></html>', 'non-hub untouched');

// blueprint spot checks
const byFile = Object.fromEntries(lib.HUBS.map(h => [h.file, h]));
assert.ok(byFile['manufacturers.html'].lead.includes('1142 companies across 102 manufacturing countries'));
assert.ok(byFile['rental-emergency.html'].lead.includes(rentalRecords.length + ' companies that rent transformers or mobile substations'));
assert.ok(byFile['rental-emergency.html'].lead.includes('never assume a spare or rental unit fits a substation bay'));
assert.ok(byFile['rental-emergency.html'].verify.includes('Electrical and bay compatibility'));
assert.ok(byFile['rental-emergency.html'].verify.includes('earthing against the target bay'));
assert.ok(byFile['rental-emergency.html'].verify.includes('not a product certification, equipment endorsement, or formal engineering sign-off'));
assert.ok(byFile['rental-emergency.html'].standards.includes('repeated road shock'));
assert.ok(byFile['rental-emergency.html'].standards.includes('transport mass, height, centre of gravity, parts removed for travel'));
assert.ok(byFile['rental-emergency.html'].standards.includes('keeping any unstated item as To confirm'));
for (const href of ['/guides/transformer-inquiry/', '/services.html', '/logistics.html', '/manufacturers.html', '/markets.html', '/grids.html', '/data.html', '/learn.html', '/pricing.html', '/rfq.html']) {
  assert.ok(byFile['rental-emergency.html'].links.some(([h]) => h === href), 'rental -> ' + href);
}
assert.ok(read('rental-emergency.html').slice(read('rental-emergency.html').indexOf('directories-aeo:start'), read('rental-emergency.html').indexOf('directories-aeo:end')).includes('census ' + lib.CENSUS_LABEL), 'rental census label bound to site-stats');
assert.ok(byFile['buyers.html'].lead.includes('151 countries and 166 grid operators'));
assert.ok(byFile['components.html'].links.some(([href]) => href === '/power3d.html'), 'components -> 3D');
assert.ok(byFile['laboratories.html'].links.some(([href]) => href.includes('frequency-response')), 'labs -> FRA');
assert.ok(byFile['utilities.html'].links.some(([href]) => href === '/grids.html'), 'utilities -> grids');

// supplied Testing Labs / Service & Repair AEO copy (real canonicals
// laboratories.html/services.html, census label bound to site-stats —
// not supplied dates or /directory/... URLs; refund conditional)
const labs = byFile['laboratories.html'], svc = byFile['services.html'];
assert.ok(labs.lead.includes("Testing Labs directory helps engineers, utilities, and manufacturers locate laboratories"));
assert.ok(labs.lead.includes(lib.STATS.laboratories + ' laboratory records'), 'labs count bound');
assert.ok(labs.verify.includes('do not constitute laboratory accreditation'));
assert.ok(labs.standards.includes('IEC 60076-1 / IEEE C57.12.90'));
assert.ok(labs.extra[0][1].includes('mineral oil vs. esters'), 'labs sample rules');
for (const href of ['/guides/factory-acceptance-tests/', '/power3d.html', '/data.html', '/rfq.html']) {
  assert.ok(labs.links.some(([h]) => h === href), 'labs links ' + href);
}
assert.ok(svc.lead.includes('Service & Repair directory connects utilities, EPCs, and industrial operators'));
assert.ok(svc.lead.includes(lib.STATS.services + ' service records'), 'services count bound');
assert.ok(svc.lead.includes('OLTC/bushing/cooling service scope'));
assert.ok(svc.standards.includes('IEC 60076-7 and IEEE C57.91'));
assert.ok(svc.extra[0][1].includes('DGA history'), 'service baselines');
for (const href of ['/manufacturers.html', '/rental-emergency.html', '/components/bushings/', '/components/radiators/', '/data.html', '/rfq.html']) {
  assert.ok(svc.links.some(([h]) => h === href), 'services links ' + href);
}
assert.ok(svc.links.some(([, label]) => label.includes(rentalRecords.length + ' companies')), 'rental count bound');
for (const f of ['laboratories.html', 'services.html']) {
  const html = read(f);
  assert.ok(!html.includes('/directory/testing-labs/') && !html.includes('/directory/service-and-repair/'), f + ' no invented supplied URL');
  assert.ok(!html.includes('16 Dec 2026'), f + ' no invented supplied date');
}

// thin filter/search hygiene: search stays noindex,follow
assert.ok(/name="robots" content="noindex,follow"/.test(read('search.html')), 'search noindex,follow');

// wiring: dist stamp + injector
assert.ok(read('build-seo-pass.js').includes('require(' + "'./lib/directories-aeo')"), 'seo pass requires lib');
assert.ok(read('build-seo-pass.js').includes('directoriesAeo.stamp(source, relOf(file))'), 'seo pass stamps dist');
assert.ok(fs.existsSync(path.join(root, 'scripts/inject-directories-aeo.js')), 'injector exists');
assert.ok(read('netlify.toml').includes('node tests/directories-seo-aeo.test.js'), 'gate wired');

/* Components what-to-confirm QA + cross-links (supplied directory template) */
const comp = lib.HUBS.find(h => h.file === 'components.html');
assert(lib.qa(comp).some(([q]) => q.includes('What to confirm before requesting component')), 'components what-to-confirm QA');
assert(comp.links.some(l => l[0] === '/manufacturers.html') && comp.links.some(l => l[0] === '/rental-emergency.html') && comp.links.some(l => l[0] === '/data.html'), 'components links manufacturers/rental/data');
const compHtml = read('components.html');
assert(compHtml.includes('What to confirm before requesting component'), 'components QA visible in source');
assert(!compHtml.includes('/directory/components/') && !compHtml.includes('14-day refund policy'), 'supplied invented URL/refund not copied');
console.log('directories-seo-aeo PASS');
