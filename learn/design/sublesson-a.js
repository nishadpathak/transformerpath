/* Sub-lessons for chapters 2–8. Printed numbers are course-math.js strings. */
'use strict';

var N = require('./course-math').N;
var render = require('./sublesson-render').render;

function L(text, color) { return { text: text, color: color || '#e8edf4' }; }

var specs = [
  {
    n: 2, slug: 'decisions', short: 'Specification decisions',
    description: 'How a designer separates duty, cooling stages, vector group and impedance before a core or a winding is drawn, and which lines the enquiry still has to name.',
    learn: [
      'Tell a duty choice from a construction choice and from a cooling choice.',
      'See why two cooling stages are two ratings, not a tolerance band.',
      'Leave edition, insulation level and tap range as open lines until the enquiry names them.'
    ],
    derivation: [
      'A specification is a list of independent sentences. Duty says who the unit feeds. Construction says whether the windings surround the limbs or the core surrounds the windings. Cooling says how heat leaves. The induced-voltage equation does not choose any of those three. It only relates volts per turn, frequency, flux density and core area once the voltage and the frequency are known.',
      'A four-letter cooling code names the internal medium, how that medium moves, the external medium, and how the external medium moves. ONAN/ONAF on one plate is two continuous ratings. The second rating exists only while the fans of that stage are in service. Nothing in the arithmetic of 25 minus 20 creates a universal fan step. The pair is whatever the plate prints.'
    ],
    svg: {
      label: 'Three separate specification lines',
      lines: [L('Duty: what the unit feeds'), L('Form: core-type or shell-type', '#f5a623'), L('Cooling: a stage, not a tolerance', '#9fb0c4')],
      caption: 'These three lines are chosen separately. A kilovolt-ampere figure does not settle all three.'
    },
    tradeoff: [
      'Naming both IEC 60076 and IEEE C57 without saying which document wins pushes the conflict into the factory. Temperature-rise rules, insulation levels and test lists are edition-specific. A designer can build to either family. The designer cannot honestly meet two unnamed editions at once when they differ. The trade-off is a shorter enquiry now against a dispute when the test sheet is written.'
    ],
    decision: [
      'The decision at this stage is to freeze duty, cooling stages, vector group, percent impedance and tap range as separate lines, and to name the edition. Core area and conductor size wait until those lines exist. Guessing a distribution cooling class because the kilovolt-amperes looked familiar is a decision, and it is the wrong one if the unit is a generator step-up.'
    ],
    mistakes: [
      'Reading 20/25 MVA as “about 22.5 MVA”. The slash is two ratings.',
      'Copying a vector group from the last job because the voltages matched.',
      'Writing “meet the standard” with no edition, then treating a later argument as a design change.'
    ],
    checks: [
      'Duty, form and cooling are three sentences.',
      'Each cooling stage has its own continuous power.',
      'The edition of IEC 60076 or IEEE C57 is named.',
      'Impedance, taps and insulation level are present or marked as still open.'
    ],
    examples: [
      {
        title: 'two cooling stages on one plate',
        paras: ['A teaching plate says 20/25 MVA, ONAN/ONAF. The numbers are the plate, not a required step size.'],
        lines: ['ONAN continuous power: 20 MVA.', 'ONAF continuous power: 25 MVA, fans in service.', 'Difference: 25 − 20 = 5 MVA, which is 5/20 = 0.25 of the ONAN rating.']
      },
      {
        title: 'the 1000 kVA lesson unit is still only a duty line',
        paras: ['The running example is 1000 kVA, 11 kV/0.4 kV, 50 Hz, Dyn11. Per phase that is ' + N.kvaPh + ' kVA. That split does not choose the cooling class or the impedance.'],
        lines: ['1000 / 3 = ' + N.kvaPh + ' kVA per phase.', 'Phase count and vector group are still separate lines.', 'Core area is not computed until volts per turn and flux density are chosen.']
      }
    ],
    formulas: [
      'Per-phase power = three-phase power / 3. Here, 1000 / 3 = ' + N.kvaPh + ' kVA.',
      'A two-stage plate is two ratings. The difference is arithmetic on the plate, not a standard step.',
      'Cooling letters name media and how they move. The letter list is the edition named in the contract.'
    ],
    summary: [
      'Duty, form and cooling are separate decisions.',
      'ONAN/ONAF is two continuous ratings.',
      'An unnamed edition is an open line, not a completed specification.'
    ],
    quiz: [
      { q: 'Why is 20/25 MVA not a tolerance?', a: 'The slash names two cooling stages. 25 MVA needs the fans of that stage. 25 − 20 = 5 MVA on this plate only.' },
      { q: 'What does 1000 / 3 equal for the lesson unit?', a: N.kvaPh + ' kVA per phase. It does not choose cooling or impedance.' },
      { q: 'What is still open if the enquiry says only “meet IEC 60076”?', a: 'The edition, and therefore the temperature-rise rule, insulation levels and test list that edition prints.' },
      { q: 'Does the induced-voltage equation choose core-type or shell-type?', a: 'No. It relates volts per turn, frequency, flux density and area after the voltages are known.' }
    ]
  },
  {
    n: 2, slug: 'practice', short: 'Specification arithmetic',
    description: 'Practice on the 1000 kVA lesson unit: per-phase power, line currents and the volts-per-turn check, with every figure labelled as a teaching input or a course result.',
    learn: [
      'Split a three-phase rating into per-phase power without treating that split as a design.',
      'Compute line current from power and line voltage, and winding current when the winding is delta.',
      'Check that HV and LV volts per turn match before any core steel is ordered.'
    ],
    derivation: [
      'Three-phase power S is √3 × U × I for line voltage and line current, with S in volt-amperes when U is in volts and I is in amperes. Rearranged, line current is S / (√3 U). On a delta winding the winding current is the line current divided by √3, which is the same as S / (3 U) when U is the line voltage and also the phase voltage of the delta.',
      'Volts per turn must be the same on both windings if they share the same flux. For the lesson unit the HV delta has 1000 turns on 11 000 V, so the volts per turn are 11. The LV star has 21 turns and an induced phase voltage of 231 V in the example, and 231 / 21 is also 11. The 231 V is a turn choice. The ideal phase voltage at 400 V line is 400 / √3, which this course prints as ' + N.vlv + ' V. The difference is the turn-rounding of the example, not a standard tolerance.'
    ],
    svg: {
      label: 'Volts per turn agree on both windings',
      lines: [L('HV: 11000 V / 1000 turns = 11 V'), L('LV: 231 V / 21 turns = ' + N.vpt + ' V', '#f5a623'), L('Same flux, same volts per turn', '#9fb0c4')],
      caption: '11 V per turn is the lesson choice of turns. It is not a required volts-per-turn limit.'
    },
    tradeoff: [
      'Choosing 21 LV turns makes the volts per turn an integer and leaves the induced phase voltage 231 V against ' + N.vlv + ' V. Fewer turns would raise volts per turn and the flux if the voltage is held. More turns would lower the flux density for the same core area, or allow a smaller area for the same density. The trade-off is turn-rounding against how far the induced voltage sits from the nominal phase voltage. The enquiry does not fix that gap. The designer shows it.'
    ],
    decision: [
      'Record 1000 kVA, 11 kV/0.4 kV, 50 Hz and Dyn11 as the lesson specification, then compute the currents and the volts-per-turn check before any steel dimension. Do not treat ' + N.kvaPh + ' kVA per phase as a single-phase unit. It is the three-phase rating divided by three.'
    ],
    mistakes: [
      'Using line voltage of a star winding as if it were the phase voltage when counting turns.',
      'Using delta line current as the winding current. On the HV delta the winding current is ' + N.ihvW + ' A, not the line current ' + N.ihvLine + ' A.',
      'Calling the 231 V versus ' + N.vlv + ' V gap a test tolerance. It is turn-rounding in this example.'
    ],
    checks: [
      'S, U and f are written with units.',
      'Line current and winding current are not swapped on the delta.',
      'Both windings show the same volts per turn, or the difference is explained.',
      'The nominal phase voltage and the induced phase voltage are both shown.'
    ],
    examples: [
      {
        title: 'currents of the 1000 kVA unit',
        paras: ['S = 1000 kVA = 1 000 000 VA. HV line voltage 11 000 V. LV line voltage 400 V. Frequency 50 Hz is not used in the current.'],
        lines: [
          'HV line current = 1 000 000 / (√3 × 11 000) = ' + N.ihvLine + ' A.',
          'HV winding current, delta = 1 000 000 / (3 × 11 000) = ' + N.ihvW + ' A.',
          'LV line current = 1 000 000 / (√3 × 400) = ' + N.ilvLine + ' A.'
        ]
      },
      {
        title: 'volts per turn on both windings',
        paras: ['HV turns and LV turns are example choices that share one volts-per-turn figure.'],
        lines: [
          '11 000 / 1000 = 11 V per turn on the delta.',
          '231 / 21 = ' + N.vpt + ' V per turn on the star.',
          'Nominal LV phase voltage 400 / √3 = ' + N.vlv + ' V. The induced 231 V is the turn choice.'
        ]
      }
    ],
    formulas: [
      'I_line = S / (√3 U_line).',
      'I_winding on a delta = S / (3 U_line) when U_line is the phase voltage.',
      'Volts per turn = phase voltage / turns. Both windings must agree if they share the flux.'
    ],
    summary: [
      'Line current and delta winding current are different.',
      'The lesson unit is 11 V per turn on both windings.',
      '231 V against ' + N.vlv + ' V is turn-rounding, not a pass limit.'
    ],
    quiz: [
      { q: 'What is the HV winding current in the example?', a: N.ihvW + ' A. The line current is ' + N.ihvLine + ' A. Delta winding current is the smaller one.' },
      { q: 'What is 231 / 21?', a: N.vpt + ' V per turn, the same 11 V per turn as 11 000 / 1000.' },
      { q: 'What is 1000 / 3?', a: N.kvaPh + ' kVA per phase of the three-phase rating.' },
      { q: 'Why is 50 Hz absent from the current formula?', a: 'Current at a stated power and voltage does not use frequency. Frequency enters the flux equation.' }
    ]
  },
  {
    n: 2, slug: 'review', short: 'Specification review',
    description: 'A review of specification mistakes: swapped currents, unnamed editions, and cooling stages read as tolerances, with the lesson-unit checks a reviewer repeats.',
    learn: [
      'Re-check the specification lines a later chapter is allowed to assume.',
      'Reject a sheet that mixes line current and winding current.',
      'State what this course still refuses to invent: insulation levels, rise limits and prices.'
    ],
    derivation: [
      'Every later number in this course hangs on the specification lines. If the HV current used in a density calculation is the line current, the conductor comes out large by √3. If the cooling stage is read as a tolerance, the heat calculation in Chapter 6 is attached to the wrong power. The derivation is only the chain: power and voltage fix current, turns and phase voltage fix volts per turn, and volts per turn plus a chosen flux density fix core area.',
      'A reviewer does not add a “typical” impedance or a “usual” temperature rise to fill a blank. Those values depend on the edition, the duty and the enquiry. This page lists them as open. Leaving them open is the correct result of the review when the enquiry has not spoken.'
    ],
    svg: {
      label: 'What the specification has fixed',
      lines: [L('Fixed: 1000 kVA, 11/0.4 kV, 50 Hz'), L('Fixed here: Dyn11, 11 V/turn', '#f5a623'), L('Open: rise, insulation level, price', '#9fb0c4')],
      caption: 'Open lines stay open. They are not filled with a remembered number.'
    },
    tradeoff: [
      'A complete-looking sheet is easier to send and harder to defend. Inventing an insulation level or a loss capitalisation rate makes the later chapters look finished. It also teaches a number the standard edition or the buyer was supposed to choose. The trade-off is pace against honesty. This course stops at the labelled inputs.'
    ],
    decision: [
      'Accept the lesson unit as specified only for power, voltages, frequency, vector group and the turn choice that gives 11 V per turn. Send insulation level, temperature-rise limits, guaranteed losses and any money rate back to the enquiry. Do not let Chapter 3 start on a current that was copied from the wrong side of the delta.'
    ],
    mistakes: [
      'Filling a blank insulation level from memory.',
      'Using ' + N.ihvLine + ' A as the HV conductor current.',
      'Treating the 5 MVA fan step of the 20/25 MVA illustration as a rule for the 1000 kVA unit.'
    ],
    checks: [
      'Currents match the winding connection.',
      'Volts per turn match on HV and LV.',
      'Cooling stages, if any, are named as stages.',
      'Rise limits, insulation levels and prices are absent unless the enquiry supplied them.'
    ],
    examples: [
      {
        title: 'the delta check a reviewer repeats',
        paras: ['The HV line current and the HV winding current of the lesson unit are both determined. Only one of them sizes the HV conductor.'],
        lines: [
          'Line: ' + N.ihvLine + ' A.',
          'Winding: ' + N.ihvW + ' A.',
          'Ratio of those two printed currents is the √3 of the delta, within rounding of the three-decimal print.'
        ]
      },
      {
        title: 'what stays off the sheet',
        paras: ['The following are not computed in Chapter 2 because they are not implied by 1000 kVA and 11 kV/0.4 kV.'],
        lines: [
          'Temperature-rise limits: the edition and the cooling class.',
          'Insulation levels: the voltage class and the edition.',
          'Loss evaluation rates: the buyer’s enquiry, not a market quote.'
        ]
      }
    ],
    formulas: [
      'I_delta winding = I_line / √3.',
      'E_t = U_phase / N.',
      'A later core area uses E_t, f and a chosen B. It does not use an unnamed rise limit.'
    ],
    summary: [
      'The lesson specification is power, voltage, frequency, group and turns.',
      'The HV conductor uses ' + N.ihvW + ' A.',
      'Missing standard limits stay missing.'
    ],
    quiz: [
      { q: 'Which HV current sizes the conductor?', a: 'The winding current, ' + N.ihvW + ' A, because the HV winding is delta.' },
      { q: 'Why is a temperature-rise number absent?', a: 'It depends on the edition and the cooling specification. Chapter 2 does not invent one.' },
      { q: 'What does a matching volts-per-turn check prove?', a: 'That the turn choice shares one flux. It does not prove a temperature rise or an impedance.' },
      { q: 'Is 20/25 MVA a rule for the 1000 kVA unit?', a: 'No. It was arithmetic on a different teaching plate.' }
    ]
  }
];

module.exports = specs.map(render);
