/* lib/monetization-cta.js — contextual offer alignment (2026-12-17).
 *
 * One compact offer block stamped by build-seo-pass.js onto dist pages,
 * matched to the workflow the visitor is already in:
 *   tenders/awards/projects/markets -> Tenders CSV + Daily Brief founding list
 *   guides/explorer/calculator      -> Learning / Engineering Pro
 *   manufacturers/capability/events -> Verified Profile / sponsorship
 *   intel                           -> Daily Brief founding list + Tenders CSV
 *
 * Honesty rules:
 * - Prices are read from lib/paid-listings.js PAYMENT_LINKS; a CTA whose
 *   product is unconfigured (no amount/link) is omitted, never invented.
 * - Refund wording mirrors terms.html: a refund may be *requested* within
 *   14 days subject to the Terms (learning not substantially accessed;
 *   delivered digital books non-refundable). No blanket guarantee.
 * - The Daily Brief email edition is not yet sending (subscribe.html);
 *   copy says founding list / not yet sending, never "daily email".
 * - Verified is identity/contact verification labour, not IEC/IEEE
 *   product certification, and payment never buys ranking or evidence.
 * - Featured/Sponsored are subscriptions ($299/yr, $199/mo plus tax in
 *   config); only Learning/Pro/Verified/CSVs are called one-time here.
 */
'use strict';

const { PAYMENT_LINKS } = require('./paid-listings');

function price(key) {
  const p = PAYMENT_LINKS[key];
  if (!p || !p.url || !p.amountCents) return '';
  return '$' + Math.round(p.amountCents / 100).toLocaleString('en-US');
}

const REFUND_NOTE = 'One-time checkout. Refund requests within 14 days are handled under the ' +
  '<a href="/terms.html" style="color:var(--accent)">Terms — Refunds &amp; cancellation</a> ' +
  '(conditions apply; delivered digital files/books may be non-refundable).';

const BRIEF_NOTE = 'Free Daily Brief founding list — the email edition is in preparation and ' +
  'not yet sending; Daily Intel is published on the site now.';

function block(kind, heading, body, links) {
  var offerId = { dataset: 'tenders_csv_99', engineer: 'learning_199', supplier: 'verified_profile', intel: 'tenders_csv_99' }[kind] || '';
  return '<section data-tp-monetization="' + kind + '" data-offer-card="1" data-offer-id="' + offerId + '" aria-label="' + heading + '" ' +
    'class="container" style="margin-top:28px;padding:18px;border:1px solid var(--border);' +
    'border-radius:14px;background:var(--card)">' +
    '<h2 style="margin:0 0 8px;font-size:1.15rem">' + heading + '</h2>' +
    '<p style="margin:0 0 12px;color:var(--muted);line-height:1.55">' + body + '</p>' +
    '<p style="margin:0;display:flex;flex-wrap:wrap;gap:8px">' +
    links.map(function (l) {
      return '<a class="btn ' + (l.primary ? 'btn-amber' : 'btn-outline') + '" href="' + l.href + '"' + (l.offer ? ' data-offer-id="' + l.offer + '"' : '') + '>' + l.text + '</a>';
    }).join('') + '</p></section>';
}

function datasetBlock() {
  const tenders = price('csv_tenders');
  if (!tenders) return '';
  return block('dataset', 'Work this pipeline as a spreadsheet',
    'The Tenders CSV (' + tenders + ') is the full tender register as one filterable file — ' +
    'buyer, country, voltage, deadline, transformer scope status (confirmed / inferred / unknown), ' +
    'source and last-verified date per row. A free 10-row sample is on the data page before you pay. ' +
    REFUND_NOTE + ' ' + BRIEF_NOTE,
    [
      { href: '/data.html#csv_tenders', text: 'Tenders CSV — ' + tenders, primary: true, offer: 'tenders_csv_99' },
      { href: '/data.html', text: 'All data CSVs (directory, awards, bundle)', offer: 'data_csvs' },
      { href: '/subscribe.html', text: 'Join the free Daily Brief founding list' }
    ]);
}

function engineerBlock() {
  const learning = price('learning');
  const pro = price('engineering_pro');
  if (!learning && !pro) return '';
  const links = [];
  if (learning) links.push({ href: '/pricing.html#engineers', text: 'Learning — ' + learning, primary: true, offer: 'learning_199' });
  if (pro) links.push({ href: '/pricing.html#engineers', text: 'Engineering Pro — ' + pro, offer: 'engineering_pro_599' });
  links.push({ href: '/book/', text: 'Read the 26-chapter design book (Ch. 1 free)' });
  return block('engineer', 'Go deeper than this guide',
    'Learning (' + learning + ') is the structured 26-chapter design course with 11 interactive ' +
    '3D models and exercises; Engineering Pro (' + pro + ') adds the ongoing calculator/tool depth ' +
    'for practising engineers and consultants. Both are a single payment for 12 months, no auto-renewal. ' +
    REFUND_NOTE,
    links);
}

function supplierBlock() {
  const verified = price('verified_manufacturer');
  if (!verified) return '';
  return block('supplier', 'For manufacturers and component suppliers',
    'A Verified Profile (' + verified + ' one-time, covers 12 months, no auto-renewal) pays for ' +
    'identity and contact verification labour and a reviewed badge. It is not an IEC/IEEE product ' +
    'certification, and payment never buys ranking, evidence grade or capability claims — ' +
    'Featured and Sponsored placements are labelled. ' + REFUND_NOTE,
    [
      { href: '/verified.html', text: 'Verified Profiles — ' + verified, primary: true, offer: 'verified_profile' },
      { href: '/pricing.html', text: 'Featured, sponsorship and all pricing', offer: 'sponsorship' },
      { href: '/claim.html', text: 'Claim your free listing first' }
    ]);
}

function intelBlock() {
  const tenders = price('csv_tenders');
  const links = [{ href: '/subscribe.html', text: 'Join the free Daily Brief founding list', primary: true }];
  if (tenders) links.push({ href: '/data.html#csv_tenders', text: 'Tenders CSV — ' + tenders, offer: 'tenders_csv_99' });
  links.push({ href: '/tenders.html', text: 'Open transformer tenders' });
  return block('intel', 'Keep this intel coming',
    BRIEF_NOTE + (tenders
      ? ' Ready to work the pipeline now? The Tenders CSV (' + tenders + ', one-time) is the full ' +
        'register with buyer, voltage, deadline and scope status per row; free 10-row sample first.'
      : ''),
    links);
}

/* Which offer belongs on which dist page. Returns '' for pages that must
 * stay offer-free: pricing/checkout/claim/subscribe/data (they are the
 * offer), admin, auth, and noindex utility pages handled by caller. */
function ctaFor(rel) {
  const n = String(rel || '').split('\\').join('/');
  if (/^(pricing|data|subscribe|claim|claim-profile|verified|sponsor|checkout|admin|login|account|me|dashboard)/.test(n)) return '';
  if (n === 'intel.html' || /^intel\//.test(n)) return intelBlock();
  if (n === 'tenders.html' || n === 'awards.html' || n === 'projects.html' ||
      /^tenders\//.test(n) || /^projects\//.test(n) ||
      n === 'markets.html' || /^markets\//.test(n)) return datasetBlock();
  if (/^guides\/[^/]+\/index\.html$/.test(n) ||
      n === 'explorer.html' || n === 'calculator.html' || n === 'power3d.html') return engineerBlock();
  if (n === 'manufacturers.html' || /^manufacturers\//.test(n) ||
      n === 'events.html' || /^events\//.test(n) ||
      n === 'components.html' || /^components\//.test(n)) return supplierBlock();
  return '';
}

function stampCta(html, rel) {
  const cta = ctaFor(rel);
  let out = String(html || '').replace(/<section data-tp-monetization=[\s\S]*?<\/section>/g, '');
  if (!cta) return out;
  /* Sit directly above the related-links block when present, else end of main. */
  const relatedAt = out.indexOf('<section data-tp-seo="related"');
  if (relatedAt >= 0) return out.slice(0, relatedAt) + cta + out.slice(relatedAt);
  if (/<\/main>/i.test(out)) return out.replace(/<\/main>/i, cta + '</main>');
  return out.replace(/<\/body>/i, cta + '</body>');
}

module.exports = { ctaFor: ctaFor, stampCta: stampCta, price: price };
