'use strict';
/* Answer-first AEO blocks for the directory hubs (directory index,
 * manufacturers, components, machinery, laboratories, services,
 * logistics, rental/emergency, buyers, utilities). Plain-HTML scope
 * answer + question headings + verification boundaries + blueprint
 * cross-links, mirrored in FAQPage JSON-LD. Counts are bound to
 * data/site-stats.json (census date shown, never an invented stamp)
 * and the rental register; prices come from lib/paid-listings.js.
 * Refund wording is conditional per Terms — not a blanket guarantee.
 * Stamped into dist by build-seo-pass.js (hubs regenerate at build)
 * and into committed source pages by scripts/inject-directories-aeo.js. */
const fs = require('fs');
const path = require('path');
const { PAYMENT_LINKS } = require('./paid-listings');

const STATS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'site-stats.json'), 'utf8'));
const RENTAL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rental-emergency-providers.json'), 'utf8'));
const UPDATED = '2026-12-17';
const CENSUS_LABEL = '15 Dec 2026'; // data/site-stats.json "updated": 2026-12-15
const ORIGIN = 'https://transformerpath.com';

function price(key) {
  const cents = PAYMENT_LINKS[key] && PAYMENT_LINKS[key].amountCents;
  if (!cents) throw new Error('missing price config: ' + key);
  return '$' + Math.round(cents / 100);
}

const REFUND = 'refunds are conditional under the Terms (request within 14 days if learning material was not substantially accessed; delivered files may be non-refundable — not a blanket guarantee)';
const BOUNDARY = 'Directory listings reflect sourced industry records and supplier/capability categories — not an endorsement, compliance audit, or product certification, and payment never buys ranking or evidence. Always verify current ratings, lead times, and qualification terms directly with the supplier; unstated values stay To confirm rather than guessed.';

const G = {
  inquiry: ['/guides/transformer-inquiry/', 'Write the inquiry'],
  nameplate: ['/guides/reading-a-transformer-nameplate/', 'Read the nameplate'],
  fat: ['/guides/factory-acceptance-tests/', 'Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)'],
  cooling: ['/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise'],
  dga: ['/guides/dissolved-gas-analysis/', 'Dissolved-gas results'],
  liquid: ['/guides/insulating-liquid-acceptance/', 'Insulating liquid'],
  site: ['/guides/site-tests-before-energization/', 'Site tests before energization'],
  fra: ['/guides/frequency-response-analysis/', 'Frequency-response traces'],
  loading: ['/guides/loading-above-nameplate/', 'Loading above nameplate (IEC 60076-7 & IEEE C57.91)'],
  vector: ['/guides/vector-group-and-paralleling/', 'Vector group and paralleling']
};
const L = {
  rfq: ['/rfq.html', 'free RFQ Board'],
  data: ['/data.html', 'Tenders CSV (' + price('csv_tenders') + ') / Data CSVs'],
  learn: ['/learn.html', 'Learning (' + price('learning') + ', 12 months access)'],
  pro: ['/pricing.html', 'Engineering Pro (' + price('engineering_pro') + ')'],
  explorer: ['/power3d.html', '3D Explorer and 11 interactive 3D models'],
  markets: ['/markets.html', 'Country Market Hubs'],
  grids: ['/grids.html', 'World Grids (' + STATS.countries + ' countries, ' + STATS.gridOperators + ' operators)'],
  manufacturers: ['/manufacturers.html', 'Manufacturers (' + STATS.manufacturers + ' companies across ' + STATS.manufacturingCountries + ' manufacturing countries)'],
  components: ['/components.html', 'Components & Materials'],
  oltc: ['/manufacturers/capability/oltc-tap-changers/', 'OLTC suppliers'],
  board: ['/manufacturers/capability/transformerboard-suppliers/', 'Transformerboard & insulation suppliers'],
  rental: ['/rental-emergency.html', 'Rental & emergency providers (' + RENTAL.companies.length + ' companies)'],
  bushings: ['/components/bushings/', 'Bushings'],
  radiators: ['/components/radiators/', 'Radiators & cooling'],
  services: ['/services.html', 'Service & Repair'],
  logistics: ['/logistics.html', 'Logistics']
};

function hub(file, name, lead, verify, standards, links, extra) {
  return { file, name, url: ORIGIN + '/' + file, lead, verify, standards, links, extra: extra || [] };
}

const HUBS = [
  hub('directory.html', 'Transformer Industry Directory',
    'The TransformerPath directory index organises sourced transformer-industry records by vertical — manufacturers, components and materials, machinery, testing laboratories, service and repair, logistics, rental and emergency providers, and buyers and utilities — with ' + STATS.manufacturers + ' manufacturer companies across ' + STATS.manufacturingCountries + ' manufacturing countries in the census dated ' + CENSUS_LABEL + '. Use each vertical hub to shortlist by country, equipment class, or component/service type, then verify capability evidence before treating any listing as qualified.',
    'Check plant-level evidence (demonstrated MVA and kV, not group-wide maximums), country and factory location, source and date beside each rating, and whether utility approval is actually recorded or merely claimed. ' + BOUNDARY,
    'IEC and IEEE/ANSI requirements shape selection through rated power and voltages, insulation/BIL levels, cooling and temperature-rise basis, vector group and impedance, and routine/type/special test scope — state the governing standard edition in the inquiry rather than assuming equivalence.',
    [G.inquiry, G.nameplate, G.fat, L.data, L.rfq, L.learn, L.pro]),
  hub('manufacturers.html', 'Transformer Manufacturers',
    'This hub lists power, distribution, and dry-type transformer manufacturers by country and capability — ' + STATS.manufacturers + ' companies across ' + STATS.manufacturingCountries + ' manufacturing countries in the census dated ' + CENSUS_LABEL + ', including high-voltage capability hubs such as 765 kV makers where sourced evidence supports them. Records are organised country by country so buyers can compare makers, stated ratings, and lead-time context before issuing an inquiry.',
    'Verify demonstrated plant rating (MVA and kV together), factory location versus headquarters, cooling/vector/impedance fit for your specification, test capability, and current lead time directly with the maker. ' + BOUNDARY,
    'Selection turns on the standards basis you specify: IEC 60076 series versus IEEE C57 designations affect temperature-rise limits, insulation levels, and factory acceptance test scope (IEC 60076-1 and IEEE C57.12.90), so name the basis and test scope upfront.',
    [G.inquiry, G.nameplate, G.fat, L.data, L.rfq, L.learn, L.pro]),
  hub('components.html', 'Transformer Components & Materials',
    'The components and materials directory organises specialist suppliers by component category — bushings, tap-changers (OLTC), insulating liquids and esters, transformerboard and insulation, radiators and cooling, and protection accessories — then by country, against the census dated ' + CENSUS_LABEL + '. It is built for locating a part or material supplier and checking the rating parameters that must match the host transformer.',
    'Verify voltage class and insulation level, current and thermal ratings, compatibility with the liquid/insulation system, type-test evidence, and spares lead time for the exact part. ' + BOUNDARY,
    'Component selection follows the host unit standards basis: bushing and OLTC ratings, cooling codes, and liquid limits differ by voltage class and by IEC versus IEEE/ANSI conventions, and ester fluids need liquid-specific limits rather than mineral-oil thresholds.',
    [L.explorer, G.inquiry, G.fat, G.cooling, G.dga, G.liquid, L.oltc, L.board, L.manufacturers, L.rental, L.data, L.rfq, L.learn, L.pro],
    [['What to confirm before requesting component or material quotes?',
      'Electrical and thermal ratings first: rated voltage (kV), insulation and creepage levels, current/MVA duty, cooling mode, and temperature-rise basis (IEC vs IEEE/ANSI), keeping any unstated item marked To confirm. Then testing and lifecycle fit: required factory acceptance tests (IEC 60076-1 / IEEE C57.12.90), pre-energization site checks, oil/DGA or frequency-response baselines, and emergency/repair support. Confirm ratings, standards basis, test documentation and lead times directly with the supplier; listings are informational reference only and are not a product certification.']]),
  hub('machinery.html', 'Transformer Manufacturing Machinery',
    'The machinery directory covers equipment for transformer manufacturing — core cutting lines, winding machines, drying ovens, and test equipment — with ' + STATS.machinerySuppliers + ' machinery supplier records in the census dated ' + CENSUS_LABEL + ', organised by equipment type and country. It serves factories planning capacity or process upgrades rather than buyers of finished transformers.',
    'Verify process capability against your core/winding/test requirements, installed references, service and spares support, and delivery and commissioning scope directly with the machinery supplier. ' + BOUNDARY,
    'Machinery choices must match the product standards the factory builds to — IEC 60076 or IEEE C57 test and tolerance requirements drive the test-bay, drying, and measurement capability a plant needs.',
    [G.inquiry, G.fat, L.manufacturers, L.data, L.rfq, L.pro]),
  hub('laboratories.html', 'Transformer Testing Laboratories',
    'TransformerPath\'s Testing Labs directory helps engineers, utilities, and manufacturers locate laboratories for transformer factory acceptance, dielectric/oil, dissolved-gas, and diagnostic testing aligned with IEC and IEEE/ANSI practice — ' + STATS.laboratories + ' laboratory records in the census dated ' + CENSUS_LABEL + ', organised by country and test capability, with voltage, short-circuit capability, and ISO/IEC 17025 accreditation shown only when a source records them. Always verify a laboratory\'s exact test capabilities, voltage/rating limits, calibration/accreditation scope, and scheduling availability directly with the lab before contracting.',
    'Verify accredited scope for the exact test, maximum voltage and short-circuit power, sample/unit size limits, and report turnaround directly with the laboratory; an unrecorded accreditation stays To confirm. Directory listings are sourced informational reference only and do not constitute laboratory accreditation, product certification, or engineering sign-off. ' + BOUNDARY,
    'Test scope and standards alignment: confirm whether the lab supports the routine, type, special, or diagnostic tests needed under IEC 60076-1 / IEEE C57.12.90 (factory acceptance tests), site tests before energization (ratio, resistance, oil, and frequency response), dissolved-gas results, insulating liquid, and frequency-response traces — agree the test list and acceptance criteria before booking.',
    [G.fat, G.site, G.dga, G.liquid, G.fra, G.nameplate, L.explorer, L.data, L.learn, L.pro, L.rfq],
    [['What rating and sample requirements should you confirm with a testing lab?',
      'Confirm test voltage/current limits, insulating liquid or sample handling rules (mineral oil vs. esters), and factory baseline file formats — marking any unconfirmed item as To confirm until verified with the lab.']]),
  hub('services.html', 'Transformer Service & Repair',
    'TransformerPath\'s Service & Repair directory connects utilities, EPCs, and industrial operators with providers offering field maintenance, overhaul, refurbishment, and post-event diagnostics for power, distribution, and dry-type transformers — ' + STATS.services + ' service records in the census dated ' + CENSUS_LABEL + ', organised by country and service type. Confirm each provider\'s workshop vs. on-site capabilities, OLTC/bushing/cooling service scope, and pre-energization testing support directly before work begins.',
    'Verify scope for your unit type and voltage class, diagnostic methods and baseline records, outage and site-access requirements, and warranty terms directly with the provider. Directory entries are informational only — not a product certification, regulatory approval, or formal engineering sign-off. ' + BOUNDARY,
    'Service decisions use IEC 60076-7 and IEEE C57.91 loading guidance, dissolved-gas and insulating-liquid interpretation, and site-test practice — a single diagnostic reading is a snapshot, not a standalone fault diagnosis. Cross-check cooling and temperature rise and loading above nameplate, and rental and emergency providers if temporary capacity or emergency replacement is needed while repairs are underway.',
    [G.site, G.dga, G.fra, G.liquid, G.loading, G.cooling, G.inquiry, L.manufacturers, L.components, L.oltc, L.bushings, L.radiators, L.rental, L.data, L.learn, L.pro, L.rfq],
    [['What field vs. shop scope and baselines should you clarify before booking service or repair?',
      'Clarify whether work is performed on-site or in a repair facility, what baseline records (such as nameplate data, DGA history, and factory frequency-response traces) are available, and what site tests before energization are required before returning the unit to service.']]),
  hub('logistics.html', 'Transformer Transport & Logistics',
    'The logistics directory lists ' + STATS.logistics + ' transport records in the census dated ' + CENSUS_LABEL + ' — heavy haulage, multi-axle platform trailer (SPMT), rail Schnabel, and barge specialists for moving large power transformers from port or factory to substation plinth, organised by country and transport mode.',
    'Verify payload and axle-load limits, route and bridge surveys, lifting and jacking scope, insurance, and permits for the exact unit mass and dimensions directly with the carrier. ' + BOUNDARY,
    'Transport planning connects to factory and site practice: shipping configuration, oil-filled versus gas-filled transport, shock recording, and pre-energization site tests after arrival all belong in the delivery specification.',
    [G.site, G.fra, G.loading, G.inquiry, L.rfq, L.data]),
  hub('rental-emergency.html', 'Rental & Emergency Providers',
    'TransformerPath\'s Rental & Emergency Providers directory lists ' + RENTAL.companies.length + ' companies that rent transformers or mobile substations, or provide emergency replacement, organised by country and service type (census dated ' + CENSUS_LABEL + '). Always confirm unit availability, electrical ratings, transport limits, and mobilisation terms directly with each provider — never assume a spare or rental unit fits a substation bay until electrical and road/site constraints are verified.',
    'Electrical and bay compatibility: confirm voltage levels, MVA/kVA rating, vector group/phase displacement, tap range, impedance, and earthing against the target bay — and check vector group and paralleling, read the nameplate, and loading above nameplate (IEC 60076-7 and IEEE C57.91) if operating alongside existing equipment. Verify protection and connection scope, mobilisation time, and rental term directly with the provider — availability changes, so a listing is not a stock guarantee. Directory listings are informational only — not a product certification, equipment endorsement, or formal engineering sign-off. ' + BOUNDARY,
    'Transport duty and pre-energization checks: mobile and redeployed units face repeated road shock as well as electrical duty, so confirm transport mass, height, centre of gravity, parts removed for travel, and site tests before energization before applying voltage, keeping any unstated item as To confirm. Emergency units must still match system requirements: voltage ratio, vector group/phase displacement, impedance, and cooling and temperature-rise basis (IEC versus IEEE/ANSI).',
    [G.inquiry, G.nameplate, G.vector, G.site, G.loading, L.services, L.logistics, L.manufacturers, L.markets, L.grids, L.data, L.learn, L.pro, L.rfq]),
  hub('buyers.html', 'Transformer Buyers & Procurement',
    'The buyers directory tracks transmission system operators, regional utilities, EPC contractors, and large procurement organisations that purchase power and distribution transformers, linked to market and grid context across ' + STATS.countries + ' countries and ' + STATS.gridOperators + ' grid operators in the census dated ' + CENSUS_LABEL + '. Use it to understand procurement patterns, bottlenecks, and early-buying context rather than as a sales guarantee.',
    'Verify each buyer\'s current tender route, qualification/approved-vendor requirements, and specification basis from primary notices; a directory profile does not confirm an open requirement or an award. ' + BOUNDARY,
    'Buyer specifications state the governing basis — IEC 60076 or IEEE C57 designations, insulation levels, cooling/temperature-rise conventions, and routine/type/special test scope — and scope-graded tender records separate confirmed transformer supply from inferred substation scope.',
    [L.markets, L.grids, L.data, L.pro, L.rfq, G.inquiry]),
  hub('utilities.html', 'Utilities & Grid Operators',
    'The utilities index lists transmission and distribution utilities, TSOs, and grid operators that procure transformers, grouped by region and country and linked to World Grids context (' + STATS.countries + ' countries, ' + STATS.gridOperators + ' operators, census dated ' + CENSUS_LABEL + '). Each profile covers the operator\'s grid characteristics relevant to specification and tender tracking.',
    'Verify the operator\'s current procurement portal, approved-vendor/qualification rules, and tender scope grade from primary notices before planning a bid; listing does not imply endorsement or an open tender. ' + BOUNDARY,
    'Grid voltage, frequency, and standards practice (IEC versus IEEE/ANSI) vary by operator and country and drive insulation, cooling, vector group, and test requirements in every specification.',
    [L.markets, L.grids, L.data, L.pro, L.rfq, G.fat])
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function qa(h) {
  return [
    ['What does the ' + h.name + ' directory cover?', h.lead],
    ['What should you verify when shortlisting ' + h.name.toLowerCase() + ' suppliers?', h.verify],
    ['How do IEC and IEEE/ANSI requirements shape selection?', h.standards]
  ].concat(h.extra || []).concat([
    ['Which TransformerPath guides, datasets, and RFQ tools pair with this directory?',
      'Pair this directory with the practical guides and tools linked below, export records with Tenders CSV (' + price('csv_tenders') + ') or Data CSVs (one-time checkout), study with Learning (' + price('learning') + ', 12 months access) or Engineering Pro (' + price('engineering_pro') + '), or post a requirement on the free RFQ Board; ' + REFUND + '.']
  ]);
}

function blockHtml(h) {
  const links = h.links.map(([href, label]) => '<a href="' + href + '">' + esc(label) + '</a>').join(' · ');
  const items = qa(h).map(([q, a]) => '    <h3>' + esc(q) + '</h3>\n    <p>' + esc(a) + '</p>').join('\n');
  return '<!-- directories-aeo:start -->\n' +
    '  <section id="directories-aeo" aria-label="About the ' + esc(h.name) + ' directory" style="margin:20px 0;padding:18px;border:1px solid var(--border,#d8dee6);border-radius:12px">\n' +
    '    <h2>' + esc(h.name) + ' — scope, verification and tools <span class="tag">census ' + CENSUS_LABEL + '</span></h2>\n' +
    '    <p><strong>' + esc(h.lead) + '</strong></p>\n' + items + '\n' +
    '    <p><strong>Guides, datasets and workflow:</strong> ' + links + '.</p>\n' +
    '    <p class="note"><strong>Verification &amp; non-certification boundary:</strong> ' + esc(BOUNDARY) + '</p>\n' +
    '  </section>\n  <!-- directories-aeo:end -->';
}

function faqSchema(h) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': h.url + '#directories-faq',
    url: h.url,
    dateModified: UPDATED,
    mainEntity: qa(h).map(([q, a]) => ({
      '@type': 'Question', name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
}

function schemaHtml(h) {
  return '<!-- directories-aeo-schema:start -->\n<script type="application/ld+json">\n' +
    JSON.stringify(faqSchema(h), null, 2) + '\n</script>\n<!-- directories-aeo-schema:end -->';
}

/* CollectionPage + BreadcrumbList only where the page does not already
 * carry them (most hubs do; the dist SEO pass graph also adds them). */
function missingSchemaHtml(h, html) {
  const nodes = [];
  if (!/"@type"\s*:\s*"CollectionPage"/.test(html)) {
    nodes.push({
      '@context': 'https://schema.org', '@type': 'CollectionPage',
      name: h.name + ' | TransformerPath', url: h.url, dateModified: UPDATED,
      description: h.lead,
      isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: ORIGIN + '/' }
    });
  }
  if (!/"@type"\s*:\s*"BreadcrumbList"/.test(html)) {
    nodes.push({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'Directory', item: ORIGIN + '/directory.html' },
        { '@type': 'ListItem', position: 3, name: h.name, item: h.url }
      ]
    });
  }
  if (!nodes.length) return '';
  return '<!-- directories-aeo-collection:start -->\n' + nodes.map(n =>
    '<script type="application/ld+json">\n' + JSON.stringify(n, null, 2) + '\n</script>').join('\n') +
    '\n<!-- directories-aeo-collection:end -->';
}

const BLOCK_RE = /\n?<!-- directories-aeo:start -->[\s\S]*?<!-- directories-aeo:end -->/;
const SCHEMA_RE = /<!-- directories-aeo-schema:start -->[\s\S]*?<!-- directories-aeo-schema:end -->\n?/;
const COLLECTION_RE = /<!-- directories-aeo-collection:start -->[\s\S]*?<!-- directories-aeo-collection:end -->\n?/;

/* Idempotent stamp for one hub page (source or dist). Block goes right
 * after the H1 so the answer leads; schema before </head>. */
function stamp(html, rel) {
  const h = HUBS.find(x => x.file === rel);
  if (!h) return html;
  let out = String(html).replace(BLOCK_RE, '').replace(SCHEMA_RE, '').replace(COLLECTION_RE, '');
  const extra = missingSchemaHtml(h, out);
  out = out.replace(/<\/head>/i, schemaHtml(h) + (extra ? '\n' + extra : '') + '\n</head>');
  if (!/<\/h1>/i.test(out)) throw new Error('no h1 in ' + rel);
  out = out.replace(/<\/h1>/i, '</h1>\n' + blockHtml(h));
  return out;
}

module.exports = { HUBS, STATS, RENTAL, UPDATED, CENSUS_LABEL, BOUNDARY, REFUND, qa, blockHtml, faqSchema, schemaHtml, stamp, price };
