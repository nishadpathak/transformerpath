'use strict';
/* Answer-first AEO for the tenders hub: visible Q&A + matching FAQPage
 * JSON-LD. Answers carry no invented deadlines or scope. The closing
 * count answer's two figures and its date are BOUND at load to
 * data/tenders.json and data/site-stats.json (the same open predicate
 * as build-site-stats.js: status OPEN/CLOSING_SOON with an unpassed
 * published deadline) — a hard-coded snapshot here drifted to
 * "13 open at 25 December 2026" while the register and the page
 * counters said 12. Never hard-code counts or dates in this file.
 * Stamped into dist by build-seo-pass.js (the hub regenerates at build
 * and the SEO pass strips source FAQPage nodes) and into committed
 * source by scripts/inject-tenders-aeo.js. */
const fs = require('fs');
const path = require('path');
const { isPast, publishedDeadline } = require('./deadline');

const ORIGIN = 'https://transformerpath.com';
const STATS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'site-stats.json'), 'utf8'));
const UPDATED = /^\d{4}-\d{2}-\d{2}$/.test(String(STATS.updated || '')) ? STATS.updated : '2026-12-15';
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DATE_LONG = Number(UPDATED.slice(8, 10)) + ' ' + MONTHS_LONG[Number(UPDATED.slice(5, 7)) - 1] + ' ' + UPDATED.slice(0, 4);
const TENDERS_DOC = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tenders.json'), 'utf8'));
const TENDERS = Array.isArray(TENDERS_DOC) ? TENDERS_DOC : (TENDERS_DOC.tenders || []);
const OPEN_COUNT = TENDERS.filter((t) => (t.status === 'OPEN' || t.status === 'CLOSING_SOON') && !isPast(publishedDeadline(t))).length;

const QA = [
  ['Where can I find open transformer tenders?',
   'The TransformerPath tender board lists tracked transformer and substation procurement notices sorted by closing time, each with buyer, country, deadline where the source states one, and a link to the official notice. Filter by region, country, product and scope grade; always confirm the current status and deadline with the issuing authority before bidding.'],
  ['What do confirmed, inferred and unknown transformer scope mean?',
   'Confirmed means the sourced notice explicitly states transformer supply or a transformer rating or quantity. Inferred means a substation or project notice where transformer scope is implied but count and MVA are not stated. Unknown means the source does not state enough to grade the scope. Unstated ratings, quantities and deadlines stay To confirm and are never guessed.'],
  ['Does TransformerPath host bid documents or accept bids?',
   'No. TransformerPath is a directory and intelligence platform, not a transformer factory or buyer. It does not host bid documents, accept bids or award contracts; each listing links to the official notice or issuing authority, where documents, eligibility and submission rules are published.'],
  ['How do I bid on a transformer tender listed here?',
   'Open the official notice linked from the listing, check eligibility, prequalification, technical schedules (rating, voltage, impedance, cooling, tests) and the submission deadline in the buyer portal, and submit through that portal. Verify ratings and delivery terms in the tender documents before quoting; listing on TransformerPath is informational only, not procurement endorsement or certification.'],
  ['What happens when a tender deadline passes?',
   'Closed notices leave the open list and are kept in the tracked register with their status and source, so awards and pipeline stages stay traceable. A deadline shown here reflects the sourced notice at its last check date; extensions and cancellations are published by the issuing authority and prevail over this summary.'],
  ['Can I export the tender register?',
   'Yes. The Tenders CSV on the Data page is a dated snapshot of the tracked register preserving confirmed, inferred or unknown scope per record; it is not a live feed. Buyers with a requirement instead of a published tender can post it anonymised on the free RFQ Board.'],
  ['How many transformer tenders are open right now?',
   'TransformerPath tracks ' + TENDERS.length + ' transformer tenders worldwide \u2014 ' + OPEN_COUNT + ' open at ' + DATE_LONG + ' \u2014 each with the buyer, country, deadline and a link to the official notice, and a scope grade (confirmed, inferred or unknown) so unstated ratings stay "to confirm" rather than guessed. Always confirm the deadline and documents with the issuing authority before bidding; notices change by amendment.']
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function blockHtml() {
  return '<!-- tenders-aeo:start -->\n<section data-tenders-aeo aria-label="Transformer tenders questions and answers" style="margin:18px 0">\n' +
    '<h2>Transformer tenders: questions and answers</h2>\n' +
    QA.map(([q, a]) => '<h3>' + esc(q) + '</h3>\n<p>' + esc(a) + '</p>').join('\n') +
    '\n<p>Browse <a href="/tenders/countries.html">tenders by country</a>, check <a href="/awards.html">contract awards</a>, ' +
    'export the <a href="/data.html">Tenders CSV</a>, or post a requirement on the <a href="/rfq.html">free RFQ Board</a>.</p>\n' +
    '</section>\n<!-- tenders-aeo:end -->';
}

function faqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': ORIGIN + '/tenders.html#tenders-faq',
    url: ORIGIN + '/tenders.html',
    dateModified: UPDATED,
    mainEntity: QA.map(([q, a]) => ({
      '@type': 'Question', name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
}

function schemaHtml() {
  return '<!-- tenders-aeo-schema:start -->\n<script type="application/ld+json">\n' +
    JSON.stringify(faqSchema(), null, 2) + '\n</script>\n<!-- tenders-aeo-schema:end -->';
}

const BLOCK_RE = /\n?<!-- tenders-aeo:start -->[\s\S]*?<!-- tenders-aeo:end -->/;
const SCHEMA_RE = /<!-- tenders-aeo-schema:start -->[\s\S]*?<!-- tenders-aeo-schema:end -->\n?/;

/* Idempotent stamp for tenders.html (source or dist). Block goes right
 * after the H1; build-seo-pass stamps citable-core afterwards so the
 * citable answer still leads and this Q&A sits below it. */
function stamp(html, rel) {
  if (rel !== 'tenders.html') return html;
  let out = String(html).replace(BLOCK_RE, '').replace(SCHEMA_RE, '');
  out = out.replace(/<\/head>/i, schemaHtml() + '\n</head>');
  if (!/<\/h1>/i.test(out)) throw new Error('no h1 in tenders.html');
  /* The AEO citable-core answer block owns the slot directly below the H1
   * (tests/aeo-citable-ugc.test.js); when it is present, this Q&A section
   * follows it instead of displacing it. */
  const citable = out.match(/(<\/h1>\n<!-- citable-core:start -->[\s\S]*?<!-- citable-core:end -->)/i);
  if (citable) {
    out = out.replace(citable[1], citable[1] + '\n' + blockHtml());
  } else {
    out = out.replace(/<\/h1>/i, '</h1>\n' + blockHtml());
  }
  return out;
}

module.exports = { QA, UPDATED, blockHtml, faqSchema, schemaHtml, stamp };
