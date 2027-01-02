#!/usr/bin/env node
/* build-part-hubs.js — one buyer page per transformer part type.
 *
 * Writes /parts/index.html and /parts/<slug>/index.html for part types that
 * had no page of their own (Buchholz relays, breathers, pressure relief
 * devices and so on). The broad component hubs stay where they are; these
 * pages sit one level below them and answer "who supplies this part?".
 *
 * Every supplier row comes from data/accessories.json. Nothing is invented:
 * no price, stock, rating or approval is shown. Standards are only the ones
 * the listed suppliers themselves cite. Each page carries a quote request
 * button that pre-fills rfq.html with the part name and the supplier list.
 *
 * Run: node build-part-hubs.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { accessoryPublicSlug } = require('./lib/accessory-slug');
const { componentSlugHref } = require('./lib/component-href');

const ORIGIN = 'https://transformerpath.com';
const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
const SUPPLIERS = (JSON.parse(fs.readFileSync('data/accessories.json', 'utf8')).suppliers || []);

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* Part types. match tests each supplier category string. knowledge and
 * component point to pages that already exist on the site. */
const PARTS = [
  {
    slug: 'buchholz-relays', name: 'Buchholz relay', plural: 'Buchholz relays',
    match: /buchholz/i, knowledge: 'buchholz-relay', component: 'protection-monitoring',
    intro: 'A Buchholz relay is a gas and oil actuated protection relay fitted in the pipe between the conservator and the tank of an oil-filled transformer. It gives an alarm when gas slowly collects and trips the transformer on a sudden oil surge from an internal fault.',
    rfq: ['Pipe bore and flange size (for example 25, 50 or 80 mm)', 'Number of contacts for alarm and trip, and contact rating', 'Oil type (mineral oil or ester) and ambient temperature range', 'Whether a gas sampling device or test valve is needed', 'Required standard and test certificates'],
    faq: [
      ['What is a Buchholz relay used for?', 'It protects an oil-filled transformer from internal faults. Slow gas build-up from overheating or partial discharge gives an alarm; a sudden oil surge from a heavy fault trips the circuit breaker.'],
      ['How do I choose a Buchholz relay size?', 'Match the relay to the pipe bore between the conservator and the tank. Larger transformers use a larger pipe and relay; the transformer drawing or the original relay nameplate gives the size.'],
      ['Which transformers need a Buchholz relay?', 'Transformers with a conservator, usually from a few hundred kVA upward. Hermetically sealed units without a conservator use other protective devices instead.']
    ]
  },
  {
    slug: 'silica-gel-breathers', name: 'Silica gel breather', plural: 'Silica gel breathers',
    match: /breather/i, knowledge: 'conservator-breather', component: 'tank-and-mechanical',
    intro: 'A dehydrating breather dries the air that enters the conservator as the oil expands and contracts, so moisture does not reach the insulating oil. It uses silica gel that changes colour when saturated; maintenance-free types regenerate the gel with a built-in heater.',
    rfq: ['Silica gel quantity (kg) sized to the conservator oil volume', 'Connection type and size', 'Standard or maintenance-free (self-regenerating) design', 'Colour-change gel type required', 'Separate breather needed for the on-load tap changer conservator'],
    faq: [
      ['What does a transformer breather do?', 'It removes moisture from the air drawn into the conservator, which keeps the insulating oil and paper dry and slows ageing.'],
      ['When should silica gel be replaced?', 'When most of the gel has changed colour. Many operators check it during routine inspections and replace or regenerate it before it is fully saturated.'],
      ['What is a maintenance-free breather?', 'A breather with a heater and control unit that dries its own silica gel, so the gel does not need regular replacement.']
    ]
  },
  {
    slug: 'pressure-relief-devices', name: 'Pressure relief device', plural: 'Pressure relief devices',
    match: /pressure.relief/i, knowledge: 'transformer-pressure-relief-device', component: 'protection-monitoring',
    intro: 'A pressure relief device opens quickly when an internal fault raises the pressure in the transformer tank, releasing oil and gas to limit damage to the tank. It closes again afterwards and usually has a signal contact and a visible flag.',
    rfq: ['Operating (opening) pressure', 'Port size and mounting flange', 'Signal contacts and their rating', 'Directed discharge pipe or shroud required', 'Oil type and ambient temperature range'],
    faq: [
      ['What is a pressure relief device on a transformer?', 'A spring-loaded valve on the tank that opens when internal pressure rises sharply during a fault, then reseals.'],
      ['How is the opening pressure chosen?', 'It is set below the pressure the tank is designed to withstand. The transformer manufacturer or the original nameplate gives the value to order.'],
      ['Is a pressure relief device the same as a Buchholz relay?', 'No. A Buchholz relay detects gas and oil flow; a pressure relief device releases pressure from the tank. Most oil-filled power transformers have both.']
    ]
  },
  {
    slug: 'oil-level-indicators', name: 'Oil level indicator', plural: 'Oil level indicators',
    match: /oil.level/i, knowledge: 'conservator-breather', component: 'protection-monitoring',
    intro: 'An oil level indicator shows the oil level in the conservator or tank. Magnetic types read through the conservator wall and can carry low-level and high-level alarm contacts.',
    rfq: ['Indicator type (magnetic, prismatic or float)', 'Dial size and mounting flange', 'Conservator diameter and float arm length', 'Number of alarm contacts', 'Whether it is for the main tank or the tap changer conservator'],
    faq: [
      ['How does a magnetic oil level gauge work?', 'A float inside the conservator turns a magnet; a second magnet behind the dial follows it, so the dial reads the level without a gland through the wall.'],
      ['What size of oil level indicator do I need?', 'It depends on the conservator diameter and mounting flange. The float arm length must suit the conservator.'],
      ['Can the indicator give an alarm?', 'Yes. Most units can carry a low-level contact, and some add a high-level contact.']
    ]
  },
  {
    slug: 'temperature-indicators', name: 'Oil and winding temperature indicator', plural: 'Oil and winding temperature indicators',
    match: /temperature (indicator|monitor)/i, knowledge: 'winding-temperature-monitoring', component: 'protection-monitoring',
    intro: 'Oil temperature indicators (OTI) and winding temperature indicators (WTI) show transformer temperatures and switch cooling fans, alarms and trips. A WTI adds a heater fed from a current transformer to simulate the hot-spot temperature of the winding.',
    rfq: ['OTI, WTI or both', 'Temperature range and number of switches', 'Capillary length to the panel', 'Remote output needed (for example 4 to 20 mA or a digital link)', 'CT secondary current for the WTI heater'],
    faq: [
      ['What is the difference between OTI and WTI?', 'An OTI measures top-oil temperature. A WTI adds a heater driven by load current to estimate the winding hot-spot temperature.'],
      ['What do the switches on a temperature indicator do?', 'They start cooling fans or pumps, raise an alarm, and trip the transformer at set temperatures.'],
      ['Can temperature indicators connect to a SCADA system?', 'Many models offer an analogue or digital output for remote monitoring. Confirm the output type with the supplier.']
    ]
  },
  {
    slug: 'conservator-tanks', name: 'Conservator tank', plural: 'Conservator tanks',
    match: /conservator/i, knowledge: 'conservator-breather', component: 'tank-and-mechanical',
    intro: 'A conservator is the expansion vessel above an oil-filled transformer. It lets the oil expand and contract with temperature, and may have an air cell (rubber bag) to keep air away from the oil.',
    rfq: ['Oil volume of the transformer and the required expansion volume', 'With or without an air cell (rubber bag)', 'Separate compartment for the tap changer', 'Fittings: oil level indicator, Buchholz relay pipe, breather and valves', 'Painting and corrosion protection class'],
    faq: [
      ['Why does a transformer need a conservator?', 'Oil volume changes with temperature. The conservator holds this change so the main tank stays full of oil.'],
      ['What is an air cell in a conservator?', 'A flexible bag that separates the oil from the air, which reduces moisture and oxygen in the oil.'],
      ['Do all transformers have a conservator?', 'No. Hermetically sealed transformers handle oil expansion with corrugated tank walls or a gas cushion instead.']
    ]
  },
  {
    slug: 'cooling-fans', name: 'Transformer cooling fan', plural: 'Transformer cooling fans',
    match: /fan/i, knowledge: 'onan-vs-onaf-vs-ofaf', component: 'transformer-cooling',
    intro: 'Cooling fans blow air over the radiators to move a transformer from natural (ONAN) to forced air (ONAF) cooling and raise its rating. They are switched by the temperature indicators or the cooling control panel.',
    rfq: ['Fan diameter and air flow', 'Supply voltage, frequency and motor protection class', 'Noise limit at the site', 'Mounting on the radiator (side or bottom)', 'Ambient temperature and corrosion class'],
    faq: [
      ['What do cooling fans add to a transformer?', 'They raise the rating by moving more air over the radiators. A unit rated ONAN/ONAF carries more load with the fans running.'],
      ['How are transformer fans controlled?', 'Usually by contacts on the oil or winding temperature indicator, or by a cooling control panel that starts fan groups in stages.'],
      ['What should I check when replacing a fan?', 'Air flow, supply voltage, mounting dimensions and noise level, so the cooling rating and site noise limits are kept.']
    ]
  },
  {
    slug: 'oil-pumps', name: 'Transformer oil pump', plural: 'Transformer oil pumps',
    match: /pump/i, knowledge: 'transformer-cooling-pumps', component: 'transformer-cooling',
    intro: 'Oil circulation pumps force oil through the windings and coolers in OFAF, ODAF and OFWF cooled transformers. They are usually sealed motor pumps mounted in the cooler pipework, often with an oil flow indicator.',
    rfq: ['Flow rate and head', 'Supply voltage and frequency', 'Pipe flange size', 'Oil type and temperature range', 'Oil flow indicator needed'],
    faq: [
      ['Which transformers use oil pumps?', 'Transformers with forced oil cooling, such as OFAF, ODAF or OFWF, typically large power and generator step-up units.'],
      ['What is an oil flow indicator?', 'A device in the pump line that confirms oil is moving and gives an alarm if the flow stops.'],
      ['What details does a pump supplier need?', 'Flow, head, flange size, supply voltage and the oil type, plus any noise or space limits.']
    ]
  },
  {
    slug: 'oil-treatment-plants', name: 'Transformer oil treatment plant', plural: 'Transformer oil treatment and filtration plants',
    match: /oil treatment|oil filtration|oil purif|regenerat/i, knowledge: 'transformer-oil-filtering', component: 'tank-and-mechanical',
    intro: 'Oil treatment plants filter, degas and dry insulating oil, and some also regenerate aged oil with absorbent media. They are used at the factory, at commissioning and for maintenance on site.',
    rfq: ['Throughput (litres per hour)', 'Filtration, vacuum degassing, drying or regeneration', 'Target moisture, gas content and breakdown voltage', 'Mobile trailer or fixed plant', 'Power supply at the site'],
    faq: [
      ['What does a transformer oil filtration machine do?', 'It removes particles, water and dissolved gas from insulating oil, usually by heating it and passing it through filters and a vacuum chamber.'],
      ['What is oil regeneration?', 'A process that passes aged oil through an absorbent such as Fuller\'s earth to remove acids and oxidation products, so the oil can be reused.'],
      ['Can oil be treated with the transformer energised?', 'Some plants and service providers offer on-line treatment. Confirm the method and safety procedure with the supplier and the asset owner.']
    ]
  },
  {
    slug: 'condition-monitoring', name: 'Transformer monitoring system', plural: 'Transformer monitoring and diagnostic systems',
    match: /monitoring|diagnostic/i, knowledge: 'online-dga-monitoring', component: 'protection-monitoring',
    intro: 'Monitoring systems measure transformer condition while it is in service: dissolved gas in oil, moisture, bushing condition, temperatures, partial discharge and tap changer operation. Results feed a local display, SCADA or a cloud dashboard.',
    rfq: ['Which measurements are needed (DGA gases, moisture, bushings, temperature, partial discharge)', 'Single-gas or multi-gas DGA', 'Communication protocol (for example IEC 61850, Modbus or DNP3)', 'Number of transformers and site layout', 'Software, hosting and data ownership terms'],
    faq: [
      ['What is online DGA monitoring?', 'An instrument fitted to the transformer that measures gases dissolved in the oil at set intervals, giving early warning of faults between laboratory samples.'],
      ['Which transformers are worth monitoring?', 'Usually large or critical units where an outage or failure costs most, such as generator step-up and grid transformers.'],
      ['What should I ask a monitoring supplier?', 'Which parameters it measures, its accuracy, the communication protocol, how alarms are set and who owns the data.']
    ]
  },
  {
    slug: 'test-equipment', name: 'Transformer test equipment', plural: 'Transformer test equipment',
    match: /test equipment|testing equipment|test set/i, knowledge: 'transformer-testing-sequence', component: null,
    intro: 'Test equipment covers instruments for factory and site testing: winding resistance, turns ratio, power factor and tan delta, frequency response (FRA), insulation resistance, oil breakdown voltage and high-voltage test systems.',
    rfq: ['Which tests are needed', 'Voltage and current range of the instrument', 'Portable site set or fixed test bay', 'Software and report format', 'Calibration certificate and local service support'],
    faq: [
      ['Which instruments are used to test a transformer on site?', 'Common site tests use a winding resistance meter, turns ratio tester, insulation resistance tester, power factor or tan delta set, and a frequency response analyser.'],
      ['What is the difference between routine and type test equipment?', 'Routine tests run on every unit with standard instruments; type tests such as lightning impulse need high-voltage systems usually found in factory test bays or laboratories.'],
      ['Should I buy or rent test equipment?', 'Frequent users often buy; occasional users rent or hire a testing service. Ask suppliers about rental and calibration.']
    ]
  },
  {
    slug: 'laminated-wood', name: 'Laminated insulation wood', plural: 'Laminated insulation wood',
    match: /laminated wood|insulation wood|densified wood/i, knowledge: 'transformer-insulation-material-selection', component: 'insulation-materials',
    intro: 'Laminated densified wood is used for clamping structures, cleats, lead supports and spacers inside oil-filled transformers. It is made from thin wood veneers bonded under heat and pressure and dried for use in oil.',
    rfq: ['Density grade and board thickness', 'Board size or machined parts to drawing', 'Moisture content on delivery', 'Mechanical strength values required', 'Quantity and packing for export'],
    faq: [
      ['Why is laminated wood used in transformers?', 'It is strong, machinable and compatible with transformer oil, so it suits clamping rings, cleats and lead supports.'],
      ['Can I order machined wood parts?', 'Many suppliers machine parts to drawing as well as selling boards. Send the drawing with your request.'],
      ['How is laminated wood different from pressboard?', 'Pressboard is made from cellulose fibre and used mainly as insulation; laminated wood is a bonded veneer used mainly for mechanical support.']
    ]
  },
  {
    slug: 'densified-pressboard', name: 'Densified pressboard', plural: 'Densified pressboard',
    match: /densified pressboard|\bDDP\b|\bDPE\b/i, knowledge: 'pressboard-vs-transformerboard', component: 'insulation-materials',
    intro: 'Densified (laminated) pressboard is compressed cellulose board used for clamping rings, end insulation and structural parts that must carry high mechanical loads in oil.',
    rfq: ['Density and thickness', 'Sheet size or machined parts to drawing', 'Applicable material standard', 'Moisture content and packing', 'Quantity and delivery schedule'],
    faq: [
      ['What is densified pressboard used for?', 'Parts that must hold winding clamping force, such as clamping rings and end blocks, where normal pressboard would compress too much.'],
      ['Can densified pressboard be machined?', 'Yes. Suppliers commonly machine rings and blocks to drawing.'],
      ['What should I send with a pressboard enquiry?', 'Density, thickness, sheet size or drawing, quantity and the standard you need.']
    ]
  },
  {
    slug: 'winding-wire', name: 'Transformer winding wire', plural: 'Transformer winding wire',
    match: /winding wire|enamel|paper.insulated/i, knowledge: 'transformer-winding-manufacturing', component: 'conductors-and-core',
    intro: 'Winding wire for transformers includes enamelled round and rectangular copper or aluminium wire, paper-insulated conductors and continuously transposed cable (CTC). The choice depends on the rating, losses and winding design.',
    rfq: ['Conductor material (copper or aluminium)', 'Round, rectangular or transposed cable, with dimensions', 'Insulation type (enamel grade, paper, Nomex) and build', 'Thermal class', 'Quantity per size and spool or drum type'],
    faq: [
      ['What wire is used in transformer windings?', 'Copper or aluminium, either enamelled, paper covered or as continuously transposed cable for large power transformers.'],
      ['When is CTC used?', 'In large power transformer windings with high currents, to reduce eddy losses and make winding easier.'],
      ['What details does a wire supplier need?', 'Material, shape and dimensions, insulation type and thickness, thermal class and the quantity for each size.']
    ]
  }
];

function roleLabel(r) {
  const s = String(r || '').toLowerCase();
  if (!s) return 'Listed';
  if (s.indexOf('manufactur') !== -1) return 'Manufacturer';
  if (s.indexOf('distribut') !== -1 || s.indexOf('stock') !== -1) return 'Distributor';
  if (s.indexOf('service') !== -1) return 'Service';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fmtDate(d) {
  const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1];
  return (+m[3]) + ' ' + mon + ' ' + m[1];
}

/* Newest supplier check date on a page: the sitemap lastmod for it
 * (lib/sitemap-dates.js reads data/part-hubs.json). */
function latestChecked(list) {
  return list.reduce(function (d, s) { return s.checkedIso > d ? s.checkedIso : d; }, '');
}

function lowerPart(s) {
  return String(s).toLowerCase().replace(/\bbuchholz\b/g, 'Buchholz');
}

function suppliersFor(part) {
  const seen = new Set();
  const out = [];
  SUPPLIERS.forEach(function (s) {
    if (!s || !s.name) return;
    if (!(s.categories || []).some(function (c) { return part.match.test(c); })) return;
    if (/inactive|retired/i.test(String(s.listing_status || ''))) return;
    const key = String(s.canonical_company_name || s.name).toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (seen.has(key)) return;
    seen.add(key);
    const slug = accessoryPublicSlug(s);
    out.push({
      name: s.name,
      slug: slug,
      profile: fs.existsSync(path.join('accessories', slug, 'index.html')),
      country: s.country || '',
      city: s.city || '',
      role: roleLabel(s.role),
      status: /website/i.test(String(s.verification_status || '')) ? 'Listed from supplier website' : 'Listed',
      checked: fmtDate(s.verification_date),
      checkedIso: (String(s.verification_date || '').match(/^\d{4}-\d{2}-\d{2}/) || [''])[0],
      standards: [].concat(s.standards || []).map(function (x) { return typeof x === 'string' ? x : ''; }).join(';').split(/\s*;\s*/).filter(function (x) { return typeof x === 'string' && x.trim(); })
    });
  });
  out.sort(function (a, b) {
    return (b.profile - a.profile) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name);
  });
  return out;
}

function allStandardsFor(list) {
  const count = {};
  list.forEach(function (s) { s.standards.forEach(function (x) { const k = x.trim(); if (k) count[k] = (count[k] || 0) + 1; }); });
  return Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b); });
}

/* The eight most cited, for the pill row. The hero count uses the full list. */
function standardsFor(list) {
  return allStandardsFor(list).slice(0, 8);
}

/* Supplier names often contain commas ("Co., Ltd."), so the shortlist
 * is joined with " | "; rfq.html counts on the pipe when it is present. */
function rfqHref(part, opts) {
  const q = ['spec=' + encodeURIComponent(part.plural)];
  if (opts && opts.company) q.push('company=' + encodeURIComponent(opts.company));
  if (opts && opts.suppliers && opts.suppliers.length) q.push('suppliers=' + encodeURIComponent(opts.suppliers.map(function (n) { return String(n).replace(/\|/g, ' '); }).join(' | ')));
  return '/rfq.html?' + q.join('&amp;');
}

const CSS = '<style>' +
  '.ph-wrap{max-width:1040px;margin:0 auto;padding:40px 20px 90px}' +
  '.ph-wrap h1{font-size:2rem;color:var(--ink);margin:0 0 10px}' +
  '.ph-wrap h2{font-size:1.25rem;color:var(--ink);margin:32px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--border)}' +
  '.ph-lead{color:var(--text);font-size:1.02rem;line-height:1.6;max-width:820px}' +
  '.ph-note{color:var(--muted);font-size:.85rem;line-height:1.5}' +
  '.ph-cta{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:18px 0 6px}' +
  '.ph-tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}' +
  '.ph-tbl{width:100%;border-collapse:collapse;font-size:.9rem}' +
  '.ph-tbl th{text-align:left;color:var(--muted);font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;padding:9px 10px;border-bottom:2px solid var(--border)}' +
  '.ph-tbl td{padding:9px 10px;border-bottom:1px solid var(--border);vertical-align:top}' +
  '.ph-pill{display:inline-block;border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.76rem;margin:2px 4px 2px 0}' +
  '.ph-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}' +
  '.ph-card{display:block;border:1px solid var(--border);border-radius:10px;padding:14px 16px;text-decoration:none;color:var(--text)}' +
  '.ph-card b{color:var(--ink);display:block;margin-bottom:4px}' +
  '.ph-faq details{border:1px solid var(--border);border-radius:8px;padding:10px 14px;margin:8px 0}' +
  '.ph-faq summary{cursor:pointer;font-weight:700;color:var(--ink)}' +
  '.ph-faq details div{margin-top:8px;line-height:1.55}' +
  /* Polish: hero panel, stat strip, hover states, zebra rows, quote steps,
   * and supplier rows that stack as cards on phones. */
  '.ph-hero{border:1px solid var(--border);border-radius:14px;padding:26px 26px 20px;margin:6px 0 10px;background:linear-gradient(135deg,rgba(245,166,35,.10),rgba(245,166,35,0) 60%),var(--card)}' +
  '.ph-eyebrow{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin-bottom:8px}' +
  '.ph-stats{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 4px;padding:0;list-style:none}' +
  '.ph-stats li{flex:1 1 140px;border:1px solid var(--border);border-radius:10px;padding:10px 14px;background:var(--card)}' +
  '.ph-stats b{display:block;font-size:1.35rem;color:var(--ink);line-height:1.2}' +
  '.ph-stats span{font-size:.78rem;color:var(--muted)}' +
  '.ph-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:12px 0 0;padding:0;list-style:none;counter-reset:phs}' +
  '.ph-steps li{border:1px solid var(--border);border-radius:10px;padding:12px 14px 12px 46px;position:relative;line-height:1.5;font-size:.92rem;background:var(--card)}' +
  '.ph-steps li:before{counter-increment:phs;content:counter(phs);position:absolute;left:14px;top:12px;width:22px;height:22px;border-radius:50%;background:var(--amber);color:#0b1220;font-weight:800;font-size:.8rem;display:flex;align-items:center;justify-content:center}' +
  '.ph-card{transition:border-color .15s,transform .15s,box-shadow .15s;background:var(--card);position:relative;padding-right:34px}' +
  '.ph-card:after{content:"\\2192";position:absolute;right:14px;top:50%;transform:translateY(-50%);color:var(--accent);font-weight:700}' +
  '.ph-card:hover,.ph-card:focus-visible{border-color:var(--amber);transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.12)}' +
  '.ph-tbl tbody tr:nth-child(even){background:rgba(127,127,127,.05)}' +
  '.ph-tbl tbody tr:hover{background:rgba(245,166,35,.07)}' +
  '.ph-tbl td:last-child{white-space:nowrap;text-align:right}' +
  '.ph-faq details[open]{border-color:var(--amber)}' +
  '.ph-common:after{content:none}' +
  '.ph-filter{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 10px}.ph-filter[hidden],.ph-tbl tr[hidden]{display:none!important}' +
  '.ph-filter input,.ph-filter select{flex:1 1 200px;min-width:0;padding:10px 12px;font-size:16px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--ink)}' +
  '@media (max-width:640px){.ph-wrap{padding-top:24px}.ph-wrap h1{font-size:1.55rem}.ph-hero{padding:18px 16px 14px}' +
  '.ph-tbl thead{display:none}.ph-tbl,.ph-tbl tbody,.ph-tbl tr,.ph-tbl td{display:block;width:100%}' +
  '.ph-tbl tr{border:1px solid var(--border);border-radius:10px;padding:8px 12px;margin:0 0 10px;background:var(--card)}' +
  '.ph-tbl td{border:0;padding:3px 0}.ph-tbl td:last-child{text-align:left;padding-top:8px}}' +
  '</style>';

/* Facts already stated on the quote form and these pages. No delivery, warranty
 * or returns promise is made here: those are the supplier's terms. */
const BEFORE_ORDER_HTML =
  '<h2>Before you order</h2>\n<ul>' +
  '<li>TransformerPath is a directory. It does not sell, stock or ship these parts.</li>' +
  '<li>Ask the supplier to state price, lead time, delivery terms, warranty and returns in the quote, before you order.</li>' +
  '<li>Confirm drawings, ratings and test certificates against your transformer.</li>' +
  '<li>Questions about a request: <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a></li></ul>\n';

/* Small standard parts bought as replacements, shown first on /parts/. */
const COMMON = {
  'temperature-indicators': ['Oil and winding temperature gauges', 'Send: OTI or WTI, range, switches, capillary length'],
  'silica-gel-breathers': ['Silica gel breathers', 'Send: gel weight, connection size, standard or maintenance-free'],
  'buchholz-relays': ['Buchholz relays', 'Send: pipe size, contacts, oil type']
};

function commonHtml(built) {
  const cards = Object.keys(COMMON).map(function (slug) {
    const b = built.find(function (x) { return x.part.slug === slug; });
    if (!b) return '';
    return '<div class="ph-card ph-common" style="padding-right:16px"><b>' + esc(COMMON[slug][0]) + '</b><span class="ph-note">' + esc(COMMON[slug][1]) + '</span>' +
      '<div class="ph-cta" style="margin:10px 0 0"><a class="btn btn-amber btn-sm" href="' + rfqHref(b.part) + '" data-track="rfq_started" data-track-category="' + slug + '">Request a quote</a>' +
      '<a class="btn btn-outline btn-sm" href="/parts/' + slug + '/">' + b.list.length + ' suppliers</a></div></div>';
  }).join('\n');
  return '<h2>Common replacement parts</h2>\n<div class="ph-grid">' + cards + '</div>\n';
}

/* Name and country filter for a long supplier table. Rows stay in the HTML. */
function filterHtml(countries) {
  return '<div class="ph-filter" hidden><input type="search" id="ph-q" placeholder="Search company or city" aria-label="Search suppliers">' +
    '<select id="ph-country" aria-label="Filter by country"><option value="">All countries</option>' +
    countries.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
    '<p class="ph-note" id="ph-count" role="status" aria-live="polite"></p>\n';
}

const FILTER_JS = '<script>(function(){var f=document.querySelector(".ph-filter");if(!f)return;f.hidden=false;' +
  'var q=document.getElementById("ph-q"),c=document.getElementById("ph-country"),n=document.getElementById("ph-count"),' +
  'rows=[].slice.call(document.querySelectorAll(".ph-tbl tbody tr"));' +
  'function run(){var t=q.value.trim().toLowerCase(),k=c.value,s=0;rows.forEach(function(r){' +
  'var ok=(!k||r.getAttribute("data-country")===k)&&(!t||(r.cells[0].textContent+" "+r.cells[1].textContent).toLowerCase().indexOf(t)>-1);' +
  'r.hidden=!ok;if(ok)s++;});n.textContent=t||k?(s?s+" of "+rows.length+" suppliers shown":"No supplier matches. Clear the search or send a part request below."):"";}' +
  'q.addEventListener("input",run);c.addEventListener("change",run);})();</script>\n';

function page(opts) {
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n' +
    '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + esc(opts.title) + '</title>\n' +
    '<meta name="description" content="' + esc(opts.description) + '">\n' +
    '<link rel="canonical" href="' + opts.canonical + '">\n' +
    '<meta name="robots" content="index,follow">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(opts.title) + '">\n' +
    '<meta property="og:description" content="' + esc(opts.description) + '">\n' +
    '<meta property="og:url" content="' + opts.canonical + '">\n' +
    '<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<link rel="stylesheet" href="/style.css?v=16">\n<link rel="stylesheet" href="/tp-nav.css?v=16">\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    opts.jsonLd.map(function (o) { return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>\n'; }).join('') +
    CSS + '\n</head>\n<body>\n' + HEAD + '\n<main class="ph-wrap" id="main">\n' + opts.body + '\n</main>\n' + FOOT +
    '\n<script src="/analytics.js?v=2" defer></script>\n</body>\n</html>\n';
}

function partPage(part, list) {
  const url = ORIGIN + '/parts/' + part.slug + '/';
  const countries = Array.from(new Set(list.map(function (s) { return s.country; }).filter(Boolean))).sort();
  const standards = standardsFor(list);
  const standardCount = allStandardsFor(list).length;
  const title = part.plural + ' suppliers and manufacturers | TransformerPath';
  const description = (part.plural + ': ' + list.length + ' listed supplier' + (list.length === 1 ? '' : 's') + ' in ' +
    countries.length + ' countr' + (countries.length === 1 ? 'y' : 'ies') + ', what to put in your RFQ, and a free quote request.').slice(0, 158);
  const top = list.slice(0, 10).map(function (s) { return s.name; });

  const rows = list.map(function (s) {
    const name = s.profile ? '<a href="/accessories/' + esc(s.slug) + '/">' + esc(s.name) + '</a>' : esc(s.name);
    const where = [s.city, s.country].filter(Boolean).map(esc).join(', ');
    const status = esc(s.status || 'Listed') + (s.checked ? '<br><span class="ph-note">Reviewed ' + esc(s.checked) + '</span>' : '');
    return '<tr data-country="' + esc(s.country) + '"><td><b>' + name + '</b></td><td>' + where + '</td><td>' + esc(s.role) + '</td><td>' + status + '</td>' +
      '<td><a class="btn btn-outline btn-sm" href="' + rfqHref(part, { company: s.name }) + '" data-track="rfq_started" data-track-supplier="' + esc(s.name) + '">Request quote</a></td></tr>';
  }).join('\n');

  const faqHtml = part.faq.map(function (f) {
    return '<details class="faq"><summary>' + esc(f[0]) + '</summary><div>' + esc(f[1]) + '</div></details>';
  }).join('\n');

  const compHref = part.component ? componentSlugHref('/', part.component) : '/components.html';
  const knowledgeHref = '/knowledge/' + part.knowledge + '.html';

  const body =
    '<nav class="ph-note" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/parts/">Transformer parts</a> › ' + esc(part.plural) + '</nav>\n' +
    '<section class="ph-hero"><span class="ph-eyebrow">Transformer parts</span>\n' +
    '<h1>' + esc(part.plural) + ' suppliers</h1>\n' +
    '<p class="ph-lead">' + esc(part.intro) + '</p>\n' +
    '<ul class="ph-stats"><li><b>' + list.length + '</b><span>listed supplier' + (list.length === 1 ? '' : 's') + '</span></li>' +
    '<li><b>' + countries.length + '</b><span>countr' + (countries.length === 1 ? 'y' : 'ies') + '</span></li>' +
    (standardCount ? '<li><b>' + standardCount + '</b><span>standard' + (standardCount === 1 ? '' : 's') + ' cited</span></li>' : '') +
    '<li><b>Free</b><span>quote request</span></li></ul>\n' +
    '<p class="ph-note">A listing is not a product approval, and no price or stock is checked here.</p>\n' +
    '<div class="ph-cta"><a class="btn btn-amber" href="' + rfqHref(part, { suppliers: top }) + '" data-track="rfq_part_hub" data-track-category="' + esc(part.slug) + '">Request quotes for ' + esc(lowerPart(part.plural)) + '</a>' +
    '<a class="btn btn-outline btn-sm" href="' + knowledgeHref + '">How it works</a>' +
    '<a class="btn btn-outline btn-sm" href="/list-company.html" data-track="supplier_join">Supply this part? List free</a></div></section>\n' +
    '<h2>How a quote request works</h2>\n<ol class="ph-steps">' +
    '<li>Tell us the part, rating, quantity and delivery place. The form starts with ' + esc(lowerPart(part.plural)) + ' filled in.</li>' +
    '<li>TransformerPath reviews the request. Your contact details are never published.</li>' +
    '<li>With your consent, it may be passed to up to 5 matched suppliers. A reply is not guaranteed.</li></ol>\n' +
    '<h2>What to put in your RFQ</h2>\n<ul>' + part.rfq.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>\n' +
    (standards.length ? '<p class="ph-note">Standards cited by the listed suppliers: ' + standards.map(function (x) { return '<span class="ph-pill">' + esc(x) + '</span>'; }).join(' ') + '</p>\n' : '') +
    '<h2>Listed ' + esc(lowerPart(part.plural)) + ' suppliers (' + list.length + ')</h2>\n' +
    (list.length > 6 ? filterHtml(countries) : '') +
    '<div class="ph-tbl-wrap"><table class="ph-tbl"><thead><tr><th>Company</th><th>Location</th><th>Role</th><th>Listing status</th><th></th></tr></thead><tbody>\n' + rows + '\n</tbody></table></div>\n' +
    '<p class="ph-note">Data from the TransformerPath accessories directory. Confirm specifications, test certificates, lead time and price with the supplier before ordering.</p>\n' +
    '<p class="ph-note">Exact model obsolete or not listed? <a href="/rfq.html?path=part&amp;spec=' + encodeURIComponent(part.plural) + '" data-track="rfq_part_unlisted" data-track-category="' + esc(part.slug) + '">Send a part request</a> with the transformer and part nameplates. <a href="/parts/#hard-to-find">What to include</a>.</p>\n' +
    BEFORE_ORDER_HTML +
    '<h2>Frequently asked questions</h2>\n<div class="ph-faq">' + faqHtml + '</div>\n' +
    '<h2>Related</h2>\n<p><a href="' + knowledgeHref + '">Knowledge: how it works</a> · <a href="' + compHref + '">Component category</a> · <a href="/find-a-part.html">Find a part by specification</a> · <a href="/parts/">All transformer parts</a> · <a href="/accessories.html">Accessories directory</a></p>' +
    (list.length > 6 ? FILTER_JS : '');

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': url + '#page', url: url, name: part.plural + ' suppliers',
      description: description, isPartOf: { '@id': ORIGIN + '/#website' },
      about: { '@type': 'Thing', name: part.name },
      mainEntity: { '@type': 'ItemList', name: part.plural + ' suppliers', numberOfItems: list.length,
        itemListElement: list.map(function (s, i) {
          const item = { '@type': 'Organization', name: s.name };
          if (s.profile) item.url = ORIGIN + '/accessories/' + s.slug + '/';
          if (s.country) item.address = { '@type': 'PostalAddress', addressCountry: s.country };
          return { '@type': 'ListItem', position: i + 1, item: item };
        }) } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', '@id': url + '#faq',
      mainEntity: part.faq.map(function (f) { return { '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } }; }) }
  ];
  return page({ title: title, description: description, canonical: url, jsonLd: jsonLd, body: body });
}

/* Obsolete and hard-to-find parts. A part whose maker no longer supports it
 * is a common reason a buyer cannot use the supplier lists above. The routes
 * and the checklist below are general practice; no supplier is named. */
const HARD_TO_FIND_SEND = [
  'Photographs of the transformer nameplate and of the part nameplate or marking, with the catalogue or drawing number',
  'Photographs of the part in place, with a ruler or tape in the picture',
  'Key dimensions: flange size, bolt circle and bolt count, length, and the connection to the tank or pipe',
  'Ratings that apply to the part, such as voltage class, insulation level, current, pressure or contact rating',
  'The transformer maker, serial number and year, and any drawing or spare-parts list you hold',
  'Quantity, the delivery place, and the date the part is needed'
];
const HARD_TO_FIND_ROUTES = [
  ['Original maker or its successor', 'Many makers have been bought or merged. The successor company often keeps the drawings and can supply or name a replacement.'],
  ['Interchangeable part from another maker', 'Suppliers can often match a part to the original dimensions and ratings, for example a bushing to the same flange, length and insulation level.'],
  ['Made to drawing', 'Where no catalogue part fits, a workshop can make the part from the old drawing or from measurements of the original.'],
  ['Upgrade instead of a like-for-like part', 'Some replacements are an improvement, such as a composite or resin-impregnated bushing in place of porcelain, or an electronic indicator in place of an old gauge. Check fit, ratings and protection wiring first.']
];
const HARD_TO_FIND_FAQ = [
  ['What can I do if the maker no longer supplies a transformer part?', 'Ask the original maker or the company that took it over, look for an interchangeable part from another supplier, have the part made to the old drawing or to measurements, or fit an upgraded replacement. Each route needs the nameplates, photographs and key dimensions of the old part.'],
  ['What information does a supplier need to replace an obsolete part?', 'Photographs of the transformer and part nameplates, the catalogue or drawing number, photographs of the part in place with a scale, the key dimensions and ratings, the transformer maker, serial number and year, the quantity and the date it is needed.'],
  ['Can a porcelain bushing be replaced with a composite one?', 'Often yes, if the replacement matches the voltage class, insulation level, current rating, flange and length, or the change is engineered with the transformer owner. Bushing tests and the protection wiring should be checked after the change.']
];
const HARD_TO_FIND_HTML =
  '<h2 id="hard-to-find">Obsolete and hard-to-find parts</h2>\n' +
  '<p class="ph-lead">Older transformers often outlive the company that made them, or the catalogue the part came from. A part can still be found or replaced if the request carries enough detail.</p>\n' +
  '<h3>Send these details with the request</h3>\n<ul>' + HARD_TO_FIND_SEND.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>\n' +
  '<h3>Four ways to replace a part</h3>\n<div class="ph-grid">' + HARD_TO_FIND_ROUTES.map(function (r) {
    return '<div class="ph-card" style="padding-right:16px"><b>' + esc(r[0]) + '</b><span class="ph-note">' + esc(r[1]) + '</span></div>';
  }).join('') + '</div>\n' +
  '<div class="ph-cta"><a class="btn btn-amber" href="/rfq.html?path=part" data-track="rfq_part_unlisted" data-track-category="parts-index">Send a part request</a>' +
  '<a class="btn btn-outline btn-sm" href="/guides/buying-and-selling-used-transformers/">Used and surplus transformers guide</a></div>\n' +
  '<p class="ph-note">TransformerPath reviews each request, publishes no stock, adds no price and takes no commission. A reply is not guaranteed.</p>\n' +
  '<h2>Questions about hard-to-find parts</h2>\n<div class="ph-faq">' + HARD_TO_FIND_FAQ.map(function (f) {
    return '<details class="faq"><summary>' + esc(f[0]) + '</summary><div>' + esc(f[1]) + '</div></details>';
  }).join('\n') + '</div>';

function indexPage(built) {
  const url = ORIGIN + '/parts/';
  const total = built.reduce(function (n, b) { return n + b.list.length; }, 0);
  const description = 'Find suppliers of transformer parts: Buchholz relays, breathers, pressure relief devices, gauges, fans, pumps, monitoring and more, with a free quote request.';
  const cards = built.map(function (b) {
    return '<a class="ph-card" href="/parts/' + b.part.slug + '/"><b>' + esc(b.part.plural) + '</b><span class="ph-note">' + b.list.length + ' listed supplier' + (b.list.length === 1 ? '' : 's') + '</span></a>';
  }).join('\n');
  const body =
    '<nav class="ph-note" aria-label="Breadcrumb"><a href="/">Home</a> › Transformer parts</nav>\n' +
    '<section class="ph-hero"><span class="ph-eyebrow">Parts and quotes</span>\n' +
    '<h1>Transformer parts and accessories suppliers</h1>\n' +
    '<p class="ph-lead">Pick a part to see who supplies it, what to put in your request, and a free quote request that goes to TransformerPath for review.</p>\n' +
    '<ul class="ph-stats"><li><b>' + built.length + '</b><span>part types</span></li><li><b>' + total + '</b><span>supplier listings</span></li><li><b>Free</b><span>quote request</span></li></ul>\n' +
    '<div class="ph-cta"><a class="btn btn-amber" href="/rfq.html" data-track="rfq_parts_index">Request a quote</a><a class="btn btn-outline btn-sm" href="/find-a-part.html">Find a part by specification</a></div></section>\n' +
    commonHtml(built) +
    '<h2>All part types</h2>\n<div class="ph-grid">' + cards + '</div>\n' +
    '<h2>Larger components and materials</h2>\n<p>' +
    ['bushings', 'oltc', 'radiators', 'protection-monitoring'].map(function (s) {
      const label = { bushings: 'Bushings', oltc: 'Tap changers', radiators: 'Radiators', 'protection-monitoring': 'Protection and monitoring' }[s];
      return '<a href="/components/' + s + '/">' + label + '</a>';
    }).join(' · ') +
    ' · <a href="/materials/transformerboard/">Transformerboard</a> · <a href="/materials/crgo/">CRGO core steel</a> · <a href="/materials/ctc/">CTC conductors</a> · <a href="/materials/fluids/">Insulating fluids</a> · <a href="/components/high-voltage-insulators.html">High-voltage insulators</a></p>\n' +
    '<p class="ph-note">Looking for a specific model? <a href="/find-a-part.html">Find a part by specification</a> or browse the <a href="/accessories.html">accessories directory</a>.</p>\n' +
    HARD_TO_FIND_HTML + '\n' + BEFORE_ORDER_HTML;
  const jsonLd = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': url + '#page', url: url,
    name: 'Transformer parts and accessories suppliers', description: description, isPartOf: { '@id': ORIGIN + '/#website' },
    mainEntity: { '@type': 'ItemList', numberOfItems: built.length, itemListElement: built.map(function (b, i) {
      return { '@type': 'ListItem', position: i + 1, name: b.part.plural, url: ORIGIN + '/parts/' + b.part.slug + '/' };
    }) } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', '@id': url + '#faq',
    mainEntity: HARD_TO_FIND_FAQ.map(function (f) { return { '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } }; }) }];
  return page({ title: 'Transformer parts and accessories suppliers | TransformerPath', description: description, canonical: url, jsonLd: jsonLd, body: body });
}

function main() {
  const built = [];
  PARTS.forEach(function (part) {
    if (!fs.existsSync(path.join('knowledge', part.knowledge + '.html'))) throw new Error('missing knowledge page ' + part.knowledge);
    const list = suppliersFor(part);
    if (list.length < 3) { console.log('parts: skipped ' + part.slug + ' (' + list.length + ' suppliers)'); return; }
    fs.mkdirSync(path.join('parts', part.slug), { recursive: true });
    fs.writeFileSync(path.join('parts', part.slug, 'index.html'), partPage(part, list));
    built.push({ part: part, list: list });
  });
  fs.mkdirSync('parts', { recursive: true });
  fs.writeFileSync(path.join('parts', 'index.html'), indexPage(built));
  fs.writeFileSync(path.join('data', 'part-hubs.json'), JSON.stringify({
    note: 'Generated by build-part-hubs.js. Part type pages under /parts/.',
    updated: built.reduce(function (d, b) { const u = latestChecked(b.list); return u > d ? u : d; }, ''),
    parts: built.map(function (b) { return { slug: b.part.slug, name: b.part.plural, knowledge: b.part.knowledge, suppliers: b.list.length, updated: latestChecked(b.list) }; })
  }, null, 2) + '\n');
  console.log('part hubs: ' + built.length + ' pages, ' + built.reduce(function (n, b) { return n + b.list.length; }, 0) + ' supplier rows');
}

if (require.main === module) main();

module.exports = { PARTS: PARTS };
