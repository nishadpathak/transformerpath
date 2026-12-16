/* Cumulative teaching sheet for the 1000 kVA distribution example and the
 * 500 MVA power example. Every calculated cell is a course-math.js string.
 * Assumed inputs are labelled in the basis column. Nothing here is a rating,
 * a test limit, or a price. */
'use strict';

var N = require('./course-math').N;

var rows = [
  { n: 2, unit: '1000 kVA', item: 'Three-phase rating', value: '1000 kVA', basis: 'Stated teaching rating. Not a nameplate from a contract.' },
  { n: 2, unit: '1000 kVA', item: 'Voltages and frequency', value: '11 kV / 0.4 kV, 50 Hz', basis: 'Stated teaching inputs.' },
  { n: 2, unit: '1000 kVA', item: 'Vector group', value: 'Dyn11', basis: 'Stated teaching connection. The clock number is 30 degrees from 12.' },
  { n: 2, unit: '1000 kVA', item: 'Per-phase power', value: N.kvaPh + ' kVA', basis: '1000 / 3. A split of the three-phase rating, not a single-phase unit.' },
  { n: 2, unit: '1000 kVA', item: 'Turns', value: 'HV 1000, LV 21', basis: 'Chosen so both windings are 11 V per turn. 231 / 21 = ' + N.vpt + ' V.' },
  { n: 2, unit: '1000 kVA', item: 'LV phase voltage', value: N.vlv + ' V nominal, 231 V induced', basis: '400 / √3 is nominal. 231 V is the turn choice, not a tolerance.' },
  { n: 2, unit: '1000 kVA', item: 'Line currents', value: 'HV ' + N.ihvLine + ' A, LV ' + N.ilvLine + ' A', basis: 'S / (√3 U) at the stated voltages.' },
  { n: 2, unit: '1000 kVA', item: 'HV winding current', value: N.ihvW + ' A', basis: 'Delta winding current, S / (3 × 11 kV). Not the line current.' },
  { n: 3, unit: '1000 kVA', item: 'Peak flux density', value: '1.65 T', basis: 'Course teaching choice inside 1.55–1.70 T. Not a standard limit.' },
  { n: 3, unit: '1000 kVA', item: 'Net core area', value: N.area + ' m²', basis: '11 / (4.44 × 50 × 1.65).' },
  { n: 3, unit: '1000 kVA', item: 'Peak flux', value: N.flux + ' Wb', basis: '1.65 T × the net area.' },
  { n: 3, unit: '1000 kVA', item: 'Gross area', value: N.gross + ' m²', basis: 'Net area / 0.97. The stacking factor 0.97 is assumed.' },
  { n: 4, unit: '1000 kVA', item: 'Current densities', value: 'LV 3.0 A/mm², HV 2.8 A/mm²', basis: 'Course choices, not standard densities.' },
  { n: 4, unit: '1000 kVA', item: 'Conductor areas', value: 'LV ' + N.areaLv + ' mm², HV ' + N.areaHv + ' mm²', basis: 'Winding current / chosen density.' },
  { n: 4, unit: '1000 kVA', item: 'LV area at 2.5 A/mm²', value: N.lvAt25 + ' mm²', basis: 'Same LV current at another stated density.' },
  { n: 5, unit: '1000 kVA', item: 'Average stress quotient', value: N.stress + ' kV/mm', basis: '50 kV / 20 mm and 100 kV / 40 mm. A teaching quotient, not a withstand.' },
  { n: 6, unit: '1000 kVA', item: 'Losses', value: '1.4 kW no-load, 10.5 kW load', basis: 'Stated inputs. Not a steel-curve result and not a guarantee.' },
  { n: 6, unit: '1000 kVA', item: 'Heat at k = 0.8 and k = 0.5', value: N.heat08 + ' kW and ' + N.heatHalf + ' kW', basis: '1.4 + 10.5 k². No-load does not scale with current.' },
  { n: 7, unit: '1000 kVA', item: 'Oil fill', value: '800 L, 696 kg', basis: 'Volume assumed. Mass uses assumed density 0.87 kg/L.' },
  { n: 7, unit: '1000 kVA', item: 'Expansion at 40 K', value: N.oilExpand + ' L', basis: '800 × 0.0007 × 40. The coefficient 0.0007 /K is assumed. 40 K is not a rise limit.' },
  { n: 7, unit: '1000 kVA', item: 'Water at 20 mg/kg', value: '0.01392 kg = ' + N.waterG + ' g', basis: '696 × 20 / 1 000 000 kg. 20 mg/kg is assumed, not a pass limit.' },
  { n: 10, unit: '1000 kVA', item: 'Percent resistance and reactance', value: N.pctR + '% and ' + N.pctX + '%', basis: 'Resistance from the stated 10.5 kW. Reactance from the stated geometry.' },
  { n: 10, unit: '1000 kVA', item: 'Regulation', value: N.reg + '% at 0.8 lag, ' + N.regLead + '% at 0.8 lead', basis: 'vr cos φ ± vx sin φ. Leading subtracts. Unity is ' + N.pctR + '%.' },
  { n: 10, unit: '1000 kVA', item: 'Efficiency', value: N.eta1 + ' full load, ' + N.etaHalf + ' at half current', basis: 'Unity power factor, stated losses. Not a guaranteed efficiency.' },
  { n: 13, unit: '1000 kVA', item: 'Line ratio and turns check', value: N.lineName + ' and ' + N.lineFromTurns, basis: '11 kV / 0.4 kV is 27.5. Turns over √3 differ because the connection is delta-star and the induced voltage is 231 V.' },
  { n: 14, unit: '1000 kVA', item: 'Linear inrush target', value: N.linearB + ' T', basis: '(2 + 0.7) × 1.65 T. The 0.7 residual is stated for the illustration. The steel does not reach this density.' },
  { n: 17, unit: '1000 kVA', item: 'Teaching CT secondaries', value: 'HV ' + N.ctHv + ' A, LV ' + N.ctLv + ' A', basis: 'Line current × 5/100 and × 5/2000. Not a relay slope or a pickup.' },
  { n: 25, unit: '500 MVA', item: 'Rating and voltages', value: '500 MVA, 400 / 220 kV, 50 Hz', basis: 'A separate teaching power unit. Not the 1000 kVA distribution example.' },
  { n: 25, unit: '500 MVA', item: 'Line currents', value: '400 kV ' + N.i400 + ' A, 220 kV ' + N.i220 + ' A', basis: 'S / (√3 U) on each line. Do not add these currents.' },
  { n: 25, unit: '500 MVA', item: 'Volts per turn and area', value: N.et500 + ' V, ' + N.a500 + ' m²', basis: 'Phase voltage / 1155 turns, then area at 1.7 T. The turns and the density are teaching choices.' },
  { n: 15, unit: '500 MVA', item: 'Autotransformer throughput', value: N.autoMVA + ' MVA', basis: '500 × (400 − 220) / 400. Transformed power, not the sum of the terminal currents.' }
];

function table(unit) {
  var list = rows.filter(function (row) { return row.unit === unit; });
  var seenChapter = {};
  var body = list.map(function (row) {
    var anchor = '';
    if (!seenChapter[row.n]) {
      seenChapter[row.n] = true;
      anchor = ' id="chapter-' + row.n + '"';
    }
    return '<tr' + anchor + '><td>' + row.n + '</td><td>' + row.item + '</td><td>' + row.value + '</td><td>' + row.basis + '</td></tr>\n';
  }).join('');
  return '<h2>' + unit + ' teaching sheet</h2>\n' +
    '<div style="overflow-x:auto">\n<table style="width:100%;border-collapse:collapse">\n' +
    '<thead><tr><th>Chapter</th><th>Item</th><th>Value</th><th>Basis</th></tr></thead>\n<tbody>\n' +
    body + '</tbody></table>\n</div>\n';
}

function added(n) {
  var list = rows.filter(function (row) { return row.n === n; });
  if (!list.length) return '';
  return '<h2>Added to the design sheet</h2>\n' +
    '<p>This chapter adds the following lines to the <a href="/learn/design/sheet/#chapter-' + n + '">cumulative design sheet</a>. Calculated values are recomputed from the course arithmetic. A cell marked assumed is an input, not a result.</p>\n<ul>\n' +
    list.map(function (row) {
      return '<li>' + row.unit + ': ' + row.item + ' — ' + row.value + '. ' + row.basis + '</li>\n';
    }).join('') + '</ul>\n';
}

function pageBody() {
  var chapters = [];
  rows.forEach(function (row) { if (chapters.indexOf(row.n) < 0) chapters.push(row.n); });
  return '<p>Two teaching units run through the course. The distribution unit is 1000 kVA, 11 kV/0.4 kV, 50 Hz, Dyn11. The power unit is 500 MVA, 400/220 kV, 50 Hz. They are not one machine. A cell is either a stated input, an assumed input, or a figure produced by the course arithmetic. Insulation levels, temperature-rise limits, loss tolerances and prices are not on this sheet, because they depend on the edition, the manufacturer or the enquiry.</p>\n' +
    '<nav aria-label="Chapters on the design sheet"><p>Jump to a chapter: ' +
    chapters.map(function (n) { return '<a href="#chapter-' + n + '">' + n + '</a>'; }).join(' · ') +
    '</p></nav>\n' +
    table('1000 kVA') +
    table('500 MVA');
}

module.exports = { rows: rows, added: added, pageBody: pageBody, N: N };
