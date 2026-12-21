'use strict';
/* AI-assisted 3D engineering workflow — rule-based, client-side/static only.
 * No generative model is called and no diagnosis is made. Turns a selected
 * 3D sub-assembly into a what-to-verify checklist, design-to-test
 * traceability, guided prompts and an RFQ gap handoff. Guardrails:
 * unstated MVA/kV/uk%/rise basis/test baselines stay "To confirm" — never
 * guessed; educational/specification aid, not certification or sign-off. */

const NON_CERTIFICATION = 'AI + 3D guidance is an educational and specification aid based on established practice and referenced IEC/IEEE designations — not a product certification, regulatory approval, or formal/stamped engineering sign-off.';
const TO_CONFIRM = 'To confirm';

const SUBSYSTEMS = [
  {
    id: 'core-windings', name: 'Core & windings (active part)',
    verify: [
      'Rated power (MVA/kVA), HV/LV voltages (kV), frequency and phase count as stated — unstated values stay To confirm',
      'Vector group / phase displacement and short-circuit impedance (uk %) against any parallel unit',
      'Insulation levels (BIL / power-frequency withstand) for each winding',
      'Losses (no-load / load) and the capitalisation basis if losses are evaluated commercially'
    ],
    trace: [
      ['Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)', '/guides/factory-acceptance-tests/', 'Ratio, winding resistance, losses and impedance are measured on the active part at FAT'],
      ['Frequency-response traces', '/guides/frequency-response-analysis/', 'FRA fingerprint of the winding assembly is the baseline for transport / through-fault comparison'],
      ['Loading above nameplate (IEC 60076-7 & IEEE C57.91)', '/guides/loading-above-nameplate/', 'Winding hot-spot temperature drives insulation ageing under overload']
    ],
    guides: [['Read the nameplate', '/guides/reading-a-transformer-nameplate/'], ['Vector group and paralleling', '/guides/vector-group-and-paralleling/']]
  },
  {
    id: 'tap-changer', name: 'Tap-changer (OLTC / off-circuit)',
    verify: [
      'OLTC vs off-circuit (de-energized) duty, tap range and step size — To confirm if not stated',
      'Voltage-regulation requirement and control mode (manual / automatic, parallel control)',
      'Rated through-current and step voltage against the winding it taps',
      'Maintenance interval and oil compartment arrangement for the diverter switch'
    ],
    trace: [
      ['Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)', '/guides/factory-acceptance-tests/', 'Tap-changer operation and ratio at every tap position are checked at FAT'],
      ['Site tests before energization', '/guides/site-tests-before-energization/', 'Ratio and tap-position checks are repeated on site before first energization']
    ],
    guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Vector group and paralleling', '/guides/vector-group-and-paralleling/']],
    hub: ['OLTC tap-changer suppliers', '/manufacturers/capability/oltc-tap-changers/']
  },
  {
    id: 'bushings', name: 'Bushings & leads',
    verify: [
      'Bushing voltage class, BIL and creepage distance for the site pollution level — To confirm if not stated',
      'Rated current of HV/LV bushings against unit rating and any overload duty',
      'Terminal arrangement, cable-box vs open-air connection and phase spacing',
      'Test tap provision and tan-delta / capacitance baseline records'
    ],
    trace: [
      ['Site tests before energization', '/guides/site-tests-before-energization/', 'Bushing condition and connections are verified after transport and assembly'],
      ['Loading above nameplate (IEC 60076-7 & IEEE C57.91)', '/guides/loading-above-nameplate/', 'Bushings and leads have their own thermal/current limits during overload']
    ],
    guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Read the nameplate', '/guides/reading-a-transformer-nameplate/']],
    hub: ['Bushing suppliers', '/manufacturers/capability/bushings/']
  },
  {
    id: 'cooling', name: 'Cooling system (radiators, fans, pumps)',
    verify: [
      'Cooling code per rating stage (e.g. ONAN/ONAF) and the MVA available at each stage',
      'Temperature-rise basis named explicitly — IEC vs IEEE/ANSI conventions are not interchangeable',
      'Site ambient temperature, altitude and airflow restrictions — To confirm if not stated',
      'Fan/pump control, redundancy and auxiliary supply requirements'
    ],
    trace: [
      ['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/', 'Rise limits and cooling stages define the thermal margin'],
      ['Loading above nameplate (IEC 60076-7 & IEEE C57.91)', '/guides/loading-above-nameplate/', 'Cooling status and ambient decide how much overload is available']
    ],
    guides: [['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/'], ['Read the nameplate', '/guides/reading-a-transformer-nameplate/']]
  },
  {
    id: 'insulation', name: 'Insulating liquid & solid insulation',
    verify: [
      'Liquid type — mineral oil vs natural/synthetic ester — and compatibility with materials and gaskets',
      'Acceptance limits for the voltage class and new vs in-service condition; do not apply one liquid\u2019s limits to another',
      'Moisture controls for liquid and solid (cellulose) insulation during transport, storage and filling',
      'Transformerboard / solid insulation system and drying process evidence'
    ],
    trace: [
      ['Insulating liquid', '/guides/insulating-liquid-acceptance/', 'Dielectric and moisture acceptance by liquid type and voltage class'],
      ['Dissolved-gas results', '/guides/dissolved-gas-analysis/', 'DGA trend, not a single sample, screens for developing faults'],
      ['Site tests before energization', '/guides/site-tests-before-energization/', 'Liquid condition is re-checked after transport / oil filling']
    ],
    guides: [['Insulating liquid', '/guides/insulating-liquid-acceptance/'], ['Dissolved-gas results', '/guides/dissolved-gas-analysis/']],
    hub: ['Components & materials directory', '/components.html']
  },
  {
    id: 'protection', name: 'Protection & monitoring accessories',
    verify: [
      'Buchholz / sudden-pressure relay provision, alarm and trip settings — To confirm if not stated',
      'Temperature indicators (oil / winding), oil-level and pressure-relief devices',
      'Monitoring scope (DGA, moisture, bushing) vs alarm-only accessories',
      'Wiring, marshalling kiosk and SCADA signal list'
    ],
    trace: [
      ['Site tests before energization', '/guides/site-tests-before-energization/', 'Protection devices are function-tested before first energization'],
      ['Dissolved-gas results', '/guides/dissolved-gas-analysis/', 'Gas monitoring complements periodic DGA sampling']
    ],
    guides: [['Site tests before energization', '/guides/site-tests-before-energization/'], ['Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)', '/guides/factory-acceptance-tests/']],
    hub: ['Components & materials directory', '/components.html']
  },
  {
    id: 'tank-enclosure', name: 'Tank & enclosure (oil-immersed vs cast-resin)',
    verify: [
      'Construction type for the application — oil-immersed vs cast-resin / dry-type — and fire-safety requirements',
      'Enclosure / IP rating, indoor vs outdoor siting and ventilation',
      'Transport dimensions, mass and site access constraints — To confirm if not stated',
      'Corrosion protection / paint system for the site environment'
    ],
    trace: [
      ['Site tests before energization', '/guides/site-tests-before-energization/', 'Enclosure, earthing and accessory assembly are checked on site'],
      ['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/', 'Enclosure and ventilation change the available thermal margin']
    ],
    guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/']],
    hub: ['Manufacturer directory', '/manufacturers.html']
  }
];

/* Fields an inquiry must state; missing ones are flagged, never filled in. */
const REQUIRED_FIELDS = [
  ['mva', 'Rated power (MVA/kVA)'],
  ['hvKv', 'Primary voltage (kV)'],
  ['lvKv', 'Secondary voltage (kV)'],
  ['frequencyHz', 'Frequency (Hz)'],
  ['vectorGroup', 'Vector group / phase displacement'],
  ['impedancePct', 'Short-circuit impedance (uk %)'],
  ['coolingCode', 'Cooling code'],
  ['riseBasis', 'Temperature-rise basis (IEC vs IEEE/ANSI)'],
  ['tapChanger', 'Tap-changer type and range'],
  ['tests', 'Routine / type / special test scope']
];

function subsystemById(id) {
  return SUBSYSTEMS.find(function (s) { return s.id === id; }) || null;
}

function stated(inputs, key) {
  if (!inputs) return null;
  const v = inputs[key];
  if (v === undefined || v === null || String(v).trim() === '') return null;
  return String(v).trim();
}

/* Subsystem-to-specification checklist + RFQ gap flags for one 3D selection.
 * Entered values are echoed verbatim; missing fields stay To confirm. */
function subsystemChecklist(id, inputs) {
  const sub = subsystemById(id);
  if (!sub) return { ok: false, error: 'Select a 3D sub-assembly first: ' + SUBSYSTEMS.map(function (s) { return s.id; }).join(', ') + '.' };
  const fields = REQUIRED_FIELDS.map(function (pair) {
    const value = stated(inputs, pair[0]);
    return { key: pair[0], label: pair[1], value: value, status: value ? 'stated' : TO_CONFIRM };
  });
  const gaps = fields.filter(function (f) { return !f.value; }).map(function (f) { return f.label; });
  return {
    ok: true,
    subsystem: sub.name,
    verify: sub.verify.slice(),
    traceability: sub.trace.map(function (t) { return { label: t[0], href: t[1], why: t[2] }; }),
    guides: sub.guides.map(function (g) { return { label: g[0], href: g[1] }; }),
    hub: sub.hub ? { label: sub.hub[0], href: sub.hub[1] } : null,
    fields: fields,
    gaps: gaps,
    readyForRfq: gaps.length === 0,
    guardrail: NON_CERTIFICATION
  };
}

/* Five guided prompt templates. Placeholders in {braces} are filled only
 * with values the user stated; anything unstated stays "To confirm". */
const PROMPT_TEMPLATES = [
  {
    id: 'subsystem-checklist',
    title: '1 · Subsystem what-to-verify checklist',
    prompt: 'I selected the {subsystem} in the 3D explorer. Give me a tight what-to-verify checklist for specifying it: voltage/rating dependencies, IEC vs IEEE/ANSI conventions where they differ, and mark every unstated value (MVA/kVA, kV, uk %, rise basis) as "To confirm" instead of guessing.',
    links: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Read the nameplate', '/guides/reading-a-transformer-nameplate/']]
  },
  {
    id: 'design-to-test-traceability',
    title: '2 · Design-to-test traceability',
    prompt: 'For the {subsystem}, show which factory tests (IEC 60076-1 / IEEE C57.12.90), site tests before energization, and in-service checks (DGA, insulating liquid, FRA, loading per IEC 60076-7 / IEEE C57.91) verify it, what baseline record to keep from each stage, and which missing baselines stay "To confirm".',
    links: [['Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)', '/guides/factory-acceptance-tests/'], ['Site tests before energization', '/guides/site-tests-before-energization/']]
  },
  {
    id: 'paralleling-vector-impedance',
    title: '3 · Paralleling: vector group & impedance',
    prompt: 'How do vector group / phase displacement, voltage ratio and tap position, and short-circuit impedance (uk %) decide whether this unit can run in parallel with an existing transformer? My stated values are: {statedValues}. Flag anything missing as "To confirm" and explain the circulating-current / load-sharing risk of each mismatch.',
    links: [['Vector group and paralleling', '/guides/vector-group-and-paralleling/'], ['IEC 60076 design calculator', '/calculator.html']]
  },
  {
    id: 'cooling-temperature-rise',
    title: '4 · Cooling mode & temperature rise',
    prompt: 'Explain how the cooling code ({coolingCode}) and rating stages relate to temperature-rise limits, and why IEC and IEEE/ANSI rise figures must not be compared without naming the basis, ambient and load cycle. Mark unstated ambient/rise values as "To confirm".',
    links: [['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/'], ['Loading above nameplate (IEC 60076-7 & IEEE C57.91)', '/guides/loading-above-nameplate/']]
  },
  {
    id: 'rfq-gap-flagging',
    title: '5 · Inquiry / RFQ gap flagging from 3D context',
    prompt: 'Turn my 3D configuration into an inquiry checklist for the RFQ Board: list confirmed specs exactly as stated ({statedValues}), flag missing ratings, paralleling constraints and unstated standards/test choices as "To confirm", and do not invent MVA, kV, impedance or test values.',
    links: [['RFQ Readiness Checker', '/tools/rfq-readiness/'], ['Free RFQ Board', '/rfq.html']]
  }
];

function fillPrompt(template, values) {
  values = values || {};
  return template.prompt.replace(/\{(\w+)\}/g, function (m, key) {
    const v = stated(values, key);
    return v || TO_CONFIRM;
  });
}

/* 3-stage handoff: 3D selection -> verified checklist -> RFQ-ready brief.
 * Each stage carries forward only stated values plus explicit To-confirm
 * placeholders, so nothing is silently assumed between stages. */
const HANDOFF_STAGES = [
  {
    stage: 1, id: 'inspect', title: 'Inspect & isolate in 3D',
    action: 'Orbit, explode or toggle oil-immersed vs cast-resin, and select the sub-assembly (core & windings, tap-changer, bushings, cooling, insulation, protection, tank/enclosure).',
    output: 'Selected sub-assembly + any ratings you actually stated; everything else stays To confirm.',
    links: [['Free 3D Explorer', '/explorer.html'], ['Power Transformer 3D Explorer', '/power3d.html'], ['Components & materials', '/components.html']]
  },
  {
    stage: 2, id: 'verify', title: 'Verify standards & physics',
    action: 'Run the subsystem what-to-verify checklist and design-to-test traceability against the IEC/IEEE guides and the design calculator; resolve or explicitly carry each To-confirm item.',
    output: 'Checklist with stated values echoed verbatim, gaps flagged, and FAT/site/DGA/FRA/loading baselines named.',
    links: [['IEC 60076 design calculator', '/calculator.html'], ['Practical guides', '/guides/'], ['TP AI Lab', '/ai-lab/']]
  },
  {
    stage: 3, id: 'specify', title: 'Specify & source',
    action: 'Hand the verified checklist to the RFQ Readiness Checker, then post on the free RFQ Board or search manufacturers with confirmed specs only — To-confirm placeholders travel with the brief.',
    output: 'Quote-ready inquiry brief (or an honest gap list) with non-certification framing; no guessed values.',
    links: [['RFQ Readiness Checker', '/tools/rfq-readiness/'], ['Free RFQ Board', '/rfq.html'], ['Manufacturer directory', '/manufacturers.html']]
  }
];

function handoff(id, inputs) {
  const check = subsystemChecklist(id, inputs);
  if (!check.ok) return check;
  const statedValues = check.fields.filter(function (f) { return f.value; })
    .map(function (f) { return f.label + ': ' + f.value; }).join('; ') || TO_CONFIRM;
  return {
    ok: true,
    subsystem: check.subsystem,
    stages: HANDOFF_STAGES.map(function (s) {
      return { stage: s.stage, id: s.id, title: s.title, action: s.action, output: s.output,
        links: s.links.map(function (l) { return { label: l[0], href: l[1] }; }) };
    }),
    checklist: check,
    brief: [
      'Transformer inquiry brief from 3D context — ' + check.subsystem,
      'Stated: ' + statedValues,
      'To confirm before pricing: ' + (check.gaps.length ? check.gaps.join('; ') : 'none — core fields stated'),
      NON_CERTIFICATION
    ].join('\n'),
    guardrail: NON_CERTIFICATION
  };
}

const api = { NON_CERTIFICATION, TO_CONFIRM, SUBSYSTEMS, REQUIRED_FIELDS, PROMPT_TEMPLATES, HANDOFF_STAGES, subsystemById, subsystemChecklist, fillPrompt, handoff };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TPAI3D = api;
