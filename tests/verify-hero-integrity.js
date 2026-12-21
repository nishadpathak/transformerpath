#!/usr/bin/env node
/* tests/verify-hero-integrity.js — Canonical stat consistency, freshness & search smoke test.
 *
 * Verifies:
 *   1. Canonical-stat consistency between homepage index.html and raw datasets.
 *   2. Freshness timestamps integrity.
 *   3. Universal search smoke testing against directory index.
 *
 * Run: node tests/verify-hero-integrity.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { publicCountLabel } = require('../lib/public-count-label');

let failures = [];
function check(label, pass, detail) {
  if (pass) {
    console.log('  ✓ ' + label);
  } else {
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
    failures.push(label + (detail ? ' :: ' + detail : ''));
  }
}

console.log('=== 1. CANONICAL STAT CONSISTENCY ===');
const STATS = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const CFG = JSON.parse(fs.readFileSync('data/config.json', 'utf8'));
const HOME = fs.readFileSync('index.html', 'utf8');

function dataStat(html, key) {
  const m = html.match(new RegExp('data-stat="' + key + '">\\s*(\\d+)'));
  return m ? +m[1] : null;
}

const homeMakersLabel = (HOME.match(/data-stat="manufacturersPublicLabel">([^<]+)/) || [])[1];
const homeMkgCountries = dataStat(HOME, 'manufacturingCountries');
const homeGrids = dataStat(HOME, 'countries');
const homeProjects = dataStat(HOME, 'projects');
const homeTenders = dataStat(HOME, 'tenders');
const homeOpenTenders = dataStat(HOME, 'openTenders');
const homeAwards = dataStat(HOME, 'awards');
const homeEvents = dataStat(HOME, 'upcomingEvents');

check('Homepage manufacturer public label matches site-stats', homeMakersLabel === publicCountLabel(STATS.manufacturers), homeMakersLabel + ' vs ' + publicCountLabel(STATS.manufacturers));
check('Homepage manufacturer public label matches config', homeMakersLabel === publicCountLabel(CFG.counters.manufacturers), homeMakersLabel + ' vs ' + publicCountLabel(CFG.counters.manufacturers));
const makerLabel = publicCountLabel(STATS.manufacturers);
if (makerLabel !== String(STATS.manufacturers)) {
  check('Homepage does not print the raw manufacturer count', !new RegExp('(?:directory of |>)' + STATS.manufacturers + '(?:<| transformer)').test(HOME));
}
check('Homepage manufacturingCountries matches site-stats', homeMkgCountries === STATS.manufacturingCountries, homeMkgCountries + ' vs ' + STATS.manufacturingCountries);
check('Homepage manufacturingCountries matches config', homeMkgCountries === CFG.counters.manufacturingCountries, homeMkgCountries + ' vs ' + CFG.counters.manufacturingCountries);
check('Homepage grids matches site-stats', homeGrids === STATS.countries, homeGrids + ' vs ' + STATS.countries);
check('Homepage projects matches site-stats', homeProjects === STATS.projects, homeProjects + ' vs ' + STATS.projects);
check('Homepage tenders matches site-stats', homeTenders === STATS.tenders, homeTenders + ' vs ' + STATS.tenders);
check('Homepage openTenders matches site-stats', homeOpenTenders === STATS.openTenders, homeOpenTenders + ' vs ' + STATS.openTenders);
check('Homepage awards matches site-stats', homeAwards === STATS.awards, homeAwards + ' vs ' + STATS.awards);
check('Homepage upcomingEvents matches site-stats', homeEvents === STATS.upcomingEvents, homeEvents + ' vs ' + STATS.upcomingEvents);
check('Homepage headline names intelligence, the directory and tenders', /<h1>Transformer industry intelligence, supplier directory and tenders<\/h1>/.test(HOME));
check('Homepage keeps the supplier, tender and learning line', /Find suppliers, track tenders and learn transformer design\./.test(HOME));
check('Homepage retains a direct, optional link to the 3D explorer', /href="power3d\.html">Open free 3D explorer<\/a>/.test(HOME));
check('Homepage no longer uses the old 3D-only hero tagline', !HOME.includes('A power transformer you can take apart in 3D'));
check('Homepage uses the 3D hero stage with static poster', HOME.includes('class="hero-stage"') && HOME.includes('power-transformer-3d-poster.jpg'));
check('Homepage progressively enhances to hero-3d (not eager iframe)', HOME.includes("src='hero-3d.html'") || HOME.includes('src="hero-3d.html"') || HOME.includes("f.src='hero-3d.html'") || HOME.includes('f.src="hero-3d.html"'));
check('Homepage loads WebGL gate', HOME.includes('tp-webgl-gate.js'));
check('Hero 3D page is present', fs.existsSync('hero-3d.html'));
check('Hero 3D gate is present', fs.existsSync('tp-webgl-gate.js'));
check('Hero 3D core script is present', fs.existsSync('tp-3d-core.js'));
check('Hero 3D power assembly is present', fs.existsSync('tp-power-assembly.js'));
check('Hero tour video is present', fs.existsSync('media/platform-features-tour.mp4'));
check('Hero tour poster is present', fs.existsSync('media/platform-features-poster.jpg'));
check('Hero CTA opens the platform tour', HOME.includes('Watch the platform tour') && HOME.includes('media/platform-features-tour.mp4'));
check('Hero 3D page has fallback poster + gate', (() => {
  const h = fs.readFileSync('hero-3d.html', 'utf8');
  return h.includes('tp-webgl-gate.js') && h.includes('data-tp-3d-poster');
})());

console.log('\n=== 2. FRESHNESS INTEGRITY ===');
const FRESH = JSON.parse(fs.readFileSync('data/freshness.json', 'utf8'));
const now = Date.now();

check('Freshness generated timestamp is valid ISO', !isNaN(Date.parse(FRESH.generated)), FRESH.generated);
check('Freshness generated timestamp is not in the future', Date.parse(FRESH.generated) <= now + 60000);

const intelSurface = (FRESH.surfaces || []).find(s => s.id === 'daily_intel');
if (intelSurface) {
  check('Daily intel refresh timestamp is valid ISO', !isNaN(Date.parse(intelSurface.last_successful_refresh)), intelSurface.last_successful_refresh);
  check('Daily intel refresh is not newer than now', Date.parse(intelSurface.last_successful_refresh) <= now + 60000);
} else {
  check('Daily intel surface present in freshness.json', false);
}

const INTEL_HTML = fs.readFileSync('intel.html', 'utf8');
check('Intel page pre-renders canonical freshness line (no Loading freshness)', !INTEL_HTML.includes('Loading freshness') && !INTEL_HTML.includes('id="freshnessLine">Loading'));
check('Intel page displays explicit refresh status (current/delayed/stale/coverage)',
  /DATA CURRENT|REFRESH DELAYED|DATA STALE|INTEL COVERAGE DELAYED|Latest sourced item/i.test(INTEL_HTML));

console.log('\n=== 3. SEARCH SMOKE TESTING ===');
const DIR = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8'));
const dirCompanies = DIR.companies || [];
const ACCS = (() => { try { return JSON.parse(fs.readFileSync('data/accessories.json', 'utf8')).suppliers || []; } catch(e) { return []; } })();
const MACHS = (() => { try { return JSON.parse(fs.readFileSync('data/machinery.json', 'utf8')).machinery || []; } catch(e) { return []; } })();
const LABS = (() => { try { return JSON.parse(fs.readFileSync('data/laboratories.json', 'utf8')).laboratories || []; } catch(e) { return []; } })();

function runSearch(query) {
  const q = String(query).toLowerCase().trim();
  const words = q.split(/\s+/).filter(Boolean);
  
  const matchedCompanies = dirCompanies.filter(e => {
    const text = (
      (e.name || '') + ' ' +
      (e.country || '') + ' ' +
      (e.region || '') + ' ' +
      (e.headquarters || '') + ' ' +
      (e.product_codes || []).join(' ') + ' ' +
      (e.capability_labels || []).join(' ') + ' ' +
      (e.voltage && e.voltage.value ? e.voltage.value : '') + ' ' +
      ((e.factories || []).map(f => (f.city || '') + ' ' + (f.country || '')).join(' '))
    ).toLowerCase();
    return words.every(w => text.includes(w));
  });

  const matchedSuppliers = ACCS.filter(s => {
    const text = (
      (s.name || '') + ' ' +
      (s.country || '') + ' ' +
      (s.categories || []).join(' ') + ' ' +
      (s.description || '') + ' ' +
      (s.products || []).join(' ') + ' ' +
      (s.product_family || '') + ' ' +
      (s.manufacturer_product_name || '') + ' ' +
      (Array.isArray(s.grades) ? s.grades.join(' ') : (s.grades || ''))
    ).toLowerCase();
    return words.every(w => text.includes(w));
  });

  const matchedMachinery = MACHS.filter(m => {
    const text = (
      (m.name || '') + ' ' +
      (m.category || '') + ' ' +
      (m.manufacturer || '') + ' ' +
      (m.machine_type || '') + ' ' +
      (m.transformer_application || '') + ' ' +
      (m.country || '')
    ).toLowerCase();
    return words.every(w => text.includes(w));
  });

  const matchedLabs = LABS.filter(l => {
    const caps = Array.isArray(l.capabilities) ? l.capabilities : Object.keys(l.capabilities || {});
    const text = (
      (l.name || '') + ' ' +
      (l.country || '') + ' ' +
      (l.city || '') + ' ' +
      caps.join(' ') + ' ' +
      (l.description || '') + ' ' +
      (l.short_circuit_capacity || '')
    ).toLowerCase();
    return words.every(w => text.includes(w));
  });

  return matchedCompanies.concat(matchedSuppliers).concat(matchedMachinery).concat(matchedLabs);
}

const testQueries = [
  '765 kV',
  'transformerboard',
  'OLTC',
  'Saudi Arabia',
  'testing laboratory',
  '400 kV transformer Europe',
  'transformer pressboard India',
  'RIP bushing 245 kV',
  'radiator UAE',
  'vertical winding machine',
  'short circuit transformer laboratory'
];

testQueries.forEach(q => {
  const results = runSearch(q);
  check('Search for "' + q + '" returns matches', results.length > 0, results.length + ' matches found');
});

console.log('\n=== SUMMARY ===');
if (failures.length === 0) {
  console.log('HERO & SEARCH INTEGRITY GATE: PASS (All checks passed)');
  process.exit(0);
} else {
  console.error('HERO & SEARCH INTEGRITY GATE: FAIL (' + failures.length + ' failure(s))');
  failures.forEach(f => console.error('  - ' + f));
  process.exit(1);
}
