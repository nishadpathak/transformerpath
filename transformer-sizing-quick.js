'use strict';
(function () {
  const form = document.getElementById('quick-sizing-form');
  if (!form) return;
  const output = document.getElementById('quick-sizing-output');
  const format = new Intl.NumberFormat('en', {maximumFractionDigits: 2, minimumFractionDigits: 2});
  function update(event) {
    if (event) event.preventDefault();
    const [kw, pf, growth, hv, lv] = ['kw','pf','growth','hv','lv'].map(id => form.elements.namedItem(id).valueAsNumber);
    if (![kw,pf,growth,hv,lv].every(Number.isFinite) || kw <= 0 || pf <= 0 || pf > 1 || growth < 0 || hv <= 0 || lv <= 0) {
      output.textContent = 'Enter positive demand and voltages, a power factor above 0 and no greater than 1, and growth of 0% or more.';
      return;
    }
    const kva = kw * (1 + growth / 100) / pf;
    const amps = [hv,lv].map(v => kva / (Math.sqrt(3) * v));
    if (![kva,...amps].every(Number.isFinite)) {
      output.textContent = 'The result is outside the calculation range. Check the input units.';
      return;
    }
    output.textContent = format.format(kva) + ' kVA estimated demand · ' + format.format(amps[0]) + ' A primary load current · ' + format.format(amps[1]) + ' A secondary load current.';
  }
  form.addEventListener('submit', update);
  form.addEventListener('input', () => { output.textContent = 'Inputs changed. Calculate to update the estimate.'; });
  update();
})();
