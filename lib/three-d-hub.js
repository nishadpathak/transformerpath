'use strict';
/* Answer-first AEO hub block for the free 3D explorers (power3d.html,
 * explorer.html). Plain-HTML fallback: part names, guide links and offer
 * facts stay readable when WebGL is unavailable and extractable by answer
 * engines. Prices come from lib/paid-listings.js config, never hard-coded
 * here. Refund wording is conditional per Terms — not a blanket guarantee.
 * Injected by scripts/inject-3d-hub.js; keep visible copy and JSON-LD in
 * sync by regenerating, not hand-editing the pages. */
const { PAYMENT_LINKS } = require('./paid-listings');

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

/* Clicked-part fallback map: sub-assembly -> matching guide + hub. */
const PART_ROWS = [
  ['Core & windings', '/guides/vector-group-and-paralleling/', 'Vector group and paralleling', '/calculator.html', 'IEC 60076 design calculator'],
  ['Tank & insulating liquid / cast-resin enclosure', '/guides/insulating-liquid-acceptance/', 'Insulating liquid', '/components.html', 'Components & materials directory'],
  ['Cooling system (radiators, fans, pumps)', '/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise', '/guides/loading-above-nameplate/', 'Loading above nameplate'],
  ['Tap-changer (OLTC) & bushings', '/guides/transformer-inquiry/', 'Write the inquiry', '/manufacturers/capability/oltc-tap-changers/', 'OLTC tap-changer suppliers'],
  ['Whole assembly, before energization', '/guides/site-tests-before-energization/', 'Site tests before energization', '/rfq.html', 'Free RFQ Board']
];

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

function hubHtml(file) {
  const page = PAGES[file];
  if (!page) throw new Error('unknown 3D page: ' + file);
  const learning = price('learning');
  const pro = price('engineering_pro');
  const csv = price('csv_tenders');
  const guides = GUIDES.map(function (g) {
    return '<li><a href="' + g[0] + '">' + esc(g[1]) + '</a></li>';
  }).join('');
  const rows = PART_ROWS.map(function (r) {
    return '<tr><th scope="row">' + esc(r[0]) + '</th><td><a href="' + r[1] + '">' + esc(r[2]) +
      '</a></td><td><a href="' + r[3] + '">' + esc(r[4]) + '</a></td></tr>';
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
    '<h3>From a clicked part to the matching guide and hub</h3>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">Sub-assembly</th><th scope="col">Practical guide</th><th scope="col">Hub / tool</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<h3>Practical guides connected to this model</h3><ul>' + guides + '</ul>' +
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
  '#three-d-hub h2{font-size:1.05rem;margin:8px 0}#three-d-hub h3{font-size:.95rem;margin:14px 0 4px;color:#fbbf24}' +
  '#three-d-hub a{color:#f5a623}#three-d-hub ul{margin:4px 0 4px 18px}' +
  '#three-d-hub table{border-collapse:collapse;width:100%;margin:8px 0}' +
  '#three-d-hub th,#three-d-hub td{border:1px solid #1e3a5c;padding:7px 9px;text-align:left;vertical-align:top}' +
  '@media(max-width:760px){#three-d-hub{left:8px;right:8px;bottom:calc(38vh + 64px);max-width:none}}' +
  '</style>';

module.exports = { PAGES, GUIDES, PART_ROWS, UPDATED, hubHtml, hubSchema, HUB_CSS, price };
