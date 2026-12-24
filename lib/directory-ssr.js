/* Prerender directory and vendor listing HTML from data/directory-index.json.
 * Missing text stays an em dash. The browser script still replaces this
 * default view after the index loads.
 */
'use strict';

var countrySort = require('./directory-sort');
var displayCountry = require('./country-display').displayCountry;
var dataAsOf = require('./data-as-of');
var fs = require('fs');
var publicCountLabel = require('./public-count-label').publicCountLabel;

function manufacturerHeadline(siteStats, rowCount) {
  var stats = siteStats || {};
  if (stats.manufacturersPublicLabel) return String(stats.manufacturersPublicLabel);
  if (typeof stats.manufacturers === 'number') return publicCountLabel(stats.manufacturers);
  try {
    stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
    if (stats.manufacturersPublicLabel) return String(stats.manufacturersPublicLabel);
    if (typeof stats.manufacturers === 'number') return publicCountLabel(stats.manufacturers);
  } catch (e) { /* fixture renders keep the directory-row label */ }
  return publicCountLabel(rowCount);
}
var availability = require('./availability');
var eventBadges = require('../event-badges');
var directoryView = require('../tp-directory');
var AVAILABILITY = availability.load();

var VENDOR_KIND_LABELS = {
  manufacturer: 'Transformer OEM',
  component_supplier: 'Components & Accessories',
  machinery_manufacturer: 'Machinery Maker',
  testing_laboratory: 'Testing Laboratory',
  service_repair: 'Service & Repair',
  transport_logistics: 'Transport & Logistics',
  industry_association: 'Industry Association',
  education_provider: 'Education Provider',
  buyer_procurement: 'Buyer & Utility',
  media_publication: 'Media & Publication'
};

var VENDOR_KIND_ICONS = {
  manufacturer: '⚡',
  component_supplier: '🧩',
  machinery_manufacturer: '⚙️',
  testing_laboratory: '🔬',
  service_repair: '🛠️',
  transport_logistics: '🚢',
  industry_association: '🏛️',
  education_provider: '🎓',
  buyer_procurement: '🏢',
  media_publication: '📰'
};

var DIR_KIND_LABELS = {
  manufacturer: 'Transformer OEM',
  component_supplier: 'Components & Accessories',
  machinery_manufacturer: 'Machinery Maker',
  testing_laboratory: 'Testing Laboratory',
  service_repair: 'Service & Repair',
  transport_logistics: 'Transport & Logistics',
  industry_association: 'Industry Association',
  education_provider: 'Education & Training',
  buyer_procurement: 'Buyer & Utility',
  media_publication: 'Media & Journal'
};

var DIR_KIND_ICONS = {
  manufacturer: '⚡',
  component_supplier: '🧩',
  machinery_manufacturer: '⚙️',
  testing_laboratory: '🔬',
  service_repair: '🛠️',
  transport_logistics: '🚢',
  industry_association: '🏛️',
  education_provider: '🎓',
  buyer_procurement: '🏢',
  media_publication: '📰'
};

var EV = {
  CONFIRMED: 'Confirmed',
  COMPANY_REPORTED: 'Company reported',
  INFERRED: 'Inferred',
  UNKNOWN: 'Unknown'
};
var EV_CLASS = {
  CONFIRMED: 'ev-confirmed',
  COMPANY_REPORTED: 'ev-reported',
  INFERRED: 'ev-inferred',
  UNKNOWN: 'ev-unknown'
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dash(value) {
  var s = String(value == null ? '' : value).trim();
  return s || '—';
}

function countryFilterKey(country) {
  var s = String(country || '').trim();
  if (s === 'UAE' || s === 'United Arab Emirates') return 'UAE';
  return s;
}

function countryCounts(companies) {
  var counts = {};
  companies.forEach(function (c) {
    var key = countryFilterKey(c && c.country);
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function stats(companies) {
  var list = companies || [];
  var countries = countryCounts(list);
  return {
    total: list.length,
    oem: list.filter(function (c) { return c.kind === 'manufacturer'; }).length,
    components: list.filter(function (c) { return c.kind === 'component_supplier'; }).length,
    /* Same definition as the directory page: normalised countries and
       territories with records, excluding GCC and unrecorded rows. */
    countries: directoryView.coverage(list).stats.countries,
    countryCounts: countries
  };
}

function vendorProfileUrl(c) {
  if (c.canonical_id) return 'company.html?id=' + encodeURIComponent(c.canonical_id);
  if (c.id && c.id.indexOf('cmp:') === 0) return 'company.html?id=' + encodeURIComponent(c.id);
  if (c.kind === 'manufacturer' && c.slug) return '/manufacturers/' + encodeURIComponent(c.slug) + '/';
  if (c.slug) return 'company.html?c=' + encodeURIComponent(c.slug);
  return c.website || '#';
}

function vendorCard(c) {
  var kIcon = VENDOR_KIND_ICONS[c.kind] || '🏢';
  var kLbl = VENDOR_KIND_LABELS[c.kind] || c.kind || '—';
  var loc = [c.headquarters, c.country].filter(Boolean).join(', ') || c.country || '—';
  var caps = (c.capability_labels || []).slice(0, 5);
  var roleList = (c.roles && c.roles.length) ? c.roles : [kLbl];
  var roleBadges = roleList.map(function (r) {
    return '<span class="vnd-badge">' + kIcon + ' ' + esc(r) + '</span>';
  }).join(' ');
  var facBadge = (c.factory_count && c.factory_count > 1)
    ? '<span class="vnd-badge" style="background:rgba(245,166,35,.14);color:var(--amber)">🏭 ' + c.factory_count + ' Plants</span>'
    : '';
  return '<div class="vnd-card">' +
    '<div>' +
      '<div class="vnd-card-head">' +
        '<div style="display:flex; align-items:flex-start; gap:8px;">' +
          '<input type="checkbox" class="vnd-select" data-name="' + esc(c.name) + '" title="Select to compare / multi-RFQ" style="margin-top:4px; accent-color:var(--amber); cursor:pointer;">' +
          '<a href="' + esc(vendorProfileUrl(c)) + '" class="vnd-name">' + esc(dash(c.name)) + '</a>' +
          eventBadges.htmlFor({ slug: c.slug, name: c.name }) +
        '</div>' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">' + roleBadges + facBadge + '</div>' +
      '</div>' +
      '<div class="vnd-loc" style="padding-left:22px">📍 ' + esc(loc) + '</div>' +
      (caps.length ? '<div class="vnd-caps" style="padding-left:22px">' + caps.map(function (l) { return '<span class="vnd-cap">' + esc(l) + '</span>'; }).join('') + '</div>' : '') +
    '</div>' +
    '<div class="vnd-foot">' +
      (c.website ? '<a href="' + esc(c.website) + '" target="_blank" rel="noopener" class="btn btn-outline btn-sm" style="font-size:.76rem">Site ↗</a>' : '<span></span>') +
      '<a href="rfq.html?company=' + encodeURIComponent(c.name || '') + '" class="btn btn-amber btn-sm" style="font-size:.76rem">Inquire / RFQ →</a>' +
    '</div>' +
  '</div>';
}

function countryLabels(counts) {
  var merged = {};
  Object.keys(counts || {}).forEach(function (name) {
    var label = displayCountry(name) || name;
    merged[label] = (merged[label] || 0) + counts[name];
  });
  return merged;
}
function pinList(list) {
  return list || [];
}
function vendors(companies) {
  var list = pinList(companies || []);
  var view = stats(list);
  view.countryCounts = countryLabels(view.countryCounts);
  var shown = list.slice(0, 75);
  var cards = shown.map(vendorCard).join('');
  var note = list.length > 75
    ? '<p style="grid-column:1/-1;text-align:center;color:var(--muted);font-size:.85rem;padding:14px 0">Showing 75 of ' + list.length + ' matching suppliers — refine with the search bar or country filter.</p>'
    : '';
  var names = countrySort.sortCountries(Object.keys(view.countryCounts));
  var options = '<option value="">All Countries</option>' + names.map(function (cc) {
    return '<option value="' + esc(cc) + '">' + esc(cc) + ' (' + view.countryCounts[cc] + ')</option>';
  }).join('');
  var oemHeadline = view.oem;
  try {
    var siteStats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
    if (typeof siteStats.manufacturers === 'number') oemHeadline = siteStats.manufacturers;
  } catch (e) { /* fixture renders keep the directory-row OEM count */ }
  return {
    total: view.total,
    oem: oemHeadline,
    components: view.components,
    countries: view.countries,
    countryOptions: options,
    listHtml: cards + note
  };
}

function directoryProfileUrl(c) {
  if (/^\/(?:accessories|machinery|laboratories|services|logistics)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(c.profile_url || '')) return c.profile_url;
  var slug = c.slug ? String(c.slug).replace(/^(acc|mach|lab|srv|log|asc|edu|buy|med):/, '') : '';
  if (c.kind === 'manufacturer' && slug) return '/manufacturers/' + esc(slug) + '/';
  if (c.kind === 'component_supplier') return slug ? 'accessories/' + esc(slug) + '/' : 'accessories.html';
  if (c.kind === 'machinery_manufacturer') return 'machinery.html';
  if (c.kind === 'testing_laboratory') return 'laboratories.html';
  if (c.kind === 'service_repair') return 'services.html';
  if (c.kind === 'transport_logistics') return 'logistics.html';
  if (c.kind === 'industry_association') return 'associations.html';
  if (c.kind === 'education_provider') return 'education.html';
  if (c.kind === 'buyer_procurement') return 'buyers.html';
  if (c.kind === 'media_publication') return 'media.html';
  return c.website || '#';
}

function completeness(c) {
  if (c.completeness_score != null) return c.completeness_score;
  if (c.research_completeness) return Math.min(100, c.research_completeness * 15);
  return 40;
}

function claimListingLink(c) {
  if (!c || c.kind !== 'manufacturer') return '';
  var slug = String(c.slug || '').trim().toLowerCase();
  var href = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? '/claim-listing/' + slug + '/' : '/claim-listing/';
  return '<a class="btn btn-outline btn-sm claim-listing-link" href="' + esc(href) + '" data-claim-listing="1">Claim this listing</a>';
}

var UNKNOWN_COUNTRY = directoryView.UNKNOWN_COUNTRY;
var directoryCountry = directoryView.countryKey;

function recordedLocationCount(c) {
  var seen = Object.create(null);
  (Array.isArray(c.factories) ? c.factories : []).forEach(function (f) {
    if (!f) return;
    var city = String(f.city || '').trim(), country = String(f.country || '').trim(), missing = /^(?:[-–—]+|unknown|n\/a|not stated)$/i;
    if (!city || !country || missing.test(city) || missing.test(country)) return;
    seen[(city + '|' + country).toLowerCase()] = true;
  });
  return Object.keys(seen).length;
}

function directoryCard(c) {
  var held = c.sourcing_on_hold === true;
  var locationCount = held ? 0 : recordedLocationCount(c);
  var compScore = completeness(c);
  var compClass = compScore >= 70 ? 'kg-comp-high' : (compScore >= 45 ? 'kg-comp-mid' : 'kg-comp-low');
  var isUhv = c.voltage && c.voltage.num && c.voltage.num >= 765;
  var isEhv = c.voltage && c.voltage.num && c.voltage.num >= 400 && !isUhv;
  var specs = [];
  if (c.voltage && c.voltage.value) {
    specs.push('<span class="kg-spec-pill ' + (isUhv ? 'uhv' : (isEhv ? 'ehv' : '')) + '">⚡ ' + esc(c.voltage.value) + (isUhv ? ' UHV' : (isEhv ? ' EHV' : '')) + '</span>');
  }
  if (c.mva && c.mva.value) specs.push('<span class="kg-spec-pill">📦 ' + esc(c.mva.value) + '</span>');
  if (locationCount) {
    specs.push('<span class="kg-spec-pill fac">📍 ' + locationCount + ' listed location' + (locationCount !== 1 ? 's' : '') + '</span>');
  }
  var certs = (Array.isArray(c.certs) ? c.certs : typeof c.certs === 'string' ? c.certs.split(/[;,]/) : [])
    .filter(function (value) { return typeof value === 'string' && value.trim(); })
    .map(function (value) { return value.trim(); });
  if (certs.length) specs.push('<span class="kg-spec-pill">📜 ' + esc(certs.slice(0, 2).join(', ')) + '</span>');
  var kindIcon = DIR_KIND_ICONS[c.kind] || '🏢';
  var kindText = DIR_KIND_LABELS[c.kind] || c.kind || '—';
  var evidence = c.evidence || 'UNKNOWN';
  var flag = !held && c.kind === 'manufacturer' ? availability.forSlug(c.slug, AVAILABILITY) : null;
  return '<div class="kg-card"' + (flag ? availability.rowAttrs(flag) : '') + ' data-id="' + esc(c.id) + '">' +
    '<div class="kg-card-check"><input type="checkbox" aria-label="Compare ' + esc(c.name) + '" data-cmp="' + esc(c.id) + '"></div>' +
    '<div class="kg-card-main">' +
      '<div class="kg-card-head">' +
        '<span class="kg-title-wrap">' +
        '<a class="kg-card-title" href="' + directoryProfileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '" data-track-kind="' + esc(c.kind) + '" data-track-country="' + esc(c.country) + '">' + esc(dash(c.name)) + '</a>' +
        eventBadges.htmlFor({ slug: c.slug, name: c.name }) +
        '</span>' +
        '<span class="kg-card-loc">' + esc(directoryCountry(c.country) === 'GCC' ? 'GCC region' : directoryCountry(c.country)) + (c.region ? ' · ' + esc(c.region) : '') + '</span>' +
        '<span class="dir-tag" style="background:rgba(245,166,35,.12);border-color:var(--amber);color:var(--text);font-weight:700">' + kindIcon + ' ' + esc(kindText) + '</span>' +
        '<span class="ev-badge ' + (EV_CLASS[evidence] || 'ev-unknown') + '">' + esc(EV[evidence] || evidence) + '</span>' +
        (held ? '<span class="dir-tag" data-sourcing-hold="1">Sourcing paused · Operating status unverified</span>' : flag ? availability.markHtml(flag, c.slug) : '') +
      '</div>' +
      (!held && c.repair_scope ? '<p class="dir-repair-scope" style="font-size:.82rem;margin:6px 0"><strong>Repair · provider-reported</strong> · ' + esc(c.repair_scope.location) +
        '. ' + esc(c.repair_scope.scope) + ' <a href="' + esc(c.repair_scope.source) + '" target="_blank" rel="noopener">Provider source ↗</a></p>' : '') +
      (specs.length ? '<div class="kg-card-specs">' + specs.join('') + '</div>' : '') +
      '<div class="dir-tags">' + (c.capability_labels || []).slice(0, 6).map(function (l) { return '<span class="dir-tag">' + esc(l) + '</span>'; }).join('') + '</div>' +
      '<div class="kg-comp-wrapper"><span>Completeness: <b>' + compScore + '%</b></span><span class="kg-comp-bar"><span class="kg-comp-fill ' + compClass + '" style="width:' + compScore + '%"></span></span><span style="font-size:.72rem;color:var(--muted)">· Provenance: ' + directoryView.sourceHtml(c) + '</span></div>' +
    '</div>' +
    '<div class="kg-card-actions">' +
      (!held ? '<a class="btn btn-amber btn-sm" href="/rfq.html?company=' + encodeURIComponent(c.name || '') + '" data-track="rfq_started_directory" data-track-entity="' + esc(c.name) + '" aria-label="Start an RFQ with ' + esc(c.name) + ' as a supplier preference">Start RFQ</a>' : '') +
      '<a class="btn btn-outline btn-sm" href="' + directoryProfileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '">Profile →</a>' +
      (!held && c.website ? '<a class="btn btn-outline btn-sm" href="' + esc(c.website) + '" target="_blank" rel="noopener" style="font-size:.72rem" data-track="official_website_click" data-track-entity="' + esc(c.name) + '">Site ↗</a>' : '') +
      (held ? '' : claimListingLink(c)) +
    '</div>' +
  '</div>';
}

function directoryStatsHtml(html, companies) {
  var stats = directoryView.coverage(companies || []).stats;
  stats.manufacturers = manufacturerHeadline(null, directoryView.coverage(companies || []).kinds.manufacturer || 0);
  return html.replace(/(data-directory-stat="(\w+)">)[^<]*/g, function (match, prefix, key) {
    return Object.prototype.hasOwnProperty.call(stats, key) ? prefix + stats[key] : match;
  });
}

function directoryRoot(companies, siteStats) {
  var list = pinList(companies || []);
  var view = directoryView.coverage(list);
  var countries = view.countries;
  var kinds = view.kinds;
  var names = countrySort.sortCountries(Object.keys(countries).filter(directoryView.isCountry));
  var countryOptions = '<option value="">All locations</option>';
  if (names.length) countryOptions += '<optgroup label="Countries and territories (' + names.length + ')">' + names.map(function (cc) {
    return '<option value="' + esc(cc) + '">' + esc(cc) + ' (' + countries[cc] + ')</option>';
  }).join('') + '</optgroup>';
  if (countries.GCC) countryOptions += '<optgroup label="Regions"><option value="GCC">GCC region (' + countries.GCC + ')</option></optgroup>';
  if (countries[UNKNOWN_COUNTRY]) countryOptions += '<option value="' + UNKNOWN_COUNTRY + '">' + UNKNOWN_COUNTRY + ' (' + countries[UNKNOWN_COUNTRY] + ')</option>';
  var statsDoc = siteStats || {};
  var manufacturerCount = kinds.manufacturer || 0;
  var manufacturerLabel = manufacturerHeadline(statsDoc, manufacturerCount);
  var tabs = [
    { key: '', label: '🌐 All Ecosystem', count: list.length },
    { key: 'manufacturer', label: '⚡ Manufacturers', count: manufacturerCount },
    { key: 'component_supplier', label: '🧩 Components & Materials', count: kinds.component_supplier || 0 },
    { key: 'service_repair', label: '🛠️ Service & Repair', count: kinds.service_repair || 0 },
    { key: 'transport_logistics', label: '🚢 Logistics', count: kinds.transport_logistics || 0 },
    { key: 'testing_laboratory', label: '🔬 Testing Labs', count: kinds.testing_laboratory || 0 },
    { key: 'machinery_manufacturer', label: '⚙️ Machinery', count: kinds.machinery_manufacturer || 0 },
    { key: 'industry_association', label: '🏛️ Associations', count: kinds.industry_association || 0 },
    { key: 'education_provider', label: '🎓 Education', count: kinds.education_provider || 0 },
    { key: 'buyer_procurement', label: '🏢 Buyers', count: kinds.buyer_procurement || 0 },
    { key: 'media_publication', label: '📰 Media', count: kinds.media_publication || 0 }
  ].filter(function (t) { return t.key === '' || t.count > 0; });
  var tabsHtml = tabs.map(function (t) {
    var badge = t.key === 'manufacturer' ? manufacturerLabel : t.count;
    return '<button class="kg-tab-btn ' + (t.key === '' ? 'active' : '') + '" data-set-kind="' + esc(t.key) + '">' + t.label + ' <span class="badge-cnt">' + badge + '</span></button>';
  }).join('');
  var typeOpts = ['power', 'distribution', 'dry_type', 'special'].map(function (t) {
    var label = t.replace(/_/g, ' ').replace(/^./, function (ch) { return ch.toUpperCase(); });
    return '<option value="' + t + '">' + label + '</option>';
  }).join('');
  var shown = list.slice(0, 60);
  var more = list.length > 60
    ? '<p class="dir-more-note" style="text-align:center;color:var(--muted);font-size:.85rem;padding:12px 0 24px">Showing the first 60 records. <a href="/manufacturers.html">Browse the manufacturer census</a> if interactive filters are unavailable.</p>'
    : '';
  var coverage = '<details class="kg-hero-banner"><summary>Directory coverage and evidence</summary>' +
    '<p style="color:#b8c4d4;font-size:.95rem;margin:0;max-width:840px;line-height:1.5">An interconnected, sourced database connecting power and distribution transformer OEMs, component &amp; material suppliers, service contractors, heavy transport, testing laboratories, associations, training academies, and buyers. <b>Factual evidence, sourced records, zero subjective rankings.</b></p>' +
    dataAsOf.html(statsDoc.updated, '#b8c4d4') +
    '<div class="kg-kpi-grid">' +
      '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="manufacturers">' + manufacturerLabel + '</div><div class="kg-kpi-lbl">Manufacturers</div></div>' +
      '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="factories">' + (typeof statsDoc.factories === 'number' ? statsDoc.factories : '—') + '</div><div class="kg-kpi-lbl">Sourced plants</div></div>' +
      '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="capabilities">' + (typeof statsDoc.capabilities === 'number' ? statsDoc.capabilities : '—') + '</div><div class="kg-kpi-lbl">Capabilities</div></div>' +
      '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="countries">' + view.stats.countries + '</div><div class="kg-kpi-lbl">Countries and territories with directory records</div></div>' +
      '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="indexedEntities">' + view.stats.indexedEntities + '</div><div class="kg-kpi-lbl">Indexed entities</div></div>' +
    '</div></details>';
  return '<div class="kg-tabs-bar" style="overflow-x:auto;white-space:nowrap;padding-bottom:6px">' + tabsHtml + '</div>' +
    '<div class="dir-controls">' +
      '<input id="dirQ" type="search" aria-label="Search the supplier directory" placeholder="Company, product or capability (e.g. pressboard, OLTC, 400 kV)" value="">' +
      '<select id="dirCountry" aria-label="Filter by location">' + countryOptions + '</select>' +
      '<select id="dirType" aria-label="Filter by transformer type"><option value="">All Transformer Types</option>' + typeOpts + '</select>' +
      '<select id="dirKv" aria-label="Filter by minimum voltage class"><option value="0">Any Voltage Class</option><option value="110">110 kV+ (HV)</option><option value="220">220 kV+ (HV)</option><option value="400">400 kV+ (EHV)</option><option value="765">765 kV+ (UHV)</option></select>' +
      '<select id="dirEv" aria-label="Filter by evidence level"><option value="">Any Evidence Level</option><option value="CONFIRMED">Confirmed</option><option value="COMPANY_REPORTED">Company Reported</option><option value="INFERRED">Inferred</option><option value="UNKNOWN">Unknown</option></select>' +
      '<button id="dirClear" class="btn btn-outline btn-sm">Reset</button>' +
    '</div>' +
    '<div class="kg-quick-bar">' +
      '<span class="kg-quick-lbl">Quick Filters:</span>' +
      '<button class="kg-quick-pill" data-set-minkv="400">⚡ ≥400 kV (EHV)</button>' +
      '<button class="kg-quick-pill" data-set-minkv="765">⚡ 765 kV (UHV)</button>' +
      '<button class="kg-quick-pill" data-toggle="multiPlant" title="Listed locations are not proof of operating plants">📍 Multiple listed locations</button>' +
      '<button class="kg-quick-pill" data-toggle="shippable">Shippable units</button>' +
      '<button class="kg-quick-pill" data-toggle="slots">Open production slots</button>' +
      '<button class="kg-quick-pill" data-set-ev="CONFIRMED">✅ Confirmed Evidence</button>' +
      '<button class="kg-quick-pill" data-set-mincomp="70">⭐ ≥70% Profile Completeness</button>' +
    '</div>' +
    '<div class="dir-count" style="display:flex;justify-content:space-between;align-items:center;color:var(--muted);font-size:.85rem;margin:14px 0 10px">' +
      '<span class="dir-results-status" role="status" tabindex="-1" aria-live="polite" aria-atomic="true">' + (shown.length ? 'Showing ' + shown.length + ' of ' + list.length + ' directory records' : 'No directory records') + '</span>' +
      '<span style="font-size:.8rem;color:var(--accent);font-weight:600">Tip: Select up to 5 entities to compare side-by-side</span>' +
    '</div>' +
    '<p id="dirCompareStatus" class="dir-compare-status" role="status"></p><div id="dirCompare" class="dir-compare"></div>' +
    '<div class="dir-list">' + shown.map(directoryCard).join('') + '</div>' +
    more + coverage +
    '<div class="dir-note" style="font-size:.78rem;color:var(--muted);margin-top:20px;line-height:1.6;border-top:1px solid var(--border);padding-top:14px">Capability evidence is independent of commercial/paid status. <b>Potentially relevant</b> does not mean technically qualified — verify with the manufacturer before a commercial decision. UNKNOWN is shown rather than guessed.</div>' +
    '<div id="tpCmpDock" class="tp-cmp-dock"></div>';
}

module.exports = {
  esc: esc,
  dash: dash,
  countryFilterKey: countryFilterKey,
  stats: stats,
  vendors: vendors,
  directoryRoot: directoryRoot,
  directoryStatsHtml: directoryStatsHtml,
  vendorCard: vendorCard,
  directoryCard: directoryCard
};
