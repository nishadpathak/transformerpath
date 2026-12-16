/* Teaching arithmetic for the 26-chapter design course.
 * Every printed number is produced here. The lessons state the inputs.
 * Nothing in this file is a standard limit, a guarantee, or a test value.
 */
'use strict';

var SQRT3 = Math.sqrt(3);
var MU0 = Math.PI * 4e-7;

function r(n, d) {
  return Number(n).toFixed(d);
}

var f = 50;
var B = 1.65;
var Et = 11;
var coreCheck = 4.44 * f * B * 0.03003;
var A = Et / (4.44 * f * B);
var IhvLine = 1e6 / (SQRT3 * 11000);
var IlvLine = 1e6 / (SQRT3 * 400);
var IhvW = 1e6 / (3 * 11000);
var VlvPh = 400 / SQRT3;
var aGap = 0.012 + (0.025 + 0.040) / 3;
var L = MU0 * 1000 * 1000 * Math.PI * 0.45 * aGap / 0.70;
var Xohm = 2 * Math.PI * f * L;
var pctXExact = (IhvW * Xohm / 11000) * 100;
var pctX = Number(r(pctXExact, 2));
var pctR = 1.05;
var reg = pctR * 0.8 + pctX * 0.6;
var isc = Number(r(IhvLine, 3)) / (pctX / 100);
var force = 1 / Math.pow(pctX / 100, 2);
var eta1 = 1000 / 1011.9;
var eta08 = 800 / 811.9;
var alpha = 10;
var u10 = Math.sinh(9) / Math.sinh(10);
var alpha2 = alpha / Math.sqrt(2);
var u10b = Math.sinh(alpha2 * 0.9) / Math.sinh(alpha2);
var I400 = 500e6 / (SQRT3 * 400e3);
var I220 = 500e6 / (SQRT3 * 220e3);
var IlvW500 = 500e6 / (3 * 220e3);
var Et500 = (400e3 / SQRT3) / 1155;
var A500 = Number(r(Et500, 2)) / (4.44 * f * 1.7);
var areaLv = Number(r(IlvLine, 3)) / 3;
var areaHv = Number(r(IhvW, 3)) / 2.8;
var copper = 21 * Number(r(areaLv, 3)) + 1000 * Number(r(areaHv, 3));

var N = {
  sqrt3: r(SQRT3, 5),
  et: '11',
  coreCheck: r(coreCheck, 2),
  area: r(A, 5),
  flux: r(B * Number(r(A, 5)), 5),
  ihvLine: r(IhvLine, 3),
  ilvLine: r(IlvLine, 3),
  ihvW: r(IhvW, 3),
  vlv: r(VlvPh, 3),
  lvInduced: '231',
  lvDelta: r(231 - VlvPh, 3),
  areaLv: r(areaLv, 3),
  areaHv: r(areaHv, 3),
  copper: r(copper, 3),
  copperM2: r(copper / 1e6, 6),
  fill: r((copper / 1e6) / 0.08 * 100, 1),
  gross: r(Number(r(A, 5)) / 0.97, 5),
  aGap: r(aGap, 6),
  L: r(L, 5),
  Xohm: r(Xohm, 2),
  pctX: r(pctX, 2),
  pctR: r(pctR, 2),
  reg: r(reg, 3),
  isc: r(isc, 1),
  force: r(force, 1),
  eta1: r(eta1, 5),
  eta08: r(eta08, 5),
  u10: r(u10, 3),
  hold10: r(1 - u10, 3),
  alpha2: r(alpha2, 3),
  u10b: r(u10b, 3),
  hold10b: r(1 - u10b, 3),
  i400: r(I400, 2),
  i220: r(I220, 2),
  ilvW500: r(IlvW500, 2),
  et500: r(Et500, 2),
  a500: r(A500, 5),
  a500half: r(A500 / 2, 5),
  lossOnan: '438',
  lossOnaf: '662',
  lossOdaf: '950',
  capA: '29.4',
  capB: '28.2',
  capDiff: '1.2',
  oilExpand: '22.4',
  waterG: '13.92',
  stress: '2.5',
  circ: '27.5',
  stepV: '137.5',
  ctHv: r(Number(r(IhvLine, 3)) * 5 / 100, 3),
  ctLv: r(Number(r(IlvLine, 3)) * 5 / 2000, 3),
  lineFromTurns: r((1000 / 21) / SQRT3, 3),
  lineName: '27.5',
  autoMVA: '225',
  heatArea: '29.75',
  area155: r(11 / (4.44 * 50 * 1.55), 5),
  area170: r(11 / (4.44 * 50 * 1.70), 5),
  lvAt25: r(Number(r(IlvLine, 3)) / 2.5, 3),
  heat08: r(1.4 + 10.5 * 0.64, 2),
  expand50: r(800 * 0.0007 * 50, 1),
  expandBeta: r(800 * 0.0008 * 40, 1),
  onanGap: '5',
  topShare: r(300 / 500 * 100, 0),
  heatHalf: r(1.4 + 10.5 * 0.25, 3),
  etaHalf: r(500 / (500 + 1.4 + 10.5 * 0.25), 5),
  linearB: r(2.7 * 1.65, 3),
  kvaPh: r(1000 / 3, 3),
  regLead: r(pctR * 0.8 - pctX * 0.6, 3),
  scMult: r(100 / pctX, 2),
  vpt: r(231 / 21, 3),
  exp1: r(1 - Math.exp(-1), 3)
};

function closes() {
  var problems = [];
  function near(label, got, want, tol) {
    if (Math.abs(got - want) > tol) problems.push(label + ' ' + got + ' != ' + want);
  }
  near('core volts', Number(N.coreCheck), 11, 0.01);
  near('area', Number(N.area), 11 / (4.44 * 50 * 1.65), 1e-6);
  near('lv area', Number(N.areaLv) * 3, Number(N.ilvLine), 0.01);
  near('hv area', Number(N.areaHv) * 2.8, Number(N.ihvW), 0.01);
  near('fill', Number(N.copper) / 1e6 / 0.08 * 100, Number(N.fill), 0.05);
  near('pctX', pctXExact, Number(N.pctX), 0.01);
  near('reg', 1.05 * 0.8 + 7.39 * 0.6, Number(N.reg), 0.001);
  near('isc', Number(N.ihvLine) / 0.0739, Number(N.isc), 0.1);
  near('eta1', 1000 / 1011.9, Number(N.eta1), 0.00001);
  near('eta08', 800 / 811.9, Number(N.eta08), 0.00001);
  near('hold', Number(N.u10) + Number(N.hold10), 1, 0.001);
  near('hold2', Number(N.u10b) + Number(N.hold10b), 1, 0.001);
  near('auto', 500 * (400 - 220) / 400, 225, 0);
  near('expand', 800 * 0.0007 * 40, 22.4, 0);
  near('water', 800 * 0.87 * 20 / 1000, 13.92, 0.001);
  near('heat', 11900 / (10 * 40), 29.75, 0);
  near('stress', 50 / 20, 2.5, 0);
  near('circ', 137.5 / 5, 27.5, 0);
  near('cap', 1.4 * 6 + 10.5 * 2, 29.4, 0);
  near('capB', 1.7 * 6 + 9 * 2, 28.2, 0);
  near('stage', 150 + 800 * 0.36, 438, 0);
  near('stage2', 150 + 800 * 0.64, 662, 0);
  near('A500', Number(N.et500) / (4.44 * 50 * 1.7), Number(N.a500), 0.00001);
  near('line ratio', 11000 / 400, 27.5, 0);
  near('area155', 11 / (4.44 * 50 * 1.55), Number(N.area155), 0.00001);
  near('area170', 11 / (4.44 * 50 * 1.70), Number(N.area170), 0.00001);
  near('lv25', Number(N.ilvLine) / 2.5, Number(N.lvAt25), 0.01);
  near('heat08', 1.4 + 10.5 * 0.64, Number(N.heat08), 0.01);
  near('expand50', 800 * 0.0007 * 50, Number(N.expand50), 0.05);
  near('expandBeta', 800 * 0.0008 * 40, Number(N.expandBeta), 0.05);
  near('topShare', 60, Number(N.topShare), 0);
  near('heatHalf', 1.4 + 2.625, Number(N.heatHalf), 0.001);
  near('etaHalf', 500 / (500 + 4.025), Number(N.etaHalf), 0.00001);
  near('linearB', 4.455, Number(N.linearB), 0.001);
  near('kvaPh', 1000 / 3, Number(N.kvaPh), 0.001);
  near('regLead', 1.05 * 0.8 - 7.39 * 0.6, Number(N.regLead), 0.001);
  near('scMult', 100 / 7.39, Number(N.scMult), 0.01);
  near('vpt', 231 / 21, Number(N.vpt), 0.001);
  near('exp1', 1 - Math.exp(-1), Number(N.exp1), 0.001);
  if (Number(N.regLead) >= 0) problems.push('leading regulation should be negative for these inputs');
  if (problems.length) throw new Error(problems.join('; '));
  return true;
}

closes();

var api = { N: N, closes: closes, SQRT3: SQRT3 };

if (typeof module !== 'undefined' && module.exports) module.exports = api;
