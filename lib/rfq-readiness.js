/* Transformer Inquiry & RFQ Readiness Checker — shared browser/Node rules.
   Drafting aid only. Unstated values stay "To confirm" — never invented,
   never defaulted. Readiness is a completeness triage, not certification,
   not a stamped engineering sign-off, not a quote. */
'use strict';

const NON_CERTIFICATION = 'Drafting checklist based on established engineering practice and referenced IEC / IEEE designations — not a product certification, regulatory approval, or stamped engineering sign-off. Confirm ratings, standard editions and final specs with qualified engineers before procurement.';
const TO_CONFIRM = 'To confirm — not stated';

const FIELDS = [
  // step 1
  ['role', 'Equipment role', 1], ['scopeMode', 'Scope mode (new / replacement-parallel / component package)', 1],
  ['scopeGrade', 'Transformer scope status (confirmed / inferred / under review)', 1],
  // step 2
  ['rating', 'Rated power (MVA or kVA, as entered)', 2], ['hvKv', 'Primary voltage (kV)', 2],
  ['lvKv', 'Secondary voltage (kV)', 2], ['frequencyHz', 'Nominal frequency (Hz)', 2],
  ['phases', 'Phase count', 2], ['unitCount', 'Unit count', 2],
  ['tapChanger', 'Tap changer (OLTC vs off-circuit / de-energized)', 2], ['tapRange', 'Tap range / step size', 2],
  // step 3
  ['vectorGroup', 'Vector group / phase displacement', 3], ['paralleling', 'Parallel operation with existing unit(s)', 3],
  ['impedancePct', 'Short-circuit impedance (%) or tolerance', 3], ['coolingCode', 'Cooling code', 3],
  ['tempRise', 'Temperature-rise limits (as entered)', 3], ['tempRiseBasis', 'Temperature-rise basis (IEC vs IEEE/ANSI)', 3],
  ['siteConditions', 'Site ambient / altitude / indoor-outdoor', 3],
  // step 4
  ['standards', 'Applicable IEC / IEEE-ANSI designations', 4], ['tests', 'Routine / type / special test scope', 4],
  ['baseline', 'Pre-energization / baseline expectations', 4], ['delivery', 'Target delivery window', 4],
  ['country', 'Country / site context', 4],
];
const LABEL = Object.fromEntries(FIELDS.map(([k, l]) => [k, l]));

function clean(f) {
  const out = {};
  for (const [k] of FIELDS) {
    const v = f && f[k] !== undefined && f[k] !== null ? String(f[k]).trim() : '';
    out[k] = v === '' ? null : v;
  }
  return out;
}
const num = v => { if (v === null) return null; const n = parseFloat(String(v).replace(/[^0-9.+-]/g, '')); return Number.isFinite(n) ? n : null; };

function assess(input) {
  const f = clean(input);
  const blockers = [], warnings = [], conflicts = [];
  const flag = (list, field, message, guide) => list.push({ field, label: LABEL[field] || field, message, guide: guide || null });

  // Blockers: cannot price without these.
  if (!f.rating) flag(blockers, 'rating', 'Blocker: rated power missing — unstated, confirm before pricing.', '/guides/transformer-inquiry/');
  if (!f.hvKv || !f.lvKv) flag(blockers, 'hvKv', 'Blocker: primary/secondary voltage missing — unstated, confirm before pricing.', '/guides/transformer-inquiry/');
  if (!f.unitCount) flag(warnings, 'unitCount', 'Unit count unstated — confirm quantity before pricing.');
  if (!f.frequencyHz) flag(warnings, 'frequencyHz', 'Frequency unstated — do not assume 50 or 60 Hz.');
  if (!f.phases) flag(warnings, 'phases', 'Phase count unstated.');
  if (!f.role) flag(warnings, 'role', 'Equipment role not selected (power / substation / GSU / distribution / dry-type).');

  // Scope provenance.
  const grade = (f.scopeGrade || '').toLowerCase();
  const inferred = /infer|under review|unknown|early concept/.test(grade);
  if (!f.scopeGrade) flag(warnings, 'scopeGrade', 'Scope status not stated — mark confirmed, or inferred/under review if from a broader substation/project notice.');
  if (inferred) flag(conflicts, 'scopeGrade', 'Scope is inferred / under review: verify transformer count and MVA in the primary notice before treating this as a confirmed transformer requirement.', '/tenders.html');

  // Tap / regulation.
  if (!f.tapChanger) flag(warnings, 'tapChanger', 'Tap-changer type unstated (OLTC vs off-circuit).');
  if (/oltc|on-load/i.test(f.tapChanger || '') && !f.tapRange)
    flag(conflicts, 'tapRange', 'OLTC selected without step range / control notes — state tap range, step size and regulation needs.', '/guides/transformer-inquiry/');
  if (f.tapRange && !f.tapChanger) flag(warnings, 'tapChanger', 'Tap range given but tap-changer type unstated.');

  // Paralleling.
  const parallel = /^(yes|true|parallel)/i.test(f.paralleling || '') || /replacement|parallel/i.test(f.scopeMode || '');
  if (parallel && !f.vectorGroup) flag(conflicts, 'vectorGroup', 'Paralleling without vector group: phase displacement must match the existing unit.', '/guides/vector-group-and-paralleling/');
  if (parallel && !f.impedancePct) flag(conflicts, 'impedancePct', 'Paralleling without impedance criteria: load sharing cannot be checked.', '/guides/vector-group-and-paralleling/');
  if (!f.vectorGroup && !parallel) flag(warnings, 'vectorGroup', 'Vector group unstated.', '/guides/vector-group-and-paralleling/');
  if (!f.impedancePct && !parallel) flag(warnings, 'impedancePct', 'Impedance (%) / tolerance unstated.');

  // Cooling / temperature rise.
  if (!f.coolingCode) flag(warnings, 'coolingCode', 'Cooling code unstated (e.g. ONAN/ONAF, AN/AF for dry-type).', '/guides/cooling-and-temperature-rise/');
  if (f.tempRise && !f.tempRiseBasis)
    flag(conflicts, 'tempRiseBasis', 'Temperature-rise numbers entered without naming the IEC or IEEE/ANSI basis — the two conventions differ; do not compare across them.', '/guides/cooling-and-temperature-rise/');
  if (!f.siteConditions) flag(warnings, 'siteConditions', 'Site ambient / altitude / indoor-outdoor unstated — thermal margin depends on it.', '/guides/cooling-and-temperature-rise/');

  // Standards & tests.
  if (!f.standards) flag(warnings, 'standards', 'No IEC / IEEE-ANSI designations named — name the applicable editions in the inquiry.');
  if (!f.tests) flag(warnings, 'tests', 'Test scope unstated — distinguish routine vs type vs special tests.', '/guides/factory-acceptance-tests/');
  else if (/^standard tests?\.?$/i.test(f.tests))
    flag(conflicts, 'tests', '"Standard tests" is vague — distinguish routine vs type/special tests and baseline records.', '/guides/factory-acceptance-tests/');
  if (!f.baseline) flag(warnings, 'baseline', 'Pre-energization / baseline expectations unstated (FAT records, FRA/oil baselines).', '/guides/site-tests-before-energization/');

  // Commercial.
  if (!f.delivery) flag(warnings, 'delivery', 'Target delivery window unstated.');
  if (!f.country) flag(warnings, 'country', 'Country / site context unstated — standards, ambient and logistics depend on it.');

  // Sanity conflicts (only on entered numbers; nothing inferred).
  const hv = num(f.hvKv), lv = num(f.lvKv);
  if (hv !== null && lv !== null && hv <= lv && !/step-up|gsu/i.test(f.role || ''))
    flag(conflicts, 'hvKv', 'Primary voltage is not above secondary and role is not GSU/step-up — check for swapped HV/LV entries.');
  const uk = num(f.impedancePct);
  if (uk !== null && (uk <= 0 || uk > 30)) flag(conflicts, 'impedancePct', 'Impedance value looks implausible as a percentage — verify the entered figure; it is shown as entered, not corrected.');

  const filled = FIELDS.filter(([k]) => f[k]).length;
  let status;
  if (blockers.length || inferred) status = 'Early Scope / Inferred';
  else if (conflicts.length || warnings.length) status = 'Needs Key Clarifications';
  else status = 'Ready to Quote';

  return { fields: f, status, blockers, warnings, conflicts,
    completeness: { filled, total: FIELDS.length },
    missing: FIELDS.filter(([k]) => !f[k]).map(([k]) => k) };
}

function brief(input, opts) {
  const a = assess(input);
  const date = (opts && opts.date) || new Date().toISOString().slice(0, 10);
  const lines = [
    '# Transformer inquiry / RFQ readiness brief',
    'Draft date: ' + date + ' · Readiness: ' + a.status +
      ' · Fields stated: ' + a.completeness.filled + '/' + a.completeness.total,
    '',
  ];
  for (let step = 1; step <= 4; step++) {
    lines.push('## Step ' + step);
    for (const [k, label, s] of FIELDS) if (s === step)
      lines.push('- ' + label + ': ' + (a.fields[k] || TO_CONFIRM));
    lines.push('');
  }
  const section = (title, items) => {
    lines.push('## ' + title);
    if (!items.length) lines.push('- None flagged.');
    for (const i of items) lines.push('- ' + i.label + ': ' + i.message);
    lines.push('');
  };
  section('Blockers', a.blockers); section('Conflicts to resolve', a.conflicts); section('Gaps / warnings', a.warnings);
  lines.push('## Next steps',
    '- Post the requirement on the free RFQ Board: https://transformerpath.com/rfq.html',
    '- Guides: Write the inquiry, Read the nameplate, Cooling and temperature rise, Vector group and paralleling, Factory acceptance tests (IEC 60076-1 / IEEE C57.12.90).',
    '', NON_CERTIFICATION);
  return { text: lines.join('\n'), assessment: a };
}

function briefCsv(input, opts) {
  const a = assess(input);
  const date = (opts && opts.date) || new Date().toISOString().slice(0, 10);
  const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
  const rows = [['field', 'label', 'value_or_status', 'draft_date', 'readiness']];
  for (const [k, label] of FIELDS)
    rows.push([k, label, a.fields[k] || TO_CONFIRM, date, a.status]);
  for (const [kind, items] of [['blocker', a.blockers], ['conflict', a.conflicts], ['warning', a.warnings]])
    for (const i of items) rows.push([kind + ':' + i.field, i.label, i.message, date, a.status]);
  return rows.map(r => r.map(esc).join(',')).join('\n') + '\n';
}

function briefJson(input, opts) {
  const a = assess(input);
  const date = (opts && opts.date) || new Date().toISOString().slice(0, 10);
  const fields = {};
  for (const [k, label, step] of FIELDS)
    fields[k] = { label, step, value: a.fields[k] || null, status: a.fields[k] ? 'stated' : TO_CONFIRM };
  return JSON.stringify({
    schema: 'transformerpath/rfq-readiness-brief/v1',
    draftDate: date, readiness: a.status, completeness: a.completeness,
    fields, blockers: a.blockers, conflicts: a.conflicts, warnings: a.warnings,
    missing: a.missing,
    nextSteps: ['Post the requirement on the free RFQ Board: https://transformerpath.com/rfq.html'],
    notice: NON_CERTIFICATION,
  }, null, 2) + '\n';
}

/* Free vs Pro boundary — honest entitlements only. The checker itself is
   free in full; nothing here is gated. Pro/Learning list real inclusions. */
const BOUNDARY = {
  free: ['Full readiness checker: all steps, score, blockers/conflicts/gaps',
    'Markdown / CSV / JSON / text brief export, dated, with non-certification note',
    'Save and reuse drafts in this browser (local only, no account)',
    'RFQ Board posting, practical guides, AI Lab inquiry drafter'],
  notIncluded: ['Cloud templates or saved spec briefs that sync across devices — drafts stay in this browser; no current plan unlocks sync',
    'Email alerts of any kind — no current plan unlocks alerts',
    'Certification, stamped sign-off, or a supplier quote — the brief is a drafting checklist'],
  learning: 'Learning — $199: single payment, 12 months, no auto-renewal; 26-chapter design course, 11 interactive 3D models, live IEC 60076 design calculator.',
  pro: 'Engineering Pro — $599: single payment, 12 months, no auto-renewal; everything in Learning plus BOM/material costing, PDF reports, rating-plate and factory-test drafting, country adapter. It does not add cloud templates, saved-brief sync, or alerts.',
};

const api = { FIELDS, LABEL, TO_CONFIRM, NON_CERTIFICATION, BOUNDARY, assess, brief, briefCsv, briefJson };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TPRFQReadiness = api;
