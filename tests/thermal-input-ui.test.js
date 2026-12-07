'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const TPShortCircuitThermal = require('../js/tp-short-circuit-thermal');
const source = fs.readFileSync('calculator.html', 'utf8');
const start = '  sec("Short-circuit thermal withstand (adiabatic, copper)");';
const end = '  sec("Impulse voltage distribution (analytical estimate)");';
assert(source.includes(start) && source.includes(end));
const handler = new vm.Script(source.split(start)[1].split(end)[0]);
assert.match(source, /id="scDur"[^>]+step="any" min="0.2" max="10" required/);
assert.match(source, /id="scTi"[^>]+step="any" required/);
const result = (t, ti, dry = false, durationValid = true) => {
  const dom = { scDur: { valueAsNumber: t, validity: { valid: durationValid } },
    scTi: { valueAsNumber: ti, validity: { valid: true } }, t_scth: {} };
  const r = { dlv: 10, dhv: 10, Isc: 10, dry };
  handler.runInNewContext({ $: id => dom[id], TPShortCircuitThermal, r,
    fmt: (n, d) => n.toFixed(d), row: (k, v, cls = '') => `[${cls}]${k}: ${v}\n` });
  return [dom.t_scth.innerHTML, r];
};
assert.match(result(2,105)[0], /Above the oil-immersed/);
for (const [t, ti, valid] of [[NaN,105,false], [2,NaN,true], [0,105,false], [11,105,false], [2,-235,true]]) {
  const [out, data] = result(t, ti, false, valid);
  assert.match(out, /Enter a/);
  assert.doesNotMatch(out, /Final temperature|Reference comparison/);
  assert.equal(data.TfLV, null);
}
const [dry, data] = result(2,105,true);
assert.match(dry, /Temperature estimate only/);
assert.doesNotMatch(dry, /250|Class A|Reference comparison/);
assert.equal(data.scThLimit, null);
assert.match(result(0.2,105)[0], /not a withstand or compliance verdict/);
assert.match(result(10,105)[0], /No comparison available/);
for (const [, script] of source.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)) {
  if (script.trim() && !script.trim().startsWith('{')) new vm.Script(script);
}
console.log('PASS: calculator thermal input and applicability cases');
