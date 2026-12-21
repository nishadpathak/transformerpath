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
