/* Partner Network referral codes.
 *
 * Codes look like TP plus 6–14 uppercase letters or digits. They are not
 * directory slugs: the underscore form ref_TP… is ignored by
 * companySlugFromReference. When a Checkout Session or Payment Link already
 * carries a lead id or listing slug, the partner code is appended as
 * ~ref_TP… so fulfilment can still read the original reference.
 */
'use strict';

const CODE_RE = /^TP[A-Z0-9]{6,14}$/;
const SUFFIX_RE = /~ref_(TP[A-Z0-9]{6,14})$/i;
const BARE_RE = /^ref_(TP[A-Z0-9]{6,14})$/i;

function cleanPartnerRef(value) {
  const raw = String(value || '').trim().toUpperCase();
  return CODE_RE.test(raw) ? raw : '';
}

function stripPartnerSuffix(value) {
  return String(value || '').replace(SUFFIX_RE, '');
}

function partnerRefFromReference(value) {
  const raw = String(value || '').trim();
  const suffix = raw.match(SUFFIX_RE);
  if (suffix) return cleanPartnerRef(suffix[1]);
  const bare = raw.match(BARE_RE);
  if (bare) return cleanPartnerRef(bare[1]);
  return cleanPartnerRef(raw);
}

function attachPartnerRef(existing, partnerRef) {
  const code = cleanPartnerRef(partnerRef);
  const base = stripPartnerSuffix(existing);
  if (!code) return base;
  if (!base) return 'ref_' + code;
  return base + '~ref_' + code;
}

function partnerRefFromSession(session) {
  if (!session || typeof session !== 'object') return '';
  const meta = session.metadata && typeof session.metadata === 'object' ? session.metadata : {};
  return cleanPartnerRef(meta.partner_ref) || partnerRefFromReference(session.client_reference_id);
}

module.exports = {
  CODE_RE: CODE_RE,
  cleanPartnerRef: cleanPartnerRef,
  stripPartnerSuffix: stripPartnerSuffix,
  partnerRefFromReference: partnerRefFromReference,
  attachPartnerRef: attachPartnerRef,
  partnerRefFromSession: partnerRefFromSession
};
