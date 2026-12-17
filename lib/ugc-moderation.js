'use strict';
/* Selective, moderated UGC gate. Broad unmoderated UGC is NOT required
 * for AEO and would hurt authority in heavy electrical engineering:
 * unverified MVA ratings, ambiguous tender scope or loose DGA/test
 * interpretations must never enter citable answers as verified fact.
 * Structured contributions help only behind editorial review, source
 * verification and explicit provenance labels. Deterministic: unknowns
 * are named in `missing`, never guessed. Payment/Verified status must
 * never influence a moderation outcome. */

const LABELS = {
  rfq: 'User-supplied inquiry summary — reviewed and redacted; ratings are buyer-stated, not verified',
  correction: 'Corrected record — checked against a cited source',
  directory: 'Directory submission — reviewed against a cited source',
  editorial: 'Editorial',
  contributed: 'Contributed',
  sponsored: 'Sponsored',
  workspace: 'Private workspace revision — not public, not indexed',
  profile: 'Professional profile — published with consent after credential verification; contact details not public',
  question: 'Community question — moderated; answers labelled by provenance, not verified engineering advice',
  listing: 'Product/service listing — supplier-stated specifications, not verified or certified',
  document: 'Knowledge document — contributor-supplied, reviewed; rights and source stated',
};
const ARTICLE_LABELS = ['editorial', 'contributed', 'sponsored'];

function result(verdict, missing, label, reasons) {
  return { verdict, missing: missing || [], label: label || null, reasons: reasons || [] };
}

/* input: { type, hasSource, reviewed, anonymised, label,
 *          publicContact, paidStatusInfluences, claimsVerified,
 *          claimsEndorsement, wantsPublic }
 * verdicts: publish-labelled | review | park | reject | private */
function evaluateUgcSubmission(input) {
  const i = input || {};
  const type = typeof i.type === 'string' ? i.type.trim().toLowerCase() : '';
  if (!type) return result('park', ['type'], null, ['Submission type not stated — never guessed.']);
  if (i.paidStatusInfluences) {
    return result('reject', [], null, ['Paid/Verified status must not influence moderation or ranking.']);
  }

  if (type === 'rfq') {
    if (i.publicContact) {
      return result('reject', [], null, ['Buyer contact details must never appear on a public RFQ card.']);
    }
    const missing = [];
    if (!i.reviewed) missing.push('editorial review');
    if (!i.anonymised) missing.push('anonymisation/redaction');
    if (missing.length) return result('review', missing, LABELS.rfq,
      ['Public card only after review and anonymisation; specs stay user-supplied inquiry data, not verified engineering or certification.']);
    return result('publish-labelled', [], LABELS.rfq,
      ['Reviewed and anonymised; buyer-stated ratings remain unverified.']);
  }

  if (type === 'correction' || type === 'directory') {
    if (!i.hasSource) {
      return result('park', ['source'], LABELS[type],
        ['Corrections and directory submissions require a cited source; never auto-publish.']);
    }
    if (!i.reviewed) {
      return result('review', ['editorial review'], LABELS[type],
        ['Checked against the cited source before any record changes.']);
    }
    return result('publish-labelled', [], LABELS[type], ['Source-checked and reviewed.']);
  }

  if (type === 'article' || type === 'contributed') {
    if (i.claimsEndorsement) {
      return result('reject', [], null, ['Sponsored/contributed content is never an endorsement.']);
    }
    if (i.claimsVerified && !i.hasSource) {
      return result('reject', ['source'], null,
        ['Unverified MVA/DGA/test claims must not be presented as verified.']);
    }
    const label = typeof i.label === 'string' ? i.label.trim().toLowerCase() : '';
    const missing = [];
    if (!ARTICLE_LABELS.includes(label)) missing.push('Editorial/Contributed/Sponsored label');
    if (!i.reviewed) missing.push('editorial review');
    if (missing.length) return result('review', missing,
      ARTICLE_LABELS.includes(label) ? LABELS[label] : null,
      ['Contributed content publishes only reviewed and labelled.']);
    return result('publish-labelled', [], LABELS[label],
      ['Reviewed; label shown; acceptance is not endorsement.']);
  }

  if (type === 'professional-profile' || type === 'profile') {
    if (i.publicContact) {
      return result('reject', [], null, ['Personal contact details must never appear on a public profile.']);
    }
    if (!i.wantsPublic) return result('private', [], LABELS.profile,
      ['Profiles are private by default; public listing is opt-in only.']);
    const missing = [];
    if (!i.consent) missing.push('explicit publication consent');
    if (!i.credentialsVerified) missing.push('credential verification');
    if (!i.reviewed) missing.push('editorial review');
    if (missing.length) return result('review', missing, LABELS.profile,
      ['No profile publishes until consent, credentials and review are complete; no expert is named on unverified claims.']);
    return result('publish-labelled', [], LABELS.profile, ['Consented and credential-verified.']);
  }

  if (type === 'community-question' || type === 'question') {
    if (i.claimsVerified && !i.hasSource) {
      return result('reject', ['source'], null,
        ['Unverified ratings or test interpretations must not publish as verified fact.']);
    }
    if (!i.reviewed) return result('review', ['moderation'], LABELS.question,
      ['Community questions publish only after moderation; there is no unmoderated forum.']);
    return result('publish-labelled', [], LABELS.question, ['Moderated; provenance label shown.']);
  }

  if (type === 'product-listing' || type === 'listing') {
    if (i.claimsEndorsement) {
      return result('reject', [], null, ['A listing is never an endorsement or certification.']);
    }
    const missing = [];
    if (!i.hasSource) missing.push('supplier source/specification');
    if (!i.reviewed) missing.push('editorial review');
    if (missing.length) return result('review', missing, LABELS.listing,
      ['Listings publish reviewed, with supplier-stated specifications labelled as such.']);
    return result('publish-labelled', [], LABELS.listing, ['Reviewed; specifications remain supplier-stated.']);
  }

  if (type === 'document' || type === 'knowledge-document') {
    const missing = [];
    if (!i.hasSource) missing.push('source');
    if (!i.rightsConfirmed) missing.push('rights confirmation');
    if (missing.length) return result('park', missing, LABELS.document,
      ['Documents need a stated source and confirmation the submitter may share them.']);
    if (!i.reviewed) return result('review', ['editorial review'], LABELS.document,
      ['Reviewed before entering the knowledge library.']);
    return result('publish-labelled', [], LABELS.document, ['Source, rights and review complete.']);
  }

  if (type === 'workspace') {
    if (i.wantsPublic) {
      return result('reject', [], LABELS.workspace,
        ['Workspace revisions stay private to the browser/account — never public or indexable UGC.']);
    }
    return result('private', [], LABELS.workspace, ['Private workflow data, not public content.']);
  }

  return result('park', ['recognised type'], null,
    ['Unknown submission type "' + type + '" — parked, never guessed.']);
}

module.exports = { evaluateUgcSubmission, LABELS, ARTICLE_LABELS };
