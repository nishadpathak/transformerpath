/* Small, independent buyer guides. No stock, eligibility or tender claims. */
'use strict';

const reviewed = '2026-11-28';
const origin = 'https://transformerpath.com';
const guides = {
  'north-america': {
    label: 'North America',
    title: 'North America Transformer Sourcing Guide',
    desc: 'Find transformer manufacturers and official tender routes in the U.S., Canada and Mexico. Use the buyer checklist to compare fit, documents and delivery.',
    scope: 'This guide covers the United States, Canada and Mexico. Federal and public notices are only part of demand: utilities, distributors and private buyers can use separate channels.',
    checks: [
      'For pad-mounted units, specify both voltages, kVA, radial or loop feed, and the cabinet and termination interfaces required by the buyer.',
      'Separate new stock, surplus, and remanufactured units. Ask for the actual nameplate, the test report that corresponds to the unit, any warranty and a dated availability confirmation.',
      'Compare delivery on the same basis: site destination, unloading scope, release date and any required approvals. An announced project is not an open equipment bid.'
    ],
    cards: [
      ['United States','/markets/usa/','/directory/country/usa/','united-states','SAM.gov federal opportunities','https://sam.gov/opportunities'],
      ['Canada','/markets/canada/','/directory/country/canada/','canada','CanadaBuys federal tenders','https://canadabuys.canada.ca/en/tender-opportunities'],
      ['Mexico','/markets/mexico/','/directory/country/mexico/','mexico','CFE procurement notices','https://msc.cfe.mx/']
    ],
    pathways: [
      ['United States · TVA supplier introduction','https://www.tva.com/information/supplier-connections/build-a-relationship-with-tva','Introduce your company to TVA sourcing. This is not an open bid or a guarantee of business.'],
      ['Canada · Hydro-Québec tender calls','https://www.hydroquebec.com/suppliers/bidding/current-tender-calls.html','Check the notice for the submission system and any prequalification restrictions. Planned work is listed separately from current calls.'],
      ['Canada · BC Hydro bid opportunities','https://www.bchydro.com/work-with-us/suppliers/bid-opportunities.html','Find the buyer on BC Bid and follow the submission instructions in the current notice.'],
      ['Mexico · CFE supplier instructions','https://msc.cfe.mx/Aplicaciones/NCFE/FileSystem/Utilerias/Manual_MSC_Proveedores_y_Contratistas_V6.pdf','Use the official Spanish guide to distinguish the call notice, clarification session and offer submission. Review the specific call for eligibility.']
    ],
    deliveryMilestones: [
      ['Start of the clock', 'Ask whether the quoted weeks start at order acknowledgment, drawing approval or written release to manufacture. Record the trigger and who owns it.'],
      ['Drawing review and changes', 'Ask for drawing submission and approval dates, any assumptions about review cycles, and how a late change affects the quoted date.'],
      ['Factory acceptance and release', 'If the purchase specification requires witnessed tests, confirm notice, the test window, who releases the unit, and what happens if retesting is needed.'],
      ['Ship date versus site date', 'Ask for both dates and who handles freight, permits and unloading. Keep delivery separate from installation, commissioning and energization.']
    ],
    deliveryExamples: [
      ['Greenville Utilities Commission bid specification (2018)', 'https://www.guc.com/sites/default/files/uploads/bids/2018/18-28-guc_230kvdp_transformer_issued-for-bids-rev-i.pdf'],
      ['MGM Transformer Company published terms (2025)', 'https://www.mgmtransformer.com/wp-content/uploads/2025/01/MGM__APPROVED-FORM-Customer-Standard-Terms-and-Conditions-1.15.2025_v.2.pdf']
    ],
    bidCheck: [
      ['Before requesting quotes', [
        'Save the official notice, bid or lot ID, attachments and latest addendum. If a date conflicts, verify it against the buyer’s current instructions.',
        'Confirm the submission deadline and time zone, plus the required channel: buyer portal, sealed delivery or another method stated in the notice.',
        'Get the complete technical specification. Mark unstated ratings, acceptance criteria and delivery terms as unknown rather than estimating.',
        'Separate manufacturer-origin requirements, shipment restrictions and supplier registration. Confirm each against the current bid.'
      ]],
      ['Before comparing responses', [
        'Ask every supplier for the same rating, voltage, connection, impedance, losses and required test evidence, with deviations listed separately.',
        'Confirm the proposed manufacturing site, test witness and report requirements, delivery date, freight and unloading scope.',
        'Use one comparison basis for all quotes and record what is still missing. Check the latest buyer notice again before submitting anything.'
      ]]
    ],
    padmountRfq: true,
    packet: [
      'Unit match: intended application, rating and voltages, feed configuration, required interfaces, and any deviation from the buyer specification.',
      'Evidence: factory and model identity, a unit-linked nameplate and test report for existing stock, or a proposed acceptance-test plan for a new build.',
      'Delivery and commercial terms: destination, date last confirmed, warranty, what transport and unloading include, and exclusions stated by each supplier.'
    ],
    related: [['U.S. DOE: distribution transformer standards and test procedures','https://www.energy.gov/cmei/buildings/distribution-transformers'],['U.S. pad-mount sourcing checklist','/knowledge/pad-mounted-transformer.html#u-s-sourcing-checklist'],['North America manufacturer directory','/directory/region/north-america/'],['Latin America hub in Spanish','/directory/region/latin-america/es/']]
  },
  'south-america': {
    label: 'South America',
    title: 'South America Transformer Sourcing and Public Tenders',
    desc: 'Find transformer suppliers and buyer portals in Brazil, Chile, Colombia and Peru, and distinguish actual equipment tenders from related grid projects.',
    scope: 'Start with Brazil, Chile, Colombia and Peru. The Latin America hub is a separate multilingual directory covering a wider geography, including Mexico and Central America.',
    checks: [
      'Search the buyer’s portal in the local language. Start with transformador de potência or transformador a seco in Brazil, and transformador de potencia or transformador de distribución in Spanish-speaking markets.',
      'A project award may name a developer or works contractor without naming a transformer manufacturer. Look for the equipment lot and latest amendment before treating it as an order or open bid.',
      'Record the buyer’s exact tender or lot number, bid deadline and local time. A public opening or clarification deadline is not the final submission deadline.'
    ],
    cards: [
      ['Brazil','/markets/brazil/','/directory/country/brazil/','brazil','Compras.gov.br','https://www.gov.br/compras/pt-br'],
      ['Chile','/markets/chile/','/directory/country/chile/','chile','Mercado Público','https://www.mercadopublico.cl/'],
      ['Colombia','/markets/colombia/','/directory/country/colombia/','colombia','Colombia Compra Eficiente · SECOP II','https://www.colombiacompra.gov.co/secop/secop-ii'],
      ['Peru','/markets/peru/','/directory/country/peru/','peru','Peru public procurement portal','https://www.gob.pe/7324-acceder-al-seace']
    ],
    related: [['Latin America hub in English','/directory/region/latin-america/'],['Guía de América Latina en español','/directory/region/latin-america/es/'],['Guia da América Latina em português','/directory/region/latin-america/pt-br/']]
  },
  australia: {
    label: 'Australia & New Zealand',
    title: 'Australia and New Zealand Transformer Sourcing Guide',
    desc: 'Find Australian and New Zealand transformer suppliers, grid profiles and public procurement routes. Check state and utility notices as well as federal portals.',
    scope: 'Australia is the focus, with a separate New Zealand sourcing route. Public procurement, utility registration and individual equipment tenders are different things.',
    checks: [
      'In Australia, start with AusTender for federal opportunities and the relevant utility or state portal for utility purchases. For example, Transgrid publishes its supplier process separately.',
      'For New Zealand, check GETS and the actual buying network company. A portal account does not establish supplier qualification for a notice.',
      'Specify the site, voltage, rating and delivery boundary. Ask whether transport and local unloading, testing or commissioning are part of the quoted scope.'
    ],
    cards: [
      ['Australia','/grids/australia/','/directory/country/australia/','australia','Australian Government procurement guide','https://sellingtogov.finance.gov.au/'],
      ['New Zealand','/grids/new-zealand/','/manufacturers/new-zealand.html','new-zealand','GETS public tenders','https://www.gets.govt.nz/ExternalIndex.htm']
    ],
    external: [['Transgrid supplier process','https://www.transgrid.com.au/about-us/suppliers/']],
    related: [['Oceania manufacturer directory','/directory/region/oceania/'],['Transformer Buyer’s Guide','/buyers-guide.html']]
  }
};

const pathFor = slug => '/markets/' + slug + '/';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link = ([label,url]) => '<a href="' + esc(url) + '">' + esc(label) + '</a>';
function bidChecklist(groups) {
  if (!groups) return '';
  return '<section aria-labelledby="bid-readiness"><h2 id="bid-readiness">Bid-readiness checklist</h2>'+
    '<p>Use this when turning an official transformer tender into a supplier RFQ. Checks are for this page only. Nothing is submitted or saved, and the buyer’s instructions control.</p>'+
    '<form class="buyer-bid-checklist">'+groups.map(([legend, items], group) =>
      '<fieldset><legend>'+esc(legend)+'</legend>'+items.map((item, index) => {
        const id = 'bid-check-'+group+'-'+index;
        return '<label for="'+id+'"><input type="checkbox" id="'+id+'" autocomplete="off"> <span>'+esc(item)+'</span></label>';
      }).join('')+'</fieldset>'
    ).join('')+'<button class="btn btn-outline" type="reset">Clear checklist</button></form>'+
    '<p><a href="/tenders/country/united-states/">Find current U.S. transformer tenders</a> · <a href="/rfq.html">Open the transformer RFQ form</a></p></section>';
}
function padmountRfq() {
  const items = [
    ['Match the unit', 'Use the current specification and addendum. Give the kVA, phase, both voltages, feed and termination layout, and the required cabinet interfaces.'],
    ['Check eligibility before comparing price', 'Record any buyer-approved manufacturer or model requirement and whether the bidder is eligible to represent the manufacturer. Ask for evidence for this exact item.'],
    ['Separate the two costs', 'Ask for quoted unit price and guaranteed no-load and load losses. Use the buyer’s stated ownership-cost method only when one applies; do not treat it as the quoted price.'],
    ['Confirm what can change after the quote', 'Ask which price share is fixed, the exact index and formula, the base and settlement months, the trigger, any cap or floor, and whether decreases pass through. Specify which published version of each month binds. If the settlement index is not out when invoiced, ask what value is used provisionally and when it will be reconciled. Itemise separate surcharges and show how each avoids counting the same cost twice.'],
    ['Compare delivery to the same destination', 'Ask when the lead-time clock starts, when the unit leaves the factory, and when it is due at the named site. Include testing, freight and unloading responsibilities.']
  ];
  return '<section aria-labelledby="padmount-rfq"><h2 id="padmount-rfq">Before you request a pad-mount quote</h2>'+
    '<ol>'+items.map(([label, detail])=>'<li><strong>'+esc(label)+'.</strong> '+esc(detail)+'</li>').join('')+'</ol>'+
    '<details id="index-release-example"><summary>U.S. example: the published index can change after the quote</summary>'+
    '<p>Illustration only. Assume a fictional US$500,000 quote is 100% indexed, with no cap, floor or extra charges. The comparison uses BLS transformer producer price index series <code>PCU335311335311</code>, not a supplier price or a materials-cost index. Hold the October 2026 settlement reading at 483.910 and change only which published August 2026 baseline is used.</p>'+
    '<ul><li>August value in the October 15, 2026 snapshot: 475.065. US$500,000 × 483.910 ÷ 475.065 = US$509,309.25.</li><li>August value in the November 13, 2026 snapshot: 478.291. US$500,000 × 483.910 ÷ 478.291 = US$505,874.04.</li></ul>'+
    '<p><strong>Difference: US$3,435.21.</strong> This is neither a real order nor a recommendation to use this series. Use the version and reconciliation rule agreed in the actual quote or contract.</p>'+
    '<p>Sources: <a href="https://alfred.stlouisfed.org/release?rd=2026-09-10&amp;rid=46">ALFRED archive of the original August release</a> · <a href="https://fred.stlouisfed.org/data/PCU335311335311">FRED transformer index table</a> · <a href="https://www.bls.gov/ppi/publications/price-adjustment-guide-for-contracting-parties.htm">BLS guide to index-based price adjustments</a>.</p></details>'+
    '<p><a class="btn btn-outline" href="/rfq.html#part-rfq-form">Start a free transformer RFQ</a> Review the form’s consent terms before submitting.</p></section>';
}
function deliveryMilestones(g) {
  if (!g.deliveryMilestones) return '';
  return '<section aria-labelledby="quote-delivery"><h2 id="quote-delivery">Compare transformer quote lead times</h2>'+
    '<p>A quote in weeks is not comparable until you know when the clock starts and what counts as delivery. Ask each factory for the same four milestones in writing.</p>'+
    '<ol>'+g.deliveryMilestones.map(([title, detail]) => '<li><strong>'+esc(title)+'.</strong> '+esc(detail)+'</li>').join('')+'</ol>'+
    '<p>Examples of how these stages appear in transformer procurement documents: '+g.deliveryExamples.map(link).join(' · ')+
    '. These are historical examples, not open tenders, current lead-time benchmarks or standard contract terms.</p></section>';
}
function teasers() {
  return Object.entries(guides).map(([slug,g])=>'<a href="'+pathFor(slug)+'"><strong>'+esc(g.label)+'</strong><span>'+esc(g.desc)+'</span></a>').join('');
}
function render(slug, head, foot) {
  const g = guides[slug];
  const label = slug === 'australia' ? 'Grid profile' : 'Country market';
  const cards = g.cards.map(([name,market,suppliers,tender,portal,url]) =>
    '<article><h3>'+esc(name)+'</h3><ul><li>'+link([label,market])+'</li><li>'+link(['Manufacturer directory',suppliers])+'</li><li>'+
    link(['Transformer tender board','/tenders/country/'+tender+'/'])+'</li><li>'+link([portal,url])+'</li></ul></article>').join('');
  return '<!doctype html>\n<html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<title>'+esc(g.title)+' | TransformerPath</title><meta name="description" content="'+esc(g.desc)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+origin+pathFor(slug)+'">'+
    '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/tp-nav.css"><link rel="icon" href="/brand/favicon.svg">'+
    '<style>.buyer-region{width:min(100% - 32px,980px);margin:32px auto 84px}.buyer-region h1{font-size:clamp(1.9rem,5.6vw,3rem);line-height:1.16}.buyer-region p,.buyer-region li{line-height:1.55}.buyer-region section{margin:28px 0}.buyer-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:12px}.buyer-grid article{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px;overflow-wrap:anywhere}.buyer-grid ul{padding-left:20px}.buyer-grid a{display:inline-block;padding:5px 0}.buyer-related{display:flex;flex-wrap:wrap;gap:8px 18px}.buyer-bid-checklist fieldset{min-inline-size:0;margin:0 0 16px;padding:8px 12px 12px;border:1px solid var(--border);border-radius:8px}.buyer-bid-checklist legend{font-weight:700}.buyer-bid-checklist label{display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:9px 2px;cursor:pointer}.buyer-bid-checklist input{flex:none;width:18px;height:18px;margin:2px 0 0}.buyer-bid-checklist input:focus-visible,.buyer-bid-checklist button:focus-visible{outline:2px solid currentColor;outline-offset:3px}</style></head><body>'+
    head+'<main id="main" tabindex="-1" class="buyer-region"><nav aria-label="Breadcrumb"><a href="/markets.html">Markets</a> › '+esc(g.label)+'</nav>'+
    '<h1>'+esc(g.title)+'</h1><p>'+esc(g.scope)+'</p><p>Guide reviewed <time datetime="'+reviewed+'">28 November 2026</time>. Confirm current qualifications and amendments with the buyer.</p>'+
    '<section aria-labelledby="country-routes"><h2 id="country-routes">Suppliers, tenders and buyer portals</h2><div class="buyer-grid">'+cards+'</div>'+
    ((g.external||[]).length?'<p>'+g.external.map(link).join(' · ')+'</p>':'')+'</section>'+
    (g.pathways ? '<section aria-labelledby="utility-buying-routes"><h2 id="utility-buying-routes">Utility buying routes</h2><p>These are buyer portals and supplier instructions, not a list of open transformer bids.</p><div class="buyer-grid">'+g.pathways.map(([label,url,description])=>'<article><h3>'+link([label,url])+'</h3><p>'+esc(description)+'</p></article>').join('')+'</div></section>' : '')+
    '<section aria-labelledby="before-shortlisting"><h2 id="before-shortlisting">Before you shortlist</h2><ol>'+g.checks.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></section>'+
    (g.packet ? '<section aria-labelledby="evidence-packet"><h2 id="evidence-packet">What to attach to the RFQ</h2><ul>'+g.packet.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>' : '')+
    (g.padmountRfq ? padmountRfq() : '')+bidChecklist(g.bidCheck)+deliveryMilestones(g)+
    '<section aria-labelledby="next-buying-step"><h2 id="next-buying-step">Continue your search</h2><div class="buyer-related">'+g.related.map(link).join(' ')+
    ' <a href="/tenders.html">Global tenders</a> <a href="/rfq.html">Prepare a transformer RFQ</a></div></section>'+
    (slug === 'australia' ? require('./travelpayouts').tripOffers({ slug: 'australia', place: 'Australia', prefix: '/', disclosureHref: '/affiliate-disclosure.html' }) : '') +
    '</main>'+foot+'</body></html>\n';
}

module.exports = { guides, reviewed, pathFor, teasers, render };
