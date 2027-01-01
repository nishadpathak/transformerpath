'use strict';
// Temperature-rise limits for hot or high sites.
// Liquid-immersed: IEC 60076-2:2011, 6.3.2. Dry-type: IEC 60076-11, 11.2 and 11.3.
// Pure functions are shared by the page and the Node test.
const OIL_LIMITS = { topOil: 60, winding: 65, hotSpot: 78 }; // K, ON and OF cooling
const DRY_LIMITS = { A: 60, E: 75, B: 80, F: 100, H: 125 }; // K, average winding, by thermal class
function num(v) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : NaN; }
// Largest excess of the site air temperatures over 40 / 30 / 20 °C (max / monthly / yearly).
function ambientExcess(maxC, monthC, yearC) {
  const pairs = [[maxC, 40], [monthC, 30], [yearC, 20]];
  return Math.max(0, ...pairs.map(([v, ref]) => Number.isFinite(num(v)) ? num(v) - ref : 0));
}
// i: {type: 'oil'|'dry', forced: bool, dryClass, maxC, monthC, yearC, altitudeM}
function derate(i) {
  const alt = num(i.altitudeM);
  if (!(alt >= 0) || !Number.isFinite(num(i.maxC))) return null;
  const ambient = ambientExcess(i.maxC, i.monthC, i.yearC);
  const above = Math.max(0, alt - 1000);
  if (i.type === 'dry') {
    const base = DRY_LIMITS[i.dryClass];
    if (!base) return null;
    const altK = base * (i.forced ? 0.05 : 0.025) * above / 500;
    return { type: 'dry', ambient, altitudeK: altK, winding: base - Math.round(ambient) - Math.round(altK), base };
  }
  const altK = above / (i.forced ? 250 : 400);
  const cut = Math.round(ambient) + Math.round(altK);
  return { type: 'oil', ambient, altitudeK: altK, topOil: OIL_LIMITS.topOil - cut, winding: OIL_LIMITS.winding - cut, hotSpot: OIL_LIMITS.hotSpot - cut };
}
function clause(i, r) {
  const site = 'Site air temperature: ' + i.maxC + ' °C maximum' + (i.monthC !== '' ? ', ' + i.monthC + ' °C hottest-month average' : '') +
    (i.yearC !== '' ? ', ' + i.yearC + ' °C yearly average' : '') + '. Altitude: ' + i.altitudeM + ' m. ';
  return site + (r.type === 'oil'
    ? 'Temperature-rise limits: top oil ' + r.topOil + ' K, average winding ' + r.winding + ' K, hot spot ' + r.hotSpot + ' K (IEC 60076-2).'
    : 'Average winding temperature-rise limit: ' + r.winding + ' K (IEC 60076-11, class ' + i.dryClass + ').');
}
const api = { OIL_LIMITS, DRY_LIMITS, ambientExcess, derate, clause };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPDerating = api;
  const $ = id => document.getElementById(id);
  const IDS = ['type', 'cooling', 'dryClass', 'maxC', 'monthC', 'yearC', 'altitudeM'];
  function render() {
    const i = {}; IDS.forEach(k => { i[k] = $(k).value; });
    i.forced = i.cooling === 'forced';
    $('dryClass').disabled = i.type !== 'dry';
    const r = derate(i);
    const set = (id, v) => { $(id).textContent = v; };
    if (!r) { ['outAmb', 'outAlt', 'outOil', 'outWind', 'outHot'].forEach(id => set(id, '–')); set('outClause', 'Check the inputs.'); return; }
    set('outAmb', Math.round(r.ambient) + ' K');
    set('outAlt', Math.round(r.altitudeK) + ' K');
    set('outOil', r.type === 'oil' ? r.topOil + ' K' : 'not used for dry-type');
    set('outWind', r.winding + ' K' + (r.type === 'dry' ? ' (normal ' + r.base + ' K)' : ' (normal 65 K)'));
    set('outHot', r.type === 'oil' ? r.hotSpot + ' K' : 'agree with the maker');
    set('outClause', clause(i, r));
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('derate').addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#derate input, #derate select').forEach(el => el.addEventListener('input', render));
    $('copyClause').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText($('outClause').textContent);
      $('copyClause').textContent = 'Copied';
    });
    render();
  });
}
