#!/usr/bin/env node
/* build-services.js — TransformerPath Transformer Service & Repair Directory builder.
 *
 * Generates services.html — verified global directory of companies that service,
 * repair, rewind, and refurbish power and distribution transformers.
 *
 * Sourced from data/services.json.
 * Run: node build-services.js
 */
'use strict';
const fs = require('fs');

const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const CSSV = (JSON.parse(fs.readFileSync('data/config.json', 'utf8')).assets || {}).css || 14;
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const { directoryBadge, scrubLegacyLabels } = require('./lib/provenance-badge');
const listingRichness = require('./lib/listing-richness');
const metaDesc = require('./lib/meta-description');
const outreach = require('./lib/directory-outreach');
const eventBadges = require('./event-badges');
const paidListings = require('./lib/paid-listings');
function tpmFor(slug) {
  try {
    const lookup = JSON.parse(fs.readFileSync('data/permanent-id-lookup.json', 'utf8'));
    return (lookup.by_slug && lookup.by_slug[slug]) || '';
  } catch (e) { return ''; }
}
function serviceSlug(row) { return String(row && row.id || '').replace(/^srv:/, ''); }
function serviceScopeSource(row) {
  return /^https:\/\//i.test(row.capability_source_url || '') ? row.capability_source_url : '';
}
function keepSourceLocation(row) {
  // Country-specific, sourced, published service records are industry data,
  // not a claim about TransformerPath's own location or permission to contact.
  return row.directory_publish === true && Boolean(serviceScopeSource(row) && row.city) &&
    row.country !== 'GCC' && outreach.publicCountry(row.country) === 'GCC';
}

const DATA = JSON.parse(fs.readFileSync('data/services.json', 'utf8'));
const SERVICES = DATA.services || [];
const DESIGN_FACET = 'independent-design';
function hasDesignOfficeEvidence(row) {
  const rating = row.design_office_example_kva;
  return Number.isFinite(rating) && rating >= 250 && rating <= 50000
    && (row.service_types || []).includes('Transformer design consulting')
    && typeof row.verification_source === 'string' && /^https:\/\//.test(row.verification_source);
}
const { sourcedCardCount } = require('./lib/sourced-card-count');
const provenanceStat = sourcedCardCount(SERVICES);

function render() {
  const servJson = scrubLegacyLabels(JSON.stringify(SERVICES.map(function (row) {
    const copy = outreach.publicCopy(row, { keepSourceLocation: keepSourceLocation(row) });
    const id = tpmFor(serviceSlug(row));
    if (id) copy.permanent_id = id;
    copy.independent_design_office = hasDesignOfficeEvidence(row);
    return copy;
  })));
  if (outreach.leaked(servJson)) throw new Error('outreach flag leaked into services.html');

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Transformer Repair & Field Service Directory | TransformerPath</title>
<meta name="description" content="Find transformer repair companies for field service, rewinding and oil processing. Check each provider’s service scope, location and available evidence.">
<link rel="canonical" href="https://transformerpath.com/services.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TransformerPath">
<meta property="og:title" content="Transformer Repair & Field Service Directory | TransformerPath">
<meta property="og:description" content="Find transformer repair and field service companies. Confirm each provider’s scope and evidence before requesting a quote.">
<meta property="og:url" content="https://transformerpath.com/services.html">
<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#0d1b2e">
<link rel="icon" type="image/svg+xml" href="brand/favicon.svg"><link rel="icon" href="brand/favicon.ico" sizes="any">
<link rel="stylesheet" href="style.css?v=${CSSV}">
<link rel="stylesheet" href="tp-nav.css?v=15">
<link rel="stylesheet" href="tp-feedback.css?v=12">
<style>
.srv-wrap { max-width: 1140px; margin: 0 auto; padding: 40px 20px 90px; }
.srv-head { margin-bottom: 24px; }
.srv-head h1 { font-size: 2.2rem; color: var(--ink); margin: 0 0 8px; overflow-wrap: anywhere; }
.srv-head .lead { color: var(--muted); font-size: 1.05rem; max-width: 880px; line-height: 1.5; margin: 0 0 20px; }

.stats-bar { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 24px; }
.stat-box { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 12px 18px; min-width: 140px; }
.stat-box .num { font-size: 1.5rem; font-weight: 800; color: var(--accent); }
.stat-box .lbl { font-size: .8rem; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }

.filter-bar { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px; margin-bottom: 28px; display: flex; flex-direction: column; gap: 14px; }
.filter-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search-input { flex: 1; min-width: 260px; padding: 10px 14px; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; color: var(--text); font-size: .95rem; }
.select-input { padding: 10px 14px; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; color: var(--text); font-size: .95rem; }

.srv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 20px; }
.srv-card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 22px; display: flex; flex-direction: column; transition: transform .15s, border-color .15s; }
.srv-card:hover { transform: translateY(-2px); border-color: var(--accent); }
.srv-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
.srv-name { font-size: 1.22rem; font-weight: 800; color: var(--ink); margin: 0; }
.srv-loc { font-size: .88rem; color: var(--muted); margin-bottom: 12px; }
.kv-pill { background: rgba(245,166,35,.12); border: 1px solid var(--accent); color: var(--accent); font-size: .78rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; }

.srv-types { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 14px; }
.srv-type-tag { background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 3px 8px; font-size: .75rem; color: var(--text); }

.ev-badge { display: inline-block; border-radius: 999px; padding: 2px 8px; font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; }
.ev-confirmed { background: rgba(22,163,74,.14); color: #16a34a; border: 1px solid #16a34a; }

.card-foot { margin-top: auto; padding-top: 14px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
</style>
${paidListings.directorySchemaHtml({ name: 'Transformer Service & Repair Companies Directory', url: 'https://transformerpath.com/services.html', description: 'Directory of transformer repair, rewinding, oil processing, and field-service companies.', total: SERVICES.length, items: SERVICES.map(function (r) { return { name: r.company_name, url: 'https://transformerpath.com/services/' + serviceSlug(r) + '/' }; }), crumbs: [{ name: 'Home', url: 'https://transformerpath.com/' }, { name: 'Directory', url: 'https://transformerpath.com/directory.html' }, { name: 'Service & Repair' }] })}
</head>
<body>
${HEAD}

<main class="srv-wrap">
  <div class="srv-head">
    <nav style="font-size:.82rem;color:var(--muted);margin-bottom:12px"><a href="index.html" style="color:var(--accent)">Home</a> › <a href="directory.html" style="color:var(--accent)">Directory</a> › Service &amp; Repair</nav>
    <h1>Transformer <span style="color:var(--accent)">Service &amp; Repair</span> Directory</h1>
    <p class="lead">Find transformer repair companies for on-site field service, oil treatment, rewinding and diagnostics. Search by country and service type; confirm the provider’s scope for your unit. For a stand-alone test or an accreditation check, browse the <a href="/laboratories.html">transformer testing laboratory directory</a>.</p>
  </div>

  <div class="stats-bar">
    <div class="stat-box">
      <div class="num" id="statSrvCount">${SERVICES.length}</div>
      <div class="lbl">Specialist Companies</div>
    </div>
    <div class="stat-box">
      <div class="num">1,200 kV</div>
      <div class="lbl">Max Voltage Serviced</div>
    </div>
    <div class="stat-box">
      <div class="num">1,500 MVA</div>
      <div class="lbl">Max Capacity Repaired</div>
    </div>
    <div class="stat-box">
      <div class="num" data-sourced="website-and-check-date">${provenanceStat.text}</div>
      <div class="lbl">Cards with a source URL and check date</div>
    </div>
  </div>

  <div class="filter-bar">
    <div class="filter-row">
      <input type="search" id="srvSearch" class="search-input" placeholder="Search company, city, capability, or keyword (e.g. rewind, oil processing, DGA, 500 kV)...">
      <select id="srvCountry" class="select-input">
        <option value="">All Countries</option>
      </select>
      <select id="srvType" class="select-input" aria-label="Service type">
        <option value="">All Service Types</option>
        <option value="Field Service">Field Service &amp; Assembly</option>
        <option value="Oil Processing">Oil Processing &amp; Vacuum</option>
        <option value="Winding">Winding Repair &amp; Rewind</option>
        <option value="Testing">On-Site Testing &amp; Diagnostics</option>
        <option value="Life Extension">Life Extension &amp; Retrofits</option>
        <option value="${DESIGN_FACET}">Independent design offices (250 kVA–50 MVA)</option>
      </select>
      <button id="srvReset" class="btn btn-outline btn-sm">Reset</button>
    </div>
  </div>

  <p id="design-offices" hidden style="color:var(--muted);font-size:.9rem">These offices publish a design or development example in the 250 kVA–50 MVA band. An example is not evidence of full-range capability, availability or approval for your specification.</p>
  <div id="srvGrid" class="srv-grid"></div>
${paidListings.directoryCtaBlockHtml({ audience: 'service and repair companies' })}
</main>

${FOOT}

<script src="lib/provenance-badge.js"></script>
<script>
window.__TP_SERVICES__ = ${servJson};
(function(){
  const data = window.__TP_SERVICES__ || [];
  const searchInput = document.getElementById('srvSearch');
  const countrySelect = document.getElementById('srvCountry');
  const typeSelect = document.getElementById('srvType');
  const resetBtn = document.getElementById('srvReset');
  const grid = document.getElementById('srvGrid');
  const designNote = document.getElementById('design-offices');
  const designFacet = '${DESIGN_FACET}';
  if (new URLSearchParams(window.location.search).get('type') === designFacet) {
    typeSelect.value = designFacet;
  }

  // Populate countries
  const countries = [...new Set(data.map(d => d.country))].sort();
  countries.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    countrySelect.appendChild(opt);
  });

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render() {
    const q = (searchInput.value || '').toLowerCase().trim();
    const cVal = countrySelect.value;
    const tVal = typeSelect.value.toLowerCase();
    designNote.hidden = tVal !== designFacet;

    const filtered = data.filter(d => {
      if (cVal && d.country !== cVal) return false;
      if (tVal === designFacet) {
        if (!d.independent_design_office) return false;
      } else if (tVal) {
        const typesStr = (d.service_types || []).join(' ').toLowerCase();
        if (!typesStr.includes(tVal)) return false;
      }
      if (q) {
        const hay = [
          d.company_name, d.country, d.state_province, d.city,
          (d.service_types || []).join(' '), d.voltage_capability_kv,
          d.description, (d.certifications || []).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:50px;color:var(--muted)"><h3>No matching service providers found</h3><p>Try clearing your filters or search terms.</p></div>';
      return;
    }

    grid.innerHTML = filtered.map(d => {
      const loc = [d.city, d.state_province, d.country].filter(Boolean).join(', ');
      const typesHtml = (d.service_types || []).map(t => '<span class="srv-type-tag">' + esc(t) + '</span>').join('');
      const kv = d.voltage_capability_kv ? '<span class="kv-pill">⚡ ' + esc(d.voltage_capability_kv) + '</span>' : '';
      const mva = d.capacity_mva ? '<span class="kv-pill" style="margin-left:4px">📦 ' + esc(d.capacity_mva) + ' MVA</span>' : '';

      var slug = String(d.id || '').replace(/^srv:/, '');
      var badge = (window.TPEventBadges && TPEventBadges.htmlFor) ? TPEventBadges.htmlFor({ slug: slug, name: d.company_name }) : '';
      var nameHtml = d.profile_page ? '<a href="/services/' + esc(slug) + '/">' + esc(d.company_name) + '</a>' : esc(d.company_name);
      var tpmHtml = d.permanent_id ? '<p style="margin:4px 0 8px;font-size:.78rem;color:var(--muted)">Permanent company ID ' + esc(d.permanent_id) + ' <span style="opacity:.75">(not a certification)</span></p>' : '';
      return '<div class="srv-card">' +
        '<div class="srv-top">' +
          '<h2 class="srv-name">' + nameHtml + (badge ? ' ' + badge : '') + '</h2>' +
          (window.TPProvenance ? TPProvenance.directoryBadge(d) : '') +
        '</div>' +
        tpmHtml +
        '<div class="srv-loc">📍 ' + esc(loc) + '</div>' +
        '<div style="margin-bottom:8px">' + kv + mva + '</div>' +
        '<p style="color:var(--text);font-size:.9rem;line-height:1.5;margin:6px 0 12px">' + esc(d.description) + '</p>' +
        (d.independent_design_office ? '<p style="font-size:.85rem;margin:4px 0 12px"><a href="' + esc(d.verification_source) + '" target="_blank" rel="noopener">Provider-published design evidence ↗</a></p>' : '') +
        '<div class="srv-types">' + typesHtml + '</div>' +
        '<div class="card-foot">' +
          (d.website ? '<a href="' + esc(d.website) + '" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Official Website ↗</a>' : '<span></span>') +
          '<a href="rfq.html?company=' + encodeURIComponent(d.company_name) + '" class="btn btn-amber btn-sm">RFQ / Inquiry →</a>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  searchInput.addEventListener('input', render);
  countrySelect.addEventListener('change', render);
  typeSelect.addEventListener('change', render);
  resetBtn.addEventListener('click', () => {
    searchInput.value = '';
    countrySelect.value = '';
    typeSelect.value = '';
    render();
  });

  render();
})();
</script>
${eventBadges.mountHtml()}
<script src="tp-nav.js?v=5" defer></script>
<script src="analytics.js" defer></script>
</body>
</html>`;

  fs.writeFileSync('services.html', require('./lib/shadow-asset-paths').rootAbsoluteAssets(html));
  console.log('services.html built (' + SERVICES.length + ' service & repair companies)');
  SERVICES.filter(function (row) { return row.profile_page; }).forEach(function (row) {
    const slug = serviceSlug(row);
    const url = 'https://transformerpath.com/services/' + slug + '/';
    const id = tpmFor(slug);
    const badge = eventBadges.htmlFor({ slug: slug, name: row.company_name });
    const capabilitySource = serviceScopeSource(row);
    const keepLocation = keepSourceLocation(row);
    const publicRow = keepLocation ? outreach.publicCopy(row, { keepSourceLocation: true }) : row;
    const page = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>' + esc(row.company_name) + ' — Unclaimed service listing | TransformerPath</title>' +
      '<meta name="description" content="' + esc(metaDesc.metaDescription(publicRow.description, metaDesc.profileFallback({ name: row.company_name, category: (row.service_types || []).slice(0, 2).join(', ') || 'transformer service listing', city: publicRow.city, country: publicRow.country }))) + '">' +
      '<link rel="canonical" href="' + url + '">' +
      '<meta name="robots" content="' + (row.directory_publish === true ? 'index,follow' : listingRichness.robots(listingRichness.stubProfileIndexable())) + '">' +
      '<link rel="stylesheet" href="../../style.css?v=' + CSSV + '"><link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
      '</head><body>\n' + HEAD + '\n<main id="main" tabindex="-1" style="max-width:900px;margin:0 auto;padding:44px 20px 88px">' +
      '<nav style="font-size:.8rem;color:var(--muted)"><a href="../../services.html">Services</a> › ' + esc(row.company_name) + '</nav>' +
      '<h1>' + esc(row.company_name) + '</h1>' +
      (badge ? '<p class="profile-events" style="margin:8px 0 0">' + badge + '</p>' : '') +
      (id ? '<p style="font-size:.82rem;color:var(--muted)">Permanent company ID <span data-copy-id="' + esc(id) + '">' + esc(id) + '</span> <span style="opacity:.75">(stable directory identity — not a certification)</span></p>' : '') +
      (row.directory_publish === true ? '' : '<p>Unclaimed listing. No service type is claimed.</p>') +
      '<p>' + esc(metaDesc.visibleText(publicRow.description)) + '</p>' +
      (row.event_note && String(row.description || '').indexOf(row.event_note) === -1 ? '<p data-event-note="1">' + esc(row.event_note) + '</p>' : '') +
      require('./lib/paid-listings').profileClaimBlockHtml({ companySlug: slug, trackName: row.company_name, omitClaimLink: !fs.existsSync('claim-listing/' + slug + '/index.html') }) +
      '<p>' + (row.directory_publish === true ? 'Location: ' : '') + esc((keepLocation || outreach.publicCountry(row.country) !== 'GCC' ? [publicRow.city, publicRow.country].filter(Boolean).join(', ') : 'GCC') || '—') + (row.website ? ' · <a href="' + esc(row.website) + '">Official website</a>' : '') + '</p>' +
      (capabilitySource ? '<p><a href="' + esc(capabilitySource) + '" rel="noopener">Source: published scope of services</a></p>' : '') +
      '</main>\n' + FOOT + '\n' + (badge ? eventBadges.deferScript() : '') + '</body></html>\n';
    if (row.directory_publish === true && (outreach.leaked(page) || (!keepLocation && outreach.leakedPlace(page)))) {
      throw new Error('outreach or place flag leaked into service profile ' + slug);
    }
    fs.mkdirSync('services/' + slug, { recursive: true });
    fs.writeFileSync('services/' + slug + '/index.html', page);
  });
}

render();
console.log('services static links:', require('./lib/static-directory-links').inject('services.html', 'services', 'All service company profiles'));
