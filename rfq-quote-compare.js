(function () {
  'use strict';
  const groups = [
    ['Technical and commercial terms', [
      ['rating','Rating and cooling basis'], ['voltage','Primary / secondary voltage'],
      ['connection','Phases and winding connection'], ['impedance','Impedance and basis'],
      ['taps','Tap range and steps'], ['accessories','Accessories and interfaces'],
      ['delivery','Delivery term and named place'], ['price','Price, currency and scope']]],
    ['Dates and commitments', [
      ['slot','Factory production slot'], ['fat','Factory acceptance test (FAT)'],
      ['arrival','Arrival at the named site']]]
  ];
  const columns = ['Requirement', 'Quote A', 'Quote B'];
  const clean = (v) => typeof v === 'string' ? v.trim() : '';
  const unstated = (v) => !clean(v) || /^(?:[-–—]+|not (?:stated|specified|provided|available|applicable)|tbd|tbc|unknown|n\/?a)$/i.test(clean(v));
  function literal(required, offered) {
    if (unstated(offered)) return 'Not stated in quote';
    if (unstated(required)) return 'Requirement not stated';
    return clean(required) === clean(offered) ? 'Same text · verify scope' : 'Different text · review';
  }
  function validDate(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v.startsWith('0000')) return false;
    const d = new Date(v + 'T00:00:00Z');
    return Number.isFinite(d.valueOf()) && d.toISOString().slice(0,10) === v;
  }
  function milestone(required, offered, basis) {
    if (!offered) return 'No date stated';
    if (!validDate(offered) || (required && !validDate(required))) return 'Check date entry';
    const term = basis === 'estimated' ? 'Estimate' : basis === 'committed' ? 'Quoted commitment' : 'Basis not stated';
    if (!required) return term + ' · no target date';
    return term + (offered <= required ? ' · on/before target' : ' · after target');
  }
  function mount(root) {
    if (!root) return;
    const doc = root.ownerDocument;
    const host = root.querySelector('[data-quote-fields]');
    const live = root.querySelector('[data-quote-status]');
    const clear = root.querySelector('[data-quote-clear]');
    function add(parent, tag, text, clazz) {
      const el = doc.createElement(tag);
      if (text) el.textContent = text;
      if (clazz) el.className = clazz;
      parent.appendChild(el);
      return el;
    }
    function control(parent, heading, id, type) {
      const label = add(parent, 'label', heading);
      label.htmlFor = id;
      const el = add(parent, 'input');
      el.id = id;
      el.type = type || 'text';
      el.autocomplete = 'off';
      if (el.type === 'text') el.maxLength = 160;
      return el;
    }
    const refs = add(host, 'div', '', 'qc-grid');
    columns.forEach((col, i) => {
      control(add(refs, 'div'), col + ' document / revision (optional)', 'qc-ref-' + i);
    });
    const redraw = [];
    groups.forEach(([heading, rows], group) => {
      add(host, 'h3', heading);
      rows.forEach(([id, title]) => {
        const row = add(host, 'fieldset', '', 'qc-row');
        add(row, 'legend', title);
        const cells = add(row, 'div', '', 'qc-grid');
        const boxes = columns.map((col, i) => {
          const cell = add(cells, 'div');
          const input = control(cell, col + (group ? ' date' : ''), 'qc-' + id + '-' + i, group ? 'date' : 'text');
          input.setAttribute('aria-label', title + ' — ' + col + (group ? ' date' : ''));
          if (!i) return {input};
          let basis;
          if (group) {
            const basisId = input.id + '-basis';
            const label = add(cell, 'label', 'Date basis');
            label.htmlFor = basisId;
            basis = add(cell, 'select');
            basis.id = basisId;
            basis.setAttribute('aria-label', title + ' — ' + col + ' date basis');
            [['','Not stated'], ['estimated','Estimated'], ['committed','Committed in quote']].forEach(([v,t]) => {
              add(basis,'option',t).value = v;
            });
          }
          const flag = add(cell, 'span', '', 'qc-flag');
          flag.id = input.id + '-flag';
          input.setAttribute('aria-describedby', flag.id);
          return {input,basis,flag};
        });
        redraw.push(() => {
          const [req, ...offers] = boxes;
          offers.forEach(({input, basis, flag}) => {
            flag.textContent = group ? milestone(req.input.value, input.value, basis.value) : literal(req.input.value, input.value);
          });
        });
      });
    });
    const update = () => redraw.forEach((fn) => fn());
    host.addEventListener('input', update);
    host.addEventListener('change', update);
    clear.addEventListener('click', () => {
      host.querySelectorAll('input,select').forEach((el) => { el.value = ''; });
      update();
      live.textContent = 'Comparison cleared.';
      host.querySelector('input').focus();
    });
    root.querySelector('[data-quote-fallback]').hidden = true;
    host.hidden = false;
    clear.hidden = false;
    update();
  }
  if (typeof module === 'object' && module.exports) module.exports = {literal, milestone, validDate, mount};
  else if (typeof document !== 'undefined') mount(document.getElementById('private-quote-compare'));
}());
