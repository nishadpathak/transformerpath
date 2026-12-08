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
  function coverage(required, offered) {
    const values = [required.lines, required.units, offered.lines, offered.units].map(clean);
    if (values.some((value) => !/^(?:0|[1-9]\d{0,5})$/.test(value))) return { state: 'missing', text: 'Coverage unresolved: record whole-number line and unit counts from the same request revision.' };
    const [rl, ru, ol, ou] = values.map(Number);
    if (!rl || !ru || rl > ru || ol > ou || ((!ol) !== (!ou))) return { state: 'invalid', text: 'Check counts: each priced line needs at least one unit.' };
    if (ol > rl || ou > ru) return { state: 'review', text: 'Counts exceed the requirement: reconcile line IDs, units and scope before comparing totals.' };
    const count = ol + ' of ' + rl + ' lines; ' + ou + ' of ' + ru + ' units.';
    if (ol < rl || ou < ru) return { state: 'partial', text: count + ' Partial package: totals are not comparable to the full request.' };
    return { state: 'full-counts', text: count + ' Counts align only. Verify line IDs, quantities per line and inclusions.' };
  }
  function configurationReview(level, reference) {
    if (level === 'exact') return unstated(reference)
      ? 'A document, page and revision are needed for the exact-configuration claim.'
      : 'Exact configuration cited by reviewer. Check that the document ties rating, cooling, both voltages and the offered model to the same line.';
    if (level === 'family') return 'Catalogue or facility range only, not exact offered configuration.';
    if (level === 'claim') return 'Supplier claim only; exact configuration evidence not recorded.';
    return 'Exact configuration not documented.';
  }
  function availabilityReview(kind, reference, recorded, expiry, asOf, owner, hold) {
    if (!kind) return hold ? 'Availability not stated. Stock hold or release does not apply without an identified stock unit.' : 'Availability not stated.';
    const flags = [];
    if (unstated(reference)) flags.push('Source document/page/revision not recorded.');
    if (!validDate(recorded)) flags.push('Dated confirmation not recorded.');
    if (!validDate(asOf)) flags.push('Review date not recorded; freshness unknown.');
    if (validDate(asOf) && validDate(recorded) && recorded > asOf) flags.push('Confirmation date is after the review date; check dates.');
    if (!validDate(expiry)) flags.push('Expiry or recheck date not recorded.');
    if (validDate(expiry) && validDate(recorded) && expiry < recorded) flags.push('Expiry is before confirmation; check dates.');
    if (validDate(expiry) && validDate(asOf) && expiry < asOf) flags.push('Past expiry or recheck date. Reconfirm before reliance.');
    if (unstated(owner)) flags.push('Evidence or follow-up owner not recorded.');
    if (kind === 'slot' || kind === 'estimate') flags.push('A production slot or estimate is not stock or a site-arrival date.');
    if (kind === 'stock') {
      if (hold === 'held') flags.push('Seller reports this unit held. Confirm who holds it and recheck the hold or release in writing.');
      else if (hold === 'released') flags.push('Seller reports release. This does not establish current availability, shipment or arrival.');
      else flags.push('Stock hold or release not stated.');
      flags.push('Seller statement only. Verify exact unit, release terms and present availability.');
    } else if (hold) flags.push('Stock hold or release applies only to an identified stock unit; ignore it for a slot or estimate.');
    return flags.join(' ');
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
    const intake = add(host, 'details');
    add(intake, 'summary', 'Exact specification, availability and priced coverage');
    add(intake, 'p', 'Record what the cited document actually covers. Do not use customer names or upload drawings. Counts alone do not establish equivalent scope.', 'hint');
    const demo = add(intake, 'button', 'Try fictional example');
    demo.type = 'button';
    const numeric = (parent, label, id) => {
      const el = control(parent, label, id, 'text');
      el.inputMode = 'numeric';
      el.maxLength = 6;
      return el;
    };
    const scopeBox = add(intake, 'fieldset', '', 'qc-row');
    add(scopeBox, 'legend', 'Request to price');
    const requirement = {
      lines: numeric(scopeBox, 'Required line count', 'qc-scope-lines'),
      units: numeric(scopeBox, 'Required unit count', 'qc-scope-units'),
      reference: control(scopeBox, 'Request document / page / revision', 'qc-scope-ref'),
      asOf: control(scopeBox, 'Review date', 'qc-scope-date', 'date')
    };
    const intakeItems = printable.splice(0);
    intakeItems.forEach((p) => { p.heading = 'Request / ' + p.heading; });
    const initialQuotes = add(intake, 'div', '', 'qc-evidence');
    const offers = [1,2].map((i) => {
      const col = columns[i];
      const key = 'qc-pilot-' + i + '-';
      const box = add(initialQuotes, 'fieldset');
      add(box, 'legend', col);
      const fields = {};
      add(box, 'h3', 'Priced coverage');
      fields.lines = numeric(box, 'Priced line count', key + 'lines');
      fields.units = numeric(box, 'Priced unit count', key + 'units');
      fields.coverageRef = control(box, 'Priced line IDs and quote document / page / revision', key + 'coverage-ref');
      const countNote = add(box, 'p', '', 'qc-flag');
      countNote.id = key + 'coverage-note';
      [fields.lines, fields.units].forEach((el) => el.setAttribute('aria-describedby', countNote.id));
      add(box, 'h3', 'Exact configuration');
      fields.config = select(box, 'Evidence basis', key + 'config', [
        ['', 'Not stated'], ['family', 'Catalogue or facility range'], ['claim', 'Supplier claim without exact record'],
        ['exact', 'Evidence cited for the exact offered configuration']
      ]);
      fields.configRef = control(box, 'Rating / cooling / voltage and document / page / revision', key + 'config-ref');
      const configNote = add(box, 'p', '', 'qc-flag');
      configNote.id = key + 'config-note';
      fields.config.setAttribute('aria-describedby', configNote.id);
      add(box, 'h3', 'Availability (not a delivery date)');
      fields.availability = select(box, 'Availability basis', key + 'availability', [
        ['', 'Not stated'], ['stock', 'Seller reports an identified stock unit'],
        ['slot', 'Supplier reports a reserved factory slot'],
        ['estimate', 'Unreserved production estimate']
      ]);
      fields.hold = select(box, 'Stock hold or release (identified stock only)', key + 'stock-hold', [
        ['', 'Unknown or not stated'], ['held', 'Seller reports held'], ['released', 'Seller reports released']
      ]);
      fields.availRef = control(box, 'Unit or slot ID and document / page / revision', key + 'availability-ref');
      fields.confirmed = control(box, 'Date on the source record', key + 'confirmed', 'date');
      fields.expiry = control(box, 'Expiry or recheck date', key + 'expiry', 'date');
      fields.owner = control(box, 'Evidence or follow-up owner (role)', key + 'owner');
      const availNote = add(box, 'p', '', 'qc-flag');
      availNote.id = key + 'availability-note';
      fields.availability.setAttribute('aria-describedby', availNote.id);
      intakeItems.push(...printable.splice(0).map((item) => ({...item, heading: col + ' / ' + item.heading, includeEmpty: item.el === fields.config || item.el === fields.availability})));
      for (const [heading, note] of [['Coverage review',countNote],['Configuration review',configNote],['Availability review',availNote]]) {
        intakeItems.push({heading: col + ' / ' + heading, note});
      }
      return {fields, countNote, configNote, availNote};
    });
    const activeIntake = () => intakeItems.some((item) => clean(item.el?.value));
    const value = (fields) => Object.fromEntries(Object.entries(fields).map(([key, el]) => [key, el.value]));
    const reviewIntake = () => {
      const req = value(requirement);
      for (const offer of offers) {
        const q = value(offer.fields);
        const outcome = coverage(req, q);
        const refs = unstated(req.reference) || unstated(q.coverageRef) ? ' Request or priced-line reference missing.' : '';
        offer.countNote.textContent = outcome.text + refs;
        offer.configNote.textContent = configurationReview(q.config, q.configRef);
        offer.availNote.textContent = availabilityReview(q.availability, q.availRef, q.confirmed, q.expiry, req.asOf, q.owner, q.hold);
      }
    };
    function loadExample() {
      if (Array.from(host.querySelectorAll('input,select,textarea')).some((el) => clean(el.value))) {
        live.textContent = 'The fictional example did not overwrite your entries. Print or clear them first.';
        return;
      }
      const put = (inputs, sample) => { Object.entries(sample).forEach(([key, val]) => { inputs[key].value = val; }); };
      put(requirement, {lines:'5',units:'14',reference:'Fictional RFQ · p. 2 · Rev B',asOf:'2027-01-15'});
      put(offers[0].fields, {lines:'5',units:'14',coverageRef:'Lines 1–5 · fictional Quote A · p. 3 · Rev A',config:'exact',
        configRef:'Line 1, 2,500 kVA ONAN / 60/20 kV; fictional A drawing p. 2 Rev A; check remaining lines',
        availability:'stock',hold:'held',availRef:'Fictional unit A-21 · seller list p. 1 Rev A',
        confirmed:'2027-01-05',expiry:'2027-01-12',owner:'Seller stock coordinator'});
      put(offers[1].fields, {lines:'3',units:'8',coverageRef:'Lines 1, 2 and 4 · fictional Quote B · p. 4 · Rev C',
        config:'family',configRef:'Fictional B catalogue p. 8 Rev C; no unit drawing',
        availability:'estimate',availRef:'Fictional Quote B · p. 4 Rev C · no reservation or site arrival',
        confirmed:'2027-01-10',expiry:'2027-01-31',owner:'Buyer procurement'});
      const seedTerms = {
        'rating-0':'Line 1: 2,500 kVA ONAN', 'voltage-0':'Line 1: 60 / 20 kV',
        'price-0':'All 5 lines / 14 units', 'price-1':'USD 115,000: 5 lines / 14 units',
        'price-2':'USD 113,000: 3 lines / 8 units'
      };
      Object.entries(seedTerms).forEach(([id, val]) => { doc.getElementById('qc-' + id).value = val; });
      detail.open = true;
      update();
      live.textContent = 'Fictional example loaded. No real supplier, inventory or quote is represented.';
    }
    demo.addEventListener('click', loadExample);
    add(host, 'h2', 'Before-PO evidence');
    add(host, 'p', 'Use the due milestone agreed for your project. Record any permission to proceed conditionally, who approved it and the next stop point.');
    const redraw = [reviewIntake];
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
      if (activeIntake()) add(printout, 'h2', 'Exact specification, availability and priced coverage');
      [...(activeIntake() ? intakeItems : []), ...printable].forEach(({el, heading, note, includeEmpty}) => {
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
  if (typeof module === 'object' && module.exports) module.exports = {literal, milestone, validDate, sequence, evidenceReminder, coverage, configurationReview, availabilityReview, mount};
  else if (typeof document !== 'undefined') mount(document.getElementById('private-quote-compare'));
}());
