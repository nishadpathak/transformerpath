/* Dist stamps for the Partner Network: referral script, footer link,
 * and empty Sponsored slots on guides, calculators and Daily Intel.
 */
'use strict';

const { hasScript, isExcluded } = require('./analytics-stamp');

const REF_TAG = '<script src="/tp-ref.js" defer></script>';
const SPONSOR_TAG = '<script src="/tp-sponsored.js" defer></script>';
const SLOT = '<aside class="tp-sponsored-slot" data-tp-sponsored-slot="empty" hidden aria-label="Sponsored placement"><p class="tp-sponsored-kicker">Sponsored</p></aside>';

function allowSponsored(rel) {
  const path = String(rel || '');
  return path === 'calculator.html' || path === 'intel.html' || path === 'subscribe.html' ||
    path.indexOf('guides/') === 0 || path.indexOf('intel/') === 0;
}

function ensurePartnerRef(html, rel) {
  const source = String(html || '');
  if (!/<\/body>/i.test(source)) return source;
  if (isExcluded(source, rel)) return source;
  if (hasScript(source, 'tp-ref.js')) return source;
  return source.replace(/<\/body>/i, REF_TAG + '\n</body>');
}

function footerHasPartners(html) {
  const footer = String(html || '').match(/<footer[\s\S]*?<\/footer>/i);
  return !!(footer && /href\s*=\s*["'][^"']*partners\.html/i.test(footer[0]));
}

function ensurePartnersFooter(html) {
  const source = String(html || '');
  if (footerHasPartners(source)) return source;
  if (/footer-col-label">BUSINESS<\/p>/i.test(source)) {
    return source.replace(
      /(<p class="footer-col-label">BUSINESS<\/p>)/i,
      '$1<a href="/partners.html">Partner Network</a>'
    );
  }
  if (/href\s*=\s*["'][^"']*affiliate-disclosure\.html["'][^>]*>Affiliate disclosure<\/a>/i.test(source)) {
    return source.replace(
      /(<a href="[^"]*affiliate-disclosure\.html">Affiliate disclosure<\/a>)/i,
      '$1<a href="/partners.html">Partner Network</a>'
    );
  }
  return source;
}

function ensureSponsoredSlot(html, rel) {
  const source = String(html || '');
  if (!allowSponsored(rel)) return source;
  let next = source;
  if (next.indexOf('data-tp-sponsored-slot') === -1) {
    if (/<\/main>/i.test(next)) next = next.replace(/<\/main>/i, SLOT + '\n</main>');
    else if (/id="main"/i.test(next) && /<\/div>\s*<footer/i.test(next)) {
      next = next.replace(/<\/div>\s*<footer/i, SLOT + '\n</div>\n<footer');
    } else if (/<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, SLOT + '\n</body>');
    }
  }
  if (!hasScript(next, 'tp-sponsored.js') && /<\/body>/i.test(next)) {
    next = next.replace(/<\/body>/i, SPONSOR_TAG + '\n</body>');
  }
  return next;
}

function stampPartnerNetwork(html, rel) {
  return ensureSponsoredSlot(ensurePartnersFooter(ensurePartnerRef(html, rel)), rel);
}

module.exports = {
  REF_TAG: REF_TAG,
  SPONSOR_TAG: SPONSOR_TAG,
  allowSponsored: allowSponsored,
  ensurePartnerRef: ensurePartnerRef,
  ensurePartnersFooter: ensurePartnersFooter,
  ensureSponsoredSlot: ensureSponsoredSlot,
  stampPartnerNetwork: stampPartnerNetwork
};
