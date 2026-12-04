/* Local browser-only quote worksheet. No network or storage. */
(function () {
  'use strict';
  const fields = [
    { id: 'configuration', label: 'Transformer configuration', hint: 'Type, rating, primary/secondary voltage, phase, frequency, connection and applicable spec revision.' },
    { id: 'delivery-scope', label: 'Delivery scope and destination', hint: 'Named site, shipping terms, freight, taxes/duties, offload and other exclusions.' },
    { id: 'delivered-price', label: 'Total delivered price and currency', hint: 'Use amount and currency, same destination and scope. Keep exclusions visible; do not treat equipment price as delivered cost.' },
    { id: 'site-date', label: 'On-site delivery date', hint: 'Record date or lead-time trigger and basis. If quote only gives ex-works timing, mark on-site date unknown.' },
    { id: 'fat', label: 'Factory acceptance testing (FAT)', hint: 'Included tests, any witness option, report scope and extra cost.' },
    { id: 'warranty', label: 'Warranty duration and start', hint: 'Capture the event that starts the warranty, the term, and exclusions.' },
    { id: 'deviations', label: 'Deviations, exclusions and open conditions', hint: 'Use “None stated in quote” only if appropriate; it does not mean full compliance.' },
    { id: 'validity', label: 'Quote validity', hint: 'Record validity end date and escalation or price conditions if stated.' },
  ];
  const records = [
    ['request', 'RFQ reference, revision and delivery site'],
    ['quote-a', 'Quote A reference, revision and date'],
    ['quote-b', 'Quote B reference, revision and date'],
  ];
  const val = (text) => String(text ?? '').trim();
  const canonical = (text) => val(text).toLowerCase().replace(/\s+/g, ' ');
  const gap = (line, side) => {
    const entry = line[side] || {};
    const missing = [];
    if (!val(entry.value)) missing.push('value not entered');
    if (!val(entry.source)) missing.push('quote page or clause not entered');
    return missing;
  };

  function inspect(state) {
    const findings = [];
    for (const [id, label] of records) {
      if (!val(state.records[id])) findings.push(label + ': not entered.');
    }
    for (const field of fields) {
      const line = state.lines[field.id] || {};
      if (!val(line.requirement)) findings.push(field.label + ': buyer requirement not entered.');
      for (const [side, label] of [['a', 'Quote A'], ['b', 'Quote B']]) {
        const missing = gap(line, side);
        if (missing.length) findings.push(field.label + ', ' + label + ': ' + missing.join('; ') + '.');
      }
    }
    const differences = fields.filter(({ id }) => {
      const line = state.lines[id] || {};
      return val(line.a?.value) && val(line.b?.value) &&
        canonical(line.a.value) !== canonical(line.b.value);
    }).map(({ label }) => label);
    return { findings, differences };
  }

  function worksheet(state) {
    const show = (value) => val(value) || '[not entered]';
    const result = inspect(state);
    const lines = [
      'TRANSFORMERPATH | PRIVATE QUOTE COMPARISON WORKSHEET',
      'User-entered records. No recommendation, technical verification, supplier matching or consent to share.',
      '', 'RECORD REFERENCES',
      ...records.map(([id, label]) => label + ': ' + show(state.records[id])),
    ];
    for (const field of fields) {
      const line = state.lines[field.id] || {};
      lines.push('', field.label.toUpperCase(), 'Buyer requirement: ' + show(line.requirement),
        'Quote A: ' + show(line.a?.value), 'Quote A source: ' + show(line.a?.source),
        'Quote B: ' + show(line.b?.value), 'Quote B source: ' + show(line.b?.source));
    }
    lines.push('', 'MISSING ENTRIES', ...(result.findings.length ? result.findings : ['No blank fields flagged. Check scope and evidence before making a decision.']),
      '', 'DIFFERENT WORDING TO REVIEW', ...(result.differences.length ? result.differences : ['No differing non-blank wording flagged; this does not establish equivalence.']),
      '', 'OPEN QUESTIONS AND OWNER', show(state.followup));
    return lines.join('\n') + '\n';
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { fields, inspect, worksheet };
    return;
  }

  const byId = (id) => document.getElementById(id);
  const wrap = byId('qc-workbench');
  const status = byId('qc-status');
  const findings = byId('qc-findings');
  const inputs = new Map([['qc-followup', byId('qc-followup')]]);
  function entry(parent, id, labelText, maxLength = 180, multiline = false) {
    const div = document.createElement('div');
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = labelText;
    const input = document.createElement(multiline ? 'textarea' : 'input');
    if (multiline) input.rows = 2;
    else input.type = 'text';
    input.id = id;
    input.maxLength = maxLength;
    input.autocomplete = 'off';
    inputs.set(id, input);
    div.append(label, input);
    parent.append(div);
  }

  for (const [id, label] of records) entry(byId('qc-records'), 'qc-' + id, label);
  for (const { id, label, hint } of fields) {
    const block = document.createElement('fieldset');
    block.className = 'qc-card';
    const legend = document.createElement('legend');
    legend.textContent = label;
    const instruction = document.createElement('p');
    instruction.textContent = hint;
    const grid = document.createElement('div');
    grid.className = 'qc-fields';
    entry(grid, id + '-need', 'Buyer requirement', 320, true);
    for (const [side, name] of [['a', 'Quote A'], ['b', 'Quote B']]) {
      const div = document.createElement('div');
      entry(div, id + '-' + side, name + ' entry', 320, true);
      entry(div, id + '-' + side + '-source', name + ' page or clause');
      grid.append(div);
    }
    block.append(legend, instruction, grid);
    byId('qc-lines').append(block);
  }

  const valueOf = (id) => inputs.get(id).value;
  function state() {
    return {
      records: Object.fromEntries(records.map(([id]) => [id, valueOf('qc-' + id)])),
      lines: Object.fromEntries(fields.map(({ id }) => [
        id, { requirement: valueOf(id + '-need'),
          a: { value: valueOf(id + '-a'), source: valueOf(id + '-a-source') },
          b: { value: valueOf(id + '-b'), source: valueOf(id + '-b-source') } },
      ])),
      followup: valueOf('qc-followup'),
    };
  }

  function putFindings(items) {
    findings.replaceChildren(...items.map((description) => {
      const li = document.createElement('li');
      li.textContent = description;
      return li;
    }));
    findings.hidden = !items.length;
  }
  function clearFindings(message) {
    putFindings([]);
    status.textContent = message;
  }
  byId('qc-check').addEventListener('click', () => {
    const result = inspect(state());
    putFindings(result.findings.concat(result.differences.map((field) => field + ': quote wording differs. Confirm whether the offers are on the same basis.')));
    status.textContent = result.findings.length
      ? 'Incomplete worksheet. Review missing entries and wording differences below.'
      : 'No blank fields flagged. Review any wording differences and confirm scope and evidence before deciding.';
  });
  byId('qc-download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([worksheet(state())], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'transformer-quote-worksheet.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
  byId('qc-clear').addEventListener('click', () => {
    if ([...inputs.values()].some((input) => val(input.value)) &&
      !window.confirm('Clear all entries on this worksheet?')) return;
    for (const input of inputs.values()) input.value = '';
    clearFindings('Worksheet cleared.');
  });
  wrap.addEventListener('input', () => {
    clearFindings('Entries changed. Check again when you are ready.');
  });
  wrap.hidden = false;
})();
