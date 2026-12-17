'use strict';
/* Answer-first AEO blocks for engineering guides: one question-style heading
 * with a direct 1-2 sentence answer in visible HTML, mirrored exactly in
 * FAQPage JSON-LD. Optional comparison table rendered under the answer.
 * Established practice only — never certification. */
const ANSWERS = {
  'factory-acceptance-tests': {
    cap: ['/manufacturers/capability/765-kv/', 'Compare 765 kV transformer manufacturers'],
    q: 'What is the difference between routine and site tests under IEC 60076-1 and IEEE C57.12.90?',
    a: 'Routine factory tests are done on every unit before dispatch under IEC 60076-1 / IEEE C57.12.90 (type tests prove one unit of a design, special tests only when the contract asks), while site tests re-check the unit after transport and assembly, before energization. An inquiry that says "full FAT" does not say which list applies, so name the document and any test wanted on that serial number.'
  },
  'site-tests-before-energization': {
    cap: ['/manufacturers/capability/generator-step-up/', 'Generator step-up transformer manufacturers'],
    q: 'Why are site tests needed if the transformer already passed factory tests?',
    a: 'Pre-energization site tests verify that a transformer suffered no transport or assembly damage and is safe to energize after arrival on site — before applying first voltage. Even when factory tests pass, shipping vibration, handling, moisture exposure, or field accessory installation can introduce issues that require pre-energization checks.',
    table: {
      head: ['Site check area', 'Purpose before first energization', 'Key practice note'],
      rows: [
        ['Ratio & winding resistance', 'Confirm tap positions, turns ratio consistency, and winding/connection integrity', 'Compare against factory test sheets across tap steps'],
        ['Insulating liquid condition', 'Check dielectric, moisture, and oil readiness after transport/oil filling', 'Account for voltage class and liquid type (mineral oil vs. ester)'],
        ['Baseline / diagnostic traces', 'Capture or verify reference traces (such as frequency response) prior to energization', 'Archive clean baselines for future transport or through-fault checks']
      ]
    }
  },
  'reading-a-transformer-nameplate': {
    cap: ['/manufacturers/capability/power-transformers/', 'Power transformer manufacturers'],
    q: 'What does a transformer nameplate guarantee — and what does it not?',
    a: 'A transformer nameplate defines the rated electrical, thermal, and connection parameters under which the unit is designed to operate — and what each line does not promise beyond those stated conditions. Engineers read power, voltages, cooling, vector group, and impedance together while checking ambient assumptions, tap ranges, and contract/test scope rather than treating a nameplate as a guarantee of overload margin or fault withstand.',
    table: {
      head: ['Nameplate item', 'What it specifies', 'What it does not promise by itself'],
      rows: [
        ['Rated power & voltages', 'Apparent power rating (kVA/MVA), nominal primary/secondary voltages (kV), and tap steps', 'Sustained operation above rated limits without thermal/aging review'],
        ['Cooling code', 'Air/liquid cooling designations and corresponding rating steps where applicable', 'Site-specific ambient temperature suitability outside design assumptions'],
        ['Vector group & impedance', 'Phase displacement/winding connection notation and short-circuit impedance percentage', 'Automatic parallel sharing without checking all matching conditions']
      ]
    }
  },
  'cooling-and-temperature-rise': {
    cap: ['/manufacturers/capability/power-transformers/', 'Power transformer manufacturers'],
    q: 'What do ONAN, ONAF, OFAF and ODAF cooling codes mean?',
    a: "A transformer's four-letter cooling code describes how heat is removed from windings and insulating medium, while IEC and IEEE/ANSI standards define different temperature-rise limits and conventions. Comparing temperature-rise figures across standards or cooling stages without matching ambient assumptions, load cycle, and standard edition can lead to misjudged thermal margin.",
    table: {
      head: ['Aspect', 'Practical comparison point', 'Key caveat'],
      rows: [
        ['Cooling code', 'Summarizes internal/external cooling medium and natural vs. forced circulation modes', 'Multi-stage ratings require matching cooling mode to rated MVA'],
        ['IEC vs. IEEE rise limits', 'Both govern allowable winding/top-oil rise limits, but definitions and rise allowances differ', 'Do not compare raw rise numbers across IEC and IEEE without checking basis'],
        ['Ambient & thermal margin', 'Higher ambient temperatures or restricted airflow reduce allowable thermal headroom', 'Verify site ambient and altitude conditions during specification']
      ]
    }
  },
  'vector-group-and-paralleling': {
    cap: ['/manufacturers/capability/oltc-tap-changers/', 'OLTC (on-load tap-changer) suppliers'],
    q: 'What must match before two transformers can run in parallel?',
    a: 'A vector group defines phase displacement and winding connection configuration, while operating two transformers in parallel requires matching voltage ratios, phase angles/vector groups, impedances, and tap/polarity conditions. Connecting mismatched or improperly phased transformers in parallel can cause circulating currents, uneven load sharing, or short-circuit stress.',
    table: {
      head: ['Paralleling condition', 'What to verify before paralleling', 'Risk when mismatched'],
      rows: [
        ['Vector group & phase shift', 'Identical angular displacement and compatible phase sequence/clock notation', 'Severe phase angle error or circulating currents'],
        ['Voltage ratio & tap position', 'Matching no-load voltage ratios and tap positions on the units being paralleled', 'Circulating current even at no load'],
        ['Short-circuit impedance (%)', 'Compatible impedance values relative to each unit\'s kVA/MVA rating', 'Uneven load sharing or overloading one unit before the other']
      ]
    }
  },
  'dissolved-gas-analysis': {
    cap: ['/manufacturers/capability/bushings/', 'Transformer bushing suppliers'],
    q: 'Can one dissolved-gas analysis (DGA) sample diagnose a transformer fault?',
    a: 'No — one DGA sample is a snapshot, not a standalone diagnosis. Interpretation under IEC 60599 or IEEE C57.104 needs the gas pattern, trend over repeat samples, load and temperature history, and the age of the unit and oil handling.'
  },
  'insulating-liquid-acceptance': {
    cap: ['/components.html', 'Transformer components and materials directory'],
    q: 'Which standards cover insulating liquid acceptance and supervision?',
    a: 'IEC 60296 covers unused mineral insulating oil, IEC 62770 natural esters and IEC 61099 synthetic esters, while IEC 60422 and IEEE C57.106 guide acceptance, supervision and maintenance of insulating oil in service. Acceptance limits depend on voltage class and whether the oil is new or in service.'
  },
  'frequency-response-analysis': {
    cap: ['/manufacturers/capability/power-transformers/', 'Power transformer manufacturers'],
    q: 'What does a frequency-response (SFRA) trace actually show?',
    a: "Frequency-response analysis (FRA) compares a transformer's electrical transfer/impedance response across frequencies against a prior baseline to help detect mechanical or winding displacement. FRA is most informative when compared to an earlier baseline from the same unit (such as factory or commissioning records) rather than read as a standalone pass/fail number without context.",
    table: {
      head: ['Comparison basis', 'How engineers use it', 'Key caveat'],
      rows: [
        ['Factory / commissioning baseline', 'Benchmark trace recorded prior to shipment or initial energization', 'Requires consistent test leads, setup, and connection configuration'],
        ['Post-transport or post-fault check', 'Compare new trace after transit or through-fault stress against baseline', 'Evaluate trace shifts alongside visual, electrical, and DGA evidence'],
        ['Phase-to-phase / sister unit', 'Secondary comparison when a direct unit baseline is unavailable', 'Symmetrical winding designs can still differ slightly by phase/construction']
      ]
    }
  },
  'loading-above-nameplate': {
    cap: ['/manufacturers/capability/oltc-tap-changers/', 'OLTC (on-load tap-changer) suppliers'],
    q: 'Can a transformer be loaded above its nameplate rating?',
    a: 'Loading a transformer above its nameplate rating increases winding hot-spot temperature and accelerates thermal insulation aging, governed in established practice by IEC 60076-7 and IEEE C57.91. Safe short-time or cyclic overloading depends on initial load, ambient temperature, cooling status, hot-spot limits, and acceptable insulation life consumption — not nameplate kVA/MVA alone.',
    table: {
      head: ['Loading factor', 'Impact under IEC 60076-7 & IEEE C57.91', 'Key caveat'],
      rows: [
        ['Winding hot-spot temperature', 'Rises faster than bulk/top-oil temperature during overloads', 'Hot-spot temperature drives insulation aging rate'],
        ['Insulation aging & loss of life', 'Elevated hot-spot temperatures increase cellulose aging rate', 'Cumulative overloads shorten expected insulation life even without immediate trip'],
        ['Auxiliary & bushing/tap limits', 'Bushings, OLTCs, leads, and cooling auxiliaries also face thermal/current limits', 'Check component ratings and oil expansion/pressure limits before overloading']
      ]
    }
  },
  'transformer-inquiry': {
    cap: ['/manufacturers/capability/765-kv/', 'Compare 765 kV transformer manufacturers'],
    q: 'What does a manufacturer need to price a transformer inquiry?',
    a: 'A clear transformer inquiry specifies electrical ratings, insulation/BIL levels, tap and cooling requirements, and required standards/tests upfront so manufacturers can quote accurately without guesswork. Ambiguous or incomplete inquiries slow down quoting and create scope disputes on delivery, testing, and accessories.',
    table: {
      head: ['Inquiry element', 'Key details to state clearly', 'Why it matters before quoting'],
      rows: [
        ['Ratings & tap scope', 'Rated MVA/kVA, primary/secondary voltages, frequency, tap range, and OLTC vs. off-circuit requirement', 'Drives core, winding, and tap-changer sizing and cost'],
        ['Insulation, vector & impedance', 'Insulation/BIL levels, vector group, target impedance, and cooling/temperature-rise basis', 'Determines dielectric clearances, paralleling fit, and cooling hardware'],
        ['Standards, tests & delivery', 'Applicable IEC or IEEE/ANSI designations, routine/type/special/site test scope, and delivery/site constraints', 'Prevents mismatched test assumptions or late schedule surprises']
      ]
    }
  }  ,
  'us-eu-grid-equipment': {
    cap: ['/manufacturers/capability/power-transformers/', 'Power transformer manufacturers'],
    q: 'Do US and EU rules ban imported transformers?',
    a: 'No blanket ban is stated in the texts this guide read: US Executive Order 14421 (26 August 2026) can prohibit a covered bulk-power equipment transaction only after the Secretary of Energy makes the section 2(a) findings, including a Covered Foreign Entity connection, for transactions initiated after that date; the EU texts read restrict EU funds for projects using inverters from high-risk suppliers, not power transformers. This is not legal advice — read the cited text and ask counsel.',
    table: {
      head: ['Jurisdiction', 'What the cited text covers', 'Key caveat'],
      rows: [
        ['United States', 'Foreign-produced bulk-power system equipment, including substation and instrument transformers (EO 14421 section 5(b))', 'Prohibition needs section 2(a) findings; not a blanket ban'],
        ['European Union', 'EU-funded projects involving inverters from high-risk suppliers (COM(2026) 501 final)', 'Texts read do not name power transformers; unconfirmed dates stay To confirm']
      ]
    }
  }
};
module.exports = { ANSWERS };
