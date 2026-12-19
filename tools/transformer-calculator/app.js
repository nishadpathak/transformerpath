'use strict';
/* Transformer rating calculator — pure arithmetic from the user's own inputs.
   Nothing is sent or saved. Formulas follow the textbook relations used with
   IEC 60076-1 (rated current, short-circuit impedance) and IEC 60076-8
   (voltage drop at load). Results are estimates, not a design check. */
const SQRT3 = Math.sqrt(3);
const CURRENCIES = Object.freeze({
  USD: 'US dollars', AED: 'UAE dirhams', EUR: 'euros', GBP: 'British pounds', INR: 'Indian rupees',
  SAR: 'Saudi riyals', QAR: 'Qatari riyals', OMR: 'Omani rials', KWD: 'Kuwaiti dinars', BHD: 'Bahraini dinars',
});
function num(v) { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return Number.isFinite(n) ? n : NaN; }
// Rated current in amperes. sKva in kVA, uKv line-to-line kV (three-phase) or winding kV (single-phase).
function ratedCurrent(sKva, uKv, phases) {
  const s = num(sKva), u = num(uKv);
  if (!(s > 0) || !(u > 0)) return NaN;
  return phases === 1 ? s / u : s / (SQRT3 * u);
}
// Short-circuit current through the transformer with an infinite (zero-impedance) source.
// A real network adds source impedance, so the true current is lower. Returns amperes.
function shortCircuitCurrent(ratedA, ukPct) {
  const i = num(ratedA), uk = num(ukPct);
  if (!(i > 0) || !(uk > 0)) return NaN;
  return i / (uk / 100);
}
function faultLevelMva(sKva, ukPct) {
  const s = num(sKva), uk = num(ukPct);
  if (!(s > 0) || !(uk > 0)) return NaN;
  return (s / 1000) / (uk / 100);
}
// Efficiency (0..1) at load fraction x (1 = rated), power factor pf, losses in kW.
function efficiency(sKva, x, pf, p0Kw, pkKw) {
  const s = num(sKva), lf = num(x), p = num(pf), p0 = num(p0Kw), pk = num(pkKw);
  if (!(s > 0) || !(lf > 0) || !(p > 0 && p <= 1) || !(p0 >= 0) || !(pk >= 0)) return NaN;
  const out = lf * s * p;
  return out / (out + p0 + lf * lf * pk);
}
// Total power loss in kW at load fraction x: no-load loss plus load loss scaled by x squared.
// Equals input power minus output power. Auxiliary (fan/pump) losses are excluded unless
// the user has added them into p0Kw or pkKw.
function totalLoss(p0Kw, pkKw, x) {
  const p0 = num(p0Kw), pk = num(pkKw), lf = num(x);
  if (!(p0 >= 0) || !(pk >= 0) || !(lf >= 0)) return NaN;
  return p0 + lf * lf * pk;
}
// Output power in kW at load fraction x and power factor pf.
function outputKw(sKva, x, pf) {
  const s = num(sKva), lf = num(x), p = num(pf);
  if (!(s > 0) || !(lf >= 0) || !(p > 0 && p <= 1)) return NaN;
  return lf * s * p;
}
// Load fraction at which efficiency peaks (no-load loss equals load loss).
function peakEfficiencyLoad(p0Kw, pkKw) {
  const p0 = num(p0Kw), pk = num(pkKw);
  if (!(p0 > 0) || !(pk > 0)) return NaN;
  return Math.sqrt(p0 / pk);
}
// Approximate voltage drop in % of rated voltage (IEC 60076-8 form).
function voltageDrop(sKva, ukPct, pkKw, x, pf) {
  const s = num(sKva), uk = num(ukPct), pk = num(pkKw), lf = num(x), p = num(pf);
  if (!(s > 0) || !(uk > 0) || !(pk >= 0) || !(lf >= 0) || !(p > 0 && p <= 1)) return NaN;
  const ur = (pk / s) * 100;
  if (ur > uk) return NaN;
  const ux = Math.sqrt(uk * uk - ur * ur);
  const sin = Math.sqrt(1 - p * p);
  const a = ur * p + ux * sin, b = ux * p - ur * sin;
  return lf * a + (lf * lf * b * b) / 200;
}
// Annual energy lost (kWh) and its cost. x is the RMS load fraction over the hours energised.
function annualLosses(p0Kw, pkKw, x, hours, tariff) {
  const p0 = num(p0Kw), pk = num(pkKw), lf = num(x), h = num(hours), t = num(tariff);
  if (!(p0 >= 0) || !(pk >= 0) || !(lf >= 0) || !(h >= 0)) return null;
  const noLoadKwh = p0 * h, loadKwh = pk * lf * lf * h;
  const kwh = noLoadKwh + loadKwh;
  return { noLoadKwh, loadKwh, kwh, cost: t >= 0 ? kwh * t : NaN };
}
function currencyName(code) { return CURRENCIES[code] || 'currency units'; }
function money(v, code) {
  if (!Number.isFinite(v)) return 'not stated';
  return Math.round(v).toLocaleString('en-US') + ' ' + currencyName(code);
}
// Link to the RFQ form with the rating and voltages filled in.
function rfqLink(sKva, hvKv, lvKv) {
  const s = num(sKva), hv = num(hvKv), lv = num(lvKv);
  const q = new URLSearchParams();
  if (s > 0) q.set('rating', s >= 1000 ? +(s / 1000).toFixed(3) + ' MVA' : +s.toFixed(1) + ' kVA');
  if (hv > 0 && lv > 0) q.set('voltage', hv + '/' + lv + ' kV');
  const qs = q.toString();
  return '/rfq.html' + (qs ? '?' + qs : '') + '#part-rfq-form';
}
function calculate(i) {
  const phases = Number(i.phases) === 1 ? 1 : 3;
  const sKva = num(i.ratingMva) * 1000;
  const x = num(i.loadPct) / 100;
  const ihv = ratedCurrent(sKva, i.hvKv, phases), ilv = ratedCurrent(sKva, i.lvKv, phases);
  return {
    phases, sKva,
    ihv, ilv,
    iscHv: shortCircuitCurrent(ihv, i.ukPct), iscLv: shortCircuitCurrent(ilv, i.ukPct),
    faultMva: faultLevelMva(sKva, i.ukPct),
    lossKw: totalLoss(i.p0Kw, i.pkKw, x),
    outputKw: outputKw(sKva, x, i.pf),
    inputKw: outputKw(sKva, x, i.pf) + totalLoss(i.p0Kw, i.pkKw, x),
    eff: efficiency(sKva, x, i.pf, i.p0Kw, i.pkKw),
    effRated: efficiency(sKva, 1, i.pf, i.p0Kw, i.pkKw),
    peakLoad: peakEfficiencyLoad(i.p0Kw, i.pkKw),
    drop: voltageDrop(sKva, i.ukPct, i.pkKw, x, i.pf),
    losses: annualLosses(i.p0Kw, i.pkKw, x, i.hours, i.tariff),
    currency: currencyName(i.currency),
    rfq: rfqLink(sKva, i.hvKv, i.lvKv),
  };
}
const api = { ratedCurrent, shortCircuitCurrent, faultLevelMva, totalLoss, outputKw, efficiency, peakEfficiencyLoad, voltageDrop, annualLosses, currencyName, money, rfqLink, calculate, CURRENCIES };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPCalc = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  function read() {
    const ids = ['ratingMva', 'hvKv', 'lvKv', 'ukPct', 'p0Kw', 'pkKw', 'loadPct', 'pf', 'hours', 'tariff', 'currency', 'phases'];
    const o = {}; ids.forEach(k => { const el = $(k); if (el) o[k] = el.value; }); return o;
  }
  function render() {
    const i = read(), r = calculate(i);
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('outIhv', fmt(r.ihv, 1) + ' A'); set('outIlv', fmt(r.ilv, 1) + ' A');
    set('outIscHv', fmt(r.iscHv / 1000, 2) + ' kA'); set('outIscLv', fmt(r.iscLv / 1000, 2) + ' kA');
    set('outFault', fmt(r.faultMva, 0) + ' MVA');
    set('outLoss', fmt(r.lossKw, 1) + ' kW');
    set('outOutput', fmt(r.outputKw, 0) + ' kW'); set('outInput', fmt(r.inputKw, 0) + ' kW');
    set('outEff', fmt(r.eff * 100, 2) + ' %'); set('outEffRated', fmt(r.effRated * 100, 2) + ' %');
    set('outPeak', fmt(r.peakLoad * 100, 0) + ' % of rating');
    // Name uk % and load loss only when they are the cause (load loss too high for this uk %).
    const urPct = num(i.pkKw) / r.sKva * 100;
    set('outDrop', Number.isFinite(r.drop) ? fmt(r.drop, 2) + ' %'
      : (r.sKva > 0 && num(i.ukPct) > 0 && urPct > num(i.ukPct) ? 'load loss is too high for this uk %' : 'check the inputs'));
    if (r.losses) {
      set('outKwh', fmt(r.losses.kwh, 0) + ' kWh a year (no-load ' + fmt(r.losses.noLoadKwh, 0) + ', load ' + fmt(r.losses.loadKwh, 0) + ')');
      set('outCost', money(r.losses.cost, i.currency) + ' a year');
    } else { set('outKwh', '–'); set('outCost', 'not stated'); }
    const a = $('rfqLink'); if (a) a.href = r.rfq;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const f = $('calc'); if (f) f.addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#calc input, #calc select').forEach(el => el.addEventListener('input', render));
    render();
  });
}
