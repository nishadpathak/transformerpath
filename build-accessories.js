#!/usr/bin/env node
/* build-accessories.js — TransformerPath Transformer Accessories Directory.
 *
 * Generates a verified, searchable directory of transformer accessories
 * manufacturers/suppliers from data/accessories.json, plus a per-company entity
 * page each. Every entry carries a verification_status and verification_date so
 * the directory is honest about what was website-verified vs pending.
 *
 * Categories covered: Buchholz relays, bushings (HV/LV), tap changers (OLTC/DETC),
 * conservator tanks, breathers, radiators/cooling, cooling fans, oil-level and
 * temperature indicators, pressure-relief devices, oil treatment, oil-circulation
 * pumps, monitoring/diagnostic devices, transformer oil/ester, pressboard/insulation,
 * CRGO, copper/CTC, laminated wood, DDP/DPE, test equipment.
 *
 * Run: node build-accessories.js  (part of the Netlify build command).
 */
'use strict';
const fs = require('fs');
const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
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
 * boilerplate first; cut the entity name only at a word edge, only when the
 * bare name plus brand still exceeds the budget. Full name stays in H1. */
function fitAccessoryTitle(name) {
  const brand = ' | TransformerPath';
  const full = String(name || '') + ' — Transformer Accessories Supplier' + brand;
  if (escTitleLen(full) <= 60) return full;
  const shorter = String(name || '') + ' — Accessories Supplier' + brand;
  if (escTitleLen(shorter) <= 60) return shorter;
  const branded = String(name || '') + brand;
  if (escTitleLen(branded) <= 60) return branded;
  return cutTitleWord(name, 60 - brand.length) + brand;
}

const { directoryBadge, scrubLegacyLabels } = require('./lib/provenance-badge');
const listingRichness = require('./lib/listing-richness');
const metaDesc = require('./lib/meta-description');
function slugify(s) {
  const base = String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (base) return base;
  return require('./lib/company-aliases').slugify(s);
}
const exhibitorTags = require('./lib/exhibitor-tags');
const eventBadges = require('./event-badges');
const { accessoryPublicSlug } = require('./lib/accessory-slug');
function tpmFor(slug) {
  try {
    const lookup = JSON.parse(fs.readFileSync('data/permanent-id-lookup.json', 'utf8'));
    return (lookup.by_slug && lookup.by_slug[slug]) || '';
  } catch (e) { return ''; }
}

const DATA = JSON.parse(fs.readFileSync('data/accessories.json', 'utf8'));
const SUPPLIERS = DATA.suppliers || [];
const CATEGORIES = DATA.categories || [];

function catPills(list) { return (list || []).map((c) => '<span class="tpill">' + esc(c) + '</span>').join(' '); }

// Map an accessory category to the relevant /components/<slug> page so each
// supplier entity page cross-links to the Components guide (part of the site's
// buyer/navigation loop). Only exact/high-confidence matches; unmatched
// categories simply produce no component link (never an invented one).
const CAT_TO_COMP = {
  'Buchholz relays': 'protection-monitoring',
  'Protection / monitoring': 'protection-monitoring',
  'Monitoring / diagnostic devices': 'protection-monitoring',
  'Temperature indicators': 'protection-monitoring',
  'Oil-level indicators': 'protection-monitoring',
  'Pressure-relief devices': 'protection-monitoring',
  'Bushings (HV, LV)': 'transformer-bushings',
  'High voltage insulators / porcelain / composite shells': 'high-voltage-insulators',
  'Tap changers (OLTC / DETC)': 'on-load-tap-changers',
  'Radiators / cooling systems': 'transformer-cooling',
  'Cooling fans': 'transformer-cooling',
  'Pressboard / insulation materials': 'insulation-materials',
  'DDP / DPE (densified pressboard)': 'insulation-materials',
  'Laminated wood / insulation wood': 'insulation-materials',
  'Transformer oil / ester fluids': 'oil-fluids-preservation',
  'CRGO (core steel)': 'conductors-and-core',
  'Copper / CTC conductors': 'conductors-and-core',
  'Conservator tanks': 'tank-and-mechanical',
  'Breathers (silica gel)': 'tank-and-mechanical',
  'Oil treatment devices': 'tank-and-mechanical',
  'Oil-circulation pumps': 'tank-and-mechanical',
  'Transformer Accessories': 'tank-and-mechanical'
};
function compLinks(s) {
  const slugs = [...new Set((s.categories || []).map((c) => CAT_TO_COMP[c]).filter(Boolean))];
  if (!slugs.length) return '';
  // Component directory labels for the pills' accessible text.
  const LABEL = { 'protection-monitoring': 'Protection & Monitoring', 'transformer-bushings': 'Bushings & Terminations', 'high-voltage-insulators': 'High-Voltage Insulators', 'on-load-tap-changers': 'Tap-Changers', 'transformer-cooling': 'Cooling', 'insulation-materials': 'Insulation Materials', 'conductors-and-core': 'Conductors & Core', 'oil-fluids-preservation': 'Oil, Fluids & Preservation', 'tank-and-mechanical': 'Tank & Mechanical' };
  const { componentSlugHref } = require('./lib/component-href');
  return '<h2>Related components</h2><div style="margin:4px 0 8px">' + slugs.map((c) => '<a class="tpill" href="' + componentSlugHref('../../', c) + '" data-track="component_crosslink" data-track-supplier="' + esc(s.name) + '">' + esc(LABEL[c] || c) + '</a>').join(' ') + '</div>';
}

function groupLocations(s) {
  const rows = Array.isArray(s.group_locations) ? s.group_locations : [];
  const items = rows.filter(r => r && typeof r.location === 'string' && r.location.trim() &&
    typeof r.status === 'string' && r.status.trim() && listingRichness.accessoryEvidenceUrl({directory_evidence_url:r.source}))
    .map(r => '<li><strong>' + esc(r.location) + '</strong> — ' + esc(r.status) + ' <a href="' +
      esc(listingRichness.accessoryEvidenceUrl({directory_evidence_url:r.source})) +
      '" rel="noopener" target="_blank">Company source</a></li>');
  return items.length ? '<section aria-labelledby="group-locations"><h2 id="group-locations">Worldwide group locations</h2><p>These are group sites, not all part of this local legal entity. Confirm the site and the scope for your order.</p><ul>' + items.join('') + '</ul></section>' : '';
}

/* The part pages this supplier appears on, each with a quote button for it. */
const { PARTS } = require('./build-part-hubs');
function partQuoteHtml(s) {
  if (/inactive|retired/i.test(String(s.listing_status || ''))) return '';
  const parts = PARTS.filter((p) => fs.existsSync('parts/' + p.slug + '/index.html') && (s.categories || []).some((c) => p.match.test(c)));
  if (!parts.length) return '';
  return '<h2>Request a quote by part</h2><ul>' + parts.map((p) =>
    '<li><a href="/parts/' + p.slug + '/" style="color:var(--accent)">' + esc(p.plural) + '</a> · <a href="/rfq.html?spec=' + encodeURIComponent(p.plural) + '&amp;company=' + encodeURIComponent(s.name) + '" style="color:var(--accent);font-weight:600" data-track="rfq_started" data-track-supplier="' + esc(s.name) + '">Request quote</a></li>').join('') +
    '</ul><p style="font-size:.8rem;color:var(--muted)">Your request goes to TransformerPath for review, not straight to the company. No price or stock is checked here.</p>';
}

function page(s) {
  const slug = accessoryPublicSlug(s);
  const url = 'https://transformerpath.com/accessories/' + slug + '/';
  const loc = [s.city, s.state, s.country].filter(Boolean).join(', ');
  const evidenceUrl = listingRichness.accessoryEvidenceUrl(s);
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(fitAccessoryTitle(s.name)) + '</title>' +
    '<meta name="description" content="' + esc(metaDesc.metaDescription(s.description, metaDesc.profileFallback({ name: s.name, category: ((s.categories || []).slice(0, 2).join(', ') || 'transformer accessories') + ' supplier listing', city: s.city, country: s.country }))) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(s.name) + ' — Transformer Accessories Supplier"><meta property="og:url" content="' + url + '">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="' + listingRichness.robots(listingRichness.accessoryIndexable(s)) + '">' +
    '<link rel="stylesheet" href="../../style.css?v=5"><link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
    '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: s.name, url: s.website || url, description: (s.description || '').slice(0, 200), address: { '@type': 'PostalAddress', addressLocality: s.city, addressRegion: s.state, addressCountry: s.country } }) + '</script>' +
    '<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 90px}.c-wrap h1{font-size:1.8rem;color:var(--ink)}.c-wrap .lead{color:var(--muted);font-size:1rem;max-width:760px}.c-wrap h2{font-size:1.25rem;color:var(--ink);margin-top:26px}.c-wrap .evmeta{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:.9rem;color:var(--muted);margin:6px 0 16px}.c-wrap .evmeta b{color:var(--text)}.c-wrap .tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.74rem;color:var(--text);margin:3px 4px 3px 0}.c-wrap ul{padding-left:20px;line-height:1.7}.c-wrap table{width:100%;border-collapse:collapse;margin:10px 0}.c-wrap table th{text-align:left;color:var(--muted);font-weight:600;padding:6px 10px;border-bottom:1px solid var(--border);width:38%}.c-wrap table td{padding:6px 10px;border-bottom:1px solid var(--border);color:var(--text)}</style>' +
    '</head>\n<body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap">' +
    '<nav style="font-size:.8rem;color:var(--muted);margin-bottom:12px"><a href="../../accessories.html" style="color:var(--accent)">Accessories</a> › ' + esc(s.name) + '</nav>' +
    '<h1>' + esc(s.name) + '</h1>' +
    (function () { const badge = eventBadges.htmlFor({ slug: slug, name: s.name }); return badge ? '<p class="profile-events">' + badge + '</p>' : ''; })() +
    (tpmFor(slug) ? '<p style="margin:6px 0 0;font-size:.82rem;color:var(--muted)">Permanent company ID <span data-copy-id="' + esc(tpmFor(slug)) + '">' + esc(tpmFor(slug)) + '</span> <span style="opacity:.75">(stable directory identity — not a certification)</span></p>' : '') +
    '<div class="evmeta"><span><b>Country</b> ' + esc(s.country) + '</span>' + (s.state ? '<span><b>State</b> ' + esc(s.state) + '</span>' : '') + (s.city ? '<span><b>City</b> ' + esc(s.city) + '</span>' : '') + (s.website ? '<span><a href="' + esc(s.website) + '" target="_blank" rel="noopener" style="color:var(--accent)">Official website ↗</a></span>' : '') + (s.email ? '<span><b>Email</b> ' + esc(s.email) + '</span>' : '') + '</div>' +
    '<p class="lead">' + esc(s.description) + '</p>' +
    (s.event_note && String(s.description || '').indexOf(s.event_note) === -1 ? '<p data-event-note="1">' + esc(s.event_note) + '</p>' : '') +
    require('./lib/paid-listings').profileClaimBlockHtml({ companySlug: slug, trackName: s.name, omitClaimLink: !fs.existsSync('claim-listing/' + slug + '/index.html') }) +
    exhibitorTags.block(exhibitorTags.forSlug(slug), { claim: true, officialWebsite: s.website }) +
    ((s.categories && s.categories.length) ? '<h2>Product categories</h2><div style="margin:4px 0 8px">' + catPills(s.categories) + '</div>' : '') +
    groupLocations(s) +
    partQuoteHtml(s) +
    compLinks(s) +
    '<h2>Company record</h2><table>' +
    '<tr><th>Company</th><td>' + esc(s.name) + (s.parent_group ? ' <span class="sub-l">(' + esc(s.parent_group) + ')</span>' : '') + '</td></tr>' +
    '<tr><th>Role</th><td><b style="color:var(--accent)">' + esc(s.role || s.manufacturer_status || 'MANUFACTURER') + '</b></td></tr>' +
    '<tr><th>Location</th><td>' + esc(loc || '—') + '</td></tr>' +
    '<tr><th>Accessory categories</th><td>' + esc((s.categories || []).join(', ')) + '</td></tr>' +
    (s.product_family ? '<tr><th>Product family</th><td>' + esc(s.product_family) + '</td></tr>' : '') +
    (s.manufacturer_product_name ? '<tr><th>Product / Trade names</th><td>' + esc(s.manufacturer_product_name) + '</td></tr>' : '') +
    (s.technology_subtypes && s.technology_subtypes.length ? '<tr><th>Technology subtypes</th><td><b style="color:var(--ink)">' + esc(s.technology_subtypes.join(', ')) + '</b></td></tr>' : '') +
    (s.voltage_evidence_kv ? '<tr><th>Voltage class & evidence</th><td><b style="color:var(--accent)">' + esc(s.voltage_evidence_kv) + '</b></td></tr>' : '') +
    (s.max_current_a ? '<tr><th>Rated through-current</th><td>' + esc(s.max_current_a.toLocaleString()) + ' A</td></tr>' : '') +
    (s.mounting_type && s.mounting_type.length ? '<tr><th>Mounting configuration</th><td>' + esc(s.mounting_type.join(', ')) + '</td></tr>' : '') +
    (s.thermal_class ? '<tr><th>Thermal insulation class</th><td>' + esc(s.thermal_class) + '</td></tr>' : '') +
    (s.epoxy_coating_pattern ? '<tr><th>Epoxy dotting pattern</th><td>' + esc(s.epoxy_coating_pattern) + '</td></tr>' : '') +
    (s.density_g_cm3 ? '<tr><th>Density</th><td>' + esc(s.density_g_cm3) + '</td></tr>' : '') +
    (s.base_thickness_mm ? '<tr><th>Base thickness range</th><td>' + esc(s.base_thickness_mm) + '</td></tr>' : '') +
    (s.grades && s.grades.length ? '<tr><th>Documented grades</th><td>' + esc((Array.isArray(s.grades) ? s.grades.join(', ') : s.grades)) + '</td></tr>' : '') +
    (s.thickness_range_mm ? '<tr><th>Thickness / dimensions</th><td>' + esc(s.thickness_range_mm) + '</td></tr>' : '') +
    (s.standards && s.standards.length ? '<tr><th>Technical standards</th><td>' + esc((Array.isArray(s.standards) ? s.standards.join(', ') : s.standards)) + '</td></tr>' : '') +
    (s.founded_year ? '<tr><th>Founded</th><td>' + esc(String(s.founded_year)) + '</td></tr>' : '') +
    (s.legal_note ? '<tr><th>Legal entity</th><td>' + esc(s.legal_note) + require('./lib/stated-profile').legalSources(s).map(function (row) { return ' <a href="' + esc(row.url) + '" target="_blank" rel="noopener">' + esc(row.label) + '</a>'; }).join('') + '</td></tr>' : '') +
    (s.evidence_source ? '<tr><th>Primary evidence citation</th><td><span style="font-size:.85rem;color:var(--muted)">' + esc(s.evidence_source) + '</span>' + (evidenceUrl ? ' <a href="' + esc(evidenceUrl) + '" target="_blank" rel="noopener">Open source ↗</a>' : '') + '</td></tr>' : '') +
    (s.source_tier ? '<tr><th>Source tier</th><td><span class="tpill" style="color:#10b981;border-color:rgba(16,185,129,.4)">' + esc(s.source_tier) + '</span></td></tr>' : '') +
    require('./lib/stated-profile').accessoryRows(s) +
    '<tr><th>Provenance</th><td>' + (directoryBadge(s) || '—') + '</td></tr>' +
    '</table>' +
    '<p style="font-size:.78rem;color:var(--muted);margin-top:8px">Directory entries are informational supplier listings and do not imply verification, endorsement or commercial affiliation. Verification reflects a website check on the date recorded; always carry out your own due diligence before a commercial decision.</p>' +
    '<div class="card" style="background:rgba(245,166,35,.06);border-color:var(--accent);padding:16px 18px;text-align:center;margin-top:24px"><b style="color:var(--text)">Supply transformer accessories?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Get your company listed in the directory, or post a requirement to reach accessory suppliers.</p>' +
    '<a class="btn btn-amber" href="../../list-company.html" data-track="supplier_claim_started">Get listed</a> <a class="btn btn-outline btn-sm" href="../../rfq.html" data-track="rfq_started">Submit an RFQ</a></div>' +
    '<p style="font-size:.85rem;color:var(--muted);text-align:center;margin-top:18px">Compare suppliers side by side in the <a href="../../buyers-guide.html" style="color:var(--accent);font-weight:600" data-track="buyers_guide_crosslink" data-track-supplier="' + esc(s.name) + '">Buyer\'s Guide</a>, or browse the <a href="../../components.html" style="color:var(--accent);font-weight:600">Components</a> library.</p>' +
    '</main>\n' + FOOT + '\n<script src="../../analytics.js" defer></script>\n<script src="/quote-request.js" defer></script>\n' +
    (eventBadges.htmlFor({ slug: slug, name: s.name }) ? eventBadges.deferScript() : '') +
    '</body>\n</html>';
}

// Directory index page is generated by build-accessories.html (data-driven client-side).
// This builder only generates the per-supplier entity pages.
// Generate a small meta file for the index page to consume.
fs.mkdirSync('accessories', { recursive: true });
let built = 0, indexable = 0, rich = 0;
SUPPLIERS.forEach((s) => {
  try {
    if (/^(Inactive|Unverified)$/i.test(s.verification_status || '')) return; // don't generate pages for inactive/unverified
    const slug = accessoryPublicSlug(s);
    fs.mkdirSync('accessories/' + slug, { recursive: true });
    fs.writeFileSync('accessories/' + slug + '/index.html', page(s));
    built++;
    indexable++;
    if (listingRichness.accessoryIndexable(s)) rich++;
  } catch (e) { console.error('!! ' + s.name + ' failed: ' + e.message); }
});
console.log('accessory supplier entity pages:', built, '| index,follow:', rich, '| noindex,follow:', built - rich);

fs.writeFileSync('data/accessories-meta.json', JSON.stringify({ total: indexable, categories: CATEGORIES }, null, 2));

const { accessoryCrawlLinks } = require('./lib/accessory-crawl-links');

/* ── Embed accessories data inline in the /accessories index so it paints with
 * no fetch round-trip (removes the empty-list flash). The interactive category
 * filter + search still run, but as soon as the page loads, not after a JSON
 * round-trip. Idempotent: re-injects every build.
 */
(function embedIndexData() {
  try {
    const publicDoc = JSON.parse(JSON.stringify(DATA));
    delete publicDoc.$schema;
    (publicDoc.suppliers || []).forEach(function (row) {
      delete row.never_contact;
      delete row.do_not_contact;
      delete row.outreach_flags;
      delete row.flags;
      row.public_slug = accessoryPublicSlug(row);
    });
    const json = scrubLegacyLabels(JSON.stringify(publicDoc)).replace(/<\/script/gi, '<\\/script');
    const crawl = accessoryCrawlLinks((publicDoc.suppliers || []).filter(function (row) {
      return row.public_slug && fs.existsSync('accessories/' + row.public_slug + '/index.html');
    }));
    if (/never_contact|do_not_contact/i.test(json)) throw new Error('outreach flag leaked into accessories.html');
    const marker = "<script src='data/accessories.json'";
    let s = fs.readFileSync('accessories.html', 'utf8');
    // Inject the inline data variable right before the app <script> that fetches it.
    const inject = '<script>window.__TP_ACCESSORIES__=' + json + ';</script>\n';
    const badgeMount = eventBadges.mountHtml();
    // Remove any previously injected block (idempotent).
    s = s.replace(/<script>window\.__TP_ACCESSORIES__=[\s\S]*?<\/script>\n/g, '');
    s = s.replace(/<script type="application\/json" id="tp-event-badges-data">[\s\S]*?<\/script>\s*<script src="\/event-badges\.js"><\/script>\s*/, '');
    // Replace the fetch with the inline data (guard against re-application).
    s = s.replace(/fetch\('data\/accessories\.json'\)\.then\(function\(r\)\{return r\.json\(\);\}\)/, 'Promise.resolve(window.__TP_ACCESSORIES__)');
    // Insert the data block immediately before the app IIFE.
    s = s.replace(/<div id="accList">[\s\S]*?<\/div>/, '<div id="accList">' + crawl + '</div>');
    s = s.replace(/(<script>\s*\(function\(\)\{[\s\S]*?document\.getElementById\('accSearch'\)\.addEventListener)/, inject + badgeMount + '$1');
    fs.writeFileSync('accessories.html', s);
    console.log('accessories.html wrote (inline data, no fetch round-trip)');
  } catch (e) { console.warn('accessories.html inline-data skip: ' + e.message); }
})();
