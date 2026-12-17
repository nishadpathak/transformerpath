'use strict';
/* lib/free-sample-outreach.js — free profile sample gate for
 * TransformerPath Featured/Verified sales (2026-12-17).
 *
 * Adapted, paraphrased, from a make-money-with-AI video lesson: pick one
 * path, do the honest math to a monthly target, find clients who already
 * spend, and earn the reply with a free sample before pitching. On TP the
 * sample is a free improved-profile brief: sourced capability facts with
 * source + date beside each rating, plant-vs-group maximums separated,
 * missing items marked "To confirm", and the free claim link.
 *
 * TransformerPath corrections, not copied:
 * - No invented traffic, leads, testimonials or before/after metrics in
 *   the sample; no fake/simulated sample results or checkout.
 * - Payment buys visibility/verification labour, never ranking, evidence
 *   grade or capability claims (vendor-neutral).
 * - Email-only contact. No phone/WhatsApp route, no ad spend.
 * - Cold outreach stays gated until SPF/DMARC are published and the
 *   claim-pilot cap is explicitly approved; inbound replies go first.
 * - Refund wording stays conditional as in Terms (request within 14 days
 *   if learning material was not substantially accessed; delivered digital
 *   files may be non-refundable).
 */

/* Verified live prices (lib/paid-listings.js, pricing page). One-time is
 * not recurring; Verified covers 12 months with no auto-renewal. */
const OFFERS = [
  { key: 'featured', label: 'Featured', priceUsd: 299, period: 'year',
    note: '$299/yr plus tax where applicable' },
  { key: 'verified', label: 'Verified', priceUsd: 499, period: 'one-time-12mo',
    note: '$499 one-time, covers 12 months, no auto-renewal, plus tax where applicable' },
  { key: 'bundle', label: 'Featured + Verified bundle', priceUsd: 699,
    period: 'year', note: '$699/yr plus tax where applicable (saves $99)' },
  { key: 'learning', label: 'Learning', priceUsd: 199, period: 'one-time-12mo',
    note: '$199, 12 months access, no auto-renewal' },
  { key: 'engineering-pro', label: 'Engineering Pro', priceUsd: 599,
    period: 'one-time-12mo', note: '$599, 12 months access, no auto-renewal' },
  { key: 'tenders-csv', label: 'Tenders CSV', priceUsd: 99, period: 'one-time',
    note: '$99 one-time, dated snapshot' },
  { key: 'component-sponsor', label: 'Component Sponsor', priceUsd: 199,
    period: 'month', note: '$199/mo' },
];

const MIN_SOURCED_FACTS = 3;

const VENDOR_NEUTRAL_NOTICE =
  'TransformerPath is a directory and intelligence platform, not a ' +
  'transformer factory or buyer. Payment buys visibility and ' +
  'verification labour only — never ranking, evidence grade or ' +
  'capability claims. Listing is not a product certification.';

function sourcedFactCount(prospect) {
  if (Array.isArray(prospect.sourcedFacts)) {
    return prospect.sourcedFacts.filter(
      (f) => f && f.value && f.source && f.date).length;
  }
  const n = Number(prospect.sourcedFactsCount);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * Gate a prospect for a free profile sample.
 * @param {object} prospect
 * @param {string} [prospect.name]
 * @param {boolean} [prospect.inbound] they contacted TP first
 * @param {string} [prospect.alreadySpendingEvidence] e.g. exhibitor list,
 *   tender bidder/awardee, paid directory/magazine presence (stated, sourced)
 * @param {Array|number} [prospect.sourcedFacts] facts with source+date,
 *   or prospect.sourcedFactsCount
 * @param {string} [prospect.contactRoute] 'email' is the only allowed route
 * @param {boolean} [prospect.optOutPresent] opt-out/suppression line ready
 * @param {boolean} [prospect.cold] cold outreach (not a reply)
 * @param {boolean} [prospect.senderReady] SPF/DMARC published AND explicit
 *   claim-pilot cap approved (required for cold)
 * @param {object} [prospect.tactics] { inventedMetrics, rankingPromise,
 *   phoneOrWhatsApp, needsAdSpend, deceptiveSample }
 * @returns {{name:string, verdict:string, reasons:string[], missing:string[]}}
 *   verdict: 'sample-ready' | 'research-first' | 'park' | 'reject'
 */
function evaluateProspect(prospect) {
  const p = prospect || {};
  const t = p.tactics || {};
  const name = p.name || 'Unnamed prospect';
  const reasons = [];
  const missing = [];

  const rejectReasons = [];
  if (t.inventedMetrics) {
    rejectReasons.push('Sample would invent traffic/leads/testimonials; ' +
      'TP samples show sourced facts only.');
  }
  if (t.rankingPromise) {
    rejectReasons.push('Ranking/evidence promise breaks vendor neutrality; ' +
      'payment buys visibility/verification labour only.');
  }
  if (t.phoneOrWhatsApp || (p.contactRoute && p.contactRoute !== 'email')) {
    rejectReasons.push('Phone/WhatsApp route; TP outreach is email-only.');
  }
  if (t.needsAdSpend) {
    rejectReasons.push('Needs ad spend; TP marketing is free-tools only.');
  }
  if (t.deceptiveSample) {
    rejectReasons.push('Simulated/fake sample results; real sourced sample ' +
      'or nothing.');
  }
  if (rejectReasons.length) {
    return { name, verdict: 'reject', reasons: rejectReasons,
      missing: ['honest, email-only, vendor-neutral sample'] };
  }

  const inbound = !!p.inbound;
  const spending = typeof p.alreadySpendingEvidence === 'string' &&
    p.alreadySpendingEvidence.trim() !== '';
  if (inbound) {
    reasons.push('Inbound listing request — sample goes in the reply first.');
  } else if (spending) {
    reasons.push('Already-spending evidence: ' +
      p.alreadySpendingEvidence.trim());
  } else {
    reasons.push('No inbound request and no already-spending evidence ' +
      '(exhibitor, tender bidder/awardee, paid directory/magazine ' +
      'presence). Proven spenders first; cold lists last.');
    missing.push('already-spending evidence or an inbound request');
  }

  const facts = sourcedFactCount(p);
  if (facts >= MIN_SOURCED_FACTS) {
    reasons.push(facts + ' sourced facts (source + date) for the sample.');
  } else {
    missing.push('at least ' + MIN_SOURCED_FACTS +
      ' public sourced facts with source + date (have ' + facts + ')');
  }

  if (p.contactRoute === 'email') {
    reasons.push('Email contact route.');
  } else {
    missing.push('email contact route');
  }
  if (!p.optOutPresent) missing.push('opt-out/suppression line');
  if (p.cold && !p.senderReady) {
    missing.push('sender readiness for cold outreach (SPF/DMARC published ' +
      'and explicit claim-pilot cap approved)');
    reasons.push('Cold outreach is gated; inbound replies are not.');
  }

  let verdict;
  if (!inbound && !spending) verdict = 'park';
  else if (missing.length) verdict = 'research-first';
  else verdict = 'sample-ready';
  return { name, verdict, reasons, missing };
}

/**
 * Build the free sample brief. Echoes stated, sourced facts only; anything
 * unstated stays "To confirm". Plant and group maximums are never merged.
 * @param {object} input { company, claimUrl, facts:[{label,value,scope,
 *   source,date}], missing:[string] }
 */
function buildSampleBrief(input) {
  const b = input || {};
  const company = b.company || 'To confirm';
  const facts = (Array.isArray(b.facts) ? b.facts : [])
    .filter((f) => f && f.label && f.value && f.source && f.date);
  const toConfirm = (Array.isArray(b.missing) ? b.missing : [])
    .filter((m) => typeof m === 'string' && m.trim() !== '');
  if (!facts.some((f) => f.scope === 'plant')) {
    toConfirm.push('plant-level maximum (MVA/kV) — a group maximum is ' +
      'not plant evidence');
  }
  if (!facts.length) toConfirm.push('sourced capability facts');

  const lines = [
    'Free profile sample — ' + company,
    '',
    'What TransformerPath can already source about this company:',
  ];
  if (facts.length) {
    for (const f of facts) {
      const scope = f.scope === 'plant' ? 'plant evidence'
        : f.scope === 'group' ? 'group-wide maximum (not plant evidence)'
        : 'scope to confirm';
      lines.push('- ' + f.label + ': ' + f.value + ' (' + scope +
        '; source: ' + f.source + ', ' + f.date + ')');
    }
  } else {
    lines.push('- To confirm — no sourced facts stated yet.');
  }
  lines.push('', 'Still to confirm (never guessed):');
  for (const m of toConfirm) lines.push('- ' + m + ': To confirm');
  lines.push('',
    'Claim the free profile to correct or complete it: ' +
      (b.claimUrl || 'To confirm'),
    'Optional paid labour after claiming: Featured $299/yr, Verified ' +
      '$499 one-time (12 months, no auto-renewal), or both $699/yr — ' +
      'plus tax where applicable.',
    VENDOR_NEUTRAL_NOTICE,
    'Reply to opt out and we will not contact you again.');
  return { company, facts, toConfirm, text: lines.join('\n') };
}

/**
 * Honest math: units needed to average a monthly revenue target, using
 * verified prices. Annual/one-time offers are spread over 12 months;
 * that is an average, not recurring revenue.
 */
function revenueMath(monthlyTargetUsd) {
  const target = Number(monthlyTargetUsd) > 0 ? Number(monthlyTargetUsd) : 1000;
  return OFFERS.map((o) => {
    const monthlyValue = o.period === 'month' ? o.priceUsd : o.priceUsd / 12;
    const exact = target / monthlyValue;
    return {
      key: o.key, label: o.label, priceUsd: o.priceUsd, period: o.period,
      note: o.note, monthlyTargetUsd: target,
      unitsExact: Math.round(exact * 10) / 10,
      unitsNeeded: Math.ceil(exact),
    };
  });
}

module.exports = {
  OFFERS, MIN_SOURCED_FACTS, VENDOR_NEUTRAL_NOTICE,
  evaluateProspect, buildSampleBrief, revenueMath,
};
