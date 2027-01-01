'use strict';
const assert = require('assert');
const fs = require('fs');
const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const par = require('../tools/parallel-operation/app.js');
const load = require('../tools/loading-hot-spot/app.js');
const harm = require('../tools/harmonic-derating/app.js');
const der = require('../tools/temperature-altitude-derating/app.js');

// Parallel: share follows rating / uk.
const p = par.share([{ kva: 1000, uk: 5 }, { kva: 1600, uk: 6 }], 2400);
close(p.rows[0].kva, 2400 * 200 / (200 + 1600 / 6), 1e-9);
close(p.rows[0].kva + p.rows[1].kva, 2400, 1e-9);
close(p.maxLoad, 5 * (200 + 1600 / 6), 1e-9);
close(par.circulatingPct({ kva: 1000, uk: 5 }, { kva: 1000, uk: 5 }, 0.5), 5, 1e-9);
assert.strictEqual(par.share([{ kva: 1000, uk: 0 }, { kva: 1000, uk: 5 }], 100), null);

// Loading: at rating, 20 °C ambient, 52 + 26 K rises give the 98 °C reference and unit ageing.
const base = { preset: 'onan', ambientC: 20, basePct: 100, peakPct: 100, peakHours: 4, lossRatio: 6, topOilRiseK: 52, gradientK: 26 };
const s = load.simulate(base);
close(s.maxHotSpot, 98, 0.3);
close(s.maxTopOil, 72, 0.2);
close(s.relativeAgeing, 1, 0.03);
close(load.ageingRate(104, false), 2, 1e-9);
close(load.ageingRate(110, true), 1, 1e-9);
const m = load.maxPeak({ ...base, ambientC: 30, basePct: 60 }, 'cyclic', 'medium');
assert.ok(m > 100 && m <= 150, `max peak ${m}`);
const at = load.simulate({ ...base, ambientC: 30, basePct: 60, peakPct: m });
assert.ok(at.maxHotSpot <= 120.01 && at.maxTopOil <= 105.01);

// Harmonics: linear load has F_HL 1 and no derating; six-pulse derates.
close(harm.analyse({}, 10, 1000).fhl, 1, 1e-12);
close(harm.analyse({}, 10, 1000).maxPu, 1, 1e-12);
close(harm.analyse({ 5: 100 }, 10, 1000).fhl, 13, 1e-9);
close(harm.analyse({ 5: 100 }, 10, 1000).maxPu, Math.sqrt(1.1 / 2.3), 1e-9);

// Hot and high sites.
const oil = der.derate({ type: 'oil', forced: false, maxC: 50, monthC: 38, yearC: 28, altitudeM: 0 });
assert.deepStrictEqual([oil.topOil, oil.winding, oil.hotSpot], [50, 55, 68]);
assert.strictEqual(der.derate({ type: 'oil', forced: false, maxC: 40, monthC: 30, yearC: 20, altitudeM: 1800 }).winding, 63);
assert.strictEqual(der.derate({ type: 'dry', dryClass: 'F', forced: false, maxC: 40, altitudeM: 2000 }).winding, 95);

// Page wiring: every id the script reads exists.
for (const slug of ['parallel-operation', 'loading-hot-spot', 'harmonic-derating', 'temperature-altitude-derating']) {
  const html = fs.readFileSync(`tools/${slug}/index.html`, 'utf8');
  const js = fs.readFileSync(`tools/${slug}/app.js`, 'utf8');
  for (const [, id] of js.matchAll(/(?:\$\(|set\()'([A-Za-z]\w*)'[,)]/g))
    assert.ok(html.includes(`id="${id}"`), `${slug} missing #${id}`);
  assert.ok(fs.readFileSync('tools.html', 'utf8').includes(`/tools/${slug}/`), `tools.html links ${slug}`);
}
console.log('engineering-tools-2027 PASS');
