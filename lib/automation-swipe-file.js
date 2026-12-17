'use strict';
/* lib/automation-swipe-file.js — TransformerPath Automation Swipe File.
 *
 * Lesson adapted from a social "steal my swipe file" lead-magnet post
 * (12+ automations, comment a keyword, artificial 24-hour scarcity and an
 * unverified dollar value). TransformerPath keeps the useful part — one
 * swipeable list of repeatable automations with trigger, steps and
 * guardrail — and drops the fake parts: no countdown, no invented value
 * or hours-saved claim, no comment/DM gate. The file is open on the page.
 *
 * Every entry maps to a real TransformerPath surface or routine and
 * carries an honest status. Statuses: 'Free to use', 'Free founding
 * list', 'Paid snapshot', 'Internal routine'. Nothing here is a product
 * certification or engineering sign-off, and payment never buys ranking
 * or evidence.
 */

const AUTOMATIONS = [
  {
    id: 'intel-sweep',
    name: 'Twice-daily Intel sweep',
    audience: 'Manufacturers, utilities, EPCs',
    trigger: 'Morning (Asia/GCC/Europe) and evening (Americas/late Europe) schedule',
    steps: ['Scan primary sources across regions and languages', 'Grade each item CONFIRMED or SUPPORTED with source and date', 'Publish, then verify live before claiming it is live'],
    guardrail: 'Competitor sites are leads only; every item is independently verified. Unstated MVA/kV/count stays unstated.',
    status: 'Free to use',
    href: '/intel.html',
  },
  {
    id: 'tender-triage',
    name: 'Tender scope triage',
    audience: 'Bid teams, suppliers',
    trigger: 'A tender notice lands in the register',
    steps: ['Dedupe notices and awards into one register', 'Grade transformer scope confirmed, inferred or unknown', 'Export a filtered shortlist with provenance'],
    guardrail: 'Inferred scope is labelled inferred, never presented as a confirmed transformer order. Free export is a shortlist; the full dated register is the paid snapshot.',
    status: 'Free to use',
    href: '/tools/tender-tracker/',
  },
  {
    id: 'rfq-readiness',
    name: 'RFQ readiness check',
    audience: 'Buyers, EPCs, consultants',
    trigger: 'Before you request quotes',
    steps: ['Enter rating, voltages, cooling and standards basis', 'Get a readiness tier and the exact clarification flags', 'Export the brief with unstated fields marked To confirm'],
    guardrail: 'Frequency, vector group and impedance are never assumed. An early or inferred scope can never score Ready to Quote.',
    status: 'Free to use',
    href: '/tools/rfq-readiness/',
  },
  {
    id: 'rfq-board',
    name: 'Anonymised RFQ board posting',
    audience: 'Buyers with a live requirement',
    trigger: 'An inquiry arrives by email',
    steps: ['Strip company, contact and enquiry identifiers', 'Post spec and deadline only', 'Route responses through the platform'],
    guardrail: 'TransformerPath is a platform, not a factory or buyer: posting never guarantees offers, and identities are never published.',
    status: 'Free to use',
    href: '/rfq.html',
  },
  {
    id: 'quote-equalizer',
    name: 'Quote equalization record',
    audience: 'Award committees, procurement',
    trigger: 'Two or more transformer quotes to compare',
    steps: ['Normalize price, losses and terms onto one basis', 'Flag mixed guaranteed-vs-typical loss bases', 'Export the audit record with provenance warnings'],
    guardrail: 'A mixed loss basis triggers a do-not-award warning. Pro is a waitlist until a real checkout and fulfilment exist.',
    status: 'Free to use',
    href: '/tools/quote-equalizer/',
  },
  {
    id: 'bid-evaluator',
    name: 'Bid evaluation with loss rates',
    audience: 'Utilities, EPCs',
    trigger: 'Evaluating bids beyond sticker price',
    steps: ['Enter bid price and no-load/load losses', 'Apply your own loss capitalisation rates', 'Compare evaluated cost, not just purchase price'],
    guardrail: 'Your rates, your assumptions: the tool shows its arithmetic and never invents a buyer rate.',
    status: 'Free to use',
    href: '/tools/bid-evaluator/',
  },
  {
    id: 'dga-interpreter',
    name: 'DGA first-look interpreter',
    audience: 'Asset engineers, service teams',
    trigger: 'A dissolved-gas result arrives',
    steps: ['Enter the gas values from the lab report', 'See the pattern against referenced IEC/IEEE methods', 'Escalate with trend, load and temperature context'],
    guardrail: 'One sample cannot diagnose a transformer. This is a first look, not a condition certification.',
    status: 'Free to use',
    href: '/tools/dga/',
  },
  {
    id: 'order-by-date',
    name: 'Order-by-date planner',
    audience: 'Project planners',
    trigger: 'A required energisation date is set',
    steps: ['Work back from the date using published lead times', 'See the latest safe order window', 'Flag where lead-time evidence is thin'],
    guardrail: 'Only published, dated lead-time evidence is used; where coverage is thin the planner says so instead of guessing.',
    status: 'Free to use',
    href: '/tools/order-by-date/',
  },
  {
    id: 'duty-checker',
    name: 'EU duty checker',
    audience: 'Importers, manufacturers',
    trigger: 'Shipping transformer cores into the EU',
    steps: ['Enter the core and shipment details', 'Estimate the incorporated-core safeguard exposure', 'Check the result against the current measure'],
    guardrail: 'An estimate for planning, not customs advice; verify against the live measure before shipping.',
    status: 'Free to use',
    href: '/tools/duty-checker/',
  },
  {
    id: 'ai-lab-spec-finder',
    name: 'AI Lab spec finder',
    audience: 'Engineers, buyers',
    trigger: 'You have MVA, kV, type or country, but no shortlist',
    steps: ['Enter the spec fragments you actually know', 'Get directory and country-hub routes that match', 'Check plant evidence before treating a listing as capability'],
    guardrail: 'Deterministic and rule-based, not generative AI: it routes and flags, it does not invent suppliers or ratings.',
    status: 'Free to use',
    href: '/ai-lab/',
  },
  {
    id: 'claim-listing',
    name: 'Directory claim and verification',
    audience: 'Manufacturers and suppliers',
    trigger: 'Your company is listed, or missing',
    steps: ['Claim the profile free and correct the facts', 'Add plant-level evidence with source and date', 'Optionally buy Featured or Verified visibility labour'],
    guardrail: 'Payment buys visibility or verification labour, never ranking, evidence grades or capability claims. Group maximums are never shown as plant capability.',
    status: 'Free to use',
    href: '/claim.html',
  },
  {
    id: 'daily-brief-review',
    name: 'Daily Brief and Quarterly Review',
    audience: 'Everyone who wants the signal, not the noise',
    trigger: 'Twice-daily Intel is more than you will read',
    steps: ['Join the Daily Brief founding list', 'Read the sample issue before any send exists', 'Use the Quarterly Review for the curated quarter'],
    guardrail: 'The email edition is a founding list and is not sending yet; no subscriber counts, open rates or send dates are claimed until they are real.',
    status: 'Free founding list',
    href: '/subscribe.html',
  },
];

const STATUSES = ['Free to use', 'Free founding list', 'Paid snapshot', 'Internal routine'];

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderCards(list) {
  return list.map(function (a, i) {
    return [
      '<article class="swipe-card" id="swipe-' + escapeHtml(a.id) + '">',
      '<h3>' + (i + 1) + '. ' + escapeHtml(a.name) + '</h3>',
      '<p class="swipe-meta"><strong>Status:</strong> ' + escapeHtml(a.status) +
        ' · <strong>For:</strong> ' + escapeHtml(a.audience) + '</p>',
      '<p><strong>Trigger:</strong> ' + escapeHtml(a.trigger) + '</p>',
      '<ol>' + a.steps.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ol>',
      '<p><strong>Guardrail:</strong> ' + escapeHtml(a.guardrail) + '</p>',
      '<p><a href="' + escapeHtml(a.href) + '">Open: ' + escapeHtml(a.name) + '</a></p>',
      '</article>',
    ].join('\n');
  }).join('\n');
}

function checklistText(list) {
  const lines = ['TransformerPath Automation Swipe File — 12 automations, no gate'];
  list.forEach(function (a, i) {
    lines.push((i + 1) + '. ' + a.name + ' [' + a.status + '] — trigger: ' + a.trigger +
      ' — https://transformerpath.com' + a.href);
  });
  lines.push('Guardrail for all 12: unstated stays To confirm; payment never buys ranking or evidence; informational reference, not a product certification.');
  return lines.join('\n');
}

module.exports = { AUTOMATIONS, STATUSES, renderCards, checklistText, escapeHtml };
