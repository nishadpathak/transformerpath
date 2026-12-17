#!/usr/bin/env node
/* build-seo.js — generate programmatic SEO landing pages from data.
 * Currently: /components/<category> pages from components.html's COMPONENTS
 * data. Idempotent: regenerates each page. Later extended for /manufacturers/<country>.
 */
'use strict';
const fs = require('fs');
function extractConst(src, name) {
  const re = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=\\s*([\\[{])');
  const m = re.exec(src); const open = m[1], close = open === '[' ? ']' : '}';
  let i = src.indexOf(open, m.index); const start = i; let d = 0, ins = null, e = false, line = false, block = false;
  for (; i < src.length; i++) { const ch = src[i], nx = src[i + 1];
    if (line) { if (ch === '\n') line = false; continue; }
    if (block) { if (ch === '*' && nx === '/') { block = false; i++; } continue; }
    if (ins) { if (e) { e = false; continue; } if (ch === '\\') { e = true; continue; } if (ch === ins) ins = null; continue; }
    if (ch === '/' && nx === '/') { line = true; i++; continue; }
    if (ch === '/' && nx === '*') { block = true; i++; continue; }
    if (ch === '`' || ch === "'" || ch === '"') { ins = ch; continue; }
    if (ch === open) d++; else if (ch === close) { d--; if (d === 0) break; }
  }
  return new Function('return (' + src.slice(start, i + 1) + ')')();
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Meta descriptions stay a complete sentence and always name the RFQ status. */
function hubMeta(lead) {
  const note = 'RFQ routing is coming soon.';
  let base = String(lead || '').replace(/\s*RFQ routing is coming soon\.?/gi, ' ').replace(/\s+/g, ' ').trim();
  const limit = 160 - note.length - 1;
  if (base.length > limit) {
    base = base.slice(0, limit).replace(/\s+\S*$/, '').replace(/[.,;:\s]+$/, '');
  }
  if (base && !/[.!?]$/.test(base)) base += '.';
  return (base ? base + ' ' : '') + note;
}


const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
const COMPONENTS = extractConst(fs.readFileSync('components.html', 'utf8'), 'COMPONENTS');

const META = {
  'Bushings & Terminations': { slug: 'transformer-bushings', t: 'Transformer Bushings & Terminations', std: 'IEC 60137, IEEE C57.19', app: 'Oil-impregnated paper or resin bushings for HV/LV line connections, terminal plates and cable boxes up to and beyond 550 kV.',
    faq: [['What is the difference between OIP and RIP bushings?', 'Oil-impregnated-paper (OIP) bushings use a vacuum-dried paper core impregnated with oil; resin-impregnated-paper (RIP) bushings use resin-impregnated paper with no free oil, making them a common, more compact choice for sealed and GIS applications.'],
      ['How do I select a transformer bushing?', 'By rated voltage and BIL (impulse withstand), rated current, creepage/pollution class, installation orientation, altitude derating and PD limits — and by compatibility with the fluid or gas above and below the bushing.'],
      ['Why monitor bushing power factor?', 'Capacitance and tan-delta (dissipation factor) drift are early signs of moisture or contamination, so monitoring taps let operators catch problems before failure.']] },
  'High-Voltage Insulators': { slug: 'high-voltage-insulators', t: 'High-Voltage Insulators & Bushing Shells', std: 'IEC 60672, IEC 61462, IEC 60273, IEC 60815', app: 'Electro-porcelain and composite silicone rubber hollow core insulator shells, station post insulators and suspension disc strings for transformers and substations up to 1200 kV.',
    faq: [['What is the difference between an Insulator and a Transformer Bushing?', 'A bushing is an active lead-through apparatus with an internal capacitive condenser grading core carrying current through the tank wall. An insulator is the external ceramic or composite dielectric shell providing surface creepage distance and flashover withstand.'],
      ['When are composite silicone insulators preferred over porcelain?', 'Composite silicone insulators provide superior hydrophobic pollution performance in coastal or industrial environments, lighter weight, seismic resilience, and non-shattering explosion safety.']] },
  'Tap-Changers': { slug: 'on-load-tap-changers', t: 'On-Load & De-Energised Tap-Changers (OLTC/DETC)', std: 'IEC 60214', app: 'Ratio regulation under load or off-circuit, vacuum/oil diverter options, motor drives and replacement gears.',
    faq: [['What is the difference between OLTC and DETC?', 'An on-load tap-changer (OLTC) changes the tap position under load without interrupting supply; a de-energised tap-changer (DETC) only changes ratio off-circuit.'],
      ['What does a tap-changer do?', 'It steps the transformer turns ratio up or down to hold the secondary voltage within limits as the load and system voltage vary.'],
      ['What is the most common tap-changer failure?', 'Contact and diverter wear — often detected by acetylene in the oil, which is why OLTC oil tests and condition monitoring are routine.']] },
  'Protection & Monitoring': { slug: 'protection-monitoring', t: 'Protection, Monitoring & Diagnostics', std: 'IEC 60076-7, IEC 60599 (DGA)', app: 'Buchholz, pressure and temperature protection, DGA and partial-discharge monitoring, OLTC and cooling control.',
    faq: [['What protection does a transformer need?', 'Buchholz (gas) and pressure protection for internal faults, temperature/overtemperature for loading, and differential overcurrent protection with the connected network.'],
      ['Why is dissolved-gas analysis (DGA) done?', 'DGA measures the gases dissolved in the oil and diagnoses thermal or electrical faults (partial discharge, arcing, overheating) before they escalate.'],
      ['What does high hydrogen mean?', 'Hydrogen is the classic signature of partial discharge or low-energy sparking; combine it with the other gas ratios to separate PD, thermal and arcing faults.']] },
  'Cooling': { slug: 'transformer-cooling', t: 'Transformer Cooling & Radiators', std: 'IEC 60076-7', app: 'Radiators, coolers, fans, oil pumps and heat exchangers for ONAN/ONAF/OFAF and directed-oil cooling.',
    faq: [['What does ONAN mean?', 'Oil-natural / air-natural cooling: the oil circulates by natural convection and heat leaves through the tank and radiators by natural convection and radiation.'],
      ['How are radiators sized?', 'They are sized to reject the transformer total loss at the design temperature rise, providing enough area and free air flow for the chosen cooling code (ONAN/ONAF/OFAF).'],
      ['What is the difference between ONAF and OFAF?', 'ONAF adds forced-air (fans), while OFAF forces both the oil and the air, supporting higher and more uniform winding temperature in very large transformers.']] },
  'Insulation Materials': { slug: 'insulation-materials', t: 'Transformer Insulation Materials', std: 'IEC 60893, IEC 60641, IEC 60763, IEC 61061', app: 'Pressboard, laminated wood, DDP/DPE, aramid and paper for lead exits, barriers, end rings, and winding insulation.',
    faq: [['What is the difference between pressboard and transformerboard?', 'Transformerboard is the general term for electrical insulation board made of pure kraft pulp; pressboard is a higher-density, highly compressed, calendered form used for barriers and structural insulation.'],
      ['What is diamond dotted paper (DDP)?', 'A thin kraft paper coated with a thermosetting resin applied in a diamond pattern and partially cured; it bonds layers on heating and is used for interlayer/interturn insulation.'],
      ['How are insulation materials graded?', 'By density, thickness and finish, chosen for the dielectric stress and mechanical duty, and they must be compatible with the insulating fluid and contaminant-free.']] },
  'Conductors & Core': { slug: 'conductors-and-core', t: 'Conductors, Core & Magnetic Steel', std: 'IEC 60404 (grain-oriented electrical steel)', app: 'CRGO laminations, copper and CTC (continuously transposed) conductors, foil windings and core-building materials.',
    faq: [['What is a continuously transposed conductor (CTC)?', 'A bundle of individually insulated rectangular strands that are continuously transposed so each occupies every radial position, minimising eddy and circulating losses.'],
      ['Why use grain-oriented electrical steel (CRGO)?', 'CRGO has strongly anisotropic magnetic properties along the rolling direction, giving low loss and high permeability for the core.'],
      ['Why transposes matter in a conductor', 'In a large winding, strands see different leakage flux; transposing equalises the induced EMF and evens current sharing, cutting stray (eddy) losses.']] },
  'Oil, Fluids & Preservation': { slug: 'oil-fluids-preservation', t: 'Transformer Oil, Fluids & Preservation', std: 'IEC 60296, IEC 61099, IEC 62770', app: 'Mineral oil, natural/synthetic esters, vacuum and nitrogen preservation, dehydrating breathers and conservator systems.',
    faq: [['What is the difference between mineral oil and ester?', 'Mineral oil is the traditional, low-cost insulating liquid; natural and synthetic esters are biodegradable with higher fire points, used where fire safety and environmental risk matter.'],
      ['What does a conservator do?', 'It accommodates the oil volume change with temperature and, with a dehydrating breather, keeps moisture out of the sealed transformer.'],
      ['Why is oil purity important?', 'Water and dissolved gases lower the dielectric strength and accelerate aging, so oil is tested (DGA, moisture, acidity, breakdown voltage) for condition.']] },
  'Tank & Mechanical': { slug: 'tank-and-mechanical', t: 'Tank, Fittings & Mechanical', std: 'IEC 60076-1', app: 'Tank fabrication, gaskets and seals, valves, conservators, bushings mountings and lifting/transport fittings.',
    faq: [['What does the transformer tank do?', 'It houses the core and windings, serves as the oil container, and provides the structural and heat-transfer envelope of the transformer.'],
      ['Why are gaskets and seals important?', 'They maintain the oil-tight seal and prevent moisture and air ingress, which would degrade the oil and insulation.'],
      ['What fittings does a transformer need?', 'Conservator, breather, valves, thermometers, pressure/vacuum gauges, bushings mountings, lifting/lowering and transport fittings.']] },
};

function page(cat) {
  const meta = META[cat];
  const insulation = cat === 'Insulation Materials';
  const materialsHub = '/materials/transformerboard/';
  const buyerSearch = {
    'Pressboard (Transformerboard)': materialsHub,
    'Diamond Dotted Paper (DDP)': '/accessories.html?q=DDP',
    'Crepe Paper & Tubes': '/accessories.html?q=crepe%20paper',
    'Laminated Densified Wood': '/accessories.html?q=laminated%20wood',
    'Spacers, Wedges & Cylinders': materialsHub,
    'Nomex® / Aramid Papers': '/accessories.html?q=aramid'
  };
  const items = COMPONENTS[cat].map(([n, d]) => {
    const href = insulation ? buyerSearch[n] || materialsHub : '../manufacturers.html';
    return `<div class="card"><h3 style="color:var(--ink);margin:0 0 6px">${esc(n)}</h3><p style="color:var(--muted);font-size:.92rem">${esc(d)}</p><p style="margin-top:10px;font-size:.83rem"><a href="${href}" style="color:var(--accent);font-weight:700">${insulation ? 'Find ' + esc(n) + ' suppliers' : 'Find suppliers'} →</a> · <a href="../rfq.html" style="color:var(--accent);font-weight:700">Request quotes →</a></p></div>`;
  }).join('');
  const sourcingIntro = insulation ? '<p>TransformerPath is an independent supplier directory, not a manufacturer. <a href="/materials/transformerboard/">Browse the transformer pressboard and cellulose insulation supplier directory</a> to compare recorded materials and prepare an RFQ.</p>' : '';
  const suppliers = `<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:16px 18px;text-align:center"><b style="color:var(--text);font-size:.98rem">Request ${esc(meta.t)}?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Post an RFQ. RFQ routing is coming soon.</p><a class="btn btn-amber" href="../rfq.html" data-track="rfq_started" data-track-component_category="${esc(meta.t)}">Request an RFQ</a> <a class="btn btn-outline btn-sm" href="../list-company.html" data-track="supplier_claim_started" data-track-component_category="${esc(meta.t)}">Supply this? Claim your company →</a></div>`;
  const faq = meta.faq || [];
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(function (f) { return { '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } }; }) })}</script>`;
  const faqHtml = faq.length ? `<h2 style="font-size:1.2rem;color:var(--ink);margin-top:26px">Frequently asked</h2>` + faq.map(function (f) { return `<div style="margin:12px 0"><b style="color:var(--ink)">${esc(f[0])}</b><p style="color:var(--text);margin:4px 0 0;line-height:1.7">${esc(f[1])}</p></div>`; }).join('') : '';
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(meta.t)} — Directory | TransformerPath</title>
<meta name="description" content="${esc(meta.t)} — a directory of transformer ${esc(meta.app.split('.')[0].toLowerCase())} with suppliers and standards (${esc(meta.std)}). Find manufacturers, compare and request quotes.">
<link rel="canonical" href="https://transformerpath.com/components/${meta.slug}.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TransformerPath">
<meta property="og:title" content="${esc(meta.t)} — TransformerPath">
<meta property="og:url" content="https://transformerpath.com/components/${meta.slug}.html">
<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">
<meta name="robots" content="index,follow">
<link rel="stylesheet" href="../style.css?v=13"><link rel="preconnect" href="https://www.googletagmanager.com" crossorigin><link rel="preconnect" href="https://www.google-analytics.com">
<link rel="icon" type="image/svg+xml" href="../brand/favicon.svg"><link rel="icon" href="../brand/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="../brand/apple-touch-icon.png">
${faqSchema}
<style>
  .c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 80px}
  .c-wrap h1{font-size:1.9rem;color:var(--ink)}
  .c-wrap .lead{color:var(--muted);font-size:1rem;margin:6px 0 8px}
  .c-wrap .std{color:var(--accent);font-size:.82rem;font-weight:700}
  .grid{display:grid;gap:16px}
</style>
</head>
<body>
${HEAD}
<main class="c-wrap">
  <nav style="font-size:.8rem;color:var(--muted);margin-bottom:10px"><a href="../components.html" style="color:var(--accent)">Components</a> › ${esc(meta.t)}</nav>
  <h1>${esc(meta.t)}</h1>
  <p class="std">Standards: ${esc(meta.std)}</p>
  <p class="lead">${esc(meta.app)}</p>
  ${sourcingIntro}
<div class="grid">${items}</div>
  ${faqHtml}
  <div style="margin-top:16px">${suppliers}</div>
  <div style="font-size:.85rem;color:var(--muted);text-align:center;margin-top:10px">Learn more: <a href="../knowledge.html" style="color:var(--accent);font-weight:600">Knowledge</a> · <a href="../applications.html" style="color:var(--accent);font-weight:600">Applications</a> · <a href="../books.html" style="color:var(--accent);font-weight:600">Books</a> · <a href="../academy.html" style="color:var(--accent);font-weight:600">Academy</a></div>
  <p style="font-size:.78rem;color:var(--muted);margin-top:22px">Directory entries are compiled from public sources and, where applicable, confirmed by the company. Verification confirms stated credentials — it is not a guarantee of quality or performance.</p>
</main>
${FOOT}
<script src="../analytics.js?v=2" defer></script>
</body>
</html>`;
}

fs.mkdirSync('components', { recursive: true });
const { componentHasHub } = require('./lib/component-href');
const indexLinks = [];
for (const cat of Object.keys(COMPONENTS)) {
  const meta = META[cat];
  const thin = 'components/' + meta.slug + '.html';
  if (componentHasHub(meta.slug)) {
    if (fs.existsSync(thin)) fs.unlinkSync(thin);
    console.log('hub owns /components/' + meta.slug + '/ — not writing ' + thin);
    continue;
  }
  fs.writeFileSync(thin, page(cat));
  indexLinks.push(`<a href="components/${meta.slug}.html">${meta.t}</a>`);
  console.log('OK ' + thin);
}
console.log('generated', indexLinks.length, 'component pages');

/* ── Per-country manufacturer pages (/manufacturers/<country>) ─────────────── */
function slugify(n){ return String(n).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/&/g,'and').replace(/['’´]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,''); }
const { resolveCompanyAlias, censusNameKey } = require('./lib/company-aliases');
const comtrade = require('./lib/comtrade-hs8504');
const ratingEvidence = require('./lib/rating-evidence');
const MGF = JSON.parse(fs.readFileSync('data/manufacturers.json', 'utf8'));
const paidListings = require('./lib/paid-listings');
const claimListing = require('./lib/claim-listing');
const availability = require('./lib/availability');
const eventBadges = require('./event-badges');
const AVAILABILITY = availability.load();
var CSMAP={}; try{ JSON.parse(fs.readFileSync('data/company-slugs.json','utf8')).forEach(function(c){ CSMAP[censusNameKey(c.name)] = c.slug; }); }catch(e){}

let DIRECTORY_INDEX = { companies: [] };
try { DIRECTORY_INDEX = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8')); } catch (e) {}
const DIRECTORY_BY_SLUG = {};
const DIRECTORY_BY_NAME = {};
(DIRECTORY_INDEX.companies || []).forEach(function (company) {
  if (!company || company.kind !== 'manufacturer') return;
  if (company.slug) DIRECTORY_BY_SLUG[company.slug] = company;
  DIRECTORY_BY_NAME[censusNameKey(company.name)] = company;
});
function directoryRecord(name, slug) {
  return (slug && DIRECTORY_BY_SLUG[slug]) || DIRECTORY_BY_NAME[censusNameKey(name)] || null;
}
function evidenceText(record) {
  return record && (record.evidence || record.research_status) ? (record.evidence || record.research_status).replace(/_/g, ' ') : 'NOT JOINED';
}
function directoryRecordHtml(name, slug) {
  const record = directoryRecord(name, slug);
  if (!record) return '<div class="mk-evidence"><span class="mk-muted">Evidence profile not yet joined to this listing.</span></div>';
  const chips = [];
  (record.capability_labels || []).slice(0, 4).forEach(function (label) { if (label) chips.push('<span class="mk-chip">' + esc(label) + '</span>'); });
  if (record.voltage && record.voltage.value) chips.push('<span class="mk-chip">up to ' + esc(/kV/i.test(record.voltage.value) ? record.voltage.value : record.voltage.value + ' kV') + '</span>');
  if (record.mva && record.mva.value) chips.push('<span class="mk-chip">up to ' + esc(/MVA/i.test(record.mva.value) ? record.mva.value : record.mva.value + ' MVA') + '</span>');
  if (record.factory_count || (record.factories || []).length) {
    const count = record.factory_count || record.factories.length;
    chips.push('<span class="mk-chip">' + esc(count) + ' facilit' + (count === 1 ? 'y' : 'ies') + ' on file</span>');
  }
  (record.certs || []).slice(0, 3).forEach(function (cert) { if (cert) chips.push('<span class="mk-chip">' + esc(cert) + '</span>'); });
  const completeness = Number.isFinite(Number(record.completeness_score)) ? 'Profile coverage ' + esc(record.completeness_score) + '%' : 'Profile coverage not scored';
  const checked = record.last_verified ? 'Last checked ' + esc(record.last_verified) : 'Verification date not recorded';
  return '<div class="mk-evidence">' +
    (chips.length ? '<div class="mk-chips">' + chips.join('') + '</div>' : '<span class="mk-muted">Technical fields not yet sourced.</span>') +
    '<span class="mk-meta">' + esc(completeness) + ' · evidence: ' + esc(evidenceText(record)) + ' · ' + checked + '</span>' +
    '</div>';
}
function directoryCoverageHtml(label, names, slugs) {
  const records = names.map(function (name, i) { return directoryRecord(name, slugs && slugs[i]); }).filter(Boolean);
  const withSite = records.filter(function (r) { return !!(r.website || (r.sources && r.sources.website)); }).length;
  const withCapability = records.filter(function (r) { return (r.capability_labels || []).length || (r.product_codes || []).length; }).length;
  const withFactory = records.filter(function (r) { return (r.factory_count || (r.factories || []).length); }).length;
  const scores = records.map(function (r) { return Number(r.completeness_score); }).filter(Number.isFinite);
  const avg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : null;
  const stats = [['Listed', names.length], ['Official site', withSite], ['Capability profile', withCapability], ['Facility record', withFactory], ['Avg. coverage', avg == null ? '—' : avg + '%']];
  return '<section class="mk-brief" aria-label="' + esc(label) + ' directory coverage">' +
    '<div class="mk-brief-head"><div><span class="mk-kicker">Buyer brief</span><h2>What this directory can tell you</h2></div><a class="btn btn-outline btn-sm" href="/directory.html">Open full sourcing directory →</a></div>' +
    '<div class="mk-stats">' + stats.map(function (s) { return '<div><strong>' + esc(s[1]) + '</strong><span>' + esc(s[0]) + '</span></div>'; }).join('') + '</div>' +
    '<p class="mk-brief-copy">Use the rows below to build a first-pass shortlist. Capability and facility fields are shown only when present in the research record; a blank field is a prompt to verify directly with the supplier before procurement.</p>' +
    '<div class="mk-checklist"><span>Before requesting a quote:</span> voltage class · MVA or kVA · transformer type · cooling · applicable IEC/IEEE standard · FAT and test-bay requirements · delivery location</div>' +
    '</section>';
}
function marketLinkHtml(country) {
  const marketSlug = slugify(country);
  return fs.existsSync('markets/' + marketSlug + '/index.html') ? '<a class="btn btn-outline btn-sm" href="/markets/' + marketSlug + '/">Read ' + esc(country) + ' market context →</a>' : '';
}

function localDirectoryToolsHtml(includeType) {
  return '<section class="dir-tools" aria-label="Filter this directory" style="margin:18px 0;padding:14px 16px;border:1px solid var(--border);background:rgba(255,255,255,.025)">' +
    '<div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">' +
    '<label style="flex:1 1 240px;font-size:.8rem;color:var(--muted)">Search this page<input id="directoryLocalSearch" type="search" placeholder="Company, city or capability" style="display:block;width:100%;margin-top:5px"></label>' +
    (includeType ? '<label style="flex:0 1 180px;font-size:.8rem;color:var(--muted)">Transformer type<select id="directoryLocalType" style="display:block;width:100%;margin-top:5px"><option value="">All types</option><option value="PT">Power</option><option value="DT">Distribution</option><option value="DRY">Dry-type / cast-resin</option><option value="SR">Reactor</option></select></label>' : '') +
    '<label style="flex:0 1 180px;font-size:.8rem;color:var(--muted)">Evidence<select id="directoryLocalEvidence" style="display:block;width:100%;margin-top:5px"><option value="">All listings</option><option value="site">Official site on file</option><option value="evidence">Evidence profile on file</option></select></label>' +
    '<span id="directoryLocalCount" style="font-size:.8rem;color:var(--muted);padding-bottom:8px">Showing all listings</span>' +
    '</div></section>';
}
function localDirectoryScript() {
  return '<script>(function(){' +
    'var q=document.getElementById("directoryLocalSearch"), type=document.getElementById("directoryLocalType"), evidence=document.getElementById("directoryLocalEvidence"), count=document.getElementById("directoryLocalCount");' +
    'if(!q||!evidence)return;' +
    'function apply(){var query=(q.value||"").toLowerCase().trim(), wanted=type&&type.value||"", mode=evidence.value||"", rows=[].slice.call(document.querySelectorAll("[data-directory-row]")), visible=0;' +
    'rows.forEach(function(row){var hay=(row.getAttribute("data-search")||"").toLowerCase(), types=(row.getAttribute("data-types")||"").split(","), ok=(!query||hay.indexOf(query)>=0)&&(!wanted||types.indexOf(wanted)>=0)&&(!mode||(mode==="site"&&row.getAttribute("data-site")==="yes")||(mode==="evidence"&&row.getAttribute("data-evidence")==="yes"));row.hidden=!ok;if(ok)visible++;});' +
    'count.textContent="Showing "+visible+" of "+rows.length+" listings";}' +
    '[q,type,evidence].filter(Boolean).forEach(function(input){input.addEventListener("input",apply);input.addEventListener("change",apply);});apply();' +
  '})();</script>';
}


/* UAE / Saudi Arabia pilot: a location-scoped shortlist above the trade
 * section. Plant kV/MVA is shown only where a sourced plant publication
 * states it (lib/rating-evidence); every other maker is explicit unknown.
 * Ordering stays the census order — no ranking. */
const SHORTLIST_COUNTRIES = { uae: true, 'saudi-arabia': true };
function makerSlugFor(name) {
  const a = resolveCompanyAlias(name);
  return a.aliased ? a.slug : CSMAP[censusNameKey(name)];
}
function countryShortlistHtml(c, slug) {
  if (!SHORTLIST_COUNTRIES[slug]) return '';
  const real = c.makers.filter(function (m) { return !/^Served by/i.test(m[0]); });
  const rows = real.map(function (m) {
    const cslug = makerSlugFor(m[0]);
    const e = cslug && ratingEvidence.LOCAL_PLANT_EVIDENCE[cslug];
    const nameHtml = cslug
      ? '<a href="/manufacturers/' + cslug + '/" style="color:var(--accent);font-weight:700">' + esc(m[0]) + '</a>'
      : '<b>' + esc(m[0]) + '</b>';
    const rating = e
      ? 'up to ' + esc(e.kv) + ' / ' + esc(e.mva) + ' <span class="mk-muted">plant-scoped · <a href="' + esc(e.sourceUrl) + '" target="_blank" rel="noopener">' + esc(e.sourceLabel) + '</a> · checked ' + esc(e.checked) + '</span>'
      : '<span class="mk-muted">Unknown — no sourced plant rating on file</span>';
    const compare = cslug ? ' <a href="../compare.html?m=' + encodeURIComponent(cslug) + '&amp;country=' + encodeURIComponent(c.country) + '">Compare</a>' : '';
    return '<tr><td>' + nameHtml + compare + '</td><td>' + esc(m[1] || 'Location not recorded') + '</td><td>' + esc(m[3] || 'Type not recorded') + '</td><td>' + rating + '</td></tr>';
  }).join('');
  const sourced = real.filter(function (m) { const cs = makerSlugFor(m[0]); return cs && ratingEvidence.LOCAL_PLANT_EVIDENCE[cs]; }).length;
  return '<section class="mk-shortlist" aria-label="' + esc(c.country) + ' manufacturer shortlist" data-shortlist-country="' + esc(slug) + '">' +
    '<h2>' + esc(c.country) + ' shortlist — plant rating evidence</h2>' +
    '<p class="mk-brief-copy">Location-scoped published ratings for the makers listed in ' + esc(c.country) + '. ' +
    sourced + ' of ' + real.length + ' makers have a plant rating sourced from the maker\'s own publication; the rest are shown as unknown rather than estimated. ' +
    esc(ratingEvidence.COMBINATION_NOTE) + ' See <a href="../methodology.html#rating-evidence">how rating evidence is labelled</a>.</p>' +
    '<div style="overflow-x:auto"><table class="mk-shortlist-table"><thead><tr><th>Maker</th><th>Location</th><th>Types</th><th>Published plant rating (kV / MVA) · source · checked</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p style="margin:12px 0 0"><a class="btn btn-amber btn-sm" href="../rfq.html?country=' + encodeURIComponent(c.country) + '">Request a ' + esc(c.country) + ' shortlist →</a></p></section>';
}

const paidDoc = paidListings.load();
const identityBadge = (slug) => ' ' + paidListings.identityBadgeHtml('data-paid-badge="verified-manufacturer" data-company-slug="' + paidListings.esc(slug) + '"');
const vbadge2 = (m) => {
  const f = m.length > 4 ? m[4] : null;
  if (f === 'P') return ' <span class="v-badge pro">★ Supplier Pro</span>';
  const slug = CSMAP[censusNameKey(m[0])];
  if (f === 'V' && slug && paidListings.isVerifiedManufacturer(slug, paidDoc)) return identityBadge(slug);
  return '';
};
const tpills2 = (types) => { if (!types) return ''; const T = { PT: 'Power', DT: 'Distribution', DRY: 'Dry/Cast', TX: 'Transformer', SR: 'Reactor', IT: 'Instrument' }; return types.split(',').map((t) => t.trim()).filter(Boolean).map((t) => '<span class="tpill t-' + t + '">' + esc(T[t] || t) + '</span>').join(''); };
const searchTypeAliases = { PT: 'power transformer', DT: 'distribution transformer', DRY: 'dry-type dry type cast resin', TX: 'transformer', SR: 'shunt reactor', IT: 'instrument transformer' };
function searchTypes(types) {
  return String(types || '').split(',').map(x => searchTypeAliases[x.trim()] || '').filter(Boolean).join(' ');
}
fs.mkdirSync('manufacturers', { recursive: true });
let countryIndex = [];
for (const c of MGF) {
  const slug = slugify(c.country);
  if (!slug) continue;
  const real = c.makers.filter((m) => !/^Served by/i.test(m[0]).valueOf() && !/^Served by/i.test(m[0]));
  const rows = c.makers.map((m) => {
    if (/^Served by/i.test(m[0])) return '<div class="mk-row"><span class="note">' + esc(m[0]) + '</span></div>';
    const alias = resolveCompanyAlias(m[0]);
    const cslug = alias.aliased ? alias.slug : CSMAP[censusNameKey(m[0])];
    const nameHtml = cslug
      ? '<a href="/manufacturers/' + cslug + '/" style="color:var(--accent);font-weight:700">' + esc(m[0]) + '</a>'
      : '<b>' + esc(m[0]) + '</b>';
    const flag = availability.forSlug(cslug, AVAILABILITY);
    const record = directoryRecord(m[0], cslug);
    const rowAttrs = ' data-directory-row data-search="' + esc([m[0], m[1], m[3], searchTypes(m[3])].filter(Boolean).join(' ')) + '" data-types="' + esc(m[3] || '') + '" data-site="' + (m[2] ? 'yes' : 'no') + '" data-evidence="' + (record ? 'yes' : 'no') + '"';
    return '<div class="mk-row"' + rowAttrs + '><div class="mk-main">' + nameHtml + eventBadges.htmlFor({ slug: cslug, name: m[0] }) + vbadge2(m) + (flag ? availability.markHtml(flag, cslug) : '') + tpills2(m[3]) + '<span class="city">' + esc(m[1] || '') + (m[5] ? ' · est. ' + esc(m[5]) : '') + '</span></div><div class="mk-actions">' + (m[2] ? '<a href="' + esc(m[2]) + '" target="_blank" rel="noopener" class="prof">Official site ↗</a>' : '') + (cslug ? ' ' + claimListing.linkHtml(cslug) : '') + '</div>' + directoryRecordHtml(m[0], cslug) + (SHORTLIST_COUNTRIES[slug] ? (ratingEvidence.localEvidenceHtml(cslug) || ratingEvidence.UNKNOWN_LOCAL_HTML) : '') + '</div>';
  }).join('');
  const html = '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>' + esc(c.country) + ' Transformer Manufacturers | TransformerPath</title>\n<meta name="description" content="Power, distribution and dry-type transformer manufacturers and suppliers in ' + esc(c.country) + '. Compare makers, then post a requirement on the RFQ board.">\n<link rel="canonical" href="https://transformerpath.com/manufacturers/' + slug + '.html">\n<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath"><meta property="og:title" content="' + esc(c.country) + ' Transformer Manufacturers"><meta property="og:url" content="https://transformerpath.com/manufacturers/' + slug + '.html"><meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="index,follow">\n<link rel="stylesheet" href="../style.css?v=13"><link rel="stylesheet" href="../tp-nav.css?v=13"><link rel="preconnect" href="https://www.googletagmanager.com" crossorigin><link rel="preconnect" href="https://www.google-analytics.com"><link rel="icon" type="image/svg+xml" href="../brand/favicon.svg"><link rel="icon" href="../brand/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="../brand/apple-touch-icon.png">\n<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 80px}.c-wrap h1{font-size:1.9rem;color:var(--ink);overflow-wrap:anywhere}.c-wrap .lead{color:var(--muted);font-size:1rem}.c-wrap .mk-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 14px;padding:14px 0;border-bottom:1px solid var(--border);font-size:.95rem}.c-wrap .mk-row b{color:var(--ink)}.c-wrap .mk-main{min-width:0}.c-wrap .mk-row .city{color:var(--muted);font-size:.85rem;margin-left:7px}.c-wrap .mk-actions{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;justify-content:flex-end}.c-wrap .mk-row .prof{color:var(--accent);font-size:.8rem;font-weight:600}.c-wrap .tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:1px 8px;font-size:.7rem;color:var(--text);margin-left:4px}.c-wrap .v-badge{color:var(--green);font-size:.7rem;font-weight:700}.c-wrap .mk-evidence{grid-column:1/-1;margin-top:2px}.c-wrap .mk-chips{display:flex;gap:5px;flex-wrap:wrap}.c-wrap .mk-chip{font-size:.72rem;color:var(--text);background:rgba(255,255,255,.04);border:1px solid var(--border);border-radius:999px;padding:2px 8px}.c-wrap .mk-meta,.c-wrap .mk-muted{display:block;color:var(--muted);font-size:.75rem;margin-top:5px}.c-wrap .mk-brief{margin:20px 0 24px;padding:18px;border:1px solid var(--border);background:rgba(255,255,255,.025)}.c-wrap .mk-brief-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.c-wrap .mk-brief h2{font-size:1.1rem;margin:3px 0 0;color:var(--ink)}.c-wrap .mk-kicker{font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:700}.c-wrap .mk-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:15px 0}.c-wrap .mk-stats div{border-top:2px solid var(--accent);padding:8px 6px}.c-wrap .mk-stats strong,.c-wrap .mk-stats span{display:block}.c-wrap .mk-stats strong{font-size:1.2rem;color:var(--ink)}.c-wrap .mk-stats span{font-size:.7rem;color:var(--muted)}.c-wrap .mk-brief-copy{color:var(--muted);font-size:.86rem;line-height:1.5}.c-wrap .mk-checklist{padding:10px 12px;background:rgba(245,166,35,.08);color:var(--text);font-size:.8rem;line-height:1.6}.c-wrap .mk-checklist span{font-weight:700;color:var(--accent)}.c-wrap .mk-shortlist{margin:20px 0 24px;padding:18px;border:1px solid var(--border);background:rgba(255,255,255,.025)}.c-wrap .mk-shortlist h2{font-size:1.1rem;margin:0 0 8px;color:var(--ink)}.c-wrap .mk-shortlist-table{width:100%;border-collapse:collapse;font-size:.88rem}.c-wrap .mk-shortlist-table th,.c-wrap .mk-shortlist-table td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--border);vertical-align:top}.c-wrap .mk-shortlist-table th{color:var(--muted);font-size:.72rem;text-transform:uppercase;letter-spacing:.05em}@media(max-width:620px){.c-wrap .mk-row{grid-template-columns:1fr}.c-wrap .mk-actions{justify-content:flex-start}.c-wrap .mk-stats{grid-template-columns:repeat(2,1fr)}.c-wrap .mk-brief-head{align-items:flex-start;flex-direction:column}}' + availability.chipCss() + '</style>\n' + paidListings.directorySchemaHtml({ name: c.country + ' Transformer Manufacturers', url: 'https://transformerpath.com/manufacturers/' + slug + '.html', description: 'Transformer manufacturers and suppliers in ' + c.country + '.', total: real.length, items: real.map(function (m) { const a = resolveCompanyAlias(m[0]); const cs = a.aliased ? a.slug : CSMAP[censusNameKey(m[0])]; return cs ? { name: m[0], url: 'https://transformerpath.com/manufacturers/' + cs + '/' } : null; }).filter(Boolean), crumbs: [{ name: 'Home', url: 'https://transformerpath.com/' }, { name: 'Manufacturers', url: 'https://transformerpath.com/manufacturers.html' }, { name: c.country }] }) + '\n</head>\n<body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap">\n<nav style="font-size:.8rem;color:var(--muted);margin-bottom:10px"><a href="../manufacturers.html" style="color:var(--accent)">Manufacturers</a> \u203a ' + esc(c.country) + '</nav>\n<p aria-hidden="true" style="font-size:1.6rem;margin:0">' + esc(c.flag) + '</p><h1>Transformer Manufacturers in ' + esc(c.country) + '</h1>\n<p class="lead">' + real.length + ' manufacturer' + (real.length !== 1 ? 's' : '') + ' listed in ' + esc(c.country) + ' (' + esc(c.region) + '). Power, distribution and dry-type transformer suppliers. This page is a research index, not a certification or capacity guarantee.</p>\n' +
'<div class="mk-brief-actions">' + marketLinkHtml(c.country) + ' <a class="btn btn-amber btn-sm" href="../rfq.html?country=' + encodeURIComponent(c.country) + '">Request a country shortlist →</a></div>\n' +
require('./lib/event-step-promo').countryCallout(slug) +
directoryCoverageHtml(c.country + ' manufacturers', real.map(function (m) { return m[0]; }), real.map(function (m) { const a = resolveCompanyAlias(m[0]); return a.aliased ? a.slug : CSMAP[censusNameKey(m[0])]; })) +
countryShortlistHtml(c, slug) + localDirectoryToolsHtml(true) + '\n' + comtrade.sectionHtml(c.country) + '\n<p class="avail-filters">' + availability.chipHtml() + '</p>' + availability.emptyHtml() + '\n<div>' + rows + '</div>\n' + paidListings.featuredListingSlotHtml({ scope: 'country', country: c.country }) + paidListings.directoryCtaBlockHtml({ audience: 'manufacturers in ' + c.country }) + '\n<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:16px 18px;text-align:center;margin-top:16px"><b style="color:var(--text)">Looking for a transformer supplier?</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 12px">Submit a requirement and TransformerPath can match it against relevant manufacturers.</p><a class="btn btn-amber" href="../rfq.html" data-track="rfq_started" data-track-country="'+esc(c.country)+'">Submit an RFQ</a> <a class="btn btn-outline btn-sm" href="../list-company.html" data-track="supplier_claim_started" data-track-country="'+esc(c.country)+'">Listed here? Claim your company →</a></div>\n</main>\n' + FOOT + '\n<script src="../analytics.js?v=2" defer></script>\n' + availability.filterScript() + localDirectoryScript() + '\n</body>\n</html>';
  fs.writeFileSync('manufacturers/' + slug + '.html', eventBadges.ensureDefer(html));
  countryIndex.push('<a href="manufacturers/' + slug + '.html">' + esc(c.country) + '</a>');
  if (MGF.indexOf(c) < 5) console.log('OK manufacturers/' + slug + '.html');
}
console.log('generated', countryIndex.length, 'country pages');

/* ── Product-type & Type-Country Combination Hubs ──────────────────────── */
const TYPE_HUBS = [
  { code: 'PT', slug: 'power-transformers', name: 'Power Transformers', desc: 'Global directory of large, medium, and transmission-class power transformer manufacturers. GSU, autotransformers, HVDC converter transformers up to 1,200 kV.' },
  { code: 'DT', slug: 'distribution-transformers', name: 'Distribution Transformers', desc: 'Directory of liquid-filled distribution transformer manufacturers. Pad-mounted, pole-mounted, substation distribution units compliant with IEC and IEEE.' },
  { code: 'DRY', slug: 'dry-type-transformers', name: 'Dry-Type Transformers', desc: 'Manufacturers of cast resin and vacuum pressure impregnated (VPI) dry-type transformers for commercial buildings, data centres, renewables, and hazardous areas.' }
];

let typeHubCount = 0;
let comboHubCount = 0;

// The retired synthetic GCC country has exact UAE redirects in _redirects.
fs.rmSync('manufacturers/gcc.html', {force: true});
TYPE_HUBS.forEach(th => fs.rmSync('manufacturers/' + th.slug + '/gcc/index.html', {force: true}));

TYPE_HUBS.forEach(function (th) {
  const typeDir = 'manufacturers/' + th.slug;
  fs.mkdirSync(typeDir, { recursive: true });

  // Gather all manufacturers of this type
  const allMakersOfType = [];
  const byCountry = {};

  MGF.forEach(function (c) {
    (c.makers || []).forEach(function (m) {
      if (/^Served by/i.test(m[0])) return;
      const types = (m[3] || '').toUpperCase();
      if (types.indexOf(th.code) >= 0) {
        const item = { name: m[0], city: m[1], url: m[2], types: m[3], flagV: m[4], est: m[5], country: c.country, flag: c.flag, countrySlug: slugify(c.country) };
        allMakersOfType.push(item);
        if (!byCountry[c.country]) byCountry[c.country] = [];
        byCountry[c.country].push(item);
      }
    });
  });

  function renderHub(title, lead, makersList, canonicalPath, breadcrumbs, isNoindex, extraHtml) {
    const rows = makersList.map(function (m) {
      const alias = resolveCompanyAlias(m.name);
      const cslug = alias.aliased ? alias.slug : CSMAP[censusNameKey(m.name)];
      const nameLink = (cslug ? '<a href="/manufacturers/' + cslug + '/" style="color:var(--accent);font-weight:700">' + esc(m.name) + '</a>' : '<b style="color:var(--text)">' + esc(m.name) + '</b>') + eventBadges.htmlFor({ slug: cslug, name: m.name });
      const vb = m.flagV === 'P' ? ' <span class="v-badge pro">★ Supplier Pro</span>' : (m.flagV === 'V' && cslug && paidListings.isVerifiedManufacturer(cslug, paidDoc) ? identityBadge(cslug) : '');
      const flag = availability.forSlug(cslug, AVAILABILITY);
      const record = directoryRecord(m.name, cslug);
      const rowAttrs = ' data-directory-row data-search="' + esc([m.name, m.city, m.country, m.types, searchTypes(m.types)].filter(Boolean).join(' ')) + '" data-types="' + esc(m.types || '') + '" data-site="' + (m.url ? 'yes' : 'no') + '" data-evidence="' + (record ? 'yes' : 'no') + '"';
      const siteLink = m.url ? '<a href="' + esc(m.url) + '" target="_blank" rel="noopener nofollow" style="color:var(--muted);font-size:.78rem" data-track="official_website_click" data-track-manufacturer="' + esc(m.name) + '">Official website ↗</a>' : '';
      return '<div class="mk-row"'+rowAttrs+' style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 14px;padding:14px 0;border-bottom:1px solid var(--border);font-size:.92rem">' +
        '<div class="mk-main">' + nameLink + vb + (flag ? ' ' + availability.markHtml(flag, cslug) : '') + '<div class="city" style="color:var(--muted);font-size:.8rem">' + esc(m.city ? m.city + ', ' : '') + esc(m.country) + (m.est ? ' · est. ' + esc(m.est) : '') + '</div></div>' +
        '<div class="mk-actions" style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:flex-end">' + siteLink +
        (cslug ? ' ' + claimListing.linkHtml(cslug) : '') +
        ' <a class="btn btn-outline btn-sm" href="/compare.html?m=' + (cslug || slugify(m.name)) + '" style="font-size:.7rem;padding:2px 8px">Compare</a>' +
        ' <a class="btn btn-amber btn-sm" href="/rfq.html?spec=' + encodeURIComponent(title) + '&vendor=' + encodeURIComponent(m.name) + '" style="font-size:.7rem;padding:2px 8px">RFQ</a>' +
        '</div>' + directoryRecordHtml(m.name, cslug) + '</div>';
    }).join('');

    const crumbs = breadcrumbs.map(function (b, idx) {
      return idx < breadcrumbs.length - 1 ? '<a href="' + b.url + '" style="color:var(--accent)">' + esc(b.name) + '</a> › ' : esc(b.name);
    }).join('');

    return eventBadges.ensureDefer('<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '<title>' + esc(title) + ' | TransformerPath</title>\n' +
      '<meta name="description" content="' + esc(hubMeta(lead)) + '">\n' +
      '<link rel="canonical" href="https://transformerpath.com/' + canonicalPath + '">\n' +
      '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">\n' +
      '<meta property="og:title" content="' + esc(title) + '"><meta property="og:url" content="https://transformerpath.com/' + canonicalPath + '">\n' +
      '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="' + (isNoindex ? 'noindex,follow' : 'index,follow') + '">\n' +
      '<link rel="stylesheet" href="/style.css?v=13"><link rel="stylesheet" href="/tp-nav.css?v=13"><link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
      '<style>.c-wrap{max-width:920px;margin:0 auto;padding:44px 20px 90px}.c-wrap h1{font-size:2rem;color:var(--ink);overflow-wrap:anywhere}.c-wrap .lead{color:var(--muted);font-size:1.02rem;line-height:1.6}.c-wrap .v-badge{color:var(--green);font-size:.72rem;font-weight:700}.c-wrap .mk-evidence{grid-column:1/-1;margin-top:2px}.c-wrap .mk-chips{display:flex;gap:5px;flex-wrap:wrap}.c-wrap .mk-chip{font-size:.72rem;color:var(--text);background:rgba(255,255,255,.04);border:1px solid var(--border);border-radius:999px;padding:2px 8px}.c-wrap .mk-meta,.c-wrap .mk-muted{display:block;color:var(--muted);font-size:.75rem;margin-top:5px}.c-wrap .mk-brief{margin:20px 0 24px;padding:18px;border:1px solid var(--border);background:rgba(255,255,255,.025)}.c-wrap .mk-brief-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.c-wrap .mk-brief h2{font-size:1.1rem;margin:3px 0 0;color:var(--ink)}.c-wrap .mk-kicker{font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:700}.c-wrap .mk-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:15px 0}.c-wrap .mk-stats div{border-top:2px solid var(--accent);padding:8px 6px}.c-wrap .mk-stats strong,.c-wrap .mk-stats span{display:block}.c-wrap .mk-stats strong{font-size:1.2rem;color:var(--ink)}.c-wrap .mk-stats span{font-size:.7rem;color:var(--muted)}.c-wrap .mk-brief-copy{color:var(--muted);font-size:.86rem;line-height:1.5}.c-wrap .mk-checklist{padding:10px 12px;background:rgba(245,166,35,.08);color:var(--text);font-size:.8rem;line-height:1.6}.c-wrap .mk-checklist span{font-weight:700;color:var(--accent)}@media(max-width:620px){.c-wrap .mk-row{grid-template-columns:1fr!important}.c-wrap .mk-actions{justify-content:flex-start!important}.c-wrap .mk-stats{grid-template-columns:repeat(2,1fr)}.c-wrap .mk-brief-head{align-items:flex-start;flex-direction:column}}' + availability.chipCss() + '</style>\n' +
      '</head>\n<body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap">\n' +
      '<nav style="font-size:.82rem;color:var(--muted);margin-bottom:12px">' + crumbs + '</nav>\n' +
      '<h1>' + esc(title) + '</h1>\n' +
      '<p class="lead">' + esc(lead) + ' Listing ' + makersList.length + ' listed manufacturers with technical capabilities, locations and comparison tools. RFQ routing is coming soon.</p>\n' +
      (extraHtml || '') +
      directoryCoverageHtml(title, makersList.map(function (m) { return m.name; }), makersList.map(function (m) { const a = resolveCompanyAlias(m.name); return a.aliased ? a.slug : CSMAP[censusNameKey(m.name)]; })) +
      localDirectoryToolsHtml(false) +
      '<p class="avail-filters">' + availability.chipHtml() + '</p>' + availability.emptyHtml() +
      '<div style="margin:20px 0">' + rows + '</div>\n' +
      '<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:18px 20px;text-align:center;margin-top:28px">' +
      '<b style="color:var(--text);font-size:1.1rem">Procuring ' + esc(title) + '?</b>' +
      '<p style="color:var(--muted);font-size:.9rem;margin:6px 0 14px">Submit your required MVA, voltage class, and standards. RFQ routing is coming soon.</p>' +
      '<a class="btn btn-amber" href="/rfq.html?spec=' + encodeURIComponent(title) + '">Submit Technical RFQ</a> ' +
      '<a class="btn btn-outline btn-sm" href="/directory.html" style="margin-left:8px">Open Sourcing Directory →</a>' +
      '</div>\n' +
      '<div class="card" style="background:var(--bg);border:1px solid var(--border);padding:14px 18px;text-align:center;margin-top:14px">' +
      '<b style="color:var(--text)">Find something inaccurate or missing?</b>' +
      '<p style="color:var(--muted);font-size:.85rem;margin:4px 0 10px">Help keep the global transformer industry database clean and up to date.</p>' +
      '<a class="btn btn-outline btn-sm" href="/correct-company.html" data-track="manufacturer_correction_started">Suggest a correction →</a>' +
      '</div>\n' +
      '</main>\n' + FOOT + '\n<script src="/analytics.js?v=2" defer></script>\n' + availability.filterScript() + localDirectoryScript() + '\n</body>\n</html>');
  }

  const comboCountries = Object.keys(byCountry).filter(function (countryName) {
    return byCountry[countryName].length >= 1;
  }).sort(function (a, b) { return a.localeCompare(b); });
  const linkedCountries = comboCountries.filter(function (countryName) {
    return byCountry[countryName].length >= 3;
  });
  const countryNav = linkedCountries.length
    ? '<p style="font-size:.88rem;color:var(--muted);margin:8px 0 4px;line-height:1.8">By country: ' +
      linkedCountries.map(function (countryName) {
        return '<a href="/manufacturers/' + th.slug + '/' + slugify(countryName) + '/" style="color:var(--accent)">' + esc(countryName) + ' (' + byCountry[countryName].length + ')</a>';
      }).join(' · ') + '</p>'
    : '';

  // 1. Overall product-type page
  const globalHtml = renderHub(
    th.name + ' Manufacturers',
    th.desc,
    allMakersOfType,
    'manufacturers/' + th.slug + '/',
    [{ name: 'Home', url: '/' }, { name: 'Manufacturers', url: '/manufacturers.html' }, { name: th.name, url: '/manufacturers/' + th.slug + '/' }],
    false,
    countryNav
  );
  fs.writeFileSync(typeDir + '/index.html', globalHtml);
  typeHubCount++;

  // 2. Combination pages: Type + Country (anti-thin content gate: makers >= 3).
  // Indexed on purpose — they pass the thin-content gate and are linked from the type hub.
  comboCountries.forEach(function (countryName) {
    const list = byCountry[countryName];
    const cslug = slugify(countryName);
    const comboDir = typeDir + '/' + cslug;
    fs.mkdirSync(comboDir, { recursive: true });
    const comboTitle = th.name.replace(/\s*Transformers$/i, ' transformers').replace(/^./, function (ch) { return ch.toUpperCase(); }) + ' in ' + require('./lib/country-display').countryInPhrase(countryName);
    const comboLead = 'Directory of ' + th.name.toLowerCase() + ' manufacturers and suppliers based in ' + countryName + ' with technical capabilities and official website links.';
    const comboHtml = renderHub(
      comboTitle,
      comboLead,
      list,
      'manufacturers/' + th.slug + '/' + cslug + '/',
      [
        { name: 'Home', url: '/' },
        { name: 'Manufacturers', url: '/manufacturers.html' },
        { name: th.name, url: '/manufacturers/' + th.slug + '/' },
        { name: countryName, url: '/manufacturers/' + th.slug + '/' + cslug + '/' }
      ],
      list.length < 3
    );
    fs.writeFileSync(comboDir + '/index.html', comboHtml);
    comboHubCount++;
  });

  /* A country under the three-maker gate keeps its old file. Drop a claim
     anchor that points at the product type rather than a listing. */
  const keptCombo = {};
  comboCountries.forEach(function (countryName) { keptCombo[slugify(countryName)] = true; });
  claimListing.stripStaleHubClaim(typeDir, th.slug, keptCombo);
});
console.log('generated', typeHubCount, 'type hubs and', comboHubCount, 'type-country combination hubs');

/* Sourced product and voltage hubs. A hub is written only at five or more makers. */
require('./scripts/build-sourced-hubs.js')();

/* Cooling × MVA floor × country pages. A page is written only at three or more makers. */
require('./scripts/build-spec-landings.js')();

/* Reviewed company locale companions use the final English profile as their source identity. */
require('./lib/company-profile-locales').writePages();

/* Sitemap: walk published HTML (see build-sitemap.js). */
require('./build-sitemap.js')();
