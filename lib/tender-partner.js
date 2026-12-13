/* Link for the tender alert call to action on product and country pages.
 *
 * The board at /tenders.html saves the search in the browser and shares it
 * as a query string. Email alerts stay on the existing Intel watchlist
 * function. An external partner URL can replace TENDER_PARTNER_URL when one
 * is confirmed. An http(s) value is marked rel="sponsored noopener". A site
 * path is not.
 */
'use strict';

const TENDER_PARTNER_URL = '/tenders.html#tp-saved-searches';

function isExternal(url) {
  return /^https?:\/\//i.test(String(url || ''));
}

function partnerRel(url) {
  return isExternal(url) ? 'sponsored noopener' : '';
}

function escAttr(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function ctaHtml(url) {
  const href = url || TENDER_PARTNER_URL;
  const rel = partnerRel(href);
  const extra = rel ? ' target="_blank" rel="' + rel + '"' : '';
  return '<aside class="tender-cta" data-tender-cta="1">' +
    '<p class="tender-cta-title">Saved tender searches</p>' +
    '<p>TransformerPath publishes the public notices on this page and stays an independent record of them. Save a region, country, voltage or MVA class, equipment type, and keyword on the tender board. The search stays in this browser, and the address can be shared.</p>' +
    '<a class="btn btn-amber" href="' + escAttr(href) + '"' + extra + '>Open saved tender searches</a>' +
    '</aside>';
}

module.exports = {
  TENDER_PARTNER_URL: TENDER_PARTNER_URL,
  isExternal: isExternal,
  partnerRel: partnerRel,
  ctaHtml: ctaHtml
};
