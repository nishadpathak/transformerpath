'use strict';
/* Answer-first AEO landing copy for the IEC 60076 design calculator
 * (calculator.html). Plain-HTML block above the workbench so answer
 * engines extract the direct answer, plan facts and non-certification
 * scope without running the calculator. Prices come from
 * lib/paid-listings.js config, never hard-coded here. Refund wording is
 * conditional per Terms — not a blanket guarantee. Injected by
 * scripts/inject-calculator-aeo.js; keep visible copy and FAQPage
 * JSON-LD in sync by regenerating, not hand-editing the page. */
const { PAYMENT_LINKS } = require('./paid-listings');

const UPDATED = '2026-12-17';
const UPDATED_LABEL = '17 Dec 2026';
const URL = 'https://transformerpath.com/calculator.html';

function price(key) {
  const cents = PAYMENT_LINKS[key] && PAYMENT_LINKS[key].amountCents;
  if (!cents) throw new Error('missing price config: ' + key);
  return '$' + Math.round(cents / 100);
}

const REFUND = 'refunds are conditional under the Terms (request within 14 days if learning material was not substantially accessed; delivered files may be non-refundable — not a blanket guarantee)';

const LEAD = 'TransformerPath’s IEC 60076 design calculator helps engineers and learners explore transformer design relationships and preliminary sizing parameters alongside a 26-chapter design course and 11 interactive 3D models — supporting learning and early technical exploration, not stamped engineering or product certification. Use it to test assumptions before reviewing IEC / IEEE contract requirements, checking Practical Guides, or preparing a specification on the RFQ Board.';

const QA = [
  ['What does the IEC 60076 design calculator do?',
    'The calculator provides an interactive engineering calculation environment paired with TransformerPath’s 26-chapter transformer design course and 3D models so users can inspect how ratings, geometry, and design parameters interact. Results depend on user inputs, design choices, and applicable IEC (or IEEE/ANSI) contract clauses — unstated values should be marked To confirm rather than treated as guaranteed factory performance.'],
  ['How does it connect to 3D models, guides and plans?',
    'The 26-chapter course and 11 interactive 3D models are included with Learning (' + price('learning') + ', 12 months access, single payment, no auto-renewal) so learners can pair design calculations with exploded/system views and component inspection. Engineering Pro (' + price('engineering_pro') + ') supports ongoing technical and design workflows alongside Tenders CSV (' + price('csv_tenders') + ') and Data CSVs (one-time checkout); ' + REFUND + '.'],
  ['Is the calculator a certification or stamped engineering sign-off?',
    'No. The calculator, 3D models, 26-chapter course and Practical Guides are educational and informational engineering reference based on established practice and referenced IEC / IEEE designations — not a product certification, regulatory approval, factory acceptance test record, or formal/stamped engineering sign-off. Verify final design, thermal, dielectric, short-circuit and test requirements against the governing standard edition, project contract and qualified engineering review.']
];

const GUIDES = [
  ['/guides/transformer-inquiry/', 'Write the inquiry'],
  ['/guides/reading-a-transformer-nameplate/', 'Read the nameplate'],
  ['/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise (IEC vs. IEEE/ANSI)'],
  ['/guides/vector-group-and-paralleling/', 'Vector group and paralleling'],
  ['/guides/factory-acceptance-tests/', 'Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)']
];

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function blockHtml() {
  const guideLinks = GUIDES.map(([href, label]) =>
    '<a href="' + href + '">' + esc(label) + '</a>').join(' · ');
  const qa = QA.map(([q, a]) =>
    '      <h3>' + esc(q) + '</h3>\n      <p>' + esc(a) + '</p>').join('\n');
  return '<!-- calculator-aeo:start -->\n' +
    '  <section class="card" id="calculator-aeo" aria-label="About the IEC 60076 design calculator">\n' +
    '    <h2>IEC 60076 design calculator <span class="tag">updated ' + UPDATED_LABEL + '</span></h2>\n' +
    '    <p><strong>' + esc(LEAD) + '</strong></p>\n' + qa + '\n' +
    '    <p><strong>Practical Guides &amp; RFQ Board:</strong> cross-check calculation assumptions against ' + guideLinks +
    ', check the inquiry in the free <a href="/tools/rfq-readiness/">RFQ Readiness Checker</a> (Tier 1 ready to draft, Tier 2 needs core rating/standards basis, Tier 3 paralleling/thermal/diagnostic flag), or post a requirement on the free <a href="/rfq.html">RFQ Board</a>. See the geometry in the free ' +
    '<a href="/power3d.html">power transformer 3D explorer</a> and <a href="/explorer.html">construction 3D explorer</a>; ' +
    'compare <a href="/learn.html">Learning (' + price('learning') + ')</a> and <a href="/pricing.html">Engineering Pro (' +
    price('engineering_pro') + ')</a>, or export records with <a href="/data.html">Tenders CSV (' + price('csv_tenders') +
    ') / Data CSVs</a>.</p>\n' +
    '    <p class="note"><strong>Non-Certification &amp; Engineering Scope Notice:</strong> TransformerPath’s IEC 60076 design calculator, 3D models, 26-chapter course, and Practical Guides are provided for educational and informational engineering reference based on established practice and referenced IEC / IEEE designations. They are not a product certification, regulatory approval, factory acceptance test record, or formal/stamped engineering sign-off. Always verify final design, thermal, dielectric, short-circuit, and test requirements against the governing standard edition, project contract, and qualified engineering review. <strong>No auto-assumed contract values:</strong> any parameter left unspecified in an inquiry or early study remains <em>To confirm</em> until confirmed by specification, standards selection, or manufacturer design review.</p>\n' +
    '  </section>\n  <!-- calculator-aeo:end -->';
}

function faqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': URL + '#calculator-faq',
    url: URL,
    dateModified: UPDATED,
    mainEntity: QA.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
}

function schemaHtml() {
  return '<!-- calculator-aeo-schema:start -->\n<script type="application/ld+json">\n' +
    JSON.stringify(faqSchema(), null, 2) + '\n</script>\n<!-- calculator-aeo-schema:end -->';
}

module.exports = { UPDATED, URL, LEAD, QA, GUIDES, blockHtml, faqSchema, schemaHtml, price };
