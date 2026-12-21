/* Break-even calculator — prospect-input arithmetic only.
 * Inputs are entered by the visitor, never stored or sent anywhere.
 * TransformerPath does not guarantee enquiries, orders, ranking or revenue.
 * Payment buys visibility and verification labour. */
'use strict';

var PILOT_PRICE_USD = 499;

function computeBreakeven(inputs) {
  var aov = Number(inputs && inputs.averageOrderValue);
  var marginPct = Number(inputs && inputs.grossMarginPct);
  var closePct = Number(inputs && inputs.closeRatePct);
  var wantedPerMonth = Number(inputs && inputs.enquiriesWantedPerMonth);
  if (!isFinite(aov) || aov <= 0 || !isFinite(marginPct) || marginPct <= 0 || marginPct > 100) {
    return null;
  }
  var profitPerOrder = aov * (marginPct / 100);
  var ordersToCoverPilot = PILOT_PRICE_USD / profitPerOrder;
  var result = {
    pilotPriceUsd: PILOT_PRICE_USD,
    profitPerOrder: profitPerOrder,
    ordersToCoverPilot: ordersToCoverPilot,
    coversMultiple: profitPerOrder / PILOT_PRICE_USD,
    enquiriesToCoverPilot: null,
    ordersFromWantedEnquiries: null
  };
  if (isFinite(closePct) && closePct > 0 && closePct <= 100) {
    result.enquiriesToCoverPilot = ordersToCoverPilot / (closePct / 100);
    if (isFinite(wantedPerMonth) && wantedPerMonth > 0) {
      result.ordersFromWantedEnquiries = wantedPerMonth * (closePct / 100);
    }
  }
  return result;
}

function fmtUsd(n) {
  return '$' + n.toLocaleString('en-US', { maximumFractionDigits: n < 100 ? 2 : 0 });
}
function fmtNum(n) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function renderShareCard(root, r) {
  // Screenshot-friendly result card: visitor's own arithmetic, TP branding,
  // no company rating/score, disclaimer on the card itself.
  var card = root.querySelector('[data-be-card]');
  if (!card) {
    card = document.createElement('div');
    card.setAttribute('data-be-card', '1');
    card.style.cssText = 'margin:18px 0 0;padding:22px;border-radius:16px;background:#0b1f3a;color:#fff;border:2px solid #f5a623;max-width:520px';
    root.appendChild(card);
  }
  if (!r) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  card.innerHTML =
    '<div style="font-size:.72rem;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#f5a623">TransformerPath · Break-even check</div>' +
    '<div style="font-size:1.9rem;font-weight:800;margin:10px 0 4px">' + fmtNum(r.ordersToCoverPilot) + ' orders</div>' +
    '<div style="line-height:1.55">to cover the $499 Marketing Partner pilot at my numbers — ' +
    fmtUsd(r.profitPerOrder) + ' gross profit per order' +
    (r.ordersToCoverPilot < 1 ? ', so one order covers it about ' + fmtNum(r.coversMultiple) + 'x' : '') + '.</div>' +
    '<div style="font-size:.8rem;line-height:1.55;margin-top:12px;color:#c9d6ea">Arithmetic on numbers I entered. TransformerPath does not guarantee enquiries, orders, ranking or revenue. Payment buys visibility and verification labour.</div>' +
    '<div style="font-weight:700;margin-top:12px">transformerpath.com/marketing-partner.html</div>' +
    '<div style="font-size:.82rem;margin-top:4px">Screenshot and share · Claim your free listing</div>';
}

function wireBreakeven(root) {
  if (!root) return;
  var out = root.querySelector('[data-be-output]');
  function read(name) {
    var el = root.querySelector('[data-be-input="' + name + '"]');
    return el ? el.value : '';
  }
  function update() {
    var r = computeBreakeven({
      averageOrderValue: read('aov'),
      grossMarginPct: read('margin'),
      closeRatePct: read('close'),
      enquiriesWantedPerMonth: read('wanted')
    });
    if (!r) {
      out.textContent = 'Enter your average order value and gross margin to see the arithmetic on your own numbers.';
      renderShareCard(root, null);
      return;
    }
    var lines = [
      'Gross profit per order at your inputs: ' + fmtUsd(r.profitPerOrder) + '.',
      'Orders to cover the $499 pilot: ' + fmtNum(r.ordersToCoverPilot) +
        (r.ordersToCoverPilot < 1
          ? ' — one order at your inputs covers the pilot about ' + fmtNum(r.coversMultiple) + 'x.'
          : '.')
    ];
    if (r.enquiriesToCoverPilot !== null) {
      lines.push('Enquiries to cover the pilot at your stated close rate: about ' +
        fmtNum(r.enquiriesToCoverPilot) + '.');
    }
    if (r.ordersFromWantedEnquiries !== null) {
      lines.push('Your wanted enquiries per month at your stated close rate would be about ' +
        fmtNum(r.ordersFromWantedEnquiries) + ' orders per month — your arithmetic, not a TransformerPath forecast.');
    }
    out.textContent = lines.join(' ');
    renderShareCard(root, r);
  }
  root.addEventListener('input', update);
  update();
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-breakeven-calculator]').forEach(wireBreakeven);
  });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { computeBreakeven: computeBreakeven, PILOT_PRICE_USD: PILOT_PRICE_USD };
}
