'use strict';
/* lib/painkiller-gate.js — build / test-first / park gate for new
 * TransformerPath bets (2026-12-17).
 *
 * Adapted, paraphrased, from a one-person-business video lesson: ask
 * (1) what should we actually sell — a painkiller, not a vitamin; people
 * pay to make/save money, save time, or gain status; (2) where is the
 * unfair advantage, and does it overlap the pain; (3) will anyone
 * actually pay — design the cheapest test that earns one real payment
 * within 7 days, do the first 10 by hand; then red-team the answer
 * ("why does this fail, where are we kidding ourselves?").
 *
 * TransformerPath corrections, not copied:
 * - No deceptive "simulated checkout" / fake card capture. A payment
 *   test must use a real, configured checkout for a real deliverable,
 *   or an explicitly labelled waitlist/founding list. A bet whose test
 *   is deceptive is rejected outright.
 * - No invented demand. Evidence is counted only from stated inputs
 *   (real payments, real inbound requests); unknowns stay unknown.
 * - Vendor-neutral: status/visibility payment never buys ranking,
 *   evidence grade, or capability claims.
 * - Free tools only; a test that needs ad spend is flagged, not assumed.
 */

const PAYS_FOR = ['money', 'time', 'status'];

/* The three questions, in order, for the weekly reverse-prompting routine
 * (docs/autonomous-routines.md). Wording is ours; the pushback question is
 * the video's bonus prompt, kept because it is the mechanism. */
const THREE_QUESTIONS = [
  'What should TransformerPath actually sell next: which observable, ' +
    'worsening pain in the transformer industry do people already pay ' +
    'someone else to solve (check consultant/service menus and inbound ' +
    'email, not our feature list)? Rank by willingness to pay.',
  'Where is TransformerPath unfairly advantaged (evidence-graded, ' +
    'vendor-neutral directory + twice-daily Intel + engineering/Learn ' +
    'in one place), and does that edge overlap the pain above? If ' +
    'they do not overlap, say so.',
  'Will anyone actually pay: what is the cheapest honest test that ' +
    'earns one real payment within 7 days, who are the first 10 people ' +
    'to contact by hand, and what exactly do we ask them to pay for?',
];
const PUSHBACK_QUESTION =
  'Now push back on me. Tell me why this fails. Where am I kidding myself?';

/**
 * Evaluate a proposed bet/offer.
 * @param {object} bet
 * @param {string} bet.name
 * @param {string[]} [bet.paysFor] subset of money|time|status
 * @param {boolean} [bet.painWorsening] pain is getting worse, not better
 * @param {boolean} [bet.edgeOverlap] TP edge is why this pain is solved better here
 * @param {object} [bet.evidence] { payments:number, inboundRequests:number }
 * @param {object} [bet.test] { days:number, realPaymentPath:boolean,
 *   deceptive:boolean, needsAdSpend:boolean, firstTenByHand:boolean }
 * @param {boolean} [bet.redTeamDone]
 * @returns {{name:string, kind:string, verdict:string, reasons:string[],
 *   missing:string[]}} verdict: 'build' | 'test-first' | 'park' | 'reject'
 */
function evaluateBet(bet) {
  const b = bet || {};
  const reasons = [];
  const missing = [];
  const paysFor = (Array.isArray(b.paysFor) ? b.paysFor : [])
    .filter((p) => PAYS_FOR.includes(p));
  const payments = Number(b.evidence && b.evidence.payments) || 0;
  const inbound = Number(b.evidence && b.evidence.inboundRequests) || 0;
  const test = b.test || {};

  if (test.deceptive) {
    return {
      name: b.name || 'Unnamed bet',
      kind: 'unknown',
      verdict: 'reject',
      reasons: ['Test is deceptive (simulated checkout / fake capture); ' +
        'TransformerPath tests use real checkout or a labelled waitlist only.'],
      missing: ['honest payment test'],
    };
  }

  const kind = paysFor.length ? 'painkiller-candidate' : 'vitamin';
  if (!paysFor.length) {
    reasons.push('Pays for none of money, time or status — a vitamin. ' +
      'Nice-to-have breadth is parked behind distribution and sales.');
    missing.push('money/time/status payoff');
  } else {
    reasons.push('Pays for: ' + paysFor.join(', ') + '.');
  }
  if (!b.painWorsening) missing.push('evidence the pain is worsening');
  if (!b.edgeOverlap) {
    missing.push('unfair-advantage overlap');
    reasons.push('No stated overlap between the pain and TP edge ' +
      '(neutral evidence + Intel + engineering); pain alone is a market, ' +
      'edge alone is a resume.');
  }
  if (!payments && !inbound) {
    missing.push('demand evidence (a real payment or inbound request)');
    reasons.push('No payment and no inbound request yet — opinion is not demand.');
  } else {
    reasons.push('Demand evidence: ' + payments + ' payment(s), ' +
      inbound + ' inbound request(s).');
  }
  if (!test.realPaymentPath) missing.push('real payment path (configured checkout)');
  if (!(Number(test.days) > 0 && Number(test.days) <= 7)) {
    missing.push('cheapest test within 7 days');
  }
  if (!test.firstTenByHand) missing.push('first 10 contacted by hand');
  if (test.needsAdSpend) {
    missing.push('free-only route (no ad spend)');
    reasons.push('Test needs ad spend; TP marketing is free-tools only.');
  }
  if (!b.redTeamDone) {
    missing.push('red-team pushback (' + PUSHBACK_QUESTION + ')');
  }

  let verdict;
  if (kind === 'vitamin' || test.needsAdSpend) verdict = 'park';
  else if (!payments && !inbound) verdict = 'test-first';
  else if (missing.length) verdict = 'test-first';
  else verdict = 'build';

  if (verdict === 'test-first') {
    reasons.push('Sell before building more: run the 7-day, first-10-by-hand ' +
      'test; build only what the payment proves.');
  }
  if (verdict === 'build') {
    reasons.push('Painkiller with demand evidence, edge overlap, honest ' +
      'payment path and red-team done — build, then measure visitors -> ' +
      'claims -> sales.');
  }
  return { name: b.name || 'Unnamed bet', kind, verdict, reasons, missing };
}

module.exports = { evaluateBet, THREE_QUESTIONS, PUSHBACK_QUESTION, PAYS_FOR };
