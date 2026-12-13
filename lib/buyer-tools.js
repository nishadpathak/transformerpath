'use strict';
/* lib/buyer-tools.js — lead-time tracker freshness + quote equalizer.
 *
 * Lead-time figures are only as good as their source date: stale figures are
 * labelled, never silently presented as current. The quote equalizer uses
 * ONLY buyer-entered numbers (price, losses, energy cost, load factor,
 * discount rate, life) — TransformerPath invents no benchmark prices.
 */
function leadTimeFreshness(figure, todayIso) {
  const asOf = figure && (figure.asOfIso || figure.as_of || '');
  if (!figure || !figure.sourceUrl && !figure.source_url) {
    return { usable: false, label: 'No source on file — do not publish.' };
  }
  const m = String(asOf).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return { usable: false, label: 'No source date on file — do not publish as current.' };
  const src = Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1));
  const today = Date.parse(todayIso || new Date().toISOString().slice(0, 10));
  const months = Math.floor((today - src) / (30.44 * 864e5));
  return {
    usable: true, age_months: months,
    label: months <= 6 ? 'Current (sourced within 6 months)'
      : months <= 18 ? 'Dated — check before relying on it'
      : 'Stale — historical context only'
  };
}

/* Total owning cost per quote. All inputs buyer-supplied; missing loss data
 * yields price-only with an explicit caveat, never an assumed loss figure. */
function equalizeQuotes(quotes, assumptions) {
  const a = assumptions || {};
  const years = a.life_years, rate = a.discount_rate, priceKwh = a.energy_price_per_kwh;
  const loadFactor = a.load_factor;
  if (!(years > 0) || !(priceKwh >= 0)) {
    return { ok: false, error: 'life_years and energy_price_per_kwh are required buyer inputs.' };
  }
  const annuity = rate > 0 ? (1 - Math.pow(1 + rate, -years)) / rate : years;
  const rows = (quotes || []).map(q => {
    const hasLosses = q.no_load_loss_kw != null && q.load_loss_kw != null && loadFactor != null;
    const annualLossKwh = hasLosses
      ? (q.no_load_loss_kw + q.load_loss_kw * loadFactor * loadFactor) * 8760 : null;
    const lossCost = hasLosses ? annualLossKwh * priceKwh * annuity : null;
    return {
      supplier: q.supplier || null, currency: q.currency || null,
      price: q.price != null ? q.price : null,
      lead_time_weeks: q.lead_time_weeks != null ? q.lead_time_weeks : null,
      annual_loss_kwh: annualLossKwh,
      capitalised_loss_cost: lossCost,
      total_owning_cost: (q.price != null && lossCost != null) ? q.price + lossCost : null,
      caveat: hasLosses ? null : 'Loss data or load factor missing — price only, not comparable on total cost.'
    };
  });
  const comparable = rows.filter(r => r.total_owning_cost != null)
    .sort((x, y) => x.total_owning_cost - y.total_owning_cost);
  return { ok: true, assumptions: a, rows, ranked_suppliers: comparable.map(r => r.supplier),
    note: 'Ranking uses buyer-entered figures only; currencies must match before comparing.' };
}

module.exports = { leadTimeFreshness, equalizeQuotes };
