'use strict';
/* Answer-first AEO hub block for the free 3D explorers (power3d.html,
 * explorer.html). Plain-HTML fallback: part names, guide links and offer
 * facts stay readable when WebGL is unavailable and extractable by answer
 * engines. Prices come from lib/paid-listings.js config, never hard-coded
 * here. Refund wording is conditional per Terms — not a blanket guarantee.
 * Injected by scripts/inject-3d-hub.js; keep visible copy and JSON-LD in
 * sync by regenerating, not hand-editing the pages. */
const { PAYMENT_LINKS } = require('./paid-listings');
const AI3D = require('./ai-3d-engineering');
const SITE_STATS = require('../data/site-stats.json');
const RENTAL = require('../data/rental-emergency-providers.json');

const UPDATED = '2026-12-17';
const UPDATED_LABEL = '17 Dec 2026';

const GUIDES = [
  ['/guides/reading-a-transformer-nameplate/', 'Read the nameplate'],
  ['/guides/transformer-inquiry/', 'Write the inquiry'],
  ['/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise'],
  ['/guides/vector-group-and-paralleling/', 'Vector group and paralleling'],
  ['/guides/factory-acceptance-tests/', 'Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)'],
  ['/guides/site-tests-before-energization/', 'Site tests before energization'],
  ['/guides/dissolved-gas-analysis/', 'Dissolved-gas results'],
  ['/guides/insulating-liquid-acceptance/', 'Insulating liquid'],
  ['/guides/frequency-response-analysis/', 'Frequency-response traces'],
  ['/guides/loading-above-nameplate/', 'Loading above nameplate (IEC 60076-7 & IEEE C57.91)']
];

/* 3D component mapping: sub-assembly -> practical guides, component &
 * directory hubs, and the key check / workflow it connects to. Every hub
 * URL below is a real page in this repo (regression-tested); counts come
 * from data/site-stats.json and prices from lib/paid-listings.js via the
 * {makers} {countries} {learning} {pro} {csv} tokens, never hard-coded.
 * Unstated rating/test inputs stay "To confirm" — never guessed. */
const G = {
  nameplate: ['/guides/reading-a-transformer-nameplate/', 'Read the nameplate'],
  inquiry: ['/guides/transformer-inquiry/', 'Write the inquiry'],
  cooling: ['/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise'],
  vector: ['/guides/vector-group-and-paralleling/', 'Vector group and paralleling'],
  fat: ['/guides/factory-acceptance-tests/', 'Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)'],
  site: ['/guides/site-tests-before-energization/', 'Site tests before energization'],
  dga: ['/guides/dissolved-gas-analysis/', 'Dissolved-gas results'],
  liquid: ['/guides/insulating-liquid-acceptance/', 'Insulating liquid'],
  fra: ['/guides/frequency-response-analysis/', 'Frequency-response traces'],
  loading: ['/guides/loading-above-nameplate/', 'Loading above nameplate (IEC 60076-7 & IEEE C57.91)']
};

const COMPONENT_MAP = [
  {
    name: 'Core & windings (active part)',
    guides: [G.nameplate, G.inquiry, G.vector, G.fat, G.fra, G.loading],
    hubs: [
      ['/manufacturers.html', 'Manufacturers ({makers} makers across {countries} countries)'],
      ['/components.html', 'Components & materials'],
      ['/calculator.html', 'IEC 60076 design calculator']
    ],
    check: 'Connects active-part geometry to ratings, impedance/phase checks, FRA baselines and hot-spot/loading limits; pairs with Learning (${learning}) or Engineering Pro (${pro}). Rating, impedance and test scope not stated for a specific unit stay To confirm.'
  },
  {
    name: 'Tap-changer (OLTC / off-circuit)',
    guides: [G.inquiry, G.nameplate, G.vector, G.fat],
    hubs: [
      ['/components/oltc/', 'OLTC (on-load tap-changer) suppliers'],
      ['/manufacturers/capability/oltc-tap-changers/', 'OLTC tap-changer capability hub'],
      ['/rfq.html', 'Free RFQ Board']
    ],
    check: 'Links tap regulation and voltage-ratio matching to supplier discovery and specification checks. Tap range, step count and control scheme stay To confirm until stated in the inquiry.'
  },
  {
    name: 'Bushings & leads',
    guides: [G.inquiry, G.nameplate, G.site, G.loading],
    hubs: [
      ['/components/bushings/', 'Transformer bushings (HV & LV)'],
      ['/manufacturers/capability/bushings/', 'Bushing capability hub'],
      ['/rfq.html', 'Free RFQ Board']
    ],
    check: 'Connects high/low-voltage lead exits to insulation and rating specs, pre-energization checks, and thermal/current limits. BIL, creepage and current rating stay To confirm until stated.'
  },
  {
    name: 'Cooling system (radiators, fans/pumps, cooling mode)',
    guides: [G.cooling, G.nameplate, G.inquiry, G.loading],
    hubs: [
      ['/components/radiators/', 'Radiators & cooling systems'],
      ['/components/transformer-cooling.html', 'Transformer cooling & radiators directory'],
      ['/calculator.html', 'IEC 60076 design calculator']
    ],
    check: 'Maps cooling codes and heat dissipation to IEC vs IEEE/ANSI temperature-rise conventions and overload headroom. Ambient, altitude and rise basis (IEC or IEEE/ANSI) stay To confirm until stated.'
  },
  {
    name: 'Insulating liquid & solid insulation (oil, esters, transformerboard)',
    guides: [G.liquid, G.dga, G.site, G.loading],
    hubs: [
      ['/manufacturers/capability/transformerboard-suppliers/', 'Transformerboard suppliers'],
      ['/components/insulation-materials.html', 'Insulation materials directory'],
      ['/components/oil-fluids-preservation.html', 'Oil, fluids & preservation directory']
    ],
    check: 'Connects mineral oil, esters and solid insulation to voltage-class limits, DGA diagnostics and thermal aging. Liquid type (mineral vs ester) and new vs in-service limits stay To confirm until stated.'
  },
  {
    name: 'Protection & monitoring accessories (e.g. Buchholz relay)',
    guides: [G.site, G.dga, G.fat],
    hubs: [
      ['/components/protection-monitoring/', 'Protection & online monitoring devices']
    ],
    check: 'Links gas/pressure protection and fault/diagnostic awareness to commissioning and condition monitoring. Trip/alarm settings and monitoring scope stay To confirm until stated.'
  },
  {
    name: 'Tank & enclosure (oil-immersed vs cast-resin)',
    guides: [G.inquiry, G.site, G.cooling],
    hubs: [
      ['/manufacturers/capability/power-transformers/', 'Power transformer manufacturers'],
      ['/manufacturers/capability/distribution-transformers/', 'Distribution transformer manufacturers'],
      ['/manufacturers/capability/dry-type-transformers/', 'Dry-type transformer manufacturers'],
      ['/data.html', 'Tenders CSV (${csv}) / Data CSVs']
    ],
    check: 'Contrasts oil-immersed vs cast-resin construction across applications, site readiness and procurement exports. Refund requests within 14 days are handled under the Terms (conditions apply) — not a blanket guarantee. Enclosure/IP and fire-class requirements stay To confirm until stated.'
  }
];

/* 3D ecosystem: four linked layers + subsystem/lifecycle matrix routing
 * each 3D view to supplier hubs, services/labs/field hubs and guides/tools.
 * Counts from site-stats / rental register, prices via tokens. Listing is
 * not endorsement; unstated values stay To confirm. */
const ECOSYSTEM_LAYERS = [
  { title: '3D inspection & subsystem layer',
    text: 'Explore oil-immersed and cast-resin transformers, switch between assembled and exploded views, toggle systems and inspect core, windings, tap-changer, bushings, cooling/radiators, insulating liquid & solid insulation, and tank/enclosure.',
    links: [['/power3d.html','Power Transformer 3D Explorer'],['/explorer.html','Transformer Construction 3D Explorer'],['/tools/parametric-3d/','Parametric 3D builder']] },
  { title: 'Standards, guides & calculation layer',
    text: 'Each 3D view and component links to the practical guides, the 26-chapter design course and the live IEC 60076 design calculator, so geometry is checked against IEC 60076-1 & IEEE C57.12.90 test practice and IEC 60076-7 / IEEE C57.91 loading practice.',
    links: [['/calculator.html','IEC 60076 design calculator'],['/learn.html','Learning (${learning} \u00b7 12 months) \u2014 26-chapter course + 11 interactive 3D models'],['/guides/factory-acceptance-tests/','Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)']] },
  { title: 'Suppliers, components & services layer',
    text: 'Selecting a component or lifecycle stage routes into the manufacturers directory ({makers} transformer makers across {countries} countries), components & materials, machinery, testing labs, service & repair, logistics, and rental & emergency providers ({rental} companies). A listing is a sourced record, not an endorsement or qualification.',
    links: [['/manufacturers.html','Manufacturers ({makers} makers across {countries} countries)'],['/components.html','Components & materials'],['/machinery.html','Machinery'],['/laboratories.html','Testing labs'],['/services.html','Service & repair'],['/logistics.html','Logistics'],['/rental-emergency.html','Rental & emergency providers ({rental} companies)']] },
  { title: 'RFQ, market intelligence & tier layer',
    text: 'Carry selected subsystems and calculator inputs \u2014 with unstated specs marked To confirm, never guessed \u2014 into an RFQ readiness brief and the free RFQ Board, or explore markets and tracked records.',
    links: [['/tools/rfq-readiness/','RFQ Readiness Checker'],['/rfq.html','Free RFQ Board'],['/markets.html','Country market hubs'],['/tenders.html','Open transformer tenders'],['/data.html','Tenders CSV (${csv}) / Data CSVs'],['/learn.html','Learning (${learning} \u00b7 12 months)'],['/pricing.html','Engineering Pro (${pro})']] }
];

const ECOSYSTEM_MATRIX = [
  { name: 'Core & windings (active part)',
    suppliers: [['/manufacturers.html','Manufacturers ({makers} makers across {countries} countries)'],['/components/insulation-materials.html','Components & materials (transformerboard & insulation)']],
    services: [['/laboratories.html','Testing labs (FAT & diagnostic testing)'],['/services.html','Service & repair']],
    guides: [G.nameplate, G.vector, G.fat, G.fra, ['/calculator.html','IEC 60076 design calculator']] },
  { name: 'Tap-changer (OLTC / off-circuit)',
    suppliers: [['/components/oltc/','Components (OLTC suppliers)'],['/manufacturers.html','Manufacturers']],
    services: [['/services.html','Service & repair'],['/laboratories.html','Testing labs']],
    guides: [G.inquiry, G.vector, G.fat, ['/rfq.html','Free RFQ Board']] },
  { name: 'Bushings & high/low-voltage leads',
    suppliers: [['/components/bushings/','Components (bushings)'],['/manufacturers.html','Manufacturers']],
    services: [['/services.html','Service & repair'],['/laboratories.html','Testing labs']],
    guides: [G.inquiry, G.nameplate, G.site, ['/rfq.html','Free RFQ Board']] },
  { name: 'Cooling system (radiators, fans/pumps)',
    suppliers: [['/components/radiators/','Components (radiators & cooling)'],['/manufacturers.html','Manufacturers']],
    services: [['/services.html','Service & repair']],
    guides: [G.cooling, G.loading, ['/calculator.html','IEC 60076 design calculator']] },
  { name: 'Insulating liquid & tank / enclosure',
    suppliers: [['/components/oil-fluids-preservation.html','Components & materials (insulation & oil)'],['/manufacturers/capability/transformerboard-suppliers/','Transformerboard suppliers'],['/manufacturers/capability/dry-type-transformers/','Manufacturers (oil-immersed & cast-resin / dry-type)']],
    services: [['/laboratories.html','Testing labs (oil & DGA/condition testing)'],['/logistics.html','Logistics'],['/rental-emergency.html','Rental & emergency providers ({rental} companies)']],
    guides: [G.liquid, G.dga, G.site, ['/data.html','Tenders CSV (${csv}) / Data CSVs']] }
];

function ecosystemHtml(fill, linkList) {
  const layers = ECOSYSTEM_LAYERS.map(function (l, i) {
    return '<li><strong>' + (i + 1) + '. ' + esc(l.title) + ':</strong> ' + esc(fill(l.text)) + linkList(l.links) + '</li>';
  }).join('');
  const rows = ECOSYSTEM_MATRIX.map(function (r) {
    return '<tr><th scope="row">' + esc(r.name) + '</th><td>' + linkList(r.suppliers) +
      '</td><td>' + linkList(r.services) + '</td><td>' + linkList(r.guides) + '</td></tr>';
  }).join('');
  return '<h3>The 3D ecosystem: four linked layers, no dead ends</h3>' +
    '<p><strong>Every layer of the 3D ecosystem connects to a clear downstream engineering or sourcing destination</strong> \u2014 inspect a subsystem, check it against guides and calculations, route to suppliers, labs and services, then carry stated values (unstated ones marked <strong>To confirm</strong>) into an RFQ brief. TransformerPath provides informational and educational engineering resources \u2014 not a product certification, vendor endorsement, or formal engineering sign-off.</p>' +
    '<ol>' + layers + '</ol>' +
    '<h3>Internal linking matrix: 3D subsystems to suppliers, services and guides</h3>' +
    '<p>What to check next depends on the subsystem: verify ratings and test scope in the guides, shortlist suppliers and labs from the hubs, and keep unstated values <strong>To confirm</strong> in any supplier query, RFQ brief or lab check.</p>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">3D subsystem / lifecycle stage</th><th scope="col">Supplier &amp; component hubs</th><th scope="col">Services, labs &amp; field hubs</th><th scope="col">Practical guides &amp; tools</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

/* Ecosystem Action Card: intent -> routed destination. One card, six
 * actions; each states what to check and keeps unstated values To confirm. */
const ECOSYSTEM_ACTIONS = [
  { intent: 'Verify the design', action: 'Check ratings, cooling/rise basis and test scope against the guides and calculator before quoting.',
    links: [['/calculator.html','IEC 60076 design calculator'],['/guides/factory-acceptance-tests/','Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)'],['/guides/cooling-and-temperature-rise/','Cooling and temperature rise']] },
  { intent: 'Source suppliers & components', action: 'Shortlist makers and component suppliers by subsystem; a listing is a sourced record, not an endorsement \u2014 verify plant-level MVA/kV directly.',
    links: [['/manufacturers.html','Manufacturers ({makers} makers across {countries} countries)'],['/components.html','Components & materials'],['/machinery.html','Machinery']] },
  { intent: 'Test, service & field support', action: 'Route FAT/diagnostic, oil/DGA, repair, transport and emergency-replacement needs to labs and field hubs; availability and accreditation scope stay To confirm with the provider.',
    links: [['/laboratories.html','Testing labs'],['/services.html','Service & repair'],['/logistics.html','Logistics'],['/rental-emergency.html','Rental & emergency providers ({rental} companies)']] },
  { intent: 'Specify & request quotes', action: 'Carry stated subsystem/calculator values into a readiness brief; unstated ratings, impedance, vector group and tests stay To confirm \u2014 never guessed.',
    links: [['/tools/rfq-readiness/','RFQ Readiness Checker'],['/rfq.html','Free RFQ Board'],['/guides/transformer-inquiry/','Write the inquiry']] },
  { intent: 'Track markets & tenders', action: 'Check country demand and open notices with confirmed/inferred/unknown scope grading before planning capacity.',
    links: [['/markets.html','Country market hubs'],['/tenders.html','Open transformer tenders'],['/data.html','Tenders CSV (${csv}) / Data CSVs']] },
  { intent: 'Learn & go deeper', action: 'Pair the 11 interactive 3D models with the 26-chapter course and pro workflows; educational reference, not certification.',
    links: [['/learn.html','Learning (${learning} \u00b7 12 months)'],['/pricing.html','Engineering Pro (${pro})'],['/ai-lab/','TP AI Lab']] }
];

function ecosystemActionCardHtml(fill, linkList) {
  const cards = ECOSYSTEM_ACTIONS.map(function (a) {
    return '<li><strong>' + esc(a.intent) + ':</strong> ' + esc(fill(a.action)) + linkList(a.links) + '</li>';
  }).join('');
  return '<h3>Ecosystem action card: pick your next move</h3>' +
    '<p><strong>Start from what you need to do next, not from a menu.</strong> Each action routes from this 3D view to the exact guides, hubs or tools for that job \u2014 with unstated values kept <strong>To confirm</strong> and no certification or vendor-endorsement claim.</p>' +
    '<ul>' + cards + '</ul>' +
    '<p><button type="button" data-rfq-modal-open>Open RFQ brief builder</button> ' +
    'Stated values only \u2014 blanks stay <strong>To confirm</strong>; the modal copies a dated brief and routes to the checker/board, it does not submit anything.</p>' +
    '<script src="/lib/rfq-modal.js" defer></' + 'script>';
}

/* Routing helper: intent or subsystem keyword -> ecosystem destinations.
 * Pure and deterministic; returns null for unknown queries rather than
 * guessing. Every href is a real repo page (validated in tests). */
const ROUTE_KEYWORDS = [
  ['verify', ['verify','check','calculate','calculator','test scope','standards']],
  ['source', ['source','supplier','manufacturer','component','buy','shortlist']],
  ['test-service', ['test','lab','service','repair','logistics','rental','emergency','field']],
  ['specify', ['specify','rfq','quote','inquiry','brief']],
  ['market', ['market','tender','country','demand','csv']],
  ['learn', ['learn','course','study','pro','ai lab']]
];
const ACTION_KEYS = ['verify','source','test-service','specify','market','learn'];
const SUBSYSTEM_KEYS = [
  ['core', ['core','winding','active part']],
  ['tap-changer', ['tap','oltc','off-circuit']],
  ['bushings', ['bushing','lead']],
  ['cooling', ['cooling','radiator','fan','pump']],
  ['liquid-tank', ['oil','ester','liquid','tank','enclosure','cast-resin','insulation','transformerboard']]
];
function fillTokens(text) {
  return String(text)
    .replaceAll('{makers}', SITE_STATS.manufacturers)
    .replaceAll('{countries}', SITE_STATS.manufacturingCountries)
    .replaceAll('{rental}', RENTAL.companies.length)
    .replaceAll('{learning}', price('learning'))
    .replaceAll('{pro}', price('engineering_pro'))
    .replaceAll('{csv}', price('csv_tenders'));
}
function routeLinks(links) {
  return links.map(function (l) { return { href: l[0], label: fillTokens(l[1]) }; });
}
function ecosystemRoute(query) {
  const q = String(query || '').toLowerCase().trim();
  if (!q) return null;
  for (let i = 0; i < SUBSYSTEM_KEYS.length; i++) {
    if (SUBSYSTEM_KEYS[i][1].some(function (k) { return q.includes(k); })) {
      const row = ECOSYSTEM_MATRIX[i];
      return { kind: 'subsystem', key: SUBSYSTEM_KEYS[i][0], title: row.name,
        links: routeLinks(row.suppliers.concat(row.services, row.guides)),
        toConfirm: 'Unstated ratings, test scope and provider terms stay To confirm.',
        note: 'Informational routing only \u2014 not a product certification or vendor endorsement.' };
    }
  }
  for (let i = 0; i < ROUTE_KEYWORDS.length; i++) {
    if (ROUTE_KEYWORDS[i][1].some(function (k) { return q.includes(k); })) {
      const a = ECOSYSTEM_ACTIONS[ACTION_KEYS.indexOf(ROUTE_KEYWORDS[i][0])];
      return { kind: 'intent', key: ROUTE_KEYWORDS[i][0], title: a.intent,
        action: fillTokens(a.action), links: routeLinks(a.links),
        toConfirm: 'Unstated values stay To confirm \u2014 never guessed.',
        note: 'Informational routing only \u2014 not a product certification or vendor endorsement.' };
    }
  }
  return null;
}
function ecosystemUrls() {
  const urls = new Set();
  const add = function (links) { links.forEach(function (l) { urls.add(l[0]); }); };
  ECOSYSTEM_LAYERS.forEach(function (l) { add(l.links); });
  ECOSYSTEM_MATRIX.forEach(function (r) { add(r.suppliers); add(r.services); add(r.guides); });
  ECOSYSTEM_ACTIONS.forEach(function (a) { add(a.links); });
  return Array.from(urls).sort();
}

const PAGES = {
  'power3d.html': {
    url: 'https://transformerpath.com/power3d.html',
    name: 'Power Transformer — Interactive 3D Explorer',
    crumb: 'Power Transformer 3D Explorer',
    lead: 'TransformerPath\u2019s free 3D power-transformer explorer lets engineers and learners inspect a reference 100 MVA, 132/33 kV YNd11 ONAN/ONAF assembly \u2014 orbit, explode or toggle sub-systems, and click components to connect physical structure with IEC/IEEE guides and design calculations, without sign-up for the free preview.',
    qa: [
      ['What can you do in the 3D explorer?',
        'Orbit, pan and zoom the reference power transformer, explode the assembly or toggle sub-systems (core, windings, tank and oil, cooling, OLTC and bushings), and click a part to inspect its role and follow links to the matching engineering guide, component hub and design calculator.'],
      ['How do the 11 interactive 3D models fit with the course and calculator?',
        'The 11 interactive 3D models are included with Learning ($199, 12 months access, single payment, no auto-renewal) alongside the 26-chapter design course and the live IEC 60076 design calculator, linking visual geometry directly to design principles and calculations. This free explorer preview needs no sign-up.']
    ]
  },
  'explorer.html': {
    url: 'https://transformerpath.com/explorer.html',
    name: 'Transformer Construction — Interactive 3D Explorer',
    crumb: 'Transformer Construction 3D Explorer',
    lead: 'TransformerPath\u2019s free 3D construction explorer lets engineers and learners switch between oil-immersed, cast-resin and dry VPI assemblies, explode or toggle sub-systems, and click components to connect physical structure with IEC/IEEE guides and design calculations, without sign-up for the free preview.',
    qa: [
      ['What can you do in the 3D explorer?',
        'Switch between oil-immersed, cast-resin and dry VPI views, orbit, pan and zoom, explode the assembly or toggle sub-systems, and click a part to inspect its role and follow links to the matching engineering guide, component hub and design calculator.'],
      ['How do the 11 interactive 3D models fit with the course and calculator?',
        'The 11 interactive 3D models are included with Learning ($199, 12 months access, single payment, no auto-renewal) alongside the 26-chapter design course and the live IEC 60076 design calculator, linking visual geometry directly to design principles and calculations. This free explorer preview needs no sign-up.']
    ]
  }
};

function price(key) {
  const link = PAYMENT_LINKS[key];
  if (!link || !link.amountCents) throw new Error('missing price config: ' + key);
  return link.amountCents / 100;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* AI-assisted engineering workflow: subsystem checklists, design-to-test
 * traceability, 5 guided prompt templates and the 3-stage handoff
 * (inspect in 3D -> verify -> specify/source). Rule-based; no generative
 * model is called and unstated values stay To confirm. */
function aiWorkflowHtml(learning, pro, csv) {
  const subsystems = AI3D.SUBSYSTEMS.map(function (s) {
    const check = AI3D.subsystemChecklist(s.id, {});
    const verify = check.verify.map(function (v) { return '<li>' + esc(v) + '</li>'; }).join('');
    const trace = check.traceability.map(function (t) {
      return '<li><a href="' + t.href + '">' + esc(t.label) + '</a> — ' + esc(t.why) + '</li>';
    }).join('');
    const hub = check.hub ? ' · <a href="' + check.hub.href + '">' + esc(check.hub.label) + '</a>' : '';
    return '<h4>' + esc(s.name) + '</h4><p><strong>What to verify:</strong></p><ul>' + verify + '</ul>' +
      '<p><strong>Design-to-test traceability:</strong></p><ul>' + trace + '</ul>' +
      '<p>Guides: ' + check.guides.map(function (g) { return '<a href="' + g.href + '">' + esc(g.label) + '</a>'; }).join(' · ') + hub + '</p>';
  }).join('');
  const prompts = AI3D.PROMPT_TEMPLATES.map(function (t) {
    return '<li><strong>' + esc(t.title) + '</strong><br><code>' + esc(t.prompt) + '</code><br>' +
      t.links.map(function (l) { return '<a href="' + l[1] + '">' + esc(l[0]) + '</a>'; }).join(' · ') + '</li>';
  }).join('');
  const stages = AI3D.HANDOFF_STAGES.map(function (s) {
    return '<tr><th scope="row">' + s.stage + '. ' + esc(s.title) + '</th><td>' + esc(s.action) +
      '<br><em>Output:</em> ' + esc(s.output) + '</td><td>' +
      s.links.map(function (l) { return '<a href="' + l[1] + '">' + esc(l[0]) + '</a>'; }).join(' · ') + '</td></tr>';
  }).join('');
  return '<h3>AI-assisted engineering workflow: from 3D geometry to structured checks</h3>' +
    '<p>Select a sub-assembly in 3D and turn visual geometry into a what-to-verify checklist linked to IEC and IEEE/ANSI practice, the <a href="/calculator.html">IEC 60076 design calculator</a>, <a href="/tools/rfq-readiness/">RFQ readiness</a> and <a href="/learn.html">Learning ($' + learning + ')</a> / <a href="/pricing.html">Engineering Pro ($' + pro + ')</a> — without inventing unstated numbers or claiming certification. This guidance is rule-based and source-linked; no generative model is called.</p>' +
    subsystems +
    '<h3>Five guided AI prompt templates</h3>' +
    '<p>Copy a template into the <a href="/ai-lab/">TP AI Lab</a> or your own assistant. Fill {placeholders} only with values you have actually stated; anything unstated stays <strong>To confirm</strong>.</p><ol>' + prompts + '</ol>' +
    '<h3>3-stage handoff: inspect, verify, specify</h3>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">Stage</th><th scope="col">Action &amp; output</th><th scope="col">Connected resources</th></tr></thead><tbody>' + stages + '</tbody></table></div>' +
    '<p>Save &amp; iterate across study and project workflows with <a href="/learn.html">Learning ($' + learning + ', 12 months)</a> and <a href="/pricing.html">Engineering Pro ($' + pro + ')</a>; source against the <a href="/manufacturers.html">manufacturer directory (' + SITE_STATS.manufacturers + ' makers)</a> or export records with the <a href="/data.html">Tenders CSV ($' + csv + ') / Data CSVs</a>. Refund requests within 14 days are handled under the <a href="/terms.html">Terms</a> (conditions apply) — not a blanket guarantee.</p>' +
    '<p><strong>Guardrails:</strong> if a prompt lacks MVA/kVA, voltage (kV), impedance (%), temperature-rise basis or test baselines, the missing item is flagged <strong>To confirm</strong> — ratings are never guessed and faults are never diagnosed from a single or hypothetical reading. ' + esc(AI3D.NON_CERTIFICATION) + '</p>';
}

function hubHtml(file) {
  const page = PAGES[file];
  if (!page) throw new Error('unknown 3D page: ' + file);
  const learning = price('learning');
  const pro = price('engineering_pro');
  const csv = price('csv_tenders');
  const guides = GUIDES.map(function (g) {
    return '<li><a href="' + g[0] + '">' + esc(g[1]) + '</a></li>';
  }).join('');
  const fill = function (s) {
    return s.replaceAll('{makers}', SITE_STATS.manufacturers)
      .replaceAll('{countries}', SITE_STATS.manufacturingCountries)
      .replaceAll('{rental}', RENTAL.companies.length)
      .replaceAll('{learning}', learning).replaceAll('{pro}', pro).replaceAll('{csv}', csv);
  };
  const linkList = function (links) {
    return '<ul>' + links.map(function (l) {
      return '<li><a href="' + l[0] + '">' + esc(fill(l[1])) + '</a></li>';
    }).join('') + '</ul>';
  };
  const rows = COMPONENT_MAP.map(function (r) {
    return '<tr><th scope="row">' + esc(r.name) + '</th><td>' + linkList(r.guides) +
      '</td><td>' + linkList(r.hubs) + '</td><td>' + esc(fill(r.check)) + '</td></tr>';
  }).join('');
  const qa = page.qa.map(function (pair) {
    return '<h3>' + esc(pair[0]) + '</h3><p>' + esc(pair[1]) + '</p>';
  }).join('');
  return '<details id="three-d-hub" data-3d-hub>' +
    '<summary>About this 3D explorer \u2014 guides, components &amp; tools (updated ' + UPDATED_LABEL + ')</summary>' +
    '<div class="tp-3d-hub-body">' +
    '<nav aria-label="Breadcrumb"><a href="/">Home</a> \u203a <a href="/learn.html">Learn</a> \u203a <span aria-current="page">' + esc(page.crumb) + '</span></nav>' +
    '<h2>' + esc(page.name) + ': guides, components and tools</h2>' +
    '<p><strong>' + esc(page.lead) + '</strong> Because interactive 3D is informational reference rather than a product certification and may be unavailable in some browsers, the key part names, guide links and specifications below remain accessible in plain HTML alongside the canvas.</p>' +
    qa +
    '<h3>3D components mapped to practical guides and component hubs</h3>' +
    '<p>Each part you can click in the model maps to the guides that explain its checks and the hubs where its suppliers are tracked. Unstated rating or test inputs stay marked <strong>To confirm</strong> \u2014 they are never guessed from the model.</p>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">3D component / sub-assembly</th><th scope="col">Primary practical guides</th><th scope="col">Matching component &amp; directory hubs</th><th scope="col">Key check &amp; workflow</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    ecosystemHtml(fill, linkList) + ecosystemActionCardHtml(fill, linkList) +
    '<h3>Practical guides connected to this model</h3><ul>' + guides + '</ul>' +
    aiWorkflowHtml(learning, pro, csv) +
    '<h3>Next steps: calculator, markets, RFQ and plans</h3>' +
    '<p>Work the numbers in the <a href="/calculator.html">IEC 60076 design calculator</a>, browse the <a href="/components.html">components &amp; materials directory</a>, check <a href="/tenders.html">open transformer tenders</a> and <a href="/markets.html">country market hubs</a> when clarifying ratings, cooling or test scope, or post a requirement on the free <a href="/rfq.html">RFQ Board</a>.</p>' +
    '<p>Go deeper with <a href="/learn.html">Learning ($' + learning + ', 12 months access)</a> \u2014 26-chapter design course, 11 interactive 3D models and the live design calculator \u2014 or <a href="/pricing.html">Engineering Pro ($' + pro + ')</a> for pro engineering workflows. Export tracked records with the <a href="/data.html">Tenders CSV ($' + csv + ') and Data CSVs</a>. Learning and Engineering Pro are single payments for 12 months with no auto-renewal; refund requests within 14 days are handled under the <a href="/terms.html">Terms</a> (conditions apply, delivered digital files may be non-refundable) \u2014 not a blanket guarantee.</p>' +
    '<p><em>Informational reference based on established engineering practice and referenced IEC/IEEE designations \u2014 not a product certification, regulatory approval or formal engineering sign-off. Updated ' + UPDATED_LABEL + '.</em></p>' +
    '</div></details>';
}

function hubSchema(file) {
  const page = PAGES[file];
  if (!page) throw new Error('unknown 3D page: ' + file);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: page.name,
        url: page.url,
        description: page.lead,
        dateModified: UPDATED,
        isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: 'https://transformerpath.com/' },
        about: [
          { '@type': 'Thing', name: 'Power transformers' },
          { '@type': 'Thing', name: 'IEC 60076' }
        ]
      },
      {
        '@type': 'WebApplication',
        name: 'TransformerPath 3D Transformer Explorer \u2014 ' + page.crumb,
        description: page.lead + ' Informational reference, not a product certification.',
        url: page.url,
        applicationCategory: 'EngineeringApplication',
        operatingSystem: 'Web browser',
        browserRequirements: 'Requires WebGL for the 3D canvas; plain-HTML fallback remains available without it.',
        isAccessibleForFree: true,
        provider: { '@type': 'Organization', name: 'TransformerPath', url: 'https://transformerpath.com/' },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: page.url
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://transformerpath.com/' },
          { '@type': 'ListItem', position: 2, name: 'Learn', item: 'https://transformerpath.com/learn.html' },
          { '@type': 'ListItem', position: 3, name: page.crumb, item: page.url }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.qa.map(function (pair) {
          return {
            '@type': 'Question',
            name: pair[0],
            acceptedAnswer: { '@type': 'Answer', text: pair[1] }
          };
        })
      },
      {
        '@type': 'Course',
        name: 'Learning \u2014 Transformer Design Course, 11 Interactive 3D Models & Calculator',
        description: '26-chapter transformer design course with 11 interactive 3D models and a live IEC 60076 design calculator, including 12 months access. Single payment, no auto-renewal. Refund requests within 14 days are handled under the Terms (conditions apply), not a blanket guarantee.',
        url: 'https://transformerpath.com/learn.html',
        provider: { '@type': 'Organization', name: 'TransformerPath', url: 'https://transformerpath.com/' },
        offers: {
          '@type': 'Offer',
          price: String(price('learning')),
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: 'https://transformerpath.com/pricing.html'
        }
      }
    ]
  };
}

const HUB_CSS = '<style data-3d-hub-css>' +
  '#three-d-hub{position:absolute;left:14px;bottom:64px;z-index:15;max-width:min(760px,calc(100% - 28px));font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8edf4}' +
  '#three-d-hub summary{cursor:pointer;display:inline-block;background:rgba(14,28,44,.92);border:1px solid #1e3a5c;border-radius:8px;padding:7px 12px;font-size:.8rem;color:#f5a623}' +
  '#three-d-hub .tp-3d-hub-body{margin-top:8px;max-height:68vh;overflow-y:auto;background:rgba(10,22,36,.97);border:1px solid #1e3a5c;border-radius:12px;padding:16px 20px;font-size:.9rem;line-height:1.6}' +
  '#three-d-hub h2{font-size:1.05rem;margin:8px 0}#three-d-hub h3{font-size:.95rem;margin:14px 0 4px;color:#fbbf24}#three-d-hub h4{font-size:.9rem;margin:12px 0 2px}#three-d-hub code{white-space:pre-wrap;word-break:break-word;font-size:.82rem}' +
  '#three-d-hub a{color:#f5a623}#three-d-hub ul{margin:4px 0 4px 18px}' +
  '#three-d-hub table{border-collapse:collapse;width:100%;margin:8px 0}' +
  '#three-d-hub th,#three-d-hub td{border:1px solid #1e3a5c;padding:7px 9px;text-align:left;vertical-align:top}' +
  '@media(max-width:760px){#three-d-hub{left:8px;right:8px;bottom:calc(38vh + 64px);max-width:none}}' +
  '</style>';

module.exports = { PAGES, GUIDES, COMPONENT_MAP, ECOSYSTEM_LAYERS, ECOSYSTEM_MATRIX, ECOSYSTEM_ACTIONS, UPDATED, hubHtml, hubSchema, HUB_CSS, price, aiWorkflowHtml, ecosystemHtml, ecosystemActionCardHtml, ecosystemRoute, ecosystemUrls };
