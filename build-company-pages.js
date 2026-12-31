#!/usr/bin/env node
/* build-company-pages.js — per-manufacturer entity pages (the relationship graph).
 *
 * Builds ONE page per transformer manufacturer in the census, at
 * /manufacturers/<company>/ — an independent industry-database entry, not a
 * company impersonation. Each page assembles:
 *   - identity (country, city, region) + official website + verification status
 *   - transformer capabilities (types) + tier enrichments (MVA/kV/regions/certs/source)
 *   - RELATED COMPONENTS / APPLICATIONS / MARKET / COUNTRY (auto from type+country)
 *   - latest TransformerPath Intel (region/country-matched) + upcoming events
 *   - a conservative Organization/WebPage/Breadcrumb schema (never asserts
 *     ownership/affiliation; the official URL is referenced, not claimed)
 *   - RFQ + "claim your profile" conversion loop
 *
 * Indexability (lib/listing-richness.js):
 *   index,follow — every census manufacturer profile (FIX-ALL 2026-12-26:
 *   the old no-website / thin-listing noindex hid 136 profiles).
 *   noindex,follow — alias redirect stubs only (redirects, not pages).
 * Run: node build-company-pages.js  (part of the Netlify build command, BEFORE build-seo).
 */
'use strict';
const fs = require('fs');
const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const STATED_PROFILES = (function () {
  try { return JSON.parse(fs.readFileSync('data/stated-profiles.json', 'utf8')); }
  catch (e) { return {}; }
})();
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const { evidenceBadge, facilityBadge } = require('./lib/provenance-badge');
const { sourcingOnHold } = require('./lib/sourcing-holds');
function slugify(s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); }
const ci = function (s) { return (s || '').toLowerCase(); };
const norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' '); };

const { resolveCompanyAlias, norm: aliasNorm, slugify: censusSlug } = require('./lib/company-aliases');
const { ensureLegalFooter } = require('./lib/legal-footer');
const exhibitorTags = require('./lib/exhibitor-tags');
const epFloor = require('./lib/ep-shanghai-floor');
const eventBadges = require('./event-badges');
const headOffice = require('./lib/head-office');
const HEAD_OFFICES = headOffice.load(__dirname);
const companyParents = require('./lib/company-parents');
const manufacturerSpecs = require('./lib/manufacturer-specs');
const declaredOrigin = require('./lib/declared-origin');
const { statedPlace, listedWhere } = require('./lib/stated-place');
const { countryCode } = require('./lib/seo-schema');
const DECLARED_BY_SLUG = declaredOrigin.bySlug(declaredOrigin.load(__dirname));
const SPEC_BY_SLUG = {};
(manufacturerSpecs.load(__dirname).companies || []).forEach(function (c) { if (c && c.slug) SPEC_BY_SLUG[c.slug] = c; });
const { isUpcoming, platformToday } = require('./lib/event-status');
const { splitEntityIntel, fold: foldEntity } = require('./lib/entity-intel');
const listingRichness = require('./lib/listing-richness');
const paidListings = require('./lib/paid-listings');
const claimListing = require('./lib/claim-listing');
const availability = require('./lib/availability');
const AVAILABILITY = availability.load();
const buyerPageCopy = require('./lib/buyer-page-copy');
const listingMedia = require('./lib/listing-media');
const PAID_LISTINGS = paidListings.load();
const LISTING_MEDIA = (function () { try { return JSON.parse(fs.readFileSync('data/listing-media.json', 'utf8')); } catch (e) { return { profiles: [] }; } })();
function listingMediaHtml(slug) {
  return listingMedia.render(listingMedia.collect(slug, {
    listings: (PAID_LISTINGS && PAID_LISTINGS.listings) || [],
    profiles: (LISTING_MEDIA && LISTING_MEDIA.profiles) || []
  }));
}
const MANUF = JSON.parse(fs.readFileSync('data/manufacturers.json', 'utf8'));
const TIERS = JSON.parse(fs.readFileSync('data/manufacturer-tiers.json', 'utf8'));
const EVENTS = JSON.parse(fs.readFileSync('data/events.json', 'utf8'));
const INTEL = JSON.parse(fs.readFileSync('data/intel.json', 'utf8'));
const INTEL_ARTICLE_PATH = (() => { try { const doc = JSON.parse(fs.readFileSync('data/intel-item-pages.json', 'utf8')); return Object.fromEntries((doc.source_items || []).filter(it => it.url && /^\/intel\/\d{4}\/\d{2}\/[a-z0-9-]+\/$/.test(it.path)).map(it => [it.url, it.path])); } catch (e) { return {}; } })();
const STATS = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const CS = require('./data/site-stats.json');
// Company → Brand → Site inventory (internal; grouped by shared website).
const SITES = JSON.parse(fs.readFileSync('data/manufacturer-sites.json', 'utf8'));
function normUrl(u) { return String(u || '').replace(/^https?:\/\//, '').replace(/\/+$/, '').toLowerCase().trim(); }
const SITE_GROUP = {};
SITES.forEach(function (g) { SITE_GROUP[normUrl(g.url)] = g; });
// Company-specific, sourced developments from TransformerPath Daily Intel.
const DEVELOPMENTS = JSON.parse(fs.readFileSync('data/company-developments.json', 'utf8'));
const DEV_BY_NAME = {};
DEVELOPMENTS.forEach(function (d) { DEV_BY_NAME[norm(d.name)] = d; });
// Source-provenance facts (single-field, never a combined MVA+kV capability).
const PROV = JSON.parse(fs.readFileSync('data/manufacturer-provenance.json', 'utf8'));
const PROV_BY_NAME = {};
PROV.forEach(function (p) { PROV_BY_NAME[norm(p.name)] = p; });
// Typed, source-backed event timeline (orders, factory expansions, ownership,
// rebranding, approvals). Generated by build-intelligence.js from Daily Intel.
const BI_EVENTS = JSON.parse(fs.readFileSync('data/entity-events.json', 'utf8'));
const EVENTS_BY_NAME = {};
Object.keys(BI_EVENTS.companies_events || {}).forEach(function (k) { EVENTS_BY_NAME[norm(k)] = BI_EVENTS.companies_events[k]; });
const EVT_TYPE_LABEL = BI_EVENTS.types || {};
// Source-backed verified manufacturing facilities (from deep-research intel store).
const INTEL_STORE = (function () { try { return JSON.parse(fs.readFileSync('data/manufacturer-intel.json', 'utf8')); } catch (e) { return null; } })();
const INTEL_BY_SLUG = {};
const INTEL_BY_NAME = {};
if (INTEL_STORE && INTEL_STORE.companies) {
  INTEL_STORE.companies.forEach(function (c) {
    if (c.slug) INTEL_BY_SLUG[c.slug] = c;
    if (c.name) INTEL_BY_NAME[norm(c.name)] = c;
  });
}
const COMPONENTS = { 'transformer-bushings': 'Transformer bushings', 'on-load-tap-changers': 'On-load tap changers', 'transformer-cooling': 'Cooling systems', 'insulation-materials': 'Insulation materials', 'conductors-and-core': 'Conductors & core steel', 'oil-fluids-preservation': 'Oil & preservation', 'protection-monitoring': 'Protection & monitoring', 'tank-and-mechanical': 'Tank & mechanical' };
const APPS = { 'utilities-grid': 'Utilities & Grid', 'renewables': 'Renewable Energy', 'data-centres': 'Data Centres', 'hvdc': 'HVDC & Converters', 'solar': 'Solar PV', 'bess': 'Battery Storage', 'offshore-wind': 'Offshore Wind', 'mining-metals': 'Mining & Metals', 'oil-gas': 'Oil, Gas & Energy', 'railways': 'Railways & Metro', 'cement-industrial': 'Cement & Industrial' };

// type -> related components / applications
const TYPE_COMPS = { PT: ['transformer-bushings', 'on-load-tap-changers', 'transformer-cooling', 'insulation-materials', 'protection-monitoring'], DT: ['transformer-bushings', 'transformer-cooling', 'oil-fluids-preservation', 'conductors-and-core'], DRY: ['insulation-materials', 'transformer-cooling', 'conductors-and-core'] };
const TYPE_APPS = { PT: ['utilities-grid', 'hvdc', 'renewables'], DT: ['data-centres', 'renewables', 'utilities-grid'], DRY: ['data-centres', 'renewables', 'railways'] };

// manufacturer country (census name) -> market hub slug (only where a hub exists)
const COUNTRY_MARKET = { 'uae': 'uae', 'united arab emirates': 'uae', 'saudi arabia': 'saudi-arabia', 'india': 'india', 'china': 'china', 'usa': 'usa', 'united states': 'usa', 'germany': 'germany', 'türkiye': 'turkiye', 'turkey': 'turkiye', 'brazil': 'brazil', 'vietnam': 'vietnam', 'south korea': 'south-korea', 'korea': 'south-korea', 'japan': 'japan', 'italy': 'italy', 'france': 'france', 'spain': 'spain', 'netherlands': 'netherlands', 'poland': 'poland', 'sweden': 'sweden', 'chile': 'chile', 'colombia': 'colombia', 'peru': 'peru', 'taiwan': 'taiwan', 'czechia': 'czechia', 'norway': 'norway', 'venezuela': 'venezuela', 'finland': 'finland', 'nigeria': 'nigeria', 'argentina': 'argentina', 'egypt': 'egypt', 'bulgaria': 'bulgaria', 'austria': 'austria', 'romania': 'romania', 'uzbekistan': 'uzbekistan', 'canada': 'canada', 'mexico': 'mexico', 'south africa': 'south-africa', 'indonesia': 'indonesia', 'thailand': 'thailand', 'pakistan': 'pakistan', 'united kingdom': 'united-kingdom' };
const COUNTRY_ALIAS = { 'türkiye': 'turkey', 'turkey': 'türkiye', 'uae': 'united arab emirates', 'united arab emirates': 'uae', 'usa': 'united states', 'united states': 'usa' };

function tierFor(name) { const n = norm(name); return TIERS.find(function (t) { return norm(t.name) === n; }); }
// country -> country-page slug (census naming), with aliases for tier-added companies.
const COUNTRY_PAGE = { 'usa': 'usa', 'united states': 'usa', 'united states of america': 'usa', 'usa (united states)': 'usa', 'türkiye': 'turkiye', 'turkey': 'turkiye', 'uae': 'uae', 'united arab emirates': 'uae' };
MANUF.forEach(function (g) { COUNTRY_PAGE[ci(g.country)] = slugify(g.country); });
function pageSlugFor(country) { const k = ci(country); if (COUNTRY_PAGE[k]) return COUNTRY_PAGE[k]; return country && MANUF.some(function (g) { return ci(g.country) === k; }) ? slugify(country) : ''; }

// ── Assemble company records ──
// Alias-collapse historical / short legal names onto one canonical entity
// (e.g. "CG Power" → "CG Power and Industrial Solutions") so we never publish
// two public identities for the same operating company.
const records = {}; const seen = {};
function canonicalKey(rawName) {
  const alias = resolveCompanyAlias(rawName);
  // Use alias-module norm (& → "and") so "CG Power & …" and "CG Power and …" share a key.
  return aliasNorm(alias.name);
}
function mergeTypes(a, b) {
  const out = [];
  (a || []).concat(b || []).forEach(function (t) { if (t && out.indexOf(t) < 0) out.push(t); });
  return out;
}
MANUF.forEach(function (g) {
  g.makers.forEach(function (x) {
    if (/^Served by/i.test(x[0])) return; // not a company
    const rawName = x[0].trim();
    const alias = resolveCompanyAlias(rawName);
    const name = alias.name;
    const key = canonicalKey(rawName);
    const types = String(x[3] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (seen[key] && records[key]) {
      // Same canonical company seen again (short name / second country row):
      // keep the richer display name + URL; union types; never invent a 2nd page.
      const prev = records[key];
      // A later row that is the company's own name replaces the country and
      // city taken from an earlier plant alias. A plant alias does not replace
      // a head office already taken from that own-name row. Sourced head
      // offices in data/head-offices.json are applied after this pass.
      if (headOffice.canonicalRowReplacesAliasHq(prev.fromAlias, alias.aliased)) {
        prev.name = name;
        prev.country = g.country;
        prev.region = g.region;
        prev.flag = g.flag;
        if (x[1]) prev.city = x[1];
        if (x[2]) prev.url = x[2];
        prev.fromAlias = false;
      }
      if ((!prev.url && x[2]) || (alias.aliased && /industrial solutions/i.test(rawName) && !/industrial solutions/i.test(prev.name))) {
        prev.name = rawName; // prefer full legal census name when alias collapses onto it
      }
      if (!prev.url && x[2]) prev.url = x[2];
      if (!prev.city && x[1]) prev.city = x[1];
      prev.types = mergeTypes(prev.types, types);
      if (!prev.tierFile) prev.tierFile = tierFor(rawName) || tierFor(name);
      if (alias.aliased) {
        prev.canonical_slug = alias.slug;
        prev.aka = mergeTypes(prev.aka || [], [rawName]);
      }
      return;
    }
    seen[key] = 1;
    records[key] = {
      name: name,
      country: g.country,
      region: g.region,
      flag: g.flag,
      city: x[1] || '',
      url: x[2] || '',
      types: types,
      flagV: x[4] || '',
      established: x[5] || '',
      tierFile: tierFor(rawName) || tierFor(name),
      listed: true,
      canonical_slug: alias.aliased ? alias.slug : undefined,
      aka: alias.aliased && alias.sourceName !== name ? [alias.sourceName] : undefined,
      fromAlias: !!alias.aliased
    };
  });
});
// Add the documented global leaders (manufacturer-tiers.json) that aren't a census
// maker under that exact name, so every sufficiently-documented company has a page.
function tierTypes(ts) { const map = { power: 'PT', distribution: 'DT', dry: 'DRY', 'dry-type': 'DRY', cast: 'DRY', 'cast-resin': 'DRY' }; return (ts || []).map(function (t) { return map[ci(t)]; }).filter(Boolean); }
TIERS.forEach(function (t) {
  const alias = resolveCompanyAlias(t.name);
  const key = canonicalKey(t.name);
  if (seen[key] && records[key]) {
    if (!records[key].tierFile) records[key].tierFile = t;
    if (!records[key].url && t.site) records[key].url = t.site;
    if (alias.aliased) records[key].canonical_slug = alias.slug;
    return;
  }
  if (seen[key]) return; // already a census record
  seen[key] = 1;
  const rec = MANUF.find(function (g) { return ci(g.country) === ci(t.country); });
  const r = { name: alias.name, country: t.country || 'Global', region: rec ? rec.region : 'Europe', flag: rec ? rec.flag : '', city: '', url: t.site || '', types: tierTypes(t.types).length ? tierTypes(t.types) : ['PT', 'DT'], flagV: '', established: '', tierFile: t, listed: true, canonical_slug: alias.aliased ? alias.slug : undefined };
  records[key] = r;
});

// Sourced head office wins over every census row, including a non-alias row
// that itself recorded a plant city (Siemens Energy was listed at Charlotte).
Object.keys(records).forEach(function (key) {
  const r = records[key];
  const office = headOffice.officeFor(r, HEAD_OFFICES);
  if (!office) return;
  const group = MANUF.find(function (g) { return ci(g.country) === ci(office.country); });
  r.country = office.country;
  r.city = office.city || r.city;
  if (group) {
    r.region = group.region;
    r.flag = group.flag;
  } else {
    r.flag = '';
  }
  if (office.website) r.url = office.website;
  r.headOffice = office;
});

// Group capability/HQ inheritance: a multinational's corporate capability
// (tier) and sourced developments belong to the group HQ, but the census may
// hold the HQ under a name like "Hitachi Energy (global HQ)" while the tier
// leader name ("Hitachi Energy") matches a different (plant) record. Propagate
// the tier to the HQ record so the corporate profile carries it. Factory-level
// capability is never asserted from this — it attaches per-site elsewhere.
(function inheritHqTier() {
  TIERS.forEach(function (t) {
    const leaderKey = norm(t.name);
    Object.keys(records).forEach(function (key) {
      const r = records[key];
      if (!r || r.tierFile || !r.name) return;
      if (norm(r.name).indexOf(leaderKey) >= 0 && /global hq/i.test(r.name)) {
        r.tierFile = t; // corporate capability shown on the HQ profile
      }
    });
  });
})();

function typeBadge(t) { return { PT: 'Power', DT: 'Distribution', DRY: 'Dry-type' }[t] || t; }
const ID_LOOKUP = (function () {
  try { return JSON.parse(fs.readFileSync('data/permanent-id-lookup.json', 'utf8')); }
  catch (e) { return { by_slug: {}, by_facility_id: {} }; }
})();
function tpmFor(slug) { return (ID_LOOKUP.by_slug && ID_LOOKUP.by_slug[slug]) || ''; }
function tpfFor(facilityId) { return (ID_LOOKUP.by_facility_id && ID_LOOKUP.by_facility_id[facilityId]) || ''; }
function copyIdBtn(id) {
  if (!id) return '';
  return ' <button type="button" class="tp-copy-id" data-copy-id="' + esc(id) + '" title="Copy ' + esc(id) + '" ' +
    'style="font:inherit;font-size:.72rem;font-family:ui-monospace,monospace;font-weight:700;letter-spacing:.04em;' +
    'color:var(--accent);background:rgba(245,166,35,.1);border:1px solid rgba(245,166,35,.35);border-radius:6px;' +
    'padding:2px 8px;cursor:pointer;vertical-align:middle">' + esc(id) + '</button>';
}
const COPY_ID_SCRIPT = '<script>(function(){document.querySelectorAll(".tp-copy-id").forEach(function(btn){btn.addEventListener("click",function(){var id=btn.getAttribute("data-copy-id")||btn.textContent;if(!id||!navigator.clipboard)return;navigator.clipboard.writeText(id).then(function(){var t=btn.textContent;btn.textContent="Copied";setTimeout(function(){btn.textContent=t;},1200);});});});})();</script>\n';
// Source-backed verified manufacturing facilities (from deep-research intel).
// Rendered ONLY when a facility has an independent source; never from the group
// maximum. Factory capability is separate from company capability.
function intelRecord(slug, name) {
  if (slug && INTEL_BY_SLUG[slug]) return INTEL_BY_SLUG[slug];
  const n = norm(name);
  if (INTEL_BY_NAME[n]) return INTEL_BY_NAME[n];
  if (INTEL_BY_NAME[n + ' global hq']) return INTEL_BY_NAME[n + ' global hq'];
  return null;
}
function confirmedFactory(f) {
  if (!f || !f.source_url) return false;
  const claim = String(f.claim_type || '');
  // UNKNOWN is the gate's value for a cited page that does not establish the
  // plant. A sourced spec row may omit claim_type and still name a real city.
  if (claim === 'UNKNOWN' || claim === 'UNVERIFIED' || claim === 'INFERRED' || claim === 'UNSUPPORTED') return false;
  const city = String(f.city || '').trim();
  return !!(city && city !== '—');
}
function verifiedFactoriesHtml(r) {
  const rec = intelRecord(r.slug, r.name);
  if (!rec || !rec.factories) return '';
  const verified = rec.factories.filter(confirmedFactory);
  if (!verified.length) return '';
  const rows = verified.map(function (f) {
    const lo = esc(f.city) + (f.country && f.country !== '—' ? ', ' + esc(f.country) : '');
    const tpf = f.facility_id ? tpfFor(f.facility_id) : '';
    const fid = (tpf ? copyIdBtn(tpf) : '') +
      (f.facility_id ? '<span style="font-family:monospace;font-size:.72rem;background:rgba(255,255,255,.06);padding:1px 6px;border-radius:4px;color:var(--muted);margin-left:6px">' + esc(f.facility_id) + '</span>' : '');
    const prod = (f.produces && f.produces !== '—') ? '<div style="font-size:.8rem;color:var(--muted);margin-top:2px">' + esc(f.produces) + '</div>' : '';
    const src = f.source_url ? '<a href="' + esc(f.source_url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-size:.78rem">source ↗</a>' : '';
    const badge = facilityBadge(f);
    return '<tr><td style="padding:8px 10px;vertical-align:top"><b style="color:var(--text)">' + (lo || '—') + '</b>' + fid + prod + '</td>' +
      '<td style="padding:8px 10px;vertical-align:top;font-size:.8rem;color:var(--muted)">' + (badge || src) + '</td></tr>';
  }).join('');
  return '<h2>Confirmed manufacturing facilities</h2><p style="font-size:.82rem;color:var(--muted)">Where an independent source documents a transformer manufacturing plant, it is catalogued here with a permanent <b>TPF</b> facility ID and source attribution. Factory capability is separate from the company group maximum and is never inferred from it.</p>' +
    '<table class="tbl"><tbody>' + rows + '</tbody></table>';
}

// Brand sites (grouped by shared website). Rendered only for multi-site brands,
// and ONLY as a site inventory — never as a claim that a site is a factory.
function brandSitesHtml(r) {
  const grp = r.url ? SITE_GROUP[normUrl(r.url)] : null;
  if (!grp || grp.siteCount <= 1) return '';
  const own = grp.sites.filter(function (s) { return s.name === r.name; });
  const others = grp.sites.filter(function (s) { return s.name !== r.name; });
  const list = others.length ? others : grp.sites; // if this is the canonical row, list them all
  const items = list.map(function (s) {
    const tpf = s.facility_id ? tpfFor(s.facility_id) : '';
    const fid = (tpf ? copyIdBtn(tpf) : '') +
      (s.facility_id ? '<div style="font-family:monospace;font-size:.7rem;color:var(--muted)">' + esc(s.facility_id) + '</div>' : '');
    const prods = (s.products || []).map(function (t) { return '<span class="tpill">' + esc(typeBadge(t)) + '</span>'; }).join(' ');
    return '<tr><td style="padding:6px 10px;vertical-align:top"><b style="color:var(--text)">' + esc(s.name) + '</b><br><span style="color:var(--muted);font-size:.82rem">' + esc(s.city || '—') + ', ' + esc(s.country) + '</span>' + fid + '</td>' +
      '<td style="padding:6px 10px;vertical-align:top">' + (prods || '<span style="color:var(--muted)">—</span>') + '</td>' +
      '<td style="padding:6px 10px;vertical-align:top"><span style="font-size:.74rem;color:var(--muted)">' + esc(s.status || 'Unclassified') + '</span></td></tr>';
  }).join('');
  return '<h2>Sites &amp; locations</h2><p style="font-size:.82rem;color:var(--muted)">TransformerPath lists the sites it has in its census for this brand. It does <b>not</b> classify whether each is a manufacturing plant, office or service centre without independent confirmation.</p>' +
    '<table class="tbl"><tbody>' + items + '</tbody></table>';
}
// Company timeline: typed, source-backed events from the BI graph (Module 2).
// Grouped by event type; every entry keeps its verbatim source URL. Confidence
// carried through (defaults to LIMITED for keyword-matched Daily-Intel items).
// Event sections follow this entity's own name (and its aliases), never a
// parent group's timeline. A global-HQ or plant row must not inherit the
// group's developments just because it shares a brand prefix.
function entityNames(r) {
  const names = [r.name].concat(r.aka || []);
  const alias = resolveCompanyAlias(r.name);
  if (alias.aliased) names.push(alias.name, alias.sourceName);
  if (r.tierFile && r.tierFile.name && norm(r.tierFile.name) === norm(r.name)) names.push(r.tierFile.name);
  return names;
}
function timelineHtml(r) {
  let ev = null;
  entityNames(r).some(function (n) { ev = EVENTS_BY_NAME[norm(n)]; return !!ev; });
  if (!ev || !ev.events || !ev.events.length) return '';
  const TYPE_ORDER = ['order_award', 'factory_expansion', 'new_test_lab', 'ownership_change', 'rebranding', 'utility_approval', 'market_entry', 'reference'];
  const CONF = { HIGH: 'High', MEDIUM: 'Medium', LIMITED: 'Limited' };
  const grouped = TYPE_ORDER.map(function (t) {
    const items = ev.events.filter(function (e) { return e.type === t; });
    if (!items.length) return '';
    const label = EVT_TYPE_LABEL[t] || t;
    const lis = items.map(function (e) {
      const src = esc(e.src || '');
      const fac = e.facility_id ? ' · facility <span style="font-family:monospace">' + esc(e.facility_id) + '</span>' : '';
      return '<li style="margin:8px 0"><a href="' + esc(e.url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:600">' + esc(e.title) + '</a>' + (e.value ? ' <span style="color:var(--muted)">· ' + esc(e.value) + '</span>' : '') + '<br>' +
        '<span style="color:var(--muted);font-size:.8rem">' + (e.date ? esc(e.date) + ' · ' : '') + (src || '') + fac + ' · confidence <span class="vbadge" style="font-weight:600">' + esc(CONF[e.confidence] || e.confidence) + '</span></span></li>';
    }).join('');
    return '<a name="' + esc(t) + '"></a><h3 style="font-size:.98rem;color:var(--accent);margin:16px 0 4px">' + esc(label) + '</h3><ul>' + lis + '</ul>';
  }).join('');
  return '<h2>Company timeline</h2><p style="font-size:.82rem;color:var(--muted)">Typed, sourced developments attached to this permanent entity. Every item is linked to its published source and carries a confidence label. An item is shown because it <b>references</b> this company — it is not an independently verified award, order or project attribution unless the source explicitly confirms one. Confidence defaults to <b>Limited</b> for a keyword-matched Daily-Intel item and is never upgraded without corroborating source evidence.</p>' + grouped;
}

// Provenance lookup. An inherited-HQ record may show the group tier's sourced
// capability evidence. Developments and the company timeline do not use this:
// those stay on entityNames(), so a plant or HQ row does not inherit the
// group's events.
function lookupName(r) {
  if (r.tierFile && /global hq/i.test(r.name || '') && norm(r.tierFile.name) !== norm(r.name)) return r.tierFile.name;
  if (r.tierFile && r.tierFile.name) return r.tierFile.name;
  return r.name;
}
/** Try display name, tier name, aka short names, and alias-module norms. */
function lookupCandidates(r) {
  const out = [];
  function push(n) {
    if (!n) return;
    const k = aliasNorm(n);
    if (!k || out.some(function (x) { return aliasNorm(x) === k; })) return;
    out.push(n);
  }
  push(lookupName(r));
  push(r.name);
  if (r.tierFile) push(r.tierFile.name);
  (r.aka || []).forEach(push);
  const alias = resolveCompanyAlias(r.name);
  if (alias.aliased) push(alias.sourceName);
  return out;
}
function byNameAny(map, r) {
  const cands = lookupCandidates(r);
  for (let i = 0; i < cands.length; i++) {
    const hit = map[norm(cands[i])] || map[aliasNorm(cands[i])];
    if (hit) return hit;
  }
  return null;
}

// Sourced, company-specific developments (orders, expansions, acquisitions,
// rebrands) pulled from TransformerPath Daily Intel — linked to their sources.
function developmentsHtml(r) {
  let d = null;
  entityNames(r).some(function (n) { d = DEV_BY_NAME[norm(n)]; return !!d; });
  if (!d || !d.developments || !d.developments.length) return '';
  const blocked = require('./lib/blocked-sources').isBlockedSource;
  const lis = d.developments.filter(function (x) {
    return /^https?:\/\//i.test(x.url || '') && !blocked(x.url) && !blocked(x.src);
  }).map(function (x) {
    return '<li style="margin:7px 0"><a href="' + esc(x.url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:600">' + esc(x.title) + '</a><br>' +
      '<span style="color:var(--muted);font-size:.82rem">' + esc(x.src || '') + '</span></li>';
  }).join('');
  if (!lis) return '';
  return '<h2>Recent developments</h2><p style="font-size:.82rem;color:var(--muted)">Sourced from TransformerPath Daily Intel. An item is shown because it <b>references</b> this company — it is not an independently verified award, order or project attribution.</p>' +
    '<ul>' + lis + '</ul>';
}
// Sourced capability EVIDENCE with provenance — a single field per fact, never
// asserted as a company maximum.
function provenanceHtml(r) {
  const p = byNameAny(PROV_BY_NAME, r);
  if (!p || !p.facts || !p.facts.length) return '';
  const rows = p.facts.map(function (f) {
    const cap = f.field.replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
    return '<tr><th style="text-align:left;color:var(--muted);font-weight:600;padding:6px 10px;border-bottom:1px solid var(--border);width:38%">' + esc(cap) + '</th>' +
      '<td style="padding:6px 10px;border-bottom:1px solid var(--border);color:var(--text);font-weight:600">' + esc(f.value) + ' ' + esc(f.unit) + '</td>' +
      '<td style="padding:6px 10px;border-bottom:1px solid var(--border);color:var(--muted);font-size:.78rem">' + (evidenceBadge(f) || '') + '</td></tr>';
  }).join('');
  const notes = p.facts.map(function (f) { return '<li style="color:var(--muted);font-size:.8rem">' + esc(f.note) + '</li>'; }).join('');
  return '<h2>Reported capability — sourced evidence</h2><p style="font-size:.82rem;color:var(--muted)">Evidence is attached to a <b>single</b> reported quantity (voltage or rating) and is <b>not</b> combined into a single product capability. It is shown because a source confirms it; it is <b>not</b> asserted as the company\'s maximum.</p>' +
    '<table class="tbl"><tbody>' + rows + '</tbody></table><ul>' + notes + '</ul>';
}
const TYPE_PHRASE = {
  PT: 'power transformers',
  DT: 'distribution transformers',
  DRY: 'dry-type and cast-resin transformers',
  TX: 'specialty transformers',
  SR: 'reactors',
  IT: 'instrument transformers',
  INST: 'instrument transformers'
};
function phraseList(items) {
  const a = [];
  (items || []).forEach(function (item) {
    const s = String(item || '').trim();
    if (!s || a.indexOf(s) >= 0) return;
    a.push(s);
  });
  if (!a.length) return '';
  if (a.length === 1) return a[0];
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}
/* Census lead. Same honesty rules as the directory intro on draft PR #17
 * (place, products, year only when the record has one, sourced kV/MVA labelled
 * as the highest figures on file). Inlined so this page does not depend on
 * directory-intro.js. Nothing is filled in when the field is empty. */
function highestSourcedKv(tier, provRec) {
  let maxKv = 0;
  if (tier && tier.kv != null && tier.kv !== '') {
    const n = typeof tier.kv === 'number' ? tier.kv : parseFloat(tier.kv);
    if (!isNaN(n) && n > 0) maxKv = n;
  }
  (provRec && provRec.facts || []).forEach(function (f) {
    if (!f || f.field !== 'voltage_class_evidence') return;
    if (/REJECT/i.test(String(f.confidence || ''))) return;
    const v = typeof f.value === 'number' ? f.value : parseFloat(f.value);
    if (!isNaN(v) && v > maxKv) maxKv = v;
  });
  return maxKv;
}
function censusLead(r, tier, intelRec, sourcedKv) {
  const sentences = [];
  sentences.push(r.name + ' is listed as a transformer manufacturer' + listedWhere(r.city, r.country) + '.');
  const products = phraseList((r.types || []).map(function (t) { return TYPE_PHRASE[t] || t; }));
  if (products) sentences.push('Products and scope on file: ' + products + '.');
  if (r.established) sentences.push('Year of establishment on file: ' + r.established + '.');
  let voltage = '';
  let kv = sourcedKv || 0;
  if (kv > 0) voltage = kv + ' kV';
  if (intelRec && intelRec.reported_voltage) {
    const raw = String(intelRec.reported_voltage).trim();
    const n = parseFloat(raw);
    if (raw && !isNaN(n) && n > kv) voltage = /kv/i.test(raw) ? raw : (n + ' kV');
    else if (raw && !voltage) voltage = raw;
  }
  let capacity = '';
  if (tier && tier.mva) {
    const n = Number(tier.mva);
    if (!isNaN(n) && n > 0) capacity = '~' + n.toLocaleString('en-US') + ' MVA/year';
  } else if (intelRec && intelRec.reported_mva) {
    capacity = String(intelRec.reported_mva).trim();
  }
  const sourced = [];
  if (voltage) sourced.push('highest sourced voltage ' + voltage);
  if (capacity) sourced.push('indicative capacity ' + capacity);
  const envelope = ((tier && tier.note) || '') + ' ' + ((intelRec && intelRec.sources && intelRec.sources.capability_note) || '');
  const groupEnvelope = /global|network capacity|annual MVA envelope|consolidated|group envelope|\bacross\b|registration document|registration filings/i.test(envelope);
  if (sourced.length && groupEnvelope) {
    sentences.push('Group figure on file: ' + sourced.join('; ') + '. The source describes it as a group envelope, not a sourced rating for this site.');
  } else if (sourced.length) {
    sentences.push('Sourced figures on file: ' + sourced.join('; ') + '. These are the highest sourced values, not an audited company maximum.');
  }
  const certs = [];
  ((tier && tier.certs) || []).concat((intelRec && intelRec.reported_certs) || []).forEach(function (c) {
    const s = String(c || '').trim();
    if (s && certs.indexOf(s) < 0) certs.push(s);
  });
  if (certs.length) sentences.push('Reported standards on file: ' + phraseList(certs) + '.');
  return sentences.join(' ');
}
function metaFromLead(text) {
  if (text.length <= 300) return text;
  const cut = text.slice(0, 300);
  const dot = cut.lastIndexOf('. ');
  return dot > 80 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '.';
}
/* Short/empty leads (sparse records) get a claim/verify tail so the meta
 * description still says who, where, and what to do next. Verified is
 * identity/contact checking, not product certification. */
function metaDescription(r, leadText) {
  let text = String(leadText || '').trim();
  if (!text) {
    const where = [statedPlace(r.city), statedPlace(r.country)].filter(Boolean).join(', ');
    const products = phraseList((r.types || []).map(function (t) { return TYPE_PHRASE[t] || t; }));
    text = r.name + ' is listed as a transformer manufacturer' + (where ? ' in ' + where : '') + (products ? ' (' + products + ')' : '') + ' on TransformerPath.';
  }
  if (text.length < 140) {
    text += ' Claim this free profile, add Featured placement, or get Verified (identity and contact checked — not a product certification).';
  }
  return metaFromLead(text);
}
/* Place-qualified title: same-name companies in different cities/countries
 * no longer share an identical <title>. */
function cutTitleWord(s, max) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const sp = s.lastIndexOf(' ', max);
  return (sp > 0 ? s.slice(0, sp) : s.slice(0, max)).replace(/[\s,;:—–(-]+$/g, '').trim();
}
/* Length as written into the HTML file: esc() expands & < > so a title
 * that measures 60 in JS can measure 64 in the file. The census counts
 * file text, so every title budget below is an escaped-length budget. */
function escTitleLen(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
}
/* Title budget is 60 chars (census V4 counts >60 as a defect): drop template
 * boilerplate first; the company name is cut only at a word edge, only when
 * the bare name plus brand still exceeds the budget. Full name stays in H1. */
function profileTitle(r) {
  const where = [statedPlace(r.city), statedPlace(r.country)].filter(Boolean).join(', ');
  const brand = ' | TransformerPath';
  const candidates = [
    r.name + (where ? ' (' + where + ')' : '') + ' — Transformer Manufacturer Profile' + brand,
    r.name + (where ? ' (' + where + ')' : '') + ' — Transformer Manufacturer' + brand,
    r.name + brand,
    cutTitleWord(r.name, 60 - brand.length) + brand
  ];
  for (let i = 0; i < candidates.length; i++) if (escTitleLen(candidates[i]) <= 60) return candidates[i];
  return candidates[candidates.length - 1];
}
// Upcoming is decided from the event END date against the platform day (Asia/Dubai).
// A show that opened on 11 Oct and closed on 13 Oct is not upcoming on 15 Oct,
// even though the row still displays the start date.
const UPCOMING_AS_OF = platformToday();
function eventsFor(rec) {
  const alias = COUNTRY_ALIAS[ci(rec.country)] || rec.country;
  const blockedEvent = require('./lib/blocked-sources').isBlockedEvent;
  return EVENTS.filter(function (ev) { return ci(ev.co) === ci(rec.country) || ci(ev.co) === ci(alias); })
    .filter(function (ev) { return !blockedEvent(ev); })
    .filter(function (ev) { return isUpcoming(ev, UPCOMING_AS_OF); })
    .sort(function (a, b) { return String(a.s).localeCompare(String(b.s)); }).slice(0, 5);
}
function intelFor(rec) {
  const regions = { 'Middle East': 'GCC', 'Europe': 'Europe', 'Americas': 'USA', 'North America': 'USA', 'Asia': 'India', 'South Asia': 'India', 'East Asia': 'RoW', 'Southeast Asia': 'RoW', 'Eurasia': 'RoW', 'Africa': 'RoW', 'Latin America': 'RoW', 'Oceania': 'RoW' };
  const reg = INTEL[regions[rec.region] || 'RoW'];
  const items = (reg && reg.items) ? reg.items : [];
  const split = splitEntityIntel(items, rec.name);
  const country = foldEntity(rec.country || '');
  const regional = split.regional.filter(function (it) {
    return country.length > 3 && foldEntity((it.title || '') + ' ' + (it.snippet || '')).indexOf(country) >= 0;
  });
  return { about: split.about.slice(0, 3), regional: regional.slice(0, 3) };
}
const fmt = function (d) { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

let RELATED_BY_SLUG = {};
function page(r, slug) {
  const tier = r.tierFile;
  const indexable = listingRichness.manufacturerIndexable(r);
  const robots = listingRichness.robots(indexable);
  const url = 'https://transformerpath.com/manufacturers/' + slug + '/';
  // capabilities: union of type + tier fields
  const typeList = r.types.length ? r.types : [];
  const typeHtml = typeList.map(function (t) { return '<span class="tpill">' + esc(typeBadge(t)) + '</span>'; }).join(' ');
  const comps = [...new Set(typeList.reduce(function (a, t) { return a.concat(TYPE_COMPS[t] || []); }, []))];
  const { componentSlugHref } = require('./lib/component-href');
  const compLinks = comps.map(function (c) { return '<a class="tpill" href="' + componentSlugHref('../../', c) + '">' + esc(COMPONENTS[c] || c) + '</a>'; }).join(' ');
  const apps = [...new Set(typeList.reduce(function (a, t) { return a.concat(TYPE_APPS[t] || []); }, []))];
  const appLinks = apps.map(function (a) { return '<a class="tpill" href="../../applications/' + a + '.html">' + esc(APPS[a] || a) + '</a>'; }).join(' ');
  const shownCountry = statedPlace(r.country);
  const shownCity = statedPlace(r.city);
  const marketSlug = COUNTRY_MARKET[ci(shownCountry)];
  const marketLink = marketSlug ? '<a class="tpill" href="../../markets/' + marketSlug + '/">' + esc(shownCountry) + ' market</a>' : '';
  const countrySlug = pageSlugFor(shownCountry);
  const countryPageExists = countrySlug && fs.existsSync('manufacturers/' + countrySlug + '.html');
  const countryLink = countryPageExists ? '<a class="tpill" href="../../manufacturers/' + countrySlug + '.html">' + esc(shownCountry) + ' manufacturers</a>' : '';
  const crumbCountry = !shownCountry ? '' : (countryPageExists ? '<a href="../../manufacturers/' + countrySlug + '.html" style="color:var(--accent)">' + esc(shownCountry) + '</a>' : esc(shownCountry));
  const cityHtml = shownCity ? '<span class="tpill">' + esc(shownCity) + '</span>' : '';
  const evs = eventsFor(r);
  const evHtml = evs.map(function (ev) { return '<li style="margin:6px 0"><a href="' + esc(ev.u) + '" target="_blank" rel="noopener" style="color:var(--accent)">' + esc(ev.n) + '</a> <span style="color:var(--muted);font-size:.85rem">' + fmt(ev.s) + ' · ' + esc(ev.c) + ', ' + esc(ev.co) + '</span></li>'; }).join('') || '<li style="color:var(--muted)">No confirmed events for this market yet.</li>';
  const intel = intelFor(r);
  const intelLi = function (it) { const article = INTEL_ARTICLE_PATH[it.url]; const label = article ? '<a href="' + esc(article) + '" style="color:var(--accent)">' + esc(it.title) + '</a>' : esc(it.title); return '<li style="margin:6px 0"><b style="color:var(--text);font-size:.9rem">' + label + '</b><p style="color:var(--muted);font-size:.84rem;margin:2px 0 0">' + esc((it.snippet || '').slice(0, 150)) + ((it.snippet || '').length > 150 ? '…' : '') + '</p></li>'; };
  const intelHtml = intel.about.map(intelLi).join('') || '<li style="color:var(--muted)">No published intelligence evidenced as about this company. Curated Daily Intel is refreshed at build — see <a href="../../intel.html">Daily Intel</a> for the latest feed.</li>';
  const regionalHtml = intel.regional.map(intelLi).join('');
  const relCompanies = RELATED_BY_SLUG[slug] || [];
  const relatedHtml = relCompanies.length ? '<h2>Related manufacturers</h2><ul>' + relCompanies.map(function (o) { return '<li style="margin:6px 0"><a href="../../manufacturers/' + o.slug + '/" style="color:var(--accent)">' + esc(o.name) + '</a>' + (o.country ? ' <span style="color:var(--muted);font-size:.85rem">\u00b7 ' + esc(o.country) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '';
  const intelRec = INTEL_BY_SLUG[slug] || INTEL_BY_NAME[norm(r.name)] || null;
  const score = intelRec ? (intelRec.completeness_score || 0) : (r.tierFile ? 65 : (r.url ? 45 : 25));
  const missing = (intelRec && intelRec.missing_fields) ? intelRec.missing_fields : [];
  const provType = (intelRec && intelRec.provenance_type) || (r.flagV ? 'MANUFACTURER_SUPPLIED' : (r.url ? 'PUBLIC_SOURCE' : 'TRANSFORMERPATH_RESEARCHED'));
  const provLabels = {
    'OFFICIAL_SOURCE': 'Official Manufacturer Source',
    'MANUFACTURER_SUPPLIED': 'Manufacturer Supplied',
    'TRANSFORMERPATH_RESEARCHED': 'TransformerPath Researched',
    'PUBLIC_SOURCE': 'Public Industry Census',
    'ESTIMATED': 'Estimated'
  };
  const provLabel = provLabels[provType] || provType;
  /* A stamp prints only a real date from the record (or the site-stats
   * dataset's own updated field). The old hardcoded '2026-08-26' fallback
   * fabricated a review date for profiles that carry none (FIX-ALL
   * 2026-12-26); those now read "not stated", never a date. */
  const rawReviewed = (intelRec && intelRec.last_verified) || STATS.updated || '';
  const lastReviewed = /^\d{4}-\d{2}-\d{2}/.test(String(rawReviewed)) ? String(rawReviewed).slice(0, 10) : 'not stated';
  const earnedVerified = paidListings.isVerifiedManufacturer(slug, PAID_LISTINGS);
  const verify = earnedVerified ? 'Verified' : (r.flagV === 'P' ? '★ Supplier Pro' : (r.flagV === 'C' ? 'Claimed' : 'Listed'));
  const provRec = byNameAny(PROV_BY_NAME, r);
  const held = sourcingOnHold(slug);
  const leadText = held ? 'Historical listing. TransformerPath has paused sourcing from this listing while current operating status is checked.' : censusLead(r, tier, intelRec, highestSourcedKv(tier, provRec));
  const trust = '<p style="font-size:.78rem;color:var(--muted);margin-top:8px">Independent census profile, not the company website. <a href="../../manufacturers.html#census-method" style="color:var(--accent)">How this census is compiled</a>. <b>Last reviewed</b> ' + esc(lastReviewed) + ' &nbsp;&middot;&nbsp; <b>Profile status</b> <span style="color:var(--accent)">' + verify + '</span></p>';

  const meterColor = score >= 75 ? '#10b981' : (score >= 50 ? 'var(--accent)' : 'var(--muted)');
  const meterGrad = score >= 75
    ? 'linear-gradient(90deg, #10b981, #059669)'
    : (score >= 50 ? 'linear-gradient(90deg, #f5a623, #d97706)' : 'linear-gradient(90deg, #94a3b8, #64748b)');
  const missingList = missing.length ? '<div style="font-size:.82rem;color:var(--muted);border-top:1px solid var(--border);padding-top:10px;margin-top:10px">' +
    '<b style="color:var(--accent)">Pending technical specifications:</b> ' + missing.map(function(m){ return esc(m); }).join(' · ') +
    '</div>' : '';

  const completenessCard = '<div class="card" style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:18px 20px;margin:18px 0;box-shadow:0 4px 16px rgba(0,0,0,.08)">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">' +
      '<div><div style="font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700">Directory Completeness Score</div>' +
      '<div style="font-size:1.5rem;font-weight:800;color:' + meterColor + '">' + score + '% Complete</div></div>' +
      '<div style="text-align:right">' +
        '<div style="font-size:.76rem;color:var(--muted)">Data Provenance: <b style="color:var(--text)">' + esc(provLabel) + '</b></div>' +
        '<div style="font-size:.76rem;color:var(--muted)">Last reviewed: <b style="color:var(--text)">' + esc(lastReviewed) + '</b></div>' +
      '</div>' +
    '</div>' +
    '<div style="background:rgba(255,255,255,.08);height:7px;border-radius:999px;margin:12px 0 8px;overflow:hidden">' +
      '<div style="width:' + score + '%;height:100%;background:' + meterGrad + ';border-radius:999px"></div>' +
    '</div>' +
    missingList +
  '</div>';
  // conservative schema: describe the company, never claim affiliation
  /* Supplied Organization pattern: url is this sourced profile, the official
   * website is sameAs, addressCountry is the ISO code for the stated country
   * (omitted when the stated place is a region, never guessed), and the
   * profile isPartOf the TransformerPath WebSite. Description is the sourced
   * census lead — capabilities only as already evidenced on the page. */
  const orgSchema = { '@context': 'https://schema.org', '@type': 'Organization', name: r.name, url: url, description: leadText, isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: 'https://transformerpath.com/' } };
  if (shownCity || countryCode(shownCountry)) {
    orgSchema.address = { '@type': 'PostalAddress' };
    if (countryCode(shownCountry)) orgSchema.address.addressCountry = countryCode(shownCountry);
    if (shownCity) orgSchema.address.addressLocality = shownCity;
  }
  const sameAs = [];
  if (!held && r.url) sameAs.push(r.url);
  if (r.headOffice && r.headOffice.source_url && sameAs.indexOf(r.headOffice.source_url) < 0) sameAs.push(r.headOffice.source_url);
  if (sameAs.length) orgSchema.sameAs = sameAs;
  const parentLink = companyParents.parentFor(r);
  if (parentLink) {
    orgSchema.parentOrganization = { '@type': 'Organization', name: parentLink.parent_name, url: 'https://transformerpath.com/manufacturers/' + parentLink.parent_slug + '/' };
  }
  const pageSchema = { '@context': 'https://schema.org', '@type': 'WebPage', name: r.name + ' — Company Profile', url: url, about: { '@type': 'Organization', name: r.name } };
  const crumbItems = [{ '@type': 'ListItem', position: 1, name: 'Manufacturers', item: 'https://transformerpath.com/manufacturers.html' }];
  if (shownCountry && countryPageExists) crumbItems.push({ '@type': 'ListItem', position: 2, name: shownCountry, item: 'https://transformerpath.com/manufacturers/' + countrySlug + '.html' });
  crumbItems.push({ '@type': 'ListItem', position: crumbItems.length + 1, name: r.name });
  const b = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbItems };
  const schema = '<script type="application/ld+json">' + JSON.stringify(orgSchema) + '</script><script type="application/ld+json">' + JSON.stringify(pageSchema) + '</script><script type="application/ld+json">' + JSON.stringify(b) + '</script>';
  // tier enrichment table — highest voltage = MAX(tier.kv, accepted provenance voltage facts)
  let tierTable = '';
  if (tier) {
    const row = function (k, v) { return v ? '<tr><th>' + k + '</th><td>' + v + '</td></tr>' : ''; };
    const c = tier.mva ? '~' + tier.mva.toLocaleString('en-US') + ' MVA' : '—';
    let maxKv = typeof tier.kv === 'number' ? tier.kv : (parseFloat(tier.kv) || 0);
    let maxKvSource = tier.source || null;
    (provRec && provRec.facts || []).forEach(function (f) {
      if (!f || f.field !== 'voltage_class_evidence') return;
      const conf = String(f.confidence || '').toUpperCase();
      // Accept independently sourced / high-confidence evidence; skip REJECTED.
      if (/REJECT/.test(conf)) return;
      const v = typeof f.value === 'number' ? f.value : parseFloat(f.value);
      if (!isNaN(v) && v > maxKv) {
        maxKv = v;
        maxKvSource = f.source_title || f.source_url || 'provenance evidence';
      }
    });
    const kv = maxKv ? maxKv + ' kV' : '—';
    // Source-authority honesty: capability figures resting only on a
    // low-authority third-party directory (Ensun / IQS / Sinovoltaics / generic
    // "industry directory") must be flagged as unverified — they are not
    // independently sourced evidence of a capability.
    const LOW_AUTH = /ensun|iqs|sinovoltaics|industry directory|directory/i;
    const lowAuth = LOW_AUTH.test('' + (maxKvSource || tier.source));
    const srcLink = tier.source_url ? ' <a href="' + esc(tier.source_url) + '" target="_blank" rel="noopener">source</a>' : '';
    const srcLabel = (maxKvSource || tier.source || '—') + srcLink + (lowAuth ? ' <span style="color:var(--muted);font-weight:600">(third-party directory — not independently verified)</span>' : '') + (tier.note ? ' <span style="color:var(--muted);cursor:help" title="' + esc(tier.note) + '">&#8505;</span>' : '');
    const capNote = c === '—' ? '' : ' <span style="color:var(--muted);font-size:.78rem">(sourced figure — not independently audited)</span>';
    tierTable = '<table class="tbl"><tbody>' + row('Indicative sourced capacity / yr', c === '—' ? c : c + capNote) + row('Highest sourced voltage evidence', kv) + row('Product types', (tier.types || []).join(', ')) + row('Regions served', (tier.regions || []).join(', ')) + row('Reported standards', (tier.certs || []).join(', ')) + row('Source', srcLabel) + '</tbody></table>' + '<p style="font-size:.72rem;color:var(--muted)">These are the <b>highest sourced figures</b> on file — they are <b>not</b> asserted as the company maximum unless an authoritative source states that. Voltage summary is <b>MAX(accepted voltage evidence records, tier filing)</b>. Annual capacity and voltage evidence are independent values and are never combined into a single product rating. Verify against the manufacturer before a procurement decision.</p>';
  }

  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(profileTitle(r)) + '</title>' +
    '<meta name="description" content="' + esc(metaDescription(r, leadText)) + '">' +
    '<meta property="og:description" content="' + esc(metaDescription(r, leadText)) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(r.name) + ' — Company Profile"><meta property="og:url" content="' + url + '">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="' + robots + '">' +
    '<link rel="stylesheet" href="../../style.css?v=13"><link rel="preconnect" href="https://www.googletagmanager.com" crossorigin><link rel="preconnect" href="https://www.google-analytics.com">' +
    '<link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' + schema +
    '<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 88px}.c-wrap h1{font-size:2rem;color:var(--ink)}.c-wrap h2{font-size:1.2rem;color:var(--ink);margin-top:26px}.c-wrap p{color:var(--text);line-height:1.7}.c-wrap .lead{color:var(--muted);font-size:1rem}.c-wrap .tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.74rem;color:var(--text);margin:3px 4px 3px 0}.c-wrap .tbl{width:100%;border-collapse:collapse;margin:10px 0}.c-wrap .tbl th{text-align:left;color:var(--muted);font-weight:600;padding:6px 10px;border-bottom:1px solid var(--border);width:40%}.c-wrap .tbl td{padding:6px 10px;border-bottom:1px solid var(--border);color:var(--text)}.c-wrap ul{padding-left:20px;line-height:1.7}.vbadge{color:var(--green);font-weight:700;font-size:.8rem}</style>' +
    '</head>\n<body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap">' +
    '<nav style="font-size:.8rem;color:var(--muted);margin-bottom:12px"><a href="../../manufacturers.html" style="color:var(--accent)">Manufacturers</a>' + (crumbCountry ? ' › ' + crumbCountry : '') + ' › ' + esc(r.name) + '</nav>' +
    '<h1>' + esc(r.name) + '</h1>' +
    (function () { const badge = eventBadges.htmlFor({ slug: slug, name: r.name }); return badge ? '<p class="profile-events" style="margin:8px 0 0">' + badge + '</p>' : ''; })() +
    (held ? '' : require('./lib/production-slots').profileHtml(slug)) +
    '<p class="profile-follow" style="margin:8px 0 0"><button class="follow-btn" data-follow-type="company" data-follow-subject="' + esc(r.name) + '" data-follow-label="' + esc(r.name) + '" title="Follow this manufacturer in My TransformerPath">Follow</button></p>' +
    (function () { const flag = held ? null : availability.forSlug(slug, AVAILABILITY); return flag ? '<p style="margin:8px 0 0">' + availability.markHtml(flag, slug) + '</p>' : ''; })() +
    (tpmFor(r.slug) ? '<p style="margin:6px 0 0;font-size:.82rem;color:var(--muted)">Permanent company ID ' + copyIdBtn(tpmFor(r.slug)) + ' <span style="opacity:.75">(stable census identity — not a certification)</span></p>' : '') +
    paidListings.manufacturerBadgeHtml(slug, PAID_LISTINGS) +
    listingMediaHtml(slug) +
    '<p class="lead">' + esc(leadText) + '</p>' +
    (function () {
      const note = STATED_PROFILES[slug] && STATED_PROFILES[slug].event_note;
      return note ? '<p data-event-note="1">' + esc(note) + '</p>' : '';
    })() +
    (tier && tier.tier === 2 ? buyerPageCopy.PROFILE_CROSSLINK : '') +
    '<p style="font-size:.9rem;color:var(--muted);margin:6px 0 0">' + [r.flag || '', shownCountry ? '<b style="color:var(--text)">' + esc(shownCountry) + '</b>' : '', shownCity ? esc(shownCity) : '', '<span style="color:var(--accent)">' + verify + '</span>', !held && r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener nofollow" data-track="official_website_click" data-track-manufacturer="' + esc(r.name) + '" style="color:var(--accent)">Official website ↗</a>' : ''].filter(Boolean).join(' · ') + '</p>' +
    (r.headOffice ? '<p style="font-size:.78rem;color:var(--muted);margin:4px 0 0">Head office' + (r.headOffice.address ? ': ' + esc(r.headOffice.address) : '') + '. <a href="' + esc(r.headOffice.source_url) + '" target="_blank" rel="noopener" style="color:var(--accent)">' + esc(r.headOffice.source_title) + '</a> (checked ' + esc(r.headOffice.retrieved_at) + ').</p>' : '') +
    (parentLink ? '<p style="font-size:.78rem;color:var(--muted);margin:4px 0 0">Part of <a href="../../manufacturers/' + parentLink.parent_slug + '/" style="color:var(--accent)">' + esc(parentLink.parent_name) + '</a>. <a href="' + esc(parentLink.source_url) + '" target="_blank" rel="noopener" style="color:var(--accent)">' + esc(parentLink.source_note) + '</a> (checked ' + esc(parentLink.retrieved_at) + ').</p>' : '') +
    (held ? '' : paidListings.profileClaimBlockHtml({ companySlug: slug, trackName: r.name, earned: earnedVerified })) +
    exhibitorTags.block(exhibitorTags.forSlug(slug), { officialWebsite: r.url }) +
    epFloor.standTagHtml(slug) +
    trust +
    completenessCard +
    declaredOrigin.profileHtml(DECLARED_BY_SLUG[slug] || null) +
    (typeList.length ? '<h2>Capabilities</h2><div style="margin:4px 0 8px">' + typeHtml + '</div>' : '') +
    (tierTable ? '<h2>Indicative capability data</h2>' + tierTable : '') +
    manufacturerSpecs.renderHtml(SPEC_BY_SLUG[slug]) +
    require('./lib/stated-profile').manufacturerHtml(STATED_PROFILES[slug] || (intelRec && intelRec.stated_profile)) +
    (comps.length ? '<h2>Related components</h2><div>' + compLinks + '</div>' : '') +
    (apps.length ? '<h2>Relevant applications</h2><div>' + appLinks + '</div>' : '') +
    '<h2>Markets</h2><div>' + countryLink + (cityHtml ? ' ' + cityHtml : '') + (marketLink ? ' ' + marketLink : '') + '</div>' +
    verifiedFactoriesHtml(r) + brandSitesHtml(r) + timelineHtml(r) + developmentsHtml(r) + provenanceHtml(r) +
    '<h2>Latest intelligence about this company</h2><ul>' + intelHtml + '</ul>' +
    (regionalHtml ? '<h2>Regional intel</h2><p style="color:var(--muted);font-size:.84rem;margin:4px 0 8px">Same country, not evidenced as about this company.</p><ul>' + regionalHtml + '</ul>' : '') +
    '<h2 data-upcoming-as-of="' + UPCOMING_AS_OF + '">Upcoming events</h2><ul>' + evHtml + '</ul>' +
    relatedHtml +
    '<p style="font-size:.72rem;color:var(--muted)">Last reviewed: ' + lastReviewed + '.</p>' +
    (held ? '' : '<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:16px 18px;text-align:center;margin-top:22px"><b style="color:var(--text)">Represent this company?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Claim and update this profile to keep its capabilities, markets and verification accurate. The free claim is above. Featured and Verified are optional.</p></div>') +
    '<div class="card" style="background:var(--bg);border:1px solid var(--border);padding:16px 18px;text-align:center;margin-top:14px"><b style="color:var(--text)">Find something inaccurate?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Tell us what and why, with a source where you can. Corrections are reviewed against a source before they are applied — they are never auto-overwritten.</p>' +
    '<a class="btn btn-outline btn-sm" href="../../correct-company.html?company=' + encodeURIComponent(r.name) + '" data-track="manufacturer_correction_started" data-track-manufacturer="' + esc(r.name) + '">Suggest a correction →</a></div>' +
    (held ? '' : '<div class="card" style="background:var(--bg);border:1px solid var(--border);padding:16px 18px;text-align:center;margin-top:14px"><b style="color:var(--text)">Looking for transformer suppliers?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Submit a technical requirement for supplier matching ' + (shownCountry ? 'across the ' + esc(shownCountry) + ' and regional manufacturing base' : 'across the regional manufacturing base') + '.</p>' +
    '<a class="btn btn-amber" href="../../rfq.html" data-track="rfq_started" data-track-manufacturer="' + esc(r.name) + '">Submit an RFQ</a> <a class="btn btn-outline btn-sm" href="../../compare.html?m=' + esc(r.slug) + '" data-track="manufacturer_compare" data-track-manufacturer="' + esc(r.name) + '">Compare with others →</a></div>') +
    '</main>\n' + FOOT + '\n<script src="../../analytics.js?v=2" defer></script>\n<script src="../../follow-button.js" defer></script>\n<script src="/quote-request.js" defer></script>\n' +
    (eventBadges.htmlFor({ slug: slug, name: r.name }) ? eventBadges.deferScript() : '') +
    COPY_ID_SCRIPT +
    '</body>\n</html>';
}

fs.mkdirSync('manufacturers', { recursive: true });
const slugsUsed = {};
let indexed = 0, noindexed = 0, rich = 0;
const list = Object.keys(records).map(function (k) { return records[k]; });
// ensure unique slugs — prefer explicit canonical_slug from aliases
const priorSlugByName = {};
try {
  JSON.parse(fs.readFileSync('data/company-slugs.json', 'utf8')).forEach(function (row) {
    if (row && row.name && row.slug) priorSlugByName[row.name] = row.slug;
  });
} catch (e) { /* first build has no manifest */ }
list.forEach(function (r) {
  let slug = r.canonical_slug || priorSlugByName[r.name] || slugify(r.name) || censusSlug(r.name); let k = 2;
  if (!slug) throw new Error('empty company slug for ' + r.name);
  const base = slug;
  while (slugsUsed[slug]) { k++; slug = base + '-' + k; }
  slugsUsed[slug] = 1; r.slug = slug;
});
// -- Related-manufacturer inlinks (2026-12-26, FIX-ALL Stream D) --
// Census V4 section 2: 381 profiles sat at <=2 inlinks and 105 at zero, because
// profile pages never linked to each other (hubs link down, profiles linked
// nowhere sideways). Each profile now links to up to 8 data-derived peers.
// Selection is a rotating window, not a top-8: within the same-country group
// (sorted by name) a profile links to the NEXT 8 companies after itself,
// wrapping around, so every member of a group of 9+ receives exactly 8
// profile inlinks from the group; smaller groups are filled from the
// same-type pool the same way. Peers are real census records sharing the
// record's own country or capability types -- no invented relationships.
(function buildRelated() {
  const byCountry = {};
  list.forEach(function (r) {
    if (!r.country) return;
    (byCountry[ci(r.country)] = byCountry[ci(r.country)] || []).push(r);
  });
  Object.keys(byCountry).forEach(function (k) {
    byCountry[k].sort(function (a, b) { return a.name.localeCompare(b.name); });
  });
  const byType = {};
  list.forEach(function (r) {
    (r.types || []).forEach(function (t) {
      (byType[t] = byType[t] || []).push(r);
    });
  });
  Object.keys(byType).forEach(function (k) {
    byType[k].sort(function (a, b) { return a.name.localeCompare(b.name); });
  });
  function windowAfter(pool, self, count, chosen) {
    if (!pool || pool.length < 2) return;
    const idx = pool.indexOf(self);
    if (idx === -1) return;
    for (let step = 1; step < pool.length && chosen.length < count; step++) {
      const cand = pool[(idx + step) % pool.length];
      if (cand !== self && !chosen.some(function (c) { return c.slug === cand.slug; })) {
        chosen.push({ slug: cand.slug, name: cand.name, country: cand.country });
      }
    }
  }
  list.forEach(function (r) {
    const chosen = [];
    windowAfter(r.country ? byCountry[ci(r.country)] : null, r, 8, chosen);
    if (chosen.length < 8) {
      (r.types || []).forEach(function (t) {
        if (chosen.length < 8) windowAfter(byType[t], r, 8, chosen);
      });
    }
    RELATED_BY_SLUG[r.slug] = chosen;
  });
})();

list.forEach(function (r) {
  fs.mkdirSync('manufacturers/' + r.slug, { recursive: true });
  fs.writeFileSync('manufacturers/' + r.slug + '/index.html', page(r, r.slug));
  if (listingRichness.manufacturerIndexable(r)) { indexed++; if (r.tierFile) rich++; } else noindexed++;
});
console.log('company pages:', list.length, '| indexed:', indexed, '(rich tier:', rich + ')', '| noindex(follow):', noindexed);
// Historical / short-name slugs that alias onto a canonical company must remain
// as lightweight redirect pages so internal links and indexed URLs do not 404
// before Netlify 301s apply. Entity relationship: SAME company, not deletion.
// ensureLegalFooter keeps Privacy, Terms and Contact on these stubs. A company
// page rebuild rewrites every alias, so the footer has to be part of this write.
const aliasRedirectSlugs = {};
Object.keys(require('./lib/company-aliases').ALIASES).forEach(function (k) {
  const a = require('./lib/company-aliases').ALIASES[k];
  const srcSlug = require('./lib/company-aliases').slugify(k);
  if (srcSlug && srcSlug !== a.slug) aliasRedirectSlugs[srcSlug] = a.slug;
});
// Also cover common census display forms used historically as directory slugs.
[
  ['cg-power', 'cg-power-and-industrial-solutions'],
  ['hammond-power-solutions-baraboo', 'hammond-power-solutions'],
  ['green-transfo-energy-turkey', 'green-transfo'],
  ['siemens-energy-tenjo', 'siemens-energy'],
  ['siemens-energy-nuremberg', 'siemens-energy'],
  ['jefferson-electric', 'jefferson-electric-voltaris'],
  ['prolec-ge-ge-vernova', 'prolec-ge'],
  ['prolec-ge-brasil', 'prolec-ge'],
  ['prolec-ge-waukesha', 'prolec-ge'],
  ['hico-america-hyosung', 'hyosung-heavy-industries'],
  ['bhel-bharat-heavy-electricals', 'bhel'],
  ['tbea-co-ltd', 'tbea-group-changji-hq-shenyang-hengyang-tianjin-plants'],
  ['china-xd-group', 'china-xd-group-xian-xd-transformer'],
  ['efacec-power-solutions', 'efacec'],
  ['efacec-distribution-transformers', 'efacec'],
  ['tmc-transformers-spa', 'tmc-transformers'],
  ['transformers-and-rectifiers-india', 'transformers-and-rectifiers-india-taril'],
  ['elsewedy-electric', 'elsewedy-electric-transformers'],
  ['smit-transformers', 'royal-smit-transformers-b-v-sgb-smit-group'],
  ['jshp-transformer-jiangsu', 'jiangsu-huapeng-jshp-huapeng-group'],
  ['hitachi-energy-global-hq', 'hitachi-energy'],
  ['getra-power', 'getra'],
  ['hainan-jinpan-jinpan-group-guilin-yangzhou', 'jinpan-smart-grid-jst'],
  ['transfomax-trafomaks', 'transfomax-transformator'],
  ['tesar-rands-group', 'tesar-s-r-l'],
  ['itam-industria-de-transformadores-amazonas-ltda', 'itam-industria-de-transformadores-amazonas'],
  ['sneda-transformers-technologies-gh-ltd', 'sneda-transformers-technologies-gh-limited']
].forEach(function (pair) { aliasRedirectSlugs[pair[0]] = pair[1]; });

Object.keys(aliasRedirectSlugs).forEach(function (src) {
  const dest = aliasRedirectSlugs[src];
  if (!dest || src === dest) return;
  // Skip if a full company page already owns this slug
  if (list.some(function (r) { return r.slug === src; })) return;
  // Only emit redirect when canonical profile exists (avoid inventing targets)
  if (!list.some(function (r) { return r.slug === dest; }) && !fs.existsSync('manufacturers/' + dest + '/index.html')) {
    console.warn('skip alias redirect (missing canonical): ' + src + ' → ' + dest);
    delete aliasRedirectSlugs[src];
    return;
  }
  const href = '/manufacturers/' + dest + '/';
  const html = ensureLegalFooter('<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8">' +
    '<meta http-equiv="refresh" content="0;url=' + href + '">' +
    '<link rel="canonical" href="https://transformerpath.com' + href + '">' +
    '<meta name="robots" content="noindex,follow">' +
    '<meta name="description" content="This company identity redirects to the canonical TransformerPath profile at ' + href + '.">' +
    '<title>Redirecting…</title></head><body>' +
    '<p>This company identity redirects to the canonical profile: ' +
    '<a href="' + href + '">' + href + '</a>.</p></body></html>\n');
  fs.mkdirSync('manufacturers/' + src, { recursive: true });
  fs.writeFileSync('manufacturers/' + src + '/index.html', html);
  console.log('alias redirect page: manufacturers/' + src + ' → ' + dest);
});

// Prune stale company directories (companies no longer in the census) so the
// published tree always matches the current census and no orphaned/thin pages
// are served. Alias redirect slugs are retained.
const currentSlugs = new Set(list.map(function (r) { return r.slug; }));
Object.keys(aliasRedirectSlugs).forEach(function (s) { currentSlugs.add(s); });
// Protect programmatic SEO hubs from being pruned. Sourced product/voltage
// hubs and cooling × MVA spec pages are not census companies.
['power-transformers', 'distribution-transformers', 'dry-type-transformers', 'sourced', 'specs'].forEach(function (s) {
  currentSlugs.add(s);
});
// Free manufacturer listings are not census companies. Their pages live under
// manufacturers/<slug>/ and manufacturer-listings.html links to them. Dropping
// the directories makes the entity-canonical check fail the site build.
try {
  const batchMakers = JSON.parse(fs.readFileSync('data/manufacturer-listings.json', 'utf8'));
  (batchMakers.companies || []).forEach(function (row) {
    if (row && row.slug) currentSlugs.add(row.slug);
  });
} catch (e) { /* no batch file on older trees */ }
(function pruneStale(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    if (!e.isDirectory() || e.name.startsWith('.')) return;
    if (!currentSlugs.has(e.name)) {
      try { fs.rmSync(dir + '/' + e.name, { recursive: true, force: true }); console.log('pruned stale company dir: ' + dir + '/' + e.name); }
      catch (err) { console.warn('could not prune ' + dir + '/' + e.name + ': ' + err.message); }
    }
  });
})('manufacturers');
// Slug manifest so other builders can link a maker -> its company entity page,
// and know which company pages are indexable (vs noindex,follow).
const slugManifest = Object.keys(records).map(function (k) { const r = records[k]; return { name: r.name, slug: r.slug, country: r.country, indexable: listingRichness.manufacturerIndexable(r) }; });
const seenSlug = {};
slugManifest.forEach(function (row) { seenSlug[row.slug] = true; });
try {
  const batchMakers = JSON.parse(fs.readFileSync('data/manufacturer-listings.json', 'utf8'));
  (batchMakers.companies || []).forEach(function (row) {
    if (!row || !row.slug || seenSlug[row.slug]) return;
    seenSlug[row.slug] = true;
    slugManifest.push({ name: row.name, slug: row.slug, country: row.country || '', indexable: false });
  });
} catch (e) { /* listings file is optional */ }
fs.writeFileSync('data/company-slugs.json', JSON.stringify(slugManifest, null, 2));
