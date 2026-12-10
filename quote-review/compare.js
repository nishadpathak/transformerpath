(function () {
  'use strict';
  const groups = [
    ['Technical and commercial terms', [
      ['rating','Rating and cooling basis'], ['voltage','Primary / secondary voltage'],
      ['connection','Phases and winding connection'], ['impedance','Impedance and basis'],
      ['taps','Tap range and steps'], ['accessories','Accessories and interfaces'],
      ['delivery','Delivery term and named place'], ['price','Price, currency and scope']]],
    ['Dates and commitments', [
      ['slot','Factory slot or planned production start'], ['fat','Factory acceptance test (FAT)'],
      ['dispatch','Shipping release'], ['arrival','Arrival at the named site']]]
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
  const gates = [
    ['allocation', 'Critical parts allocation', 'Ask for approved models, project-specific reservation and expiry or fallback. “Included” does not mean allocated.'],
    ['route', 'Shipping fit and route evidence', 'Record the preliminary envelope for quote review and the agreed deadline for a final route check. Match the shipping drawing revision and heaviest piece to the haulier’s record.'],
    ['study', 'OEM protection-study inputs', 'Request zero-sequence data separately from ordinary percent impedance. Capture reference base, connection and winding-neutral arrangement, and whether measured or calculated.']
  ];
  const evidenceStates = [
    ['', 'Not supplied'], ['claim', 'Claim only'], ['received', 'Evidence received; review pending'],
    ['reviewed', 'Reviewed for this exact revision'], ['recheck', 'Needs re-review'],
    ['na', 'Not applicable; buyer-approved reason required']
  ];
  function sequence(dates, slotMeaning) {
    const warnings = [];
    const earlier = (a,b) => validDate(a || '') && validDate(b || '') && a < b;
    if (earlier(dates.fat, dates.slot) && slotMeaning !== 'reservation') {
      warnings.push(slotMeaning === 'start'
        ? 'FAT appears before the stated production start. Confirm the milestone definitions and dates.'
        : 'FAT appears before the slot date. Clarify whether the slot is a reservation or production start.');
    }
    if (earlier(dates.dispatch, dates.fat)) warnings.push('Shipping release appears before FAT. Clarify the quoted milestones.');
    if (earlier(dates.arrival, dates.dispatch)) warnings.push('Site arrival appears before shipping release. Clarify dates and named place.');
    return warnings;
  }
  function evidenceReminder(status, reference, revision, followup) {
    if (status === 'na' && !clean(followup)) return 'Record the buyer-approved reason in next action.';
    if ((status === 'received' || status === 'reviewed' || status === 'recheck') &&
        (!clean(reference) || !clean(revision))) return 'Record the dated source and exact revision (or state that the source has no revision).';
    return '';
  }
  function mount(root) {
    if (!root) return;
    const doc = root.ownerDocument;
    const host = root.querySelector('[data-quote-fields]');
    const live = root.querySelector('[data-quote-status]');
    const clear = root.querySelector('[data-quote-clear]');
    const print = root.querySelector('[data-quote-print]');
    const printout = root.querySelector('[data-quote-printout]');
    const printable = [];
    const comparisonRows = [];
    const scopeReminder = 'Package totals are not comparable when they cover different line items or quantities. Check scope, currency and delivery basis before comparing prices.';
    function add(parent, tag, text, clazz) {
      const el = doc.createElement(tag);
      if (text) el.textContent = text;
      if (clazz) el.className = clazz;
      parent.appendChild(el);
      return el;
    }
    function control(parent, heading, id, type, record = true) {
      const label = add(parent, 'label', heading);
      label.htmlFor = id;
      const el = add(parent, 'input');
      el.id = id;
      el.type = type || 'text';
      el.autocomplete = 'off';
      if (el.type === 'text') el.maxLength = 160;
      if (record) printable.push({el, heading});
      return el;
    }
    function select(parent, heading, id, options, record = true) {
      const label = add(parent, 'label', heading);
      label.htmlFor = id;
      const el = add(parent, 'select');
      el.id = id;
      options.forEach(([value, name]) => { add(el, 'option', name).value = value; });
      if (record) printable.push({el, heading});
      return el;
    }
    function narrative(parent, heading, id) {
      const label = add(parent, 'label', heading);
      label.htmlFor = id;
      const el = add(parent, 'textarea');
      el.id = id;
      el.maxLength = 480;
      el.autocomplete = 'off';
      printable.push({el, heading});
      return el;
    }
    const refs = add(host, 'div', '', 'qc-grid');
    add(host, 'h2', 'Before-PO evidence');
    add(host, 'p', 'Use the due milestone agreed for your project. Record any permission to proceed conditionally, who approved it and the next stop point.');
    const redraw = [];
    gates.forEach(([id, title, guidance]) => {
      add(host, 'h3', title);
      add(host, 'p', guidance, 'hint');
      const area = add(host, 'div', '', 'qc-evidence');
      [1, 2].forEach((i) => {
        const col = columns[i];
        const key = 'qc-evidence-' + id + '-' + i;
        const box = add(area, 'fieldset');
        add(box, 'legend', col);
        const start = printable.length;
        control(box, 'Supplier claim', key + '-claim');
        const reference = control(box, 'Dated evidence reference', key + '-ref');
        const revision = control(box, 'Evidence revision', key + '-rev');
        const status = select(box, 'Evidence status', key + '-status', evidenceStates);
        printable[printable.length - 1].includeEmpty = true;
        const action = narrative(box, 'Next action, exception or reason', key + '-action');
        control(box, 'Action owner', key + '-owner');
        select(box, 'Due milestone', key + '-due', [
          ['', 'Not stated'], ['selection', 'Before selection or PO'], ['manufacture', 'Before manufacture'],
          ['dispatch', 'Before dispatch'], ['study', 'Before final engineering use']
        ]);
        const flag = add(box, 'p', '', 'qc-flag');
        flag.id = key + '-note';
        printable.push({heading: title + ' / ' + col + ' / Follow-up', note: flag});
        status.setAttribute('aria-describedby', flag.id);
        redraw.push(() => { flag.textContent = evidenceReminder(status.value, reference.value, revision.value, action.value); });
        for (const p of printable.slice(start)) p.heading = title + ' / ' + col + ' / ' + p.heading;
      });
    });
    const detail = add(host, 'details');
    add(detail, 'summary', 'Compare technical terms and delivery dates');
    add(detail, 'p', scopeReminder, 'hint');
    columns.forEach((col, i) => {
      control(add(refs, 'div'), col + ' document / revision (optional)', 'qc-ref-' + i);
    });
    const dates = [{}, {}, {}];
    groups.forEach(([heading, rows], group) => {
      add(detail, 'h3', heading);
      rows.forEach(([id, title]) => {
        const row = add(detail, 'fieldset', '', 'qc-row');
        add(row, 'legend', title);
        const cells = add(row, 'div', '', 'qc-grid');
        const boxes = columns.map((col, i) => {
          const cell = add(cells, 'div');
          const input = control(cell, col + (group ? ' date' : ''), 'qc-' + id + '-' + i, group ? 'date' : 'text', false);
          input.setAttribute('aria-label', title + ' — ' + col + (group ? ' date' : ''));
          if (group) dates[i][id] = input;
          if (!i) return {input};
          let basis;
          if (group) {
            basis = select(cell, 'Date basis', input.id + '-basis', [
              ['', 'Not stated'], ['estimated', 'Estimated'], ['committed', 'Committed in quote']
            ], false);
            basis.setAttribute('aria-label', title + ' — ' + col + ' date basis');
          }
          const flag = add(cell, 'span', '', 'qc-flag');
          flag.id = input.id + '-flag';
          input.setAttribute('aria-describedby', flag.id);
          return {input,basis,flag};
        });
        comparisonRows.push({id, title, boxes});
        redraw.push(() => {
          const [req, ...offers] = boxes;
          offers.forEach(({input, basis, flag}) => {
            flag.textContent = group ? milestone(req.input.value, input.value, basis.value) : literal(req.input.value, input.value);
          });
        });
      });
    });
    const dateReview = add(detail, 'div', '', 'sequence');
    add(dateReview, 'h3', 'Milestone sequence');
    add(dateReview, 'p', 'A date can meet its target and still conflict with another date. Clarify rather than rejecting a quote automatically.');
    [1, 2].forEach((i) => {
      const meaning = select(dateReview, columns[i] + ' slot meaning', 'qc-slot-meaning-' + i,
        [['', 'Not stated'], ['reservation', 'Reservation date'], ['start', 'Planned production start']]);
      const result = add(dateReview, 'p', '', 'qc-flag');
      redraw.push(() => {
        const d = Object.fromEntries(Object.entries(dates[i]).map(([key, el]) => [key, el.value]));
        const hints = sequence(d, meaning.value);
        result.textContent = hints.length ? columns[i] + ': ' + hints.join(' ') : '';
      });
      printable.push({heading: columns[i] + ' / Sequence notes', note: result});
    });
    const update = () => redraw.forEach((fn) => fn());
    host.addEventListener('input', update);
    host.addEventListener('change', update);
    clear.addEventListener('click', () => {
      host.querySelectorAll('input,select,textarea').forEach((el) => { el.value = ''; });
      update();
      live.textContent = 'Comparison cleared.';
      host.querySelector('input').focus();
    });
    print.addEventListener('click', () => {
      update();
      printout.replaceChildren();
      add(printout, 'h1', 'Private transformer quote review');
      add(printout, 'p', 'Worksheet values supplied by the reviewer. Not an approval, verification or supplier ranking.');
      printable.forEach(({el, heading, note, includeEmpty}) => {
        const v = note ? note.textContent : el.value;
        if (!v && !includeEmpty) return;
        const row = add(printout, 'div', '', 'printed-record');
        add(row, 'p', heading + ': ' + (el?.tagName === 'SELECT' ? el.selectedOptions[0].textContent : v));
      });
      if (comparisonRows.some(({boxes}) => boxes.some(({input, basis}) => clean(input.value) || basis?.value))) {
        add(printout, 'h2', 'Technical terms and delivery dates');
        add(printout, 'p', scopeReminder);
        const priced = comparisonRows.some(({id, boxes}) => id === 'price' && boxes.some(({input}) => !unstated(input.value)));
        comparisonRows.forEach(({id, title, boxes}) => {
          if (!(priced && (id === 'delivery' || id === 'arrival')) &&
              !boxes.some(({input, basis}) => clean(input.value) || basis?.value)) return;
          const row = add(printout, 'div', '', 'printed-record');
          add(row, 'h3', title);
          boxes.forEach(({input, flag}, i) => {
            const value = clean(input.value);
            const status = flag?.textContent;
            add(row, 'p', columns[i] + ': ' + (value || status || 'Requirement not stated') +
              (value && status ? ' (' + status + ')' : ''));
          });
        });
      }
      printout.hidden = false;
      doc.defaultView.print();
      printout.replaceChildren();
      printout.hidden = true;
    });
    root.querySelector('[data-quote-fallback]').hidden = true;
    host.hidden = false;
    clear.hidden = false;
    print.hidden = false;
    update();
  }
  if (typeof module === 'object' && module.exports) module.exports = {literal, milestone, validDate, sequence, evidenceReminder, mount};
  else if (typeof document !== 'undefined') mount(document.getElementById('private-quote-compare'));
}());
