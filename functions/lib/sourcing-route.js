/* Server-side queue routing for the sourcing desk.
 * Used only by the admin export path. The tag is never written to a public
 * page, sitemap, llms.txt, or a browser script. Nothing is emailed.
 */
'use strict';

const ROUTE_TAG = 'route:elints';

function normalizeCountry(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ');
}

function isUaeDelivery(country) {
  const name = normalizeCountry(country);
  return name === 'united arab emirates' || name === 'uae' || name === 'u a e';
}

function queueRoute(country) {
  if (!isUaeDelivery(country)) {
    return { tag: null, public_teaser: true, verified_distribution: true };
  }
  return { tag: ROUTE_TAG, public_teaser: false, verified_distribution: false };
}

module.exports = {
  ROUTE_TAG: ROUTE_TAG,
  isUaeDelivery: isUaeDelivery,
  queueRoute: queueRoute
};
