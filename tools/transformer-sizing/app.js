'use strict';
// Transformer sizing: from connected load to the next standard rating.
// Pure functions are shared by the page and the Node test.
// Preferred ratings in kVA (IEC 60076-1 practice, R10 series and common steps).
const STANDARD_KVA = [25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150,
  4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000, 25000, 31500, 40000, 50000, 63000, 80000, 100000, 125000, 160000, 200000, 250000];
function num(v) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : NaN; }
// Apparent power the transformer must carry at the design loading limit.
function requiredKva(i) {
  const kw = num(i.loadKw), pf = num(i.pf), demand = num(i.demandPct), growth = num(i.growthPct), limit = num(i.limitPct);
  if (!(kw > 0) || !(pf > 0 && pf <= 1) || !(demand > 0 && demand <= 100) || !(growth >= 0) || !(limit > 0 && limit <= 100)) return NaN;
  const demandKva = kw * (demand / 100) / pf;
  return demandKva * (1 + growth / 100) / (limit / 100);
}
// Smallest standard rating at or above the need; NaN when above the table.
function standardRating(kva) {
  if (!(kva > 0)) return NaN;
  const r = STANDARD_KVA.find(s => s >= kva - 1e-9);
  return r === undefined ? NaN : r;
}
function nextRating(kva) {
  const idx = STANDARD_KVA.indexOf(kva);
  return idx >= 0 && idx < STANDARD_KVA.length - 1 ? STANDARD_KVA[idx + 1] : NaN;
}
function ratedCurrent(sKva, uKv, phases) {
  const s = num(sKva), u = num(uKv);
  if (!(s > 0) || !(u > 0)) return NaN;
  return phases === 1 ? s / u : s / (Math.sqrt(3) * u);
}
function label(kva) { return kva >= 1000 ? +(kva / 1000).toFixed(3) + ' MVA' : kva + ' kVA'; }
function rfqLink(kva, hvKv, lvKv) {
  const q = new URLSearchParams();
  if (kva > 0) q.set('rating', label(kva));
  const hv = num(hvKv), lv = num(lvKv);
  if (hv > 0 && lv > 0) q.set('voltage', hv + '/' + lv + ' kV');
  const qs = q.toString();
  return '/rfq.html' + (qs ? '?' + qs : '') + '#part-rfq-form';
}
function size(i) {
  const phases = Number(i.phases) === 1 ? 1 : 3;
  const kw = num(i.loadKw), pf = num(i.pf), demand = num(i.demandPct);
  const demandKva = kw > 0 && pf > 0 && pf <= 1 && demand > 0 ? kw * demand / 100 / pf : NaN;
  const need = requiredKva(i);
  const rating = standardRating(need);
  const ambient = num(i.ambientC);
  return {
    phases, demandKva, need, rating,
    next: nextRating(rating),
    dayOneLoading: rating > 0 ? demandKva / rating : NaN,
    lvCurrent: ratedCurrent(rating, i.lvKv, phases),
    hvCurrent: ratedCurrent(rating, i.hvKv, phases),
    // IEC 60076-2 rise limits assume at most 40 °C ambient (30 °C monthly, 20 °C yearly average).
    hotSite: ambient > 40,
    ambientExcess: ambient > 40 ? ambient - 40 : 0,
    rfq: rfqLink(rating, i.hvKv, i.lvKv),
  };
}
const api = { STANDARD_KVA, requiredKva, standardRating, nextRating, ratedCurrent, label, rfqLink, size };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPSizing = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  function read() {
    const o = {};
    ['loadKw', 'pf', 'demandPct', 'growthPct', 'limitPct', 'hvKv', 'lvKv', 'phases', 'ambientC'].forEach(k => { const el = $(k); if (el) o[k] = el.value; });
    return o;
  }
  function render() {
    const r = size(read());
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('outDemand', Number.isFinite(r.demandKva) ? fmt(r.demandKva, 0) + ' kVA' : 'check the inputs');
    set('outNeed', Number.isFinite(r.need) ? fmt(r.need, 0) + ' kVA' : 'check the inputs');
    set('outRating', Number.isFinite(r.rating) ? label(r.rating) : (r.need > 0 ? 'above 250 MVA: split the load or ask a supplier' : '–'));
    set('outLoading', Number.isFinite(r.dayOneLoading) ? fmt(r.dayOneLoading * 100, 0) + ' % of rating on day one' : '–');
    set('outNext', Number.isFinite(r.next) ? label(r.next) : '–');
    set('outLv', Number.isFinite(r.lvCurrent) ? fmt(r.lvCurrent, 0) + ' A' : '–');
    set('outHv', Number.isFinite(r.hvCurrent) ? fmt(r.hvCurrent, 1) + ' A' : '–');
    set('outAmbient', r.hotSite
      ? 'Your maximum ambient is ' + fmt(r.ambientExcess, 0) + ' °C above the IEC 40 °C reference. Give the supplier your maximum, hottest-month average and yearly average ambient. IEC 60076-2 lowers the temperature-rise limits by the largest excess over 40, 30 and 20 °C, which can be more than ' + fmt(r.ambientExcess, 0) + ' °C.'
      : 'Within the IEC 60076-2 reference of 40 °C maximum ambient. Still state your site ambient in the inquiry.');
    const a = $('rfqLink'); if (a) a.href = r.rfq;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const f = $('sizing'); if (f) f.addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#sizing input, #sizing select').forEach(el => el.addEventListener('input', render));
    render();
  });
}
