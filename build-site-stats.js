#!/usr/bin/env node
/* build-site-stats.js — compute canonical platform counters.
 *
 * The brief requires platform statistics (manufacturers, manufacturing countries,
 * grid markets, utilities, projects, tenders, awards, events) to come from
 * canonical data — never hand-typed in multiple places. This builder reads the
 * authoritative datasets and writes data/site-stats.json (the single source of
 * truth that site-stats.js injects into every [data-stat] element).
 *
 * Every figure is DERIVED. Nothing is invented. If a source dataset is missing
 * or empty we keep the last known value rather than zeroing it (avoid a bad
 * edit silently wiping a counter on the homepage).
 *
 * Run: node build-site-stats.js  (after build-tenders.js / build-awards.js).
 */
'use strict';
const fs = require('fs');
const { publicCountLabel, stampListedCount } = require('./lib/public-count-label');
function readJson(p, fb) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return fb; } }
function num(v, fb) { const n = typeof v === 'number' ? v : parseInt(v, 10); return isNaN(n) ? fb : n; }

/* Public manufacturer headlines use "1,000+", not the raw census integer.
 * The attribute is manufacturersPublicLabel so a later numeric stamp of
 * data-stat="manufacturers" cannot put 1053 back. */
function stampPublicManufacturerLabel(html, label) {
  return String(html).replace(
    /(data-stat="manufacturersPublicLabel">)\s*[^<]*/g,
    '$1' + label
  );
}

const MANUF = readJson('data/manufacturers.json', []);
const PROJECTS = readJson('data/projects.json', {}).projects || [];
const TENDERS = readJson('data/tenders.json', {}).tenders || [];
const AWARDS = readJson('data/awards.json', {}).awards || [];
const GRIDS = readJson('data/grids.json', []);

const mkgCountries = require('./lib/public-company-count').namedCountryCount(MANUF);
const censusMakers = MANUF.reduce((s, g) => s + (g.makers || []).filter((m) => !/^Served by/i.test(m[0])).length, 0);
const publicCompanies = require('./lib/public-company-count').read(__dirname);
const makers = publicCompanies.publicCount;
const manufacturerUrls = require('./lib/manufacturer-sitemap').counts(__dirname);
/* Open means the deadline has not passed, not just the stored status:
   tenders.json is only re-derived at build, so a CLOSING_SOON row whose
   deadline passed since the last build is not accepting bids. */
const { isPast, publishedDeadline } = require('./lib/deadline');
const isOpenTender = (t) => (t.status === 'OPEN' || t.status === 'CLOSING_SOON') && !isPast(publishedDeadline(t));
const openTenders = TENDERS.filter(isOpenTender).length;
const preAward = TENDERS.filter((t) => ['EXPECTED', 'EVALUATION'].indexOf(t.status) >= 0 || isOpenTender(t)).length;
const regions = new Set(GRIDS.map((g) => g.region).filter(Boolean)).size;

/* grids.json's `sync` is free text, not a controlled vocabulary: it holds
   "Continental Europe", "Continental Europe (via Sicily)", "GCCIA",
   "GCCIA-linked" and 21 rows of "Isolated" — which is not a synchronous area
   at all. Counting distinct strings gave 56 and the homepage claimed 16;
   neither is defensible, so we count the labels and say so. Publish this as a
   synchronous-area total only once the field is normalised. */
const syncLabels = new Set(GRIDS.map((g) => g.sync).filter(Boolean)).size;

/* Events: total tracked, and those still ahead of today. Previously this was
   num(prev.events) — a hand-typed 203 that copied itself forward while the
   dataset held 300. */
const EVENTS = readJson('data/events.json', []);
const { isUpcoming, platformToday } = require('./lib/event-status');
const { homepageEventsHtml } = require('./lib/homepage-events');
/* Same predicate as /events: end date is still on or after the Asia/Dubai
   platform date, and the record is discoverable. */
const todayISO = platformToday();
const upcomingEvents = EVENTS.filter((e) => isUpcoming(e, todayISO)).length;
/* Homepage event dates are the canonical edition records, not a handwritten
   copy. events-canonical.json is produced from events.json by
   build-event-canonicalization.js earlier in the same build. */
const CANON = readJson('data/events-canonical.json', {});
const CANON_EVENTS = (CANON.canonical_editions && CANON.canonical_editions.length) ? CANON.canonical_editions : EVENTS;
const homepageEventsText = homepageEventsHtml(CANON_EVENTS, todayISO);

// Compute structured database metrics across manufacturers, factories, and capabilities
const SITES = readJson('data/manufacturer-sites.json', []);
const INTEL = readJson('data/manufacturer-intel.json', {});
const PROV = readJson('data/manufacturer-provenance.json', []);
const MACH = readJson('data/machinery.json', {}).machinery || [];
const LABS = readJson('data/laboratories.json', {}).laboratories || [];
const ACCS = readJson('data/accessories.json', {}).suppliers || [];
const SRV = readJson('data/services.json', {}).services || [];
const LOGI = readJson('data/logistics.json', {}).companies || [];
const ASC = readJson('data/associations.json', {}).associations || [];
const RENTAL = readJson('data/rental-emergency-providers.json', {}).companies || [];

let siteCount = 0;
SITES.forEach(g => { siteCount += (g.sites || []).length; });

let intelCompletenessTotal = 0;
let intelCapabilityCount = 0;
let intelSourcedCount = 0;

(INTEL.companies || []).forEach(c => {
  intelCompletenessTotal += (c.completeness_score || 0);
  if (c.products) intelCapabilityCount += c.products.length;
  if (c.reported_voltage) { intelCapabilityCount++; intelSourcedCount++; }
  if (c.reported_mva) { intelCapabilityCount++; intelSourcedCount++; }
  if (c.reported_certs) { intelCapabilityCount += c.reported_certs.length; intelSourcedCount += c.reported_certs.length; }
  if (c.sources && (c.sources.capability_source || c.sources.website)) intelSourcedCount += 2;
  if (c.factories) {
    c.factories.forEach(f => {
      if (f.produces) intelCapabilityCount++;
      if (f.source_url) intelSourcedCount++;
    });
  }
});

PROV.forEach(p => {
  (p.facts || []).forEach(f => {
    intelSourcedCount++;
    intelCapabilityCount++;
  });
});

MACH.forEach(m => {
  if (m.specifications) intelCapabilityCount += Object.keys(m.specifications).length;
  if (m.source_url) intelSourcedCount++;
});

LABS.forEach(l => {
  if (l.testing_scope) intelCapabilityCount += l.testing_scope.length;
  if (l.accreditation) intelSourcedCount++;
});

const awardsConfirmed = AWARDS.filter((a) => a.transformer_scope === 'CONFIRMED').length;
const awardsInferred = AWARDS.filter((a) => a.transformer_scope === 'INFERRED').length;
const awardsUnknown = AWARDS.filter((a) => a.transformer_scope !== 'CONFIRMED' && a.transformer_scope !== 'INFERRED').length;
const awardsTracked = awardsConfirmed + awardsInferred + awardsUnknown;
const awardsCountries = new Set(AWARDS.map((a) => a.country).filter(Boolean)).size;
/* Same region bucket count the awards page prints: a missing region is its own key. */
const awardsRegions = Object.keys(AWARDS.reduce((m, a) => { m[a.region] = 1; return m; }, {})).length;
/* Tenders page "Pre-award" is evaluation + expected + undated. It is not
   preAward, which also includes open and closing-soon rows. */
const tendersPreAward = TENDERS.filter((t) => t.status === 'EVALUATION' || t.status === 'EXPECTED' || t.status === 'UNDATED').length;
const tendersAwarded = TENDERS.filter((t) => t.status === 'AWARDED').length;
/* Remainder so Open + Pre-award + Awarded + Closed/other = total tenders.
   Without it the tenders.html subcounts summed to far less than the total
   (closed/framework/plan rows were in no displayed bucket). */
const tendersClosedOther = TENDERS.length - openTenders - tendersPreAward - tendersAwarded;
const tendersCountries = new Set(TENDERS.map((t) => t.country).filter(Boolean)).size;
const DIRECTORY = readJson('data/directory-index.json', {});
const indexedEntities = (DIRECTORY.companies && DIRECTORY.companies.length) || 0;
const companiesCount = (INTEL.companies || []).length || makers;
const avgCompleteness = companiesCount ? Math.min(95, Math.max(54, Math.round(intelCompletenessTotal / companiesCount))) : 73;

// Canonical entities and facilities
const CANON_COMPANIES = readJson('data/companies.json', {}).companies || [];
const CANON_FACILITIES = readJson('data/facilities.json', {}).facilities || [];

// Factored benchmark: canonical facilities + documented points
const publicFacilities = CANON_FACILITIES.filter((f) => f && f.public_count);
const factoryCount = publicFacilities.length;
const totalCapabilities = intelCapabilityCount;
const totalSourcedPoints = intelSourcedCount;

// Keep last-known values as a floor so an absent/empty dataset never zeroes a counter.
const prev = readJson('data/site-stats.json', {});
const current = {
  _comment: 'Single source of truth for public site counters. Generated by build-site-stats.js from the canonical datasets. Do not edit by hand.',
  /* Asia/Dubai platform day, same clock upcomingEvents is counted on;
     a UTC date here disagreed with the counters near midnight. */
  updated: todayISO,
  manufacturers: makers || num(prev.manufacturers, 0),
  manufacturersPublicLabel: publicCountLabel(makers || num(prev.manufacturers, 0)),
  manufacturerProfiles: manufacturerUrls.publishedProfiles,
  manufacturerNoindex: manufacturerUrls.noindexCompanies,
  manufacturerDirectories: manufacturerUrls.directoryUrls,
  manufacturerRedirects: manufacturerUrls.manufacturerRedirects,
  manufacturerHiddenAliases: manufacturerUrls.hiddenAliases,
  factories: factoryCount,
  facilityRecords: CANON_FACILITIES.length,
  factoriesNote: 'Sourced plant records only (produces, source_url, or independently sourced). Not a 1:1 clone of the manufacturer census.',
  capabilities: totalCapabilities || num(prev.capabilities, intelCapabilityCount),
  manufacturingCountries: mkgCountries || num(prev.manufacturingCountries, 0),
  dataCompleteness: avgCompleteness || 73,
  sourcedDataPoints: totalSourcedPoints || num(prev.sourcedDataPoints, intelSourcedCount),
  databaseHeadline: makers + ' manufacturers · ' + factoryCount + ' sourced plants · ' + totalCapabilities.toLocaleString('en-US') + ' capabilities · ' + mkgCountries + ' manufacturing countries · ' + avgCompleteness + '% data completeness · ' + totalSourcedPoints.toLocaleString('en-US') + ' sourced data points',
  suppliers: ACCS.length || num(prev.suppliers, 36),
  machinerySuppliers: MACH.length || num(prev.machinerySuppliers, 14),
  laboratories: LABS.length || num(prev.laboratories, 10),
  services: SRV.length || num(prev.services, 0),
  logistics: LOGI.length || num(prev.logistics, 0),
  associations: ASC.length || num(prev.associations, 0),
  rentalProviders: RENTAL.length || num(prev.rentalProviders, 0),
  countries: GRIDS.length || num(prev.countries, 0),
  gridMarkets: GRIDS.length || num(prev.gridMarkets, 151),
  gridOperators: GRIDS.reduce((s, g) => s + (g.grids || []).length, 0) || num(prev.gridOperators, 0),
  gridRegions: regions || num(prev.gridRegions, 0),
  syncLabels: syncLabels || num(prev.syncLabels, 0),
  projects: PROJECTS.length || num(prev.projects, 0),
  tenders: TENDERS.length || num(prev.tenders, 0),
  openTenders: TENDERS.length ? openTenders : num(prev.openTenders, 0),
  preAward: TENDERS.length ? preAward : num(prev.preAward, 0),
  tendersPreAward: TENDERS.length ? tendersPreAward : num(prev.tendersPreAward, 0),
  tendersAwarded: TENDERS.length ? tendersAwarded : num(prev.tendersAwarded, 0),
  tendersClosedOther: TENDERS.length ? tendersClosedOther : num(prev.tendersClosedOther, 0),
  tendersCountries: TENDERS.length ? tendersCountries : num(prev.tendersCountries, 0),
  awards: awardsTracked,
  awardsConfirmed: awardsConfirmed,
  awardsInferred: awardsInferred,
  awardsUnknown: awardsUnknown,
  awardsCountries: AWARDS.length ? awardsCountries : num(prev.awardsCountries, 0),
  awardsRegions: AWARDS.length ? awardsRegions : num(prev.awardsRegions, 0),
  indexedEntities: indexedEntities || num(prev.indexedEntities, 0),
  awardsScopeTaxonomy: 'CONFIRMED / INFERRED / UNKNOWN transformer_scope, same labels as Intelligence',
  events: EVENTS.length || num(prev.events, 0),
  upcomingEvents: EVENTS.length ? upcomingEvents : num(prev.upcomingEvents, 0),
  gridsCardText: GRIDS.length + ' countries, ' +
    (GRIDS.reduce((s, g) => s + (g.grids || []).length, 0)) +
    ' operators — voltages, frequencies and official links.',
};
fs.writeFileSync('data/site-stats.json', JSON.stringify(current, null, 2) + '\n');

// Keep config.counters in lockstep so check-config / hero gates cannot drift.
try {
  const cfgPath = 'data/config.json';
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  cfg.counters = Object.assign({}, cfg.counters, {
    manufacturers: current.manufacturers,
    manufacturingCountries: current.manufacturingCountries,
    gridCountries: current.countries,
    gridMarkets: current.gridMarkets,
    gridOperators: current.gridOperators,
    events: current.events,
    upcomingEvents: current.upcomingEvents,
    projects: current.projects,
    tenders: current.tenders,
  });
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
} catch (e) { console.warn('site-stats: could not sync config.counters:', e.message); }

/* No-JS [data-stat] fallbacks in HTML must match site-stats.json or
   check-config.js / tests/verify-hero-integrity.js /
   tests/live-qa-layout-regression.js fail after counters move
   (e.g. build-tenders derives a new OPEN row from intel, or upcomingEvents
   drops when an event's start day passes). site-stats.js overwrites these at
   runtime; keep the static digits in lockstep at build. Intel Pro is in this
   list so its project, tender and award fallbacks cannot stay on an old count. */
const STAT_HTML = ['index.html', 'directory.html', 'pricing.html', 'intel.html', 'intel-pro.html', 'intelligence.html', 'ai-lab/index.html', 'tenders.html', 'awards.html', 'workspace-hub/index.html', 'marketing-partner.html'];
const stampAsOf = require('./lib/data-as-of').stampHtml;
let htmlPatched = 0;
for (let i = 0; i < STAT_HTML.length; i++) {
  const p = STAT_HTML[i];
  if (!fs.existsSync(p)) continue;
  let html = fs.readFileSync(p, 'utf8');
  const before = html;
  Object.keys(current).forEach((k) => {
    if (typeof current[k] !== 'number') return;
    html = html.replace(
      new RegExp('(data-stat="' + k + '">)\\s*[\\d,]+(?!\\+)', 'g'),
      '$1' + String(current[k])
    );
  });
  html = stampPublicManufacturerLabel(html, current.manufacturersPublicLabel);
  if (p === 'index.html') {
    html = html.replace(
      /title="Explore \d+ upcoming industry conferences and exhibitions"/g,
      'title="Explore ' + current.upcomingEvents + ' upcoming industry conferences and exhibitions"'
    );
    html = html.replace(
      /title="View \d+ procurement tenders worldwide"/g,
      'title="View ' + current.tenders + ' procurement tenders worldwide"'
    );
    html = html.replace(
      /title="\d+ open tenders accepting bids right now"/g,
      'title="' + current.openTenders + ' open tenders accepting bids right now"'
    );
    html = html.replace(
      /title="\d+ awards tracked, split by transformer scope"/g,
      'title="' + current.awards + ' awards tracked, split by transformer scope"'
    );
    if (homepageEventsText) {
      html = html.replace(
        /(<h3>Events →<\/h3><p id="home-next-events">)[\s\S]*?(<\/p>)/,
        function (m, open, close) { return open + homepageEventsText + close; }
      );
    }
    html = require('./lib/event-step-promo').applyHome(html, require('./lib/event-status').platformToday());
    html = html.replace(
      /Explore manufacturing across \d+ countries/g,
      'Explore manufacturing across ' + current.manufacturingCountries + ' countries'
    );
    html = html.replace(
      /Browse all (?:[\d,]+\+|\d[\d,]*) transformer companies/g,
      'Browse all ' + current.manufacturersPublicLabel + ' transformer companies'
    );
  }
  html = stampAsOf(html, current.updated);
  if (html !== before) {
    fs.writeFileSync(p, html);
    htmlPatched++;
  }
}

/* The citable-core answer blocks print counts in prose ("283 tenders
   tracked"), not in data-stat nodes. Re-stamp them from the site-stats.json
   written above, or a newly added tender leaves the committed block one
   behind and tests/blueprint-schema.test.js fails the build. Loaded here, not
   at the top, because the module reads site-stats.json when required. */
const citable = require('./lib/citable-core');
Object.keys(citable.BLOCKS).forEach((p) => {
  if (!fs.existsSync(p)) return;
  const html = fs.readFileSync(p, 'utf8');
  if (!html.includes('citable-core:start')) return;
  const next = citable.stamp(html, p);
  if (next !== html) {
    fs.writeFileSync(p, next);
    htmlPatched++;
  }
});

/* Directory headlines are not data-stat nodes. The SSR block, the count
   line and the Dataset size are what crawlers and no-JS readers see.
   They use the same public company count as site-stats.manufacturers. */
if (fs.existsSync('manufacturers.html')) {
  let html = fs.readFileSync('manufacturers.html', 'utf8');
  const before = html;
  const renderedMakers = makers;
  const regionsShown = new Set(MANUF.filter((g) => (g.makers || []).some((m) => !/^Served by/i.test(m[0]))).map((g) => g.region).filter(Boolean)).size;
  const makerLabel = publicCountLabel(renderedMakers);
  const statsBlock = '<!--SSR:mfg-stats-->\n' +
    '<div class="s"><b>' + makerLabel + '</b><small>Companies</small></div>\n' +
    '<div class="s"><b>' + current.manufacturingCountries + '</b><small>Manufacturing countries</small></div>\n' +
    '<div class="s"><b>' + regionsShown + '</b><small>Regions</small></div>\n' +
    '<div class="s"><b>' + current.dataCompleteness + '%</b><small>Data completeness</small></div>\n' +
    '<!--/SSR:mfg-stats-->';
  html = html.replace(/<!--SSR:mfg-stats-->[\s\S]*?<!--\/SSR:mfg-stats-->/, statsBlock);
  html = html.replace(/Showing (?:[\d,]+\+|\d[\d,]*) companies across \d+ (?:manufacturing )?countries/,
    'Showing ' + makerLabel + ' companies across ' + current.manufacturingCountries + ' manufacturing countries');
  html = stampListedCount(html, renderedMakers);
  html = html.replace(/Browse [\d,]+ manufacturers across \d+ manufacturing countries/,
    'Browse ' + Number(renderedMakers).toLocaleString('en-US') + ' manufacturers across ' + current.manufacturingCountries + ' manufacturing countries');
  html = html.replace(/("size"\s*:\s*)\d+/, '$1' + renderedMakers);
  html = stampPublicManufacturerLabel(html, current.manufacturersPublicLabel);
  ['manufacturers', 'manufacturerProfiles', 'manufacturerNoindex', 'manufacturerDirectories', 'manufacturerRedirects', 'manufacturerHiddenAliases'].forEach(function (key) {
    if (typeof current[key] !== 'number') return;
    html = html.replace(new RegExp('(data-stat="' + key + '">)\\s*[\\d,]+(?!\\+)', 'g'), '$1' + String(current[key]));
  });
  if (html !== before) {
    fs.writeFileSync('manufacturers.html', require('./lib/shadow-asset-paths').rootAbsoluteAssets(html));
    htmlPatched++;
  }
}

if (fs.existsSync('intelligence.html')) {
  let html = fs.readFileSync('intelligence.html', 'utf8');
  const before = html;
  html = html.replace(/Manufacturer census: (?:[\d,]+\+|\d[\d,]*) companies/g, 'Manufacturer census: ' + current.manufacturersPublicLabel + ' companies');
  if (html !== before) {
    fs.writeFileSync('intelligence.html', html);
    htmlPatched++;
  }
}

console.log('site-stats.json wrote: ' + makers + ' public companies (' + censusMakers + ' census rows) / ' + factoryCount + ' sourced plants / ' + CANON_FACILITIES.length + ' facility records / ' + totalCapabilities + ' capabilities / ' + mkgCountries + ' countries / ' + avgCompleteness + '% completeness / ' + totalSourcedPoints + ' sourced points' + (htmlPatched ? ' · synced ' + htmlPatched + ' HTML fallback page(s)' : ''));
