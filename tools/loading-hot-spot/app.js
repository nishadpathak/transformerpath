'use strict';
// Hot-spot temperature and insulation ageing for mineral-oil transformers on a daily load cycle.
// Difference equations and thermal constants from IEC 60076-7:2018 (8.2.3, Table 4).
// Limits from Tables 2 and 3. Pure functions are shared by the page and the Node test.
const PRESETS = {
  'small-onan': { label: 'Distribution (small), ONAN', size: 'small', x: 0.8, y: 1.6, k11: 1.0, k21: 1.0, k22: 2.0, tauO: 180, tauW: 4 },
  'onan': { label: 'Power, ONAN', size: 'medium', x: 0.8, y: 1.3, k11: 0.5, k21: 2.0, k22: 2.0, tauO: 210, tauW: 10 },
  'onaf': { label: 'Power, ONAF', size: 'medium', x: 0.8, y: 1.3, k11: 0.5, k21: 2.0, k22: 2.0, tauO: 150, tauW: 7 },
  'of': { label: 'Power, OF', size: 'medium', x: 1.0, y: 1.3, k11: 1.0, k21: 1.3, k22: 1.0, tauO: 90, tauW: 7 },
  'od': { label: 'Power, OD', size: 'medium', x: 1.0, y: 2.0, k11: 1.0, k21: 1.0, k22: 1.0, tauO: 90, tauW: 7 },
};
const LIMITS = {
  cyclic: { label: 'normal cyclic loading', hotSpot: 120, topOil: 105, current: { small: 1.5, medium: 1.5, large: 1.3 } },
  long: { label: 'long-time emergency loading', hotSpot: 140, topOil: 115, current: { small: 1.8, medium: 1.5, large: 1.3 } },
  short: { label: 'short-time emergency loading', hotSpot: 160, topOil: 115, current: { small: 2.0, medium: 1.8, large: 1.5 } },
};
function num(v) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : NaN; }
// Relative ageing rate: 1.0 at 98 °C (ordinary kraft) or 110 °C (thermally upgraded paper).
function ageingRate(hotSpotC, upgraded) {
  return upgraded ? Math.exp(15000 / 383 - 15000 / (hotSpotC + 273)) : Math.pow(2, (hotSpotC - 98) / 6);
}
// i: {preset, ambientC, basePct, peakPct, peakHours, lossRatio, topOilRiseK, gradientK, upgraded}
function simulate(i) {
  const p = PRESETS[i.preset];
  const amb = num(i.ambientC), base = num(i.basePct) / 100, peak = num(i.peakPct) / 100;
  const hours = num(i.peakHours), R = num(i.lossRatio), dor = num(i.topOilRiseK), dhr = num(i.gradientK);
  if (!p || !Number.isFinite(amb) || !(base >= 0 && base <= 3) || !(peak >= 0 && peak <= 3) ||
    !(hours >= 0 && hours <= 24) || !(R > 0) || !(dor > 0) || !(dhr > 0)) return null;
  const dt = 1, day = 1440, peakMin = Math.round(hours * 60);
  const oilUlt = K => dor * Math.pow((1 + K * K * R) / (1 + R), p.x);
  const windUlt = K => dhr * Math.pow(K, p.y);
  let oil = amb + oilUlt(base), h1 = p.k21 * windUlt(base), h2 = (p.k21 - 1) * windUlt(base);
  let maxHot = -Infinity, maxOil = -Infinity, ageMin = 0, series = [];
  // Repeat the same day until the cycle settles; report the last day.
  const days = 6;
  for (let d = 0; d < days; d++) {
    const last = d === days - 1;
    for (let m = 0; m < day; m++) {
      const K = m >= day - peakMin ? peak : base;
      oil += dt / (p.k11 * p.tauO) * (oilUlt(K) - (oil - amb));
      h1 += dt / (p.k22 * p.tauW) * (p.k21 * windUlt(K) - h1);
      h2 += dt / (p.tauO / p.k22) * ((p.k21 - 1) * windUlt(K) - h2);
      if (last) {
        const hot = oil + h1 - h2;
        maxHot = Math.max(maxHot, hot); maxOil = Math.max(maxOil, oil);
        ageMin += ageingRate(hot, i.upgraded) * dt;
        if (m % 15 === 0 || m === day - 1) series.push({ hour: (m + 1) / 60, load: K, oil, hot });
      }
    }
  }
  return { preset: p, maxHotSpot: maxHot, maxTopOil: maxOil, ageingHours: ageMin / 60, relativeAgeing: ageMin / day, series };
}
function within(r, peakPct, loading, size) {
  const L = LIMITS[loading];
  const noTempLimit = loading === 'short' && size === 'small';
  return peakPct / 100 <= L.current[size] + 1e-9 && (noTempLimit || (r.maxHotSpot <= L.hotSpot && r.maxTopOil <= L.topOil));
}
// Highest peak load (% of rating) that stays inside the temperature and current limits.
function maxPeak(i, loading, size) {
  let lo = 0, hi = LIMITS[loading].current[size] * 100;
  const at = pct => { const r = simulate({ ...i, peakPct: pct }); return r && within(r, pct, loading, size); };
  if (!at(num(i.basePct))) return NaN;
  lo = num(i.basePct);
  if (at(hi)) return hi;
  for (let n = 0; n < 20; n++) { const mid = (lo + hi) / 2; if (at(mid)) lo = mid; else hi = mid; }
  return lo;
}
const api = { PRESETS, LIMITS, ageingRate, simulate, within, maxPeak };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPLoading = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  const IDS = ['preset', 'sizeClass', 'loading', 'paper', 'ambientC', 'basePct', 'peakPct', 'peakHours', 'lossRatio', 'topOilRiseK', 'gradientK'];
  function chart(series) {
    const svg = $('tempChart');
    if (!series) { svg.innerHTML = ''; return; }
    const W = 640, H = 240, L = 44, R = 12, T = 14, B = 34;
    const all = series.flatMap(s => [s.oil, s.hot]);
    const lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil(Math.max(...all) / 10) * 10 || lo + 10;
    const X = h => L + (W - L - R) * h / 24, Y = t => T + (H - T - B) * (1 - (t - lo) / (hi - lo || 10));
    const path = key => series.map((s, k) => (k ? 'L' : 'M') + X(s.hour).toFixed(1) + ' ' + Y(s[key]).toFixed(1)).join(' ');
    svg.innerHTML = [0, 6, 12, 18, 24].map(h => '<text x="' + X(h) + '" y="' + (H - 16) + '" font-size="11" text-anchor="middle" fill="currentColor">' + h + ' h</text>').join('') +
      [lo, (lo + hi) / 2, hi].map(t => '<text x="4" y="' + (Y(t) + 4) + '" font-size="11" fill="currentColor">' + Math.round(t) + ' °C</text>').join('') +
      '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".4"/>' +
      '<path d="' + path('oil') + '" fill="none" stroke="#8a94a6" stroke-width="2"/>' +
      '<path d="' + path('hot') + '" fill="none" stroke="#f5a623" stroke-width="2.5"/>' +
      '<text x="' + L + '" y="' + (H - 2) + '" font-size="11" fill="#f5a623">— hot spot</text><text x="' + (L + 90) + '" y="' + (H - 2) + '" font-size="11" fill="#8a94a6">— top oil</text>';
  }
  function render() {
    const i = {}; IDS.forEach(k => { i[k] = $(k).value; });
    i.upgraded = i.paper === 'upgraded';
    const size = i.preset === 'small-onan' ? 'small' : i.sizeClass;
    $('sizeClass').disabled = i.preset === 'small-onan';
    const r = simulate(i);
    if (!r) {
      ['outHot', 'outOil', 'outAge', 'outMax'].forEach(id => { $(id).textContent = '–'; });
      $('outVerdict').textContent = 'Check the inputs.'; chart(null); return;
    }
    const L = LIMITS[i.loading];
    $('outHot').textContent = fmt(r.maxHotSpot, 0) + ' °C';
    $('outOil').textContent = fmt(r.maxTopOil, 0) + ' °C';
    $('outAge').textContent = fmt(r.ageingHours, r.ageingHours < 10 ? 2 : 0) + ' h of ageing per 24 h';
    const m = maxPeak(i, i.loading, size);
    $('outMax').textContent = Number.isFinite(m) ? fmt(Math.floor(m), 0) + ' % for ' + i.peakHours + ' h' : 'base load alone is over a limit';
    const over = [];
    const noTemp = i.loading === 'short' && size === 'small';
    if (!noTemp && r.maxHotSpot > L.hotSpot) over.push('hot spot above ' + L.hotSpot + ' °C');
    if (!noTemp && r.maxTopOil > L.topOil) over.push('top oil above ' + L.topOil + ' °C');
    if (Math.max(num(i.peakPct), num(i.basePct)) / 100 > L.current[size]) over.push('current above ' + L.current[size] + ' times rated');
    let text = over.length ? 'Outside the limits for ' + L.label + ': ' + over.join(', ') + '.' : 'Inside the IEC 60076-7 limits for ' + L.label + '.';
    if (r.relativeAgeing > 1) text += ' The insulation ages ' + fmt(r.relativeAgeing, 1) + ' times faster than at the reference rate on this cycle.';
    if (r.maxHotSpot > 140) text += ' Above 140 °C gas bubbles can form in the oil.';
    if (noTemp) text += ' The standard sets no temperature limit for short emergencies on distribution units.';
    $('outVerdict').textContent = text;
    chart(r.series);
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('load').addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#load input, #load select').forEach(el => el.addEventListener('input', render));
    render();
  });
}
