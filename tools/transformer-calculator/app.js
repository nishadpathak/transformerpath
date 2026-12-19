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
function efficiency(sKva, x, pf, p0Kw, pkKw, auxKw) {
  const s = num(sKva), lf = num(x), p = num(pf), p0 = num(p0Kw), pk = num(pkKw);
  const aux = auxKw == null || auxKw === '' ? 0 : num(auxKw);
  if (!(s > 0) || !(lf > 0) || !(p > 0 && p <= 1) || !(p0 >= 0) || !(pk >= 0) || !(aux >= 0)) return NaN;
  const out = lf * s * p;
  return out / (out + p0 + aux + lf * lf * pk);
}
// Total power loss in kW at load fraction x: no-load loss plus load loss scaled by x squared.
// Equals input power minus output power. Auxiliary (fan/pump) losses are excluded unless
// the user has added them into p0Kw or pkKw.
function totalLoss(p0Kw, pkKw, x, auxKw) {
  const p0 = num(p0Kw), pk = num(pkKw), lf = num(x);
  const aux = auxKw == null || auxKw === '' ? 0 : num(auxKw);
  if (!(p0 >= 0) || !(pk >= 0) || !(lf >= 0) || !(aux >= 0)) return NaN;
  return p0 + aux + lf * lf * pk;
}
// Simplified temperature correction of load loss between temperatures (degC).
// Treats Pk as resistive: Pk2 = Pk1 x (K + t2)/(K + t1), K = 235 copper, 225 aluminium.
// Exact correction needs the I2R/stray-loss split from the test report, because stray
// loss moves the other way with temperature; this is the stated approximation.
const CONDUCTOR_K = Object.freeze({ Cu: 235, Al: 225 });
function correctPkTemperature(pkKw, material, fromC, toC) {
  const pk = num(pkKw), t1 = num(fromC), t2 = num(toC), K = CONDUCTOR_K[material];
  if (!(pk >= 0) || !K || !(t1 > -K) || !(t2 > -K)) return NaN;
  return pk * (K + t2) / (K + t1);
}
// Load-profile energy: segments = [{x: load fraction, hours}]. No-load and auxiliary
// losses run for every energised hour in the profile; load loss scales with x squared.
function profileLosses(p0Kw, pkKw, auxKw, segments, tariff) {
  const p0 = num(p0Kw), pk = num(pkKw), t = num(tariff);
  const aux = auxKw == null || auxKw === '' ? 0 : num(auxKw);
  if (!(p0 >= 0) || !(pk >= 0) || !(aux >= 0) || !Array.isArray(segments)) return null;
  let hours = 0, weightedX = 0, weightedX2 = 0;
  for (const seg of segments) {
    const x = num(seg && seg.x), h = num(seg && seg.hours);
    if (!(x >= 0) || !(h >= 0)) return null;
    hours += h; weightedX += x * h; weightedX2 += x * x * h;
  }
  if (!(hours > 0)) return null;
  const noLoadKwh = p0 * hours, auxKwh = aux * hours, loadKwh = pk * weightedX2;
  const kwh = noLoadKwh + auxKwh + loadKwh;
  return { hours, noLoadKwh, auxKwh, loadKwh, kwh, cost: t >= 0 ? kwh * t : NaN,
    meanLoad: weightedX / hours, rmsLoad: Math.sqrt(weightedX2 / hours),
    lossFactor: weightedX2 / hours };
}
// Present-value multiplier for N years of an annual cost escalating at g %/yr and
// discounted at i %/yr: sum over n=1..N of ((1+g)/(1+i))^n.
function presentValueFactor(discountPct, escalationPct, years) {
  const i = num(discountPct) / 100, g = num(escalationPct) / 100, n = num(years);
  if (!(i > -1) || !(g > -1) || !(n > 0) || Math.floor(n) !== n) return NaN;
  const r = (1 + g) / (1 + i);
  if (Math.abs(r - 1) < 1e-12) return n;
  return r * (1 - Math.pow(r, n)) / (1 - r);
}
// Loss capitalisation factors (currency per kW): A for no-load/auxiliary loss, which
// runs every energised hour; B for rated load loss, weighted by the profile's x^2 hours
// (or x^2 x hours for a single RMS load). TOC = price + A x (P0 + aux) + B x Pk.
function capitalisationFactors(o) {
  const tariff = num(o.tariff), hours = num(o.hours);
  const pv = presentValueFactor(o.discountPct, o.escalationPct, o.years);
  if (!(tariff >= 0) || !(hours > 0) || !Number.isFinite(pv)) return null;
  let x2Hours;
  if (Array.isArray(o.segments) && o.segments.some(seg => num(seg && seg.hours) > 0)) {
    x2Hours = 0;
    for (const seg of o.segments) {
      const x = num(seg && seg.x), h = num(seg && seg.hours);
      if (!(x >= 0) || !(h >= 0)) return null;
      x2Hours += x * x * h;
    }
  } else {
    const x = num(o.x);
    if (!(x >= 0)) return null;
    x2Hours = x * x * hours;
  }
  return { pv, aPerKw: pv * tariff * hours, bPerKw: pv * tariff * x2Hours };
}
function capitalisedLossCost(factors, p0Kw, pkKw, auxKw) {
  const p0 = num(p0Kw), pk = num(pkKw);
  const aux = auxKw == null || auxKw === '' ? 0 : num(auxKw);
  if (!factors || !(p0 >= 0) || !(pk >= 0) || !(aux >= 0)) return NaN;
  return factors.aPerKw * (p0 + aux) + factors.bPerKw * pk;
}
// Compare two units on the same duty. Prices are the user's own bid prices; leave a
// price blank and that unit's total owning cost is reported as not stated.
function compareUnits(a, b, econ) {
  const factors = capitalisationFactors(econ);
  if (!factors) return null;
  const unit = u => {
    const price = u.price == null || u.price === '' ? NaN : num(u.price);
    const cap = capitalisedLossCost(factors, u.p0Kw, u.pkKw, u.auxKw);
    const annual = Array.isArray(econ.segments) && econ.segments.some(seg => num(seg && seg.hours) > 0)
      ? profileLosses(u.p0Kw, u.pkKw, u.auxKw, econ.segments, econ.tariff)
      : annualLosses(u.p0Kw, u.pkKw, econ.x, econ.hours, econ.tariff);
    // annualLosses has no auxiliary term; add it for the single-load case.
    let annualKwh = annual ? annual.kwh : NaN;
    if (annual && !(Array.isArray(econ.segments) && econ.segments.some(seg => num(seg && seg.hours) > 0))) {
      const aux = u.auxKw == null || u.auxKw === '' ? 0 : num(u.auxKw);
      if (aux >= 0) annualKwh += aux * num(econ.hours);
    }
    return { price, capitalised: cap, toc: Number.isFinite(price) && price >= 0 ? price + cap : NaN,
      annualKwh, annualCost: Number.isFinite(annualKwh) && num(econ.tariff) >= 0 ? annualKwh * num(econ.tariff) : NaN };
  };
  const ua = unit(a), ub = unit(b);
  const annualSavingB = ua.annualCost - ub.annualCost; // positive: B cheaper to run
  const priceDiffB = ub.price - ua.price; // positive: B costs more to buy
  let paybackYears = NaN;
  if (Number.isFinite(priceDiffB) && Number.isFinite(annualSavingB)) {
    if (priceDiffB > 0 && annualSavingB > 0) paybackYears = priceDiffB / annualSavingB;
    else if (priceDiffB <= 0 && annualSavingB >= 0) paybackYears = 0;
  }
  return { factors, a: ua, b: ub, annualSavingB, tocSavingB: ua.toc - ub.toc, paybackYears };
}
// Efficiency/loss curve points from 0 to maxX load fraction, for charting and tables.
function lossCurve(sKva, pf, p0Kw, pkKw, auxKw, maxX, steps) {
  const mx = num(maxX) > 0 ? num(maxX) : 1.25, n = Math.max(2, Math.floor(num(steps)) || 25);
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const x = mx * k / n;
    pts.push({ x, lossKw: totalLoss(p0Kw, pkKw, x, auxKw),
      eff: x > 0 ? efficiency(sKva, x, pf, p0Kw, pkKw, auxKw) : NaN });
  }
  return pts;
}
// CO2 from loss energy with the user's own emission factor (kg CO2 per kWh).
function co2Tonnes(kwh, kgPerKwh) {
  const e = num(kwh), f = num(kgPerKwh);
  if (!(e >= 0) || !(f >= 0)) return NaN;
  return e * f / 1000;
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
function annualLosses(p0Kw, pkKw, x, hours, tariff, auxKw) {
  const p0 = num(p0Kw), pk = num(pkKw), lf = num(x), h = num(hours), t = num(tariff);
  const aux = auxKw == null || auxKw === '' ? 0 : num(auxKw);
  if (!(p0 >= 0) || !(pk >= 0) || !(lf >= 0) || !(h >= 0) || !(aux >= 0)) return null;
  const noLoadKwh = p0 * h, auxKwh = aux * h, loadKwh = pk * lf * lf * h;
  const kwh = noLoadKwh + auxKwh + loadKwh;
  return { noLoadKwh, auxKwh, loadKwh, kwh, cost: t >= 0 ? kwh * t : NaN };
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
const INPUT_IDS = ['ratingMva', 'hvKv', 'lvKv', 'ukPct', 'p0Kw', 'pkKw', 'loadPct', 'pf', 'hours', 'tariff', 'currency', 'phases',
  'auxKw', 'conductor', 'pkTempC', 'refTempC', 'seg1Load', 'seg1Hours', 'seg2Load', 'seg2Hours', 'seg3Load', 'seg3Hours',
  'p0KwB', 'pkKwB', 'auxKwB', 'priceA', 'priceB', 'years', 'discountPct', 'escalationPct', 'co2Factor'];
function segmentsFrom(i) {
  return [1, 2, 3].map(k => ({ x: num(i['seg' + k + 'Load']) / 100, hours: num(i['seg' + k + 'Hours']) }))
    .filter(seg => Number.isFinite(seg.x) && Number.isFinite(seg.hours) && seg.hours > 0);
}
function calculate(i) {
  const phases = Number(i.phases) === 1 ? 1 : 3;
  const sKva = num(i.ratingMva) * 1000;
  const x = num(i.loadPct) / 100;
  const pkCorr = correctPkTemperature(i.pkKw, i.conductor || 'Cu',
    i.pkTempC == null || i.pkTempC === '' ? 75 : i.pkTempC,
    i.refTempC == null || i.refTempC === '' ? 75 : i.refTempC);
  const pkKw = Number.isFinite(pkCorr) ? pkCorr : num(i.pkKw);
  const segments = segmentsFrom(i);
  const profile = segments.length ? profileLosses(i.p0Kw, pkKw, i.auxKw, segments, i.tariff) : null;
  const econ = { tariff: i.tariff, hours: profile ? profile.hours : i.hours, x, segments,
    discountPct: i.discountPct == null || i.discountPct === '' ? 6 : i.discountPct,
    escalationPct: i.escalationPct == null || i.escalationPct === '' ? 2 : i.escalationPct,
    years: i.years == null || i.years === '' ? 25 : i.years };
  const ihv = ratedCurrent(sKva, i.hvKv, phases), ilv = ratedCurrent(sKva, i.lvKv, phases);
  return {
    phases, sKva,
    ihv, ilv,
    iscHv: shortCircuitCurrent(ihv, i.ukPct), iscLv: shortCircuitCurrent(ilv, i.ukPct),
    faultMva: faultLevelMva(sKva, i.ukPct),
    lossKw: totalLoss(i.p0Kw, pkKw, x, i.auxKw),
    outputKw: outputKw(sKva, x, i.pf),
    inputKw: outputKw(sKva, x, i.pf) + totalLoss(i.p0Kw, pkKw, x, i.auxKw),
    eff: efficiency(sKva, x, i.pf, i.p0Kw, pkKw, i.auxKw),
    effRated: efficiency(sKva, 1, i.pf, i.p0Kw, pkKw, i.auxKw),
    peakLoad: peakEfficiencyLoad(num(i.p0Kw) + (num(i.auxKw) || 0), pkKw),
    pkCorrectedKw: pkCorr,
    profile,
    compare: compareUnits(
      { p0Kw: i.p0Kw, pkKw, auxKw: i.auxKw, price: i.priceA },
      { p0Kw: i.p0KwB, pkKw: i.pkKwB, auxKw: i.auxKwB, price: i.priceB }, econ),
    curve: lossCurve(sKva, i.pf, i.p0Kw, pkKw, i.auxKw, 1.25, 25),
    co2: co2Tonnes(profile ? profile.kwh : (annualLosses(i.p0Kw, pkKw, x, i.hours, i.tariff, i.auxKw) || {}).kwh, i.co2Factor),
    drop: voltageDrop(sKva, i.ukPct, pkKw, x, i.pf),
    losses: profile || annualLosses(i.p0Kw, pkKw, x, i.hours, i.tariff, i.auxKw),
    currency: currencyName(i.currency),
    rfq: rfqLink(sKva, i.hvKv, i.lvKv),
  };
}
const api = { ratedCurrent, shortCircuitCurrent, faultLevelMva, totalLoss, outputKw, efficiency, peakEfficiencyLoad, voltageDrop, annualLosses, correctPkTemperature, profileLosses, presentValueFactor, capitalisationFactors, capitalisedLossCost, compareUnits, lossCurve, co2Tonnes, segmentsFrom, currencyName, money, rfqLink, calculate, CURRENCIES, CONDUCTOR_K, INPUT_IDS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPCalc = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  function read() {
    const o = {}; INPUT_IDS.forEach(k => { const el = $(k); if (el) o[k] = el.value; }); return o;
  }
  function chart(curve, xNow, peakLoad) {
    const svg = $('effChart'); if (!svg || !curve) return;
    const W = 640, H = 240, L = 52, R = 14, T = 14, B = 34;
    const pts = curve.filter(pt => Number.isFinite(pt.eff));
    if (pts.length < 2) { svg.innerHTML = ''; return; }
    let lo = Math.min.apply(null, pts.map(pt => pt.eff * 100));
    let hi = Math.max.apply(null, pts.map(pt => pt.eff * 100));
    if (hi - lo < 0.5) { hi += 0.25; lo -= 0.25; }
    const X = x => L + (W - L - R) * x / 1.25;
    const Y = e => T + (H - T - B) * (1 - (e - lo) / (hi - lo));
    const line = pts.map((pt, k) => (k ? 'L' : 'M') + X(pt.x).toFixed(1) + ' ' + Y(pt.eff * 100).toFixed(1)).join(' ');
    const maxLoss = Math.max.apply(null, curve.map(pt => pt.lossKw).filter(Number.isFinite)) || 1;
    const lossLine = curve.filter(pt => Number.isFinite(pt.lossKw))
      .map((pt, k) => (k ? 'L' : 'M') + X(pt.x).toFixed(1) + ' ' + (T + (H - T - B) * (1 - pt.lossKw / maxLoss)).toFixed(1)).join(' ');
    const marker = (x, colour, label) => Number.isFinite(x) && x >= 0 && x <= 1.25
      ? '<line x1="' + X(x) + '" y1="' + T + '" x2="' + X(x) + '" y2="' + (H - B) + '" stroke="' + colour + '" stroke-dasharray="4 3"/><text x="' + Math.min(X(x) + 4, W - 92) + '" y="' + (T + 12) + '" font-size="11" fill="' + colour + '">' + label + '</text>' : '';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML =
      '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".4"/>' +
      [0, 0.25, 0.5, 0.75, 1, 1.25].map(x => '<text x="' + X(x) + '" y="' + (H - B + 18) + '" font-size="11" text-anchor="middle" fill="currentColor">' + Math.round(x * 100) + '%</text>').join('') +
      '<text x="' + L + '" y="' + (H - 4) + '" font-size="11" fill="currentColor">Load (% of rating)</text>' +
      '<text x="4" y="' + (T + 10) + '" font-size="11" fill="currentColor">η ' + hi.toFixed(2) + '%</text>' +
      '<text x="4" y="' + (H - B) + '" font-size="11" fill="currentColor">' + lo.toFixed(2) + '%</text>' +
      '<path d="' + lossLine + '" fill="none" stroke="#8a94a6" stroke-width="1.5"/>' +
      '<path d="' + line + '" fill="none" stroke="#f5a623" stroke-width="2.5"/>' +
      marker(peakLoad, '#2e9e6b', 'peak η') + marker(xNow, '#3a7bd5', 'your load') +
      '<text x="' + (W - 210) + '" y="' + (T + 12) + '" font-size="11" fill="#f5a623">— efficiency</text>' +
      '<text x="' + (W - 210) + '" y="' + (T + 28) + '" font-size="11" fill="#8a94a6">— total loss (scaled)</text>';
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
    set('outPkCorr', fmt(r.pkCorrectedKw, 1) + ' kW');
    const urPct = r.pkCorrectedKw / r.sKva * 100;
    set('outDrop', Number.isFinite(r.drop) ? fmt(r.drop, 2) + ' %'
      : (r.sKva > 0 && num(i.ukPct) > 0 && urPct > num(i.ukPct) ? 'load loss is too high for this uk %' : 'check the inputs'));
    if (r.losses) {
      set('outKwh', fmt(r.losses.kwh, 0) + ' kWh a year (no-load ' + fmt(r.losses.noLoadKwh, 0) +
        ', load ' + fmt(r.losses.loadKwh, 0) + (r.losses.auxKwh ? ', auxiliary ' + fmt(r.losses.auxKwh, 0) : '') + ')' +
        (r.profile ? ' — from your load profile, RMS load ' + fmt(r.profile.rmsLoad * 100, 0) + ' %' : ''));
      set('outCost', money(r.losses.cost, i.currency) + ' a year');
    } else { set('outKwh', '–'); set('outCost', 'not stated'); }
    set('outCo2', Number.isFinite(r.co2) ? fmt(r.co2, 1) + ' tonnes CO₂ a year (your factor)' : 'enter your CO₂ factor');
    if (r.compare) {
      const f = r.compare.factors;
      set('outFactorA', money(f.aPerKw, i.currency) + ' per kW');
      set('outFactorB', money(f.bPerKw, i.currency) + ' per kW');
      set('outCapA', money(r.compare.a.capitalised, i.currency));
      set('outCapB', money(r.compare.b.capitalised, i.currency));
      set('outTocA', Number.isFinite(r.compare.a.toc) ? money(r.compare.a.toc, i.currency) : 'enter price A');
      set('outTocB', Number.isFinite(r.compare.b.toc) ? money(r.compare.b.toc, i.currency) : 'enter price B');
      set('outSaving', Number.isFinite(r.compare.annualSavingB)
        ? (r.compare.annualSavingB >= 0 ? 'B saves ' : 'A saves ') + money(Math.abs(r.compare.annualSavingB), i.currency) + ' a year in losses' : '–');
      set('outPayback', r.compare.paybackYears === 0 ? 'no payback needed — cheaper to buy and run'
        : Number.isFinite(r.compare.paybackYears) ? fmt(r.compare.paybackYears, 1) + ' years (simple, undiscounted)' : 'enter both prices');
    }
    chart(r.curve, num(i.loadPct) / 100, r.peakLoad);
    const tbody = $('curveTableBody');
    if (tbody && r.curve) {
      tbody.innerHTML = r.curve.filter((pt, k) => k % 5 === 0).map(pt =>
        '<tr><td>' + Math.round(pt.x * 100) + ' %</td><td>' + fmt(pt.lossKw, 1) + ' kW</td><td>' +
        (Number.isFinite(pt.eff) ? fmt(pt.eff * 100, 2) + ' %' : '–') + '</td></tr>').join('');
    }
    const warn = $('calcWarn');
    if (warn) {
      const msgs = [];
      if (!(num(i.ratingMva) > 0)) msgs.push('rated power must be above zero');
      if (!(num(i.pf) > 0 && num(i.pf) <= 1)) msgs.push('power factor must be above 0 and at most 1');
      if (num(i.loadPct) > 125) msgs.push('load above 125 % — check the loading guide before running there');
      if (r.profile && r.profile.hours > 8760) msgs.push('profile hours add up to more than 8,760 — a year has 8,760 hours');
      warn.textContent = msgs.length ? 'Check: ' + msgs.join('; ') + '.' : '';
    }
    const a = $('rfqLink'); if (a) a.href = r.rfq;
    return { i, r };
  }
  function shareUrl() {
    const i = read(), q = new URLSearchParams();
    INPUT_IDS.forEach(k => { if (i[k] !== '' && i[k] != null) q.set(k, i[k]); });
    return location.origin + location.pathname + '?' + q.toString();
  }
  document.addEventListener('DOMContentLoaded', () => {
    const q = new URLSearchParams(location.search);
    INPUT_IDS.forEach(k => { const el = $(k); if (el && q.has(k)) el.value = q.get(k); });
    const f = $('calc'); if (f) f.addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#calc input, #calc select').forEach(el => el.addEventListener('input', render));
    const copy = $('copyLink');
    if (copy) copy.addEventListener('click', () => {
      const url = shareUrl();
      history.replaceState(null, '', url);
      if (navigator.clipboard) navigator.clipboard.writeText(url);
      copy.textContent = 'Link copied — it carries your inputs';
    });
    const copyRes = $('copyResults');
    if (copyRes) copyRes.addEventListener('click', () => {
      const { i, r } = render();
      const lines = ['Transformer power loss calculator — TransformerPath',
        'Rating ' + i.ratingMva + ' MVA, ' + i.hvKv + '/' + i.lvKv + ' kV, uk ' + i.ukPct + ' %',
        'P0 ' + i.p0Kw + ' kW, Pk ' + fmt(r.pkCorrectedKw, 1) + ' kW at reference temperature, auxiliary ' + (i.auxKw || 0) + ' kW',
        'At ' + i.loadPct + ' % load, pf ' + i.pf + ': total loss ' + fmt(r.lossKw, 1) + ' kW, efficiency ' + fmt(r.eff * 100, 2) + ' %',
        'Energy lost ' + (r.losses ? fmt(r.losses.kwh, 0) : '–') + ' kWh a year, cost ' + money(r.losses ? r.losses.cost : NaN, i.currency) + ' a year',
        shareUrl()];
      if (navigator.clipboard) navigator.clipboard.writeText(lines.join('\n'));
      copyRes.textContent = 'Results copied';
    });
    const print = $('printResults');
    if (print) print.addEventListener('click', () => window.print());
    render();
  });
}
