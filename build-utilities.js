#!/usr/bin/env node
/* build-utilities.js — TransformerPath Utility Entity Pages.
 *
 * Turns the strategically-important grid operators / utilities from
 * data/grids.json into rich, indexable entity pages (T&D World-inspired), each
 * aggregating that utility's transformer-relevant context with data pulled live
 * from the census, market, grid, event and intel files — never typed.
 *
 * A utility entity page contains: overview, grid characteristics, transformer
 * voltage classes, major substations where sourced, known transformer projects,
 * relevant manufacturers (by country), recent TransformerPath intel (by region),
 * events, official procurement links, sources and last-reviewed.
 *
 * Run: node build-utilities.js  (after build-markets, before build-seo).
 */
'use strict';
const fs = require('fs');
const { splitEntityIntel } = require('./lib/entity-intel');
const outreach = require('./lib/directory-outreach');
const metaDesc = require('./lib/meta-description');
const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function slugify(s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); }
const ci = (s) => (s || '').toLowerCase();

const MANUF = JSON.parse(fs.readFileSync('data/manufacturers.json', 'utf8'));
const gridDates = require('./lib/grid-record-dates');
const GRID_DATES = gridDates.load();
const GRIDS = JSON.parse(fs.readFileSync('data/grids.json', 'utf8'));
const EVENTS = JSON.parse(fs.readFileSync('data/events.json', 'utf8'));
const INTEL = JSON.parse(fs.readFileSync('data/intel.json', 'utf8'));
const PROJECTS = (JSON.parse(fs.readFileSync('data/projects.json', 'utf8'))).projects || [];

/* ── Synchronous-area normalisation ────────────────────────────────────────
 * The census "sync" field is uncontrolled free text (56 distinct tokens). For
 * the commercially important utility pages we classify it against the canonical
 * registry (data/synchronous-areas.json). Something the registry cannot
 * confidently resolve is shown honestly as unclassified / research-needed,
 * never as a confirmed area, and is not used to derive any public count. */
const SYNC_REG = JSON.parse(fs.readFileSync('data/synchronous-areas.json', 'utf8'));
const SYNC_ALIAS = {}; const SYNC_ISO = new Set(); const SYNC_CNT = new Set();
SYNC_REG.canonical.forEach((c) => c.aliases.forEach((a) => { SYNC_ALIAS[ci(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()] = c.name; }));
(SYNC_REG.isolated_aliases || []).forEach((a) => SYNC_ISO.add(ci(a)));
(SYNC_REG.country_isolated_aliases || []).forEach((a) => SYNC_CNT.add(ci(a)));
function syncAreaLabel(raw) {
  const k = ci(raw).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!k) return 'not recorded';
  if (SYNC_ALIAS[k]) return SYNC_ALIAS[k];
  if (SYNC_ISO.has(k)) return 'Isolated grid';
  if (SYNC_CNT.has(k)) return 'Country grid (isolated / HVDC-tied)';
  return raw + ' (unclassified — research needed)';
}


// Company entity slug map (manufacturer entity graphs).
let CSMAP = {};
try { JSON.parse(fs.readFileSync('data/company-slugs.json', 'utf8')).forEach((c) => { CSMAP[c.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()] = c.slug; }); } catch (e) {}
const csl = (m) => CSMAP[String(m).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()];

// Market hub slug by country (mirrors build-markets). Allows utilities to link
// back to their market hub where one exists.
const MARKET_SLUG = { 'United Arab Emirates': 'uae', 'Saudi Arabia': 'saudi-arabia', 'India': 'india', 'China': 'china', 'United States': 'usa', 'Germany': 'germany', 'Brazil': 'brazil', 'Vietnam': 'vietnam', 'South Korea': 'south-korea', 'Japan': 'japan', 'Italy': 'italy', 'France': 'france', 'Spain': 'spain', 'Netherlands': 'netherlands', 'Poland': 'poland', 'Sweden': 'sweden', 'Chile': 'chile', 'Colombia': 'colombia', 'Peru': 'peru', 'Taiwan': 'taiwan', 'Czechia': 'czechia', 'Norway': 'norway', 'Venezuela': 'venezuela', 'Finland': 'finland', 'Nigeria': 'nigeria', 'Argentina': 'argentina', 'Egypt': 'egypt', 'Bulgaria': 'bulgaria', 'Austria': 'austria', 'Romania': 'romania', 'Uzbekistan': 'uzbekistan', 'Canada': 'canada', 'Mexico': 'mexico', 'South Africa': 'south-africa', 'Indonesia': 'indonesia', 'Thailand': 'thailand', 'Pakistan': 'pakistan', 'United Kingdom': 'united-kingdom' };
// Country page slug in manufacturers/ (census naming) for the "manufacturers in country" link.
const COUNTRY_SLUG = { 'United Arab Emirates': 'uae', 'Saudi Arabia': 'saudi-arabia', 'Oman': 'oman', 'Kuwait': 'kuwait', 'Qatar': 'qatar', 'Bahrain': 'bahrain', 'Egypt': 'egypt', 'Germany': 'germany', 'France': 'france', 'United Kingdom': 'united-kingdom', 'India': 'india', 'China': 'china', 'South Africa': 'south-africa', 'Kenya': 'kenya', 'Tanzania': 'tanzania', 'Zambia': 'zambia', 'Canada': 'canada', 'South Korea': 'south-korea' };
// Map the country names I use to the names the manufacturer census uses (the
// census uses short forms like "UAE", "Algeria", "USA" at group level).
const MANUF_COUNTRY = { 'United Arab Emirates': 'UAE', 'Saudi Arabia': 'Saudi Arabia', 'Oman': 'Oman', 'Kuwait': 'Kuwait', 'Qatar': 'Qatar', 'Bahrain': 'Bahrain', 'Egypt': 'Egypt', 'Germany': 'Germany', 'France': 'France', 'United Kingdom': 'United Kingdom', 'India': 'India', 'China': 'China', 'South Africa': 'South Africa', 'Kenya': 'Kenya', 'Tanzania': 'Tanzania', 'Zambia': 'Zambia', 'Canada': 'Canada', 'South Korea': 'South Korea', 'Algeria': 'Algeria', 'Angola': 'Angola', 'Senegal': 'Senegal' };
const mCountry = (c) => MANUF_COUNTRY[c] || c;

// The strategically important utilities, in priority order. Each record matches a
// name fragment in data/grids.json so live data (voltage, site) is pulled in.
const STRATEGIC = [
  { name: 'DEWA', country: 'United Arab Emirates', blurb: 'Dubai Electricity & Water Authority — vertically-integrated utility covering generation, transmission and distribution across Dubai, and a leading buyer of distribution transformers, power transformers and substation equipment in the Gulf.' },
  { name: 'TAQA Transmission', country: 'United Arab Emirates', blurb: 'Abu Dhabi transmission owner-operator and the northern grid spine — the 400/220 kV backbone of the Abu Dhabi grid and a key buyer of high-voltage power transformers.' },
  { name: 'SEWA', country: 'United Arab Emirates', blurb: 'Sharjah Electricity, Water & Gas Authority — the Sharjah utility, a substantial buyer of 220 kV and below distribution and power transformers.' },
  { name: 'EtihadWE', country: 'United Arab Emirates', blurb: 'Etihad Water & Electricity — Northern Emirates utility, procuring 132/33/11 kV substation, transformer and switchgear packages.' },
  { name: 'Saudi Electricity Co / National Grid SA', country: 'Saudi Arabia', blurb: 'The Saudi Electricity Company (SEC) and its National Grid operating arm — the dominant buyer of 380/110 kV power transformers, reactors and GSUs across the Kingdom under Vision 2030.' },
  { name: 'MEWRE (Ministry of Electricity & Water)', country: 'Kuwait', blurb: 'Kuwait Ministry of Electricity & Water (and Renewable Energy) — the state buyer of 400/132/11 kV transformers and substations.' },
  { name: 'KAHRAMAA', country: 'Qatar', blurb: 'Qatar General Electricity & Water Corporation — the monopolistic Qatari utility, procuring 400/132/66/11 kV transformers and substation plant.' },
  { name: 'EWA', country: 'Bahrain', blurb: 'Electricity & Water Authority (Bahrain) — the island utility, a buyer of 220/66/11 kV transformers and reactors.' },
  { name: 'OETC (Oman Grid)', country: 'Oman', blurb: 'Oman Electricity Transmission Company (OETC) — the sole transmission owner-operator in Oman, running the 400/220/132 kV grid and a key buyer of power transformers.' },

  { name: 'POWERGRID + Grid-India (NLDC)', country: 'India', blurb: 'Power Grid Corporation of India (POWERGRID) — the national transmission utility and one of the largest buyers of 765/400/220 kV power transformers and HVDC equipment in the world.' },
  { name: 'State Grid Corp of China (SGCC)', country: 'China', blurb: 'State Grid Corporation of China (SGCC) — the world\'s largest utility and transformer buyer, procuring UHV 1000 kV AC and ±1100 kV DC equipment at scale.' },
  { name: 'RTE', country: 'France', blurb: 'Réseau de Transport d\'Électricité (RTE) — the French TSO, a major buyer of 400/225 kV power transformers for grid reinforcement and interconnection.' },
  { name: 'NESO / National Grid ET', country: 'United Kingdom', blurb: 'National Energy System Operator and National Grid Electricity Transmission — the GB TSO, procuring 400/275 kV power transformers and interconnector equipment.' },
  { name: 'TenneT', country: 'Netherlands', blurb: 'TenneT — the Dutch and German TSO, a leading buyer of 380 kV power transformers and offshore-grid converter equipment.' },
  { name: 'Eskom / NTCSA', country: 'South Africa', blurb: 'Eskom and the National Transmission Company South Africa — the dominant South African utility and a buyer of 765/400 kV power transformers.' },
  { name: 'IESO / Hydro One (Ontario)', country: 'Canada', blurb: 'The Independent Electricity System Operator (IESO) and Hydro One — the Ontario market operator and transmission utility, buyers of 500/230 kV power transformers.' },
  { name: 'KEPCO / KPX', country: 'South Korea', blurb: 'Korea Electric Power Corporation (KEPCO) and Korea Power Exchange — the Korean utility and market operator, procuring 765/345 kV power transformers.' },
  { name: 'KETRACO / Kenya Power', country: 'Kenya', blurb: 'Kenya Electricity Transmission Company (KETRACO) and Kenya Power — the Kenyan transmission developer and distributor, buyers of 400/220/66 kV transformers.' },
  { name: 'TANESCO', country: 'Tanzania', blurb: 'Tanzania Electric Supply Company (TANESCO) — the national utility, procuring 400/220/132 kV transformers and substation plant.' },
  { name: 'ZESCO', country: 'Zambia', blurb: 'Zambia Electricity Supply Corporation (ZESCO) — the national utility and a buyer of 330/220/66 kV power transformers.' },
  { name: 'Sonelgaz / GRTE', country: 'Algeria', blurb: 'Sonelgaz and its transmission arm GRTE — the Algerian national utility, procuring 400/220/60 kV transformers and substation equipment.' },
  { name: 'Senelec', country: 'Senegal', blurb: 'Société Nationale d\'Électricité du Sénégal (Senelec) — the Senegalese utility, a buyer of 225/90/30 kV transformers.' },
  { name: 'RNT (Rede Nacional de Transporte)', country: 'Angola', blurb: 'Rede Nacional de Transporte de Electricidade (RNT) — the Angolan transmission utility, procuring 400/220/60 kV transformers.' },
  { name: 'EETC', country: 'Egypt', blurb: 'Egyptian Electricity Transmission Company (EETC) — the state transmission monopsonist, procuring 500/220/66 kV power transformers and substation packages.' },
];

const routes = {
  "dewa": [
    "Vendor registration guide",
    "https://www.dewa.gov.ae/en/supplier/main-services/procurement.ashx"
  ],
  "terna": [
    "Supplier qualification and registration",
    "https://www.terna.it/en/suppliers"
  ],
  "bc-hydro": [
    "BC Bid opportunities",
    "https://www.bchydro.com/work-with-us/suppliers/bid-opportunities.html"
  ],
  "hydro-quebec": [
    "Register a business",
    "https://hydroquebec.com/suppliers/becoming-supplier/business-registration.html"
  ],
  "transgrid": [
    "Supplier requirements",
    "https://www.transgrid.com.au/about-us/suppliers"
  ],
  "ntpc": [
    "Tender notices and vendor enlistment",
    "https://ntpctender.ntpc.co.in/index/"
  ],
  "statnett": [
    "Supplier qualification guidance",
    "https://www.statnett.no/en/about-statnett/become-a-supplier-to-statnett/"
  ],
  "transpower": [
    "Open tenders via GETS",
    "https://www.transpower.co.nz/our-work/industry/supplier-information"
  ],
  "uetcl": [
    "Bids and procurement notices",
    "https://uetcl.go.ug/tenders-bids/"
  ],
  "tenaga-nasional-berhad-tnb": [
    "Online supplier registration",
    "https://www.tnb.com.my/doing-business-with-tnb/suppliers/register-as-tnb-supplier"
  ],
  "amprion": [
    "Procurement information",
    "https://www.amprion.net/Suppliers/Procurement/"
  ],
  "50hertz": [
    "Supplier portal and award notices",
    "https://www.50hertz.com/en/Partners/Suppliers"
  ],
  "pse": [
    "PSE purchasing platform guidance",
    "https://www.pse.pl/przetargi/"
  ],
  "tata-power": [
    "Tender listings by contracting company",
    "https://www.tatapower.com/tender"
  ],
  "meralco": [
    "Vendor and procurement information",
    "https://www.meralco.com.ph/suppliers"
  ],
  "svenska-kraftnat": [
    "Procurement requirements",
    "https://www.svk.se/en/stakeholders-portal/procurements/"
  ],
  "nhpc": [
    "Tender notices and archives",
    "https://www.nhpcindia.com/welcome/tender?classification=5"
  ],
  "con-edison": [
    "Small business supplier programme",
    "https://www.coned.com/en/business-partners/vendor-services/seed"
  ]
};
function routeLink(key) {
  const route = routes[key];
  return route ? '<a data-track="utility_procurement_click" data-track-source="' + esc(key) + '" href="' + esc(route[1]) + '">' + esc(route[0]) + ' ↗</a>' : '';
}
function summary(text) {
  return String(text || '').split(/(?<=[.!?])\s+/).filter(s => !/from this box|HTTP 403|timed out|direct fetch|^Official .*confirmed|^Identity was previously|^(Voltage range|Capacity range|Accreditations|Parent group):\s*—/i.test(s)).join(' ');
}
function sourcing(key, role) {
  const link = routeLink(key);
  const check = /transmission/i.test(role) ? 'Check the substation voltage ratio, insulation levels, transport limits and required witness tests.' :
    /generation/i.test(role) ? 'Distinguish generator step-up from station auxiliary duty. Confirm the generator interface and outage window.' :
    /DISCOM|distribution/i.test(role) ? 'Check the distribution rating schedule, loss limits, mounting arrangement and approved factory list.' :
    /railway/i.test(role) ? 'Confirm the traction specification, approving authority and purchasing railway separately.' :
    'Confirm the contracting entity, equipment class, delivery site and qualification requirements in the notice.';
  return '<section><h2>How do I supply this organisation?</h2><p>' +
    (link ? link + ' · Official source reviewed 22 Dec 2026.' : 'Use the official organisation website to confirm its procurement route.') +
    '</p><p>' + check + ' Registration does not establish approval or an open tender.</p>' +
    '<p><a href="/approved-vendors.html">Check vendor lists</a> · <a href="/laboratories.html">Find testing laboratories</a></p></section>';
}

function buildUtility(u) {
  // Pull live data: find the country grid record + this operator.
  const gridRec = GRIDS.find((c) => ci(c.country).indexOf(ci(u.country)) >= 0);
  const op = (gridRec && (gridRec.grids || []).find((x) => ci(x[0]).indexOf(ci(u.name)) >= 0)) || [];
  const opName = op[0] || u.name;
  const opDesc = op[1] || u.blurb;
  const voltage = op[2] || '';
  const site = op[3] || '';

  const country = u.country;
  const slug = slugify(opName);
  const url = 'https://transformerpath.com/utilities/' + slug + '/';

  // Relevant manufacturers (this country's census makers -> entity / country links).
  const manuf = MANUF.find((g) => ci(g.country) === ci(mCountry(country)));
  const mkPills = (manuf ? manuf.makers.filter((m) => !/^served by/i.test(m[0])).slice(0, 14).map((m) => {
    const s = csl(m[0]);
    return s ? '<a class="tpill" href="../../manufacturers/' + s + '/">' + esc(m[0]) + '</a>' : '<span class="tpill">' + esc(m[0]) + '</span>';
  }).join(' ') : '<span style="color:var(--muted);font-size:.85rem">No transformer manufacturers recorded for this market yet.</span>');
  const mkCount = manuf ? manuf.makers.filter((m) => !/^served by/i.test(m[0])).length : 0;
  /* Census country pages exist for 84 countries; COUNTRY_SLUG names more.
     Offer the link only when the page is on disk. */
  const censusSlug = COUNTRY_SLUG[country];
  const manufCountryLink = (censusSlug && fs.existsSync('manufacturers/' + censusSlug + '.html')) ? '<a class="tpill" href="../../manufacturers/' + censusSlug + '.html">All ' + esc(country) + ' manufacturers →</a>' : '';

  // Market hub link.
  const uMarketSlug = MARKET_SLUG[country];
  const marketLink = (uMarketSlug && fs.existsSync('markets/' + uMarketSlug + '/index.html')) ? '<a class="tpill" href="../../markets/' + uMarketSlug + '/">' + esc(country) + ' market hub</a>' : '';

  // Entity intel names this operator. The rest of the regional feed is labelled
  // as regional and is not presented as news about the operator.
  const intelKey = gridRec && gridRec.region ? (ci(gridRec.region).indexOf('middle east') >= 0 || ci(gridRec.region).indexOf('gcc') >= 0 ? 'GCC' : '') : '';
  const intelPool = (INTEL[intelKey] && INTEL[intelKey].items) ? INTEL[intelKey].items : [];
  const intelSplit = splitEntityIntel(intelPool, opName);
  const intelLi = (it) => '<li style="margin:6px 0"><b style="color:var(--text);font-size:.9rem">' + esc(it.title) + '</b><p style="color:var(--muted);font-size:.84rem;margin:2px 0 0">' + esc((it.snippet || '').slice(0, 150)) + ((it.snippet || '').length > 150 ? '…' : '') + '</p></li>';
  const intelHtml = intelSplit.about.slice(0, 4).map(intelLi).join('') || '<li style="color:var(--muted)">No published intelligence evidenced as about this operator.</li>';
  const regionalHtml = intelSplit.regional.slice(0, 4).map(intelLi).join('');

  // Events in this country (from events.json).
  const evArr = Array.isArray(EVENTS) ? EVENTS : (EVENTS.events || []);
  const evMatches = evArr.filter((e) => ci((e.c || '') + (e.co || '')).indexOf(ci(country)) >= 0 || ci(e.co || '').indexOf(ci(country)) >= 0);
  const evHtml = evMatches.slice(0, 3).map((e) => '<li style="margin:6px 0"><a href="' + esc(e.u || '#') + '" target="_blank" rel="noopener" style="color:var(--accent)">' + esc(e.n) + '</a> <span style="color:var(--muted);font-size:.85rem">' + esc((e.s || '').slice(0, 10)) + ' · ' + esc((e.c || '') + ', ' + (e.co || '')) + '</span></li>').join('') || '<li style="color:var(--muted)">No confirmed transformer industry events for this market yet.</li>';

  // Related projects: match by country, and by utility name where possible.
  const projMatches = PROJECTS.filter((p) => ci(p.country || '').indexOf(ci(country)) >= 0 || ci((p.utility || '') + ' ' + (p.country || '')).indexOf(ci(opName)) >= 0);
  const projHtml = projMatches.slice(0, 4).map((p) => '<li style="margin:6px 0"><a href="../../projects/' + slugify(p.project) + '/" style="color:var(--accent)">' + esc(p.project) + '</a> <span style="color:var(--muted);font-size:.85rem">' + esc((p.status || '')) + ' · ' + ((p.transformer_requirement || 'UNKNOWN').toUpperCase()) + '</span></li>').join('') || '<li style="color:var(--muted)">No transformer-relevant project records yet for this market — see the <a href="../../projects.html" style="color:var(--accent)">projects list</a>.</li>';

  // Voltage classes (parse the operator's declared voltage + a sensible ladder).
  const vClass = voltage ? esc(voltage.split('/')[0].replace(/ kV.*/, '') + ' kV') : '';
  const odesc = opDesc;

  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(opName) + ' — Transformer Procurement & Grid Profile | TransformerPath</title>' +
    '<meta name="description" content="' + esc(opName) + ' (' + esc(country) + ') — grid characteristics, transformer voltage classes, relevant manufacturers, TransformerPath intel and events. ' + esc(odesc.slice(0, 140)) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(opName) + ' — Transformer Grid Profile"><meta property="og:url" content="' + url + '">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="index,follow">' +
    '<link rel="stylesheet" href="../../style.css"><link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
    '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: opName, url: site || url, description: 'Transmission / distribution utility operating in ' + country + '.', address: { '@type': 'PostalAddress', addressCountry: country } }) + '</script>' +
    '<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 90px}.c-wrap h1{font-size:1.8rem;color:var(--ink)}.c-wrap .lead{color:var(--muted);font-size:1rem;max-width:760px}.c-wrap h2{font-size:1.25rem;color:var(--ink);margin-top:26px}.c-wrap .evmeta{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:.9rem;color:var(--muted);margin:6px 0 16px}.c-wrap .evmeta b{color:var(--text)}.c-wrap .tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.74rem;color:var(--text);margin:3px 4px 3px 0}.c-wrap ul{padding-left:20px;line-height:1.7}</style>' +
    '</head>\n<body>\n' + HEAD + '\n<main class="c-wrap">' +
    /* The breadcrumb used to fall back to slugify(country), inventing a market
       URL for countries that have no hub — 10 dead links. Link only when the
       page is really there; otherwise show the country as plain text. */
    '<nav style="font-size:.8rem;color:var(--muted);margin-bottom:12px"><a href="../../grids.html" style="color:var(--accent)">Grids</a> › ' +
    (uMarketSlug && fs.existsSync('markets/' + uMarketSlug + '/index.html')
      ? '<a href="../../markets/' + uMarketSlug + '/" style="color:var(--accent)">' + esc(country) + '</a>'
      : esc(country)) + ' › ' + esc(opName) + '</nav>' +
    '<h1>' + esc(opName) + '</h1>' +
    '<div class="evmeta"><span><b>Country</b> ' + esc(country) + '</span>' + (voltage ? '<span><b>Top voltage</b> ' + esc(voltage) + '</span>' : '') + ((gridRec && gridRec.region) ? '<span><b>Region</b> ' + esc(gridRec.region) + '</span>' : '') + (site ? '<span><a href="' + esc(site) + '" target="_blank" rel="noopener" style="color:var(--accent)">Official site ↗</a></span>' : '') + '</div>' +
    '<p class="lead">' + esc(odesc) + '</p>' +
    sourcing(slugify(u.slug || u.name), '') +
    '<h2>Overview</h2><p style="line-height:1.7;color:var(--text)">' + esc(u.blurb) + '</p>' +
    '<h2>Grid characteristics</h2><ul>' +
    '<li><b>Operating region:</b> ' + esc(country) + (gridRec && gridRec.region ? ' — ' + esc(gridRec.region) : '') + '</li>' +
    '<li><b>System frequency:</b> ' + esc((gridRec && gridRec.freq) || '50') + ' Hz</li>' +
    '<li><b>Synchronous area:</b> ' + esc(syncAreaLabel(gridRec && gridRec.sync)) + '</li>' +
    '<li><b>Top voltage class:</b> ' + esc(voltage || '—') + '</li>' +
    '</ul>' +
    '<h2>Transformer &amp; substation profile</h2><ul>' +
    '<li><b>Highest voltage class in this market:</b> ' + esc(voltage || '—') + '</li>' +
    '<li><b>Transformer demand driver:</b> ' + esc(odesc) + '</li>' +
    '<li><b>Procurement notes:</b> Utilities in this market procure against national grid codes and international standards — verify the governing standard before a tender.</li>' +
    '</ul>' +
    '<h2>Relevant manufacturers</h2><p style="color:var(--muted);font-size:.94rem;margin:4px 0 8px">' + mkCount + ' transformer makers recorded in the ' + esc(country) + ' census — power, distribution and dry-type. Verify capability before a decision.</p><div style="margin:4px 0 8px">' + mkPills + '</div>' + (manufCountryLink ? '<div style="margin-top:8px">' + manufCountryLink + '</div>' : '') +
    '<h2>Market context</h2><div>' + (marketLink || '<span style="color:var(--muted);font-size:.85rem">Market hub not yet built for this country.</span>') + '</div>' +
    '<h2>Latest intelligence about this operator</h2><ul>' + intelHtml + '</ul>' +
    (regionalHtml ? '<h2>Regional intel</h2><p style="color:var(--muted);font-size:.84rem;margin:4px 0 8px">Same regional feed. These items do not name this operator.</p><ul>' + regionalHtml + '</ul>' : '') +
    '<h2>Related projects</h2><ul>' + projHtml + '</ul>' +
    '<h2>Upcoming events</h2><ul>' + evHtml + '</ul>' +
    '<p style="font-size:.78rem;color:var(--muted);margin-top:8px">' + esc(gridDates.censusLabel(GRID_DATES)) + '. ' + esc(gridDates.operatorLabel(opName, GRID_DATES)) + '. Sources: official utility / operator filings and public announcements; maintained encyclopedia-style from the TransformerPath grid census. Report a <a href="mailto:hello@transformerpath.com?subject=Grid%20census%20correction" style="color:var(--accent)">correction</a>.</p>' +
    '<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:16px 18px;text-align:center;margin-top:24px"><b style="color:var(--text)">Supply this utility</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Submit a transformer requirement and TransformerPath will match it against the ' + esc(country) + ' and regional manufacturing base.</p>' +
    '<a class="btn btn-amber" href="../../rfq.html" data-track="rfq_started" data-track-utility="' + esc(opName) + '">Submit an RFQ</a> <a class="btn btn-outline btn-sm" href="../../list-company.html" data-track="supplier_claim_started" data-track-utility="' + esc(opName) + '">Are you a supplier here? Get Verified →</a></div>' +
    '</main>\n' + FOOT + '\n<script src="../../analytics.js" defer></script>\n</body>\n</html>';
}

fs.mkdirSync('utilities', { recursive: true });
let built = 0;
STRATEGIC.forEach((u) => {
  try {
    const slug = slugify(u.slug || u.name);
    fs.mkdirSync('utilities/' + slug, { recursive: true });
    fs.writeFileSync('utilities/' + slug + '/index.html', buildUtility(u));
    built++;
  } catch (e) { console.error('!! ' + u.name + ' failed: ' + e.message); }
});
console.log('utility entity pages:', built);

let EXTRA_UTILITIES = [];
try {
  EXTRA_UTILITIES = JSON.parse(fs.readFileSync('data/utility-listings.json', 'utf8')).companies || [];
} catch (e) { EXTRA_UTILITIES = []; }
const strategicSlugs = {};
STRATEGIC.forEach(function (u) { strategicSlugs[slugify(u.slug || u.name)] = 1; });
const extraUtilities = EXTRA_UTILITIES.filter(function (row) { return row && row.slug && !strategicSlugs[row.slug]; });
extraUtilities.forEach(function (row) {
  const url = 'https://transformerpath.com/utilities/' + row.slug + '/';
  const country = outreach.publicCountry(row.country);
  const loc = country === 'GCC' ? 'GCC' : [row.state, country].filter(Boolean).join(', ');
  const page = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(row.name) + ' — Utility listing | TransformerPath</title>' +
    '<meta name="description" content="' + esc(metaDesc.metaDescription(outreach.scrubPublic(summary(row.description)), metaDesc.profileFallback({ name: row.name, category: 'utility listing', city: row.city, country: country }))) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta name="robots" content="index,follow">' +
    '<link rel="stylesheet" href="../../style.css"><link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
    '</head><body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap" style="max-width:900px;margin:0 auto;padding:44px 20px 88px">' +
    '<nav style="font-size:.8rem;color:var(--muted)"><a href="../../utilities.html">Utilities</a> › ' + esc(row.name) + '</nav>' +
    '<h1>' + esc(row.name) + '</h1>' +
    '<p>' + esc(metaDesc.visibleText(outreach.scrubPublic(summary(row.description)))) + '</p>' +
    '<p><strong>Directory role:</strong> ' + esc(outreach.scrubPublic(row.category === 'DISCOM' ? 'Distribution utility' : row.category)) + '</p>' +
    sourcing(row.slug, row.category || '') +
    '<p>Location: ' + esc(loc || '—') + (row.website ? ' · <a href="' + esc(row.website) + '">Official website</a>' : '') + '</p>' +
    (row.source ? '<p style="font-size:.85rem;color:var(--muted)">Source: ' +
      (/^https?:\/\//i.test(row.source) ? '<a href="' + esc(row.source) + '">Official evidence</a>' : esc(row.source)) +
      '. Checked ' + esc(row.last_verified || '—') + '.</p>' : '') +
    '</main>\n' + FOOT + '\n</body></html>\n';
  if (outreach.leaked(page) || outreach.leakedPlace(page)) throw new Error('outreach or place flag leaked into utility profile ' + row.slug);
  fs.mkdirSync('utilities/' + row.slug, { recursive: true });
  fs.writeFileSync('utilities/' + row.slug + '/index.html', page);
});
console.log('extra utility listings:', extraUtilities.length);

/* ── Worldwide Utilities index (/utilities): region → country → profile ───────
 * Lists every built utility profile grouped by region and country, so /utilities
 * resolves (it was 404) and readers can navigate to procurement profiles
 * worldwide. No fabricated data: groups by the existing profile's country and
 * the grid census region. */
// Each roster includes its evidence page. Rows: name, location, optional alias.
function censusIndex() {
  const groups = JSON.parse(fs.readFileSync('data/utility-census.json','utf8'));
  const seen = new Set();
  const sections = groups.map(({title, source, rows}) => {
    if (!title || !/^https:\/\//.test(source) || !rows.length) throw Error('Invalid roster: ' + title);
    const items = rows.map(([name, location, alias]) => {
      const key = [name, location].join('|').toLowerCase();
      if (!name || !location || seen.has(key)) throw Error('Invalid census entry: ' + key);
      seen.add(key);
      return '<li style="padding:5px 0"><strong>' + esc(name) + '</strong>' +
        (alias && alias !== name ? ' (' + esc(alias) + ')' : '') + ' · ' + esc(location) + '</li>';
    });
    return '<details data-roster="' + esc(title) + '" style="padding:8px 0"><summary style="cursor:pointer">' +
      esc(title) + ' · <span>' + items.length + '</span></summary><a href="' + esc(source) +
      '">View source list</a><ul>' + items.join('') + '</ul></details>';
  });
  return '<section id="utilityCensus"><h2>Worldwide utility census · ' + seen.size +
    ' listings</h2><p>Search by utility, city, state or market. These source lists cover selected markets and can overlap profiles and grid records. Locations are not service boundaries. Confirm current ownership and purchasing authority before quoting.</p>' +
    sections.join('') + '</section>';
}
function gridReference() {
  const records = [];
  GRIDS.forEach((market, i) => market.grids.forEach(([name, description, voltage, website], j) => {
    const context = [market.region, market.country, market.freq && market.freq + ' Hz', voltage, market.sync].filter(Boolean).join(' · ');
    const title = /^https?:\/\//i.test(website || '') ? '<a class="u-name" href="' + esc(website) + '">' + esc(name) + '</a>' : esc(name);
    records.push('<article class="u-row" data-grid-key="' + i + '-' + j + '" data-search="grid ' + esc(context) + '">' +
      '<strong>' + esc(market.country) + '</strong> · ' + title + '<div class="u-blurb">' + esc(description) + '</div><div class="u-blurb">' + esc(context) + '</div></article>');
  }));
  return '<details class="u-group" id="gridReference"><summary style="cursor:pointer;padding:16px 0">Grid reference · ' + GRIDS.length + ' markets · ' + records.length +
    ' records</summary><p>Includes interconnected systems and operator groups. Records may overlap utility profiles and are not additional buyers. Grid voltages are not transformer specifications.</p>' + records.join('') + '</details>';
}
function filterUtilities() {
  const bar = document.getElementById('utilityFilters');
  const rows = Array.from(document.querySelectorAll('.u-row[data-search]'));
  const terms = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().split(/\s+/);
  const census = document.getElementById('utilityCensus');
  const rosters = Array.from(census.querySelectorAll('details'), section => ({
    section, counter: section.querySelector('span'),
    entries: Array.from(section.querySelectorAll('li'), item => ({
      item, label: terms(section.dataset.roster + ' ' + item.textContent).join(' ')
    }))
  }));
  function update() {
    const words = terms(bar.querySelector('[type=search]').value);
    const only = bar.querySelector('[type=checkbox]').checked;
    let count = 0, grids = 0, listings = 0;
    rosters.forEach(({section, counter, entries}) => {
      let matches = 0;
      entries.forEach(({item, label}) => {
        const show = !only && words.every(w => label.includes(w));
        item.hidden = !show;
        if (show) matches++;
      });
      counter.textContent = matches;
      section.hidden = !matches;
      section.open = Boolean(words[0] && matches);
      listings += matches;
    });
    census.hidden = !listings;
    rows.forEach(row => {
      const text = terms(row.dataset.search + ' ' + row.textContent).join(' ');
      const show = (!only || row.querySelector('[data-track="utility_procurement_click"]')) && words.every(w => text.includes(w));
      row.style.display = show ? '' : 'none';
      if (show) row.dataset.gridKey ? grids++ : count++;
    });
    document.querySelectorAll('.u-country,.u-group').forEach(group => {
      group.style.display = Array.from(group.querySelectorAll('.u-row')).some(row => row.style.display !== 'none') ? '' : 'none';
    });
    document.getElementById('gridReference').open = Boolean(words[0] && grids);
    bar.querySelector('output').textContent = listings || count || grids ? listings + ' listings · ' + count + ' profiles · ' + grids + ' grid records' : 'No matches. Clear the search or uncheck the filter.';
  }
  bar.addEventListener('input',update);
  bar.hidden = false;
  update();
}
(function utilitiesIndex() {
  const REGION_ORDER = ['Middle East', 'Europe', 'Asia', 'East Asia', 'South Asia', 'North America', 'Latin America', 'Africa', 'Oceania'];
  const regionByCountry = {};
  const countryRegion = {};
  const additionalRegions = {
    "Belize": "Caribbean & Central America",
    "Barbados": "Caribbean & Central America",
    "Grenada": "Caribbean & Central America",
    "Dominica": "Caribbean & Central America",
    "Saint Vincent and the Grenadines": "Caribbean & Central America",
    "Tonga": "Oceania",
    "Samoa": "Oceania",
    "Solomon Islands": "Oceania",
    "Palau": "Oceania",
    "Liberia": "Africa",
    "The Gambia": "Africa",
    "United States": "North America"
  };
  Object.entries(additionalRegions).forEach(([country, region]) => { countryRegion[ci(country)] = region; });
  GRIDS.forEach(function (g) { countryRegion[ci(g.country)] = g.region; regionByCountry[g.region] = regionByCountry[g.region] || []; });

  const rows = [];
  const grouped = {}; // region -> [{country, items: []}]
  STRATEGIC.forEach(function (u) {
    const country = u.country;
    const region = countryRegion[ci(country)] || 'Other';
    const slug = slugify(u.slug || u.name);
    (grouped[region] = grouped[region] || {});
    if (!grouped[region][country]) grouped[region][country] = [];
    grouped[region][country].push({ name: u.name, country: country, slug: slug, blurb: (u.blurb || '').slice(0, 120) });
  });
  extraUtilities.forEach(function (row) {
    const country = outreach.publicCountry(row.country) || 'Other';
    const region = country === 'GCC' ? 'Middle East' : (countryRegion[ci(country)] || 'Other');
    (grouped[region] = grouped[region] || {});
    if (!grouped[region][country]) grouped[region][country] = [];
    grouped[region][country].push({ name: row.name, country: country, slug: row.slug, role: outreach.scrubPublic(row.category === 'DISCOM' ? 'DISCOM distribution utility' : row.category || ''), blurb: outreach.scrubPublic(summary(row.description)).slice(0, 120) });
  });
  const utilityCount = STRATEGIC.length + extraUtilities.length;

  const regions = Object.keys(grouped);
  regions.sort(function (a, b) {
    const ia = REGION_ORDER.indexOf(a); const ib = REGION_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const blocks = regions.map(function (region) {
    const countries = Object.keys(grouped[region]).sort();
    const countryRows = countries.map(function (country) {
      const items = grouped[region][country].map(function (p) {
        return '<div class="u-row" data-search="' + esc([region,country,p.name,p.blurb,p.role].join(' ')) + '"><a class="u-name" href="utilities/' + esc(p.slug) + '/">' + esc(p.name) + '</a><div class="u-blurb">' + esc(p.blurb) + (routes[p.slug] ? '<br>' + routeLink(p.slug) : '') + '</div></div>';
      }).join('');
      return '<div class="u-country"><b class="u-cname">' + esc(country) + '</b>' + items + '</div>';
    }).join('');
    return '<div class="u-group"><div class="region-h">' + esc(region) + '</div>' + countryRows + '</div>';
  }).join('');

  const html = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Transformer Utilities &amp; Grid Operators — Global Index | TransformerPath</title>' +
    '<meta name="description" content="A worldwide index of transmission & distribution utilities, grid operators and TSOs that procure transformers — by region and country, with transformer procurement profiles and grid characteristics.">' +
    '<link rel="canonical" href="https://transformerpath.com/utilities.html"><meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath"><meta property="og:title" content="Transformer Utilities &amp; Grid Operators — Global Index"><meta property="og:url" content="https://transformerpath.com/utilities.html"><meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0d1b2e">' +
    '<link rel="icon" type="image/svg+xml" href="brand/favicon.svg"><link rel="icon" href="brand/favicon.ico" sizes="any"><link rel="stylesheet" href="style.css?v=13"><link rel="stylesheet" href="tp-nav.css?v=13"><style>' +
    '.u-wrap{max-width:1000px;margin:0 auto;padding:44px 20px 90px}.u-wrap h1{font-size:2rem;color:var(--ink)}.u-wrap .lead{color:var(--muted);font-size:1.02rem;max-width:820px;margin:8px 0 26px}.region-h{font-size:1.05rem;font-weight:800;color:var(--ink);text-transform:uppercase;letter-spacing:.05em;margin:26px 0 8px;padding-bottom:6px;border-bottom:1px solid var(--border)}.u-country{margin:8px 0 16px}.u-cname{display:block;font-size:.92rem;font-weight:800;color:var(--accent);margin:10px 0 4px;text-transform:uppercase;letter-spacing:.03em}.u-row{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:8px}.u-row .u-name{color:var(--text);font-weight:700;font-size:.96rem;text-decoration:none}.u-row .u-name:hover{color:var(--accent)}.u-row .u-blurb{color:var(--muted);font-size:.82rem;margin-top:4px}</style></head><body>\n' +
    HEAD + '\n<main id="main" tabindex="-1" class="u-wrap">' +
    '<h1>Transformer <span style="color:var(--accent)">Utilities</span> &amp; Grid Operators</h1>' +
    '<p class="lead">Find electricity utilities, grid operators and purchasing bodies by market. A network operator is not always the contracting authority. Check the named buyer and deadline in the original notice.</p>' +
    '<div class="u-counts" style="display:flex;flex-wrap:wrap;gap:14px;margin:0 0 8px"><div class="s" style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 18px;text-align:center;min-width:110px"><b style="color:var(--text);font-size:1.4rem;display:block">' + utilityCount + '</b><small style="color:var(--muted);font-size:.78rem;font-weight:600">Utility profiles</small></div><div class="s" style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 18px;text-align:center;min-width:110px"><b style="color:var(--text);font-size:1.4rem;display:block">' + Object.keys(grouped).length + '</b><small style="color:var(--muted);font-size:.78rem;font-weight:600">Regions</small></div><div class="s" style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 18px;text-align:center;min-width:110px"><b style="color:var(--text);font-size:1.4rem;display:block">' + new Set(STRATEGIC.map(function (u) { return u.country; }).concat(extraUtilities.map(function (row) { return outreach.publicCountry(row.country); }))).size + '</b><small style="color:var(--muted);font-size:.78rem;font-weight:600">Countries</small></div></div>' +
    '<div id="utilityFilters" hidden style="margin:18px 0"><label>Search utilities <input type="search" placeholder="Name, city, market or role" style="max-width:100%;padding:8px"></label> <label><input type="checkbox"> Official procurement links only</label> <output aria-live="polite"></output></div>' +
    censusIndex() + blocks + gridReference() +
    '<script>(' + filterUtilities.toString() + ')()</script>' +
    '<p style="font-size:.8rem;color:var(--muted);margin-top:22px">Profiles are informational and compiled from public utility / operator filings and announcements; coverage grows with the grid census. Report a <a href="mailto:hello@transformerpath.com?subject=Utilities%20correction" style="color:var(--accent)">correction</a>.</p>' +
    '</main>\n' + FOOT + '\n<script src="analytics.js" defer></script>\n</body>\n</html>';
  fs.writeFileSync('utilities.html', require('./lib/shadow-asset-paths').rootAbsoluteAssets(html));
  console.log('utilities.html wrote (worldwide index, ' + utilityCount + ' profiles / ' + Object.keys(grouped).length + ' regions)');
})();
