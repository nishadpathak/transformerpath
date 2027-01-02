'use strict';
// Harmonic loss factor (IEEE C57.110), K-factor and the load a standard transformer can carry.
// Pure functions are shared by the page and the Node test.
const ORDERS = [1, 3, 5, 7, 9, 11, 13, 17, 19, 23, 25];
const PRESETS = {
  linear: {},
  // Theoretical six-pulse converter: Ih = I1 / h. Measured spectra are usually different.
  sixpulse: { 5: 20, 7: 14.3, 11: 9.1, 13: 7.7, 17: 5.9, 19: 5.3, 23: 4.3, 25: 4 },
  // Theoretical twelve-pulse converter: orders 12n ± 1 only.
  twelvepulse: { 11: 9.1, 13: 7.7, 23: 4.3, 25: 4 },
};
function num(v) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : NaN; }
// spectrum: {order: percent of fundamental}. The fundamental is 100 %.
function analyse(spectrum, eddyPct, ratingKva) {
  const pec = num(eddyPct) / 100;
  if (!(pec >= 0)) return null;
  let sum = 1, weighted = 1;
  for (const [order, pct] of Object.entries(spectrum || {})) {
    const h = Number(order), a = pct === '' || pct == null ? 0 : num(pct) / 100;
    if (h === 1) continue;
    if (!(a >= 0)) return null;
    sum += a * a; weighted += a * a * h * h;
  }
  const fhl = weighted / sum;
  const maxPu = Math.min(1, Math.sqrt((1 + pec) / (1 + fhl * pec)));
  const kva = num(ratingKva);
  return { fhl, thd: Math.sqrt(sum - 1), maxPu, deratedKva: kva > 0 ? kva * maxPu : NaN };
}
const api = { ORDERS, PRESETS, analyse };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPHarmonics = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  function render() {
    const spec = {};
    ORDERS.slice(1).forEach(h => { spec[h] = $('h' + h).value; });
    const r = analyse(spec, $('eddyPct').value, $('ratingKva').value);
    $('outThd').textContent = r ? fmt(r.thd * 100, 1) + ' %' : '–';
    $('outK').textContent = r ? fmt(r.fhl, 2) : '–';
    $('outPu').textContent = r ? fmt(r.maxPu * 100, 1) + ' % of rated current' : '–';
    $('outKva').textContent = r && Number.isFinite(r.deratedKva) ? fmt(r.deratedKva, 0) + ' kVA' : '–';
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('harm').addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#harm input').forEach(el => el.addEventListener('input', () => { $('preset').value = 'custom'; render(); }));
    $('preset').addEventListener('change', () => {
      const p = PRESETS[$('preset').value];
      if (p) ORDERS.slice(1).forEach(h => { $('h' + h).value = p[h] || ''; });
      render();
    });
    render();
  });
}
