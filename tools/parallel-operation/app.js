'use strict';
// Load sharing of transformers in parallel. Pure functions are shared by the page and the Node test.
// Same voltage ratio, same phase displacement and similar X/R are assumed for the share formula.
function num(v) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : NaN; }
// units: [{kva, uk}]. Share of unit i = load x (Sr_i / uk_i) / sum(Sr / uk).
function share(units, loadKva) {
  const load = num(loadKva);
  const u = (units || []).map(t => ({ kva: num(t.kva), uk: num(t.uk) }));
  if (u.length < 2 || !(load >= 0) || u.some(t => !(t.kva > 0 && t.uk > 0))) return null;
  const sum = u.reduce((a, t) => a + t.kva / t.uk, 0);
  const rows = u.map(t => {
    const kva = load * (t.kva / t.uk) / sum;
    return { rating: t.kva, uk: t.uk, kva, loading: kva / t.kva };
  });
  const ukMin = Math.min(...u.map(t => t.uk));
  const installed = u.reduce((a, t) => a + t.kva, 0);
  // Largest total load before the lowest-impedance unit reaches its rating.
  const maxLoad = ukMin * sum;
  const ukMean = u.reduce((a, t) => a + t.uk, 0) / u.length;
  return {
    rows, installed, maxLoad, utilisation: maxLoad / installed,
    ukSpread: Math.max(...u.map(t => Math.abs(t.uk - ukMean) / ukMean)),
    ratingRatio: Math.max(...u.map(t => t.kva)) / Math.min(...u.map(t => t.kva)),
  };
}
// No-load circulating current between units 1 and 2, % of unit 1 rated current.
// ratioDiffPct is the difference in no-load voltage ratio. Same X/R assumed.
function circulatingPct(a, b, ratioDiffPct) {
  const s1 = num(a.kva), s2 = num(b.kva), z1 = num(a.uk), z2 = num(b.uk), d = Math.abs(num(ratioDiffPct));
  if (!(s1 > 0 && s2 > 0 && z1 > 0 && z2 > 0 && d >= 0)) return NaN;
  return 100 * d / (z1 + z2 * s1 / s2);
}
const api = { share, circulatingPct };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.TPParallel = api;
  const $ = id => document.getElementById(id);
  const fmt = (v, d) => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  function render() {
    const units = [1, 2, 3].map(k => ({ kva: $('kva' + k).value, uk: $('uk' + k).value }))
      .filter((t, k) => k < 2 || t.kva !== '' || t.uk !== '');
    const r = share(units, $('loadKva').value);
    const body = $('shareBody');
    const notes = [];
    if (!r) {
      body.innerHTML = ''; ['outMax', 'outUtil', 'outCirc'].forEach(id => { $(id).textContent = '–'; });
      $('outNotes').textContent = 'Check the inputs: each unit needs a rating and an impedance above zero.';
      return;
    }
    body.innerHTML = r.rows.map((t, k) => '<tr><td>T' + (k + 1) + '</td><td>' + fmt(t.kva, 0) + ' kVA</td><td>' +
      fmt(t.loading * 100, 1) + ' %' + (t.loading > 1.0005 ? ' (over rating)' : '') + '</td></tr>').join('');
    $('outMax').textContent = fmt(r.maxLoad, 0) + ' kVA';
    $('outUtil').textContent = fmt(r.utilisation * 100, 1) + ' % of ' + fmt(r.installed, 0) + ' kVA installed';
    const ic = circulatingPct(units[0], units[1], $('ratioDiff').value);
    $('outCirc').textContent = Number.isFinite(ic) ? fmt(ic, 1) + ' % of T1 rated current' : '–';
    if ($('clock1').value !== $('clock2').value) notes.push('Do not connect these in parallel as they are: T1 and T2 have different clock numbers, so a large current would flow between them. The share figures do not apply.');
    if (r.ukSpread > 0.10) notes.push('Impedances differ by more than 10 % from their average. The lower-impedance unit takes more than its share.');
    if (r.ratingRatio > 2) notes.push('Ratings differ by more than 2:1, which is usually avoided for parallel running.');
    if (ic > 5) notes.push('The ratio difference drives a sizeable circulating current. Check tap positions.');
    if (r.rows.some(t => t.loading > 1.0005)) notes.push('At this total load at least one unit is above its rating.');
    notes.push('Parallel units add their fault current: check the switchgear rating on the secondary side.');
    $('outNotes').textContent = notes.join(' ');
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('par').addEventListener('submit', e => e.preventDefault());
    document.querySelectorAll('#par input, #par select').forEach(el => el.addEventListener('input', render));
    render();
  });
}
