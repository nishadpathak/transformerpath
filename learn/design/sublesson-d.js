/* Sub-lessons for chapters 14-19. Printed numbers are course-math.js strings. */
'use strict';
var N = require('./course-math').N;
var render = require('./sublesson-render').render;
function L(text, color) { return { text: text, color: color || '#e8edf4' }; }
var specs = [
  {
    n: 14, slug: 'decisions', short: 'Inrush decisions',
    description: 'A designer records closing angle and residual as study inputs, and refuses to turn the linear density into a relay setting or an inrush multiple.',
    learn: [
      'Separate the normal peak flux of the lesson core from the flux a voltage-zero close asks for.',
      'Treat a residual of 0.7 of peak as an illustration input, not as a measurement on a unit.',
      'Leave the inrush current and the relay setting to a study of this unit on this bus.'
    ],
    derivation: [
      'Flux is the integral of voltage, so the instant the breaker closes decides the flux the core is asked to hold. A close near a voltage crest starts the next half-cycle from the peak, and the flux swing is the ordinary one. A close near a voltage zero starts that integral from zero while the voltage stays one polarity for a full half-cycle, so the flux change is about twice the normal peak change. Residual flux from the last opening adds to that change. The first decision is to write the closing angle and the residual as study inputs. This page uses a residual of 0.7 of normal peak only so the illustration has a number. That 0.7 is not a measurement.',
      'The lesson core has a normal peak density of 1.65 T on ' + N.area + ' m², which is a peak flux of ' + N.flux + ' Wb. Add the voltage-zero aim of about twice the normal change to the illustration residual and a linear core is asked for (2 + 0.7) times the normal peak density. 2 + 0.7 = 2.7, and 2.7 × 1.65 T = ' + N.linearB + ' T. Grain-oriented steel saturates near 2 T, so the core does not reach ' + N.linearB + ' T. The excess flux travels in air, the magnetising inductance collapses, and the current is limited by winding resistance and the source impedance. Those impedances belong to this unit on this bus. They are not hidden inside the 1.65 T choice, and they are not a multiple of the ' + N.ihvLine + ' A rated current.'
    ],
    svg: {
      label: 'What the inrush decision freezes',
      lines: [L('Close near voltage zero'), L('Residual 0.7 is an illustration', '#f5a623'), L('No relay number on this page', '#9fb0c4')],
      caption: 'The linear target shows why the core saturates. It does not set a relay.'
    },
    tradeoff: [
      'A single multiple of rated current is easy to copy onto a setting sheet and impossible to defend, because the first peak depends on residual flux, the closing angle, the source impedance and the winding resistance. Publishing ' + N.linearB + ' T as if it were that peak looks precise and teaches the wrong quantity: density the steel will not hold. The trade-off is a short note now, which refuses a current, against a later argument when a relay trips on energising or fails to trip on a fault. This page keeps the note.'
    ],
    decision: [
      'Freeze the normal peak as 1.65 T, ' + N.flux + ' Wb, on ' + N.area + ' m². Freeze the illustration as a voltage-zero close plus a residual of 0.7 of peak, with the linear target ' + N.linearB + ' T, and write beside it that the steel saturates near 2 T so the core does not reach that density. Do not freeze an inrush current, a multiple of ' + N.ihvLine + ' A, or a relay setting. Hand the study the waveform. The second harmonic is the restraint a differential may use. The setting that goes with it is not a number from this decision.'
    ],
    mistakes: [
      'Quoting ' + N.linearB + ' T as a flux density the core reaches.',
      'Turning the rated current ' + N.ihvLine + ' A into an inrush peak by a universal multiple.',
      'Reading the illustration residual 0.7 as a measured remanence of this core.'
    ],
    checks: [
      'Closing angle and residual are named as inputs.',
      'The 0.7 residual is marked as an illustration.',
      'The linear target ' + N.linearB + ' T is marked as a target the steel does not reach.',
      'No inrush multiple and no relay setting appear.'
    ],
    examples: [
      {
        title: 'what is frozen before the study',
        paras: ['The decision writes the lesson flux and the illustration, and it stops where the current would need impedances this page does not have.'],
        lines: [
          'Normal peak: 1.65 T on ' + N.area + ' m², flux ' + N.flux + ' Wb.',
          'Illustration only: residual 0.7 of that peak, added to a voltage-zero close.',
          'Linear target (2 + 0.7) × 1.65 T = ' + N.linearB + ' T, which the core does not reach.'
        ]
      },
      {
        title: 'what stays off the decision sheet',
        paras: ['The first peaks are offset and they decay with the time constant of the saturated circuit. That sentence does not contain a current or a setting.'],
        lines: [
          'Rated current ' + N.ihvLine + ' A is not scaled on this page.',
          'Source impedance and winding resistance come from the study of this unit on this bus.',
          'Second-harmonic restraint is a device behaviour. The setting is the study, not this lesson.'
        ]
      }
    ],
    formulas: [
      'A voltage-zero close with no residual aims at about twice the normal peak flux change.',
      'With the illustration residual, the linear target is (2 + 0.7) × 1.65 T = ' + N.linearB + ' T.',
      'There is no inrush-current formula on this page.'
    ],
    summary: [
      'The severe close is near voltage zero, and residual adds.',
      N.linearB + ' T is a linear target. The steel saturates near 2 T.',
      'The relay setting comes from the study, not from a multiple of rated current.'
    ],
    quiz: [
      { q: 'What does a close at voltage zero do to the flux change when there is no residual?', a: 'It aims at about twice the normal peak flux change, because the voltage stays one polarity for a half-cycle starting from zero.' },
      { q: 'What is (2 + 0.7) × 1.65 T in this illustration?', a: N.linearB + ' T. The 0.7 is stated for the illustration. It is not a measured residual.' },
      { q: 'Does the core reach ' + N.linearB + ' T?', a: 'No. Grain-oriented steel saturates near 2 T. The excess flux is in air. The current needs the saturated inductance and the source impedance.' },
      { q: 'Why is ' + N.ihvLine + ' A not turned into an inrush peak here?', a: 'The multiple depends on residual, closing angle, source impedance and winding resistance. This page does not give that multiple or a relay setting.' }
    ]
  },
  {
    n: 14, slug: 'practice', short: 'Inrush arithmetic',
    description: 'Work the voltage-zero illustration: about twice the normal flux change, then the stated 0.7 residual, stopping where the steel cannot stay linear.',
    learn: [
      'Build the factor 2.7 from a voltage-zero aim of about 2 and an illustration residual of 0.7.',
      'Multiply that factor by the lesson peak density 1.65 T and match the course string.',
      'Stop the arithmetic at the density, and say why the current is a different study.'
    ],
    derivation: [
      'The ordinary half-cycle of flux is the change from one peak to the opposite peak, which the core is built to carry at 1.65 T in this lesson. Start the integral at a voltage zero, with no residual, and one polarity occupies the whole half-cycle, so the aimed change is about twice that normal peak. Call that aim 2, in units of normal peak flux. Residual flux is flux still in the core at the instant of closing. In the illustration it is 0.7 of normal peak, in the same direction as the aimed change. A linear reading adds the two: 2 + 0.7 = 2.7 times normal peak. The addition is legitimate only while permeability stays constant. It is a target, not a prediction of the iron.',
      'Normal peak density is 1.65 T, so the linear target density is 2.7 × 1.65 T. That product is the course string ' + N.linearB + ' T. The same core at the normal peak holds ' + N.flux + ' Wb on ' + N.area + ' m². Scaling flux by 2.7 would ask the same area for 2.7 times that weber figure, which is only another way of writing ' + N.linearB + ' T. Grain-oriented steel saturates near 2 T, below even the no-residual aim of about twice 1.65 T, and far below ' + N.linearB + ' T. Past saturation the extra flux is in air. Air flux does not follow 1.65 T times a factor. The current is set by the saturated inductance and by the source. Neither number is an output of 2.7 × 1.65.'
    ],
    svg: {
      label: 'Arithmetic of the linear density target',
      lines: [L('2 + 0.7 = 2.7 times peak'), L('2.7 × 1.65 T = ' + N.linearB + ' T', '#f5a623'), L('Steel saturates near 2 T', '#9fb0c4')],
      caption: N.linearB + ' T is the extrapolation. The core does not reach it.'
    },
    tradeoff: [
      'Printing only "about twice" is honest for a close with no residual, and it hides the residual the illustration was built to show. Printing ' + N.linearB + ' T without the saturation sentence lets a reader treat a linear product as a core result. The useful sheet shows both steps, 2 + 0.7 = 2.7 and 2.7 × 1.65 T = ' + N.linearB + ' T, and then the stop: near 2 T the steel has already left the linear region. Adding a current column would require data this arithmetic does not have.'
    ],
    decision: [
      'Work the illustration in the order the physics adds. First the voltage-zero aim, about twice normal peak flux, with no residual. Then the stated residual 0.7 of peak, labelled as an illustration and not as a test. Then one product, ' + N.linearB + ' T. Then the comparison with saturation near 2 T. Do not open a second product that multiplies ' + N.ihvLine + ' A. The rated current sizes the winding at the specified load. It does not size the first inrush peak.'
    ],
    mistakes: [
      'Adding 0.7 twice, once inside the 2 and again outside it. The 2 is the no-residual aim.',
      'Reporting ' + N.linearB + ' T as the density in the steel.',
      'Dividing ' + N.linearB + ' by 1.65 and calling the result an inrush current multiple. 2.7 is a flux factor.'
    ],
    checks: [
      'The factor is 2 + 0.7, and the 2 is the voltage-zero aim with no residual.',
      '2.7 × 1.65 T is written as ' + N.linearB + ' T.',
      'Saturation near 2 T is on the same sheet.',
      'The current column is absent.'
    ],
    examples: [
      {
        title: 'the only density product on this page',
        paras: ['The inputs are the lesson peak 1.65 T, a voltage-zero aim of about 2 times that peak when residual is zero, and an illustration residual of 0.7 of peak. The product is a linear target.'],
        lines: [
          '2 + 0.7 = 2.7 times normal peak flux.',
          '2.7 × 1.65 T = ' + N.linearB + ' T.',
          'Near 2 T the steel is saturated, so ' + N.linearB + ' T does not appear in the iron.'
        ]
      },
      {
        title: 'the flux the factor would scale',
        paras: ['Peak flux at the normal density is density times net area. Scaling that flux by 2.7 is the same linear story as scaling the density. It still is not a current.'],
        lines: [
          'Normal peak flux = 1.65 T × ' + N.area + ' m² = ' + N.flux + ' Wb.',
          'The linear story asks for 2.7 times that flux, which is the density ' + N.linearB + ' T on the same area.',
          'Rated current ' + N.ihvLine + ' A stays unscaled. No relay setting is computed.'
        ]
      }
    ],
    formulas: [
      'Illustration factor = 2 + 0.7 = 2.7, in units of normal peak flux.',
      'Linear target density = 2.7 × 1.65 T = ' + N.linearB + ' T.',
      'Normal peak flux = 1.65 × ' + N.area + ' = ' + N.flux + ' Wb. No inrush-current formula follows.'
    ],
    summary: [
      '2.7 is a flux factor, not a current multiple.',
      'The course linear target is ' + N.linearB + ' T.',
      'Saturation near 2 T ends the linear reading.'
    ],
    quiz: [
      { q: 'What is 2 + 0.7 in this illustration?', a: '2.7 times normal peak flux. The 2 is the voltage-zero aim with no residual. The 0.7 is the illustration residual, not a measurement.' },
      { q: 'What is 2.7 × 1.65 T?', a: N.linearB + ' T, the linear target. The core does not reach it.' },
      { q: 'What is the normal peak flux on ' + N.area + ' m²?', a: N.flux + ' Wb, from 1.65 T times that area. Scaling it by 2.7 stays a flux story.' },
      { q: 'Why does the arithmetic stop at ' + N.linearB + ' T?', a: 'Grain-oriented steel saturates near 2 T. The current needs the saturated inductance and the source impedance, which this page does not have.' }
    ]
  },
  {
    n: 14, slug: 'review', short: 'Inrush review',
    description: 'A review that rejects any inrush multiple or relay setting built from the linear density, and sends the waveform back to a study of this unit.',
    learn: [
      'Reject a sheet that treats ' + N.linearB + ' T as a density in the steel or as a current.',
      'Check that the residual 0.7 is still labelled as an illustration.',
      'Send relay questions to the study, including the second-harmonic restraint.'
    ],
    derivation: [
      'A review of inrush is a check that the linear story was not promoted into a setting. The chain that is allowed is short. Normal peak density 1.65 T on ' + N.area + ' m² gives ' + N.flux + ' Wb. A voltage-zero close with no residual aims at about twice that flux. The illustration adds 0.7 of peak and asks a linear core for 2.7 times the normal peak, which is ' + N.linearB + ' T. Grain-oriented steel saturates near 2 T, so the difference between ' + N.linearB + ' T and about 2 T is not a core density. It is flux in air and a large current. The review passes when that stop is visible on the sheet.',
      'The current itself is outside the chain. Offset peaks decay with the time constant of the saturated circuit, and the wave contains a second harmonic that a differential relay may use as a restraint. The multiple of the rated current ' + N.ihvLine + ' A is not constant. Residual flux, closing angle, source impedance and winding resistance all move it. A reviewer who is handed ' + N.linearB + ' T and asked for the inrush setting hands back the study of this unit on this bus. Writing a pickup, a time, or a multiple on this page would invent the study.'
    ],
    svg: {
      label: 'Review stops at the linear target',
      lines: [L('Linear target ' + N.linearB + ' T'), L('Not a current multiple', '#f5a623'), L('Restraint comes from the study', '#9fb0c4')],
      caption: 'The review keeps ' + N.linearB + ' T as a warning that the core saturates.'
    },
    tradeoff: [
      'A completed setting looks like a finished protection note. An honest gap looks unfinished and is the correct result when the source impedance is unknown. Filling the gap with a remembered multiple makes later chapters look closed and teaches a number the study was supposed to compute. The trade-off is pace against a false relay setting. This review chooses the gap. The second harmonic can be named as the restraint class. The threshold attached to it cannot.'
    ],
    decision: [
      'Accept the page if it shows ' + N.linearB + ' T as (2 + 0.7) × 1.65 T, labels 0.7 as an illustration, and says the steel saturates near 2 T so the core does not reach ' + N.linearB + ' T. Reject the page if any multiple of ' + N.ihvLine + ' A is written as the first peak, or if a relay setting is written beside the second harmonic. The decision of the review is to return those two blanks to the study, not to complete them from the density.'
    ],
    mistakes: [
      'Calling ' + N.linearB + ' T a measured inrush density.',
      'Using the flux factor 2.7 as a current multiple of ' + N.ihvLine + ' A.',
      'Switching the differential off in the note because inrush is unbalanced. The restraint is the study, not an instruction to leave the relay off.'
    ],
    checks: [
      'The product (2 + 0.7) × 1.65 T matches ' + N.linearB + ' T.',
      'Saturation near 2 T is stated, so the linear target is not the iron.',
      'Residual 0.7 is still marked as an illustration.',
      'No current multiple and no relay setting have been added in review.'
    ],
    examples: [
      {
        title: 'a sheet the review accepts',
        paras: ['The accepted sheet stops at the density comparison. Every number on it is the lesson peak, the illustration factor, or the course linear target.'],
        lines: [
          '1.65 T on ' + N.area + ' m² is ' + N.flux + ' Wb.',
          '(2 + 0.7) × 1.65 T = ' + N.linearB + ' T, illustration residual only.',
          'Near 2 T the core has saturated. The current is not on the sheet.'
        ]
      },
      {
        title: 'a sheet the review returns',
        paras: ['The returned sheet is the one that converts the density warning into a protection setting. The review does not repair it by inventing the missing multiple.'],
        lines: [
          'A multiple of ' + N.ihvLine + ' A is not supplied by ' + N.linearB + ' T.',
          'A second-harmonic threshold is not supplied by this lesson.',
          'The replacement document is the study of this unit on this bus.'
        ]
      }
    ],
    formulas: [
      'Allowed product: (2 + 0.7) × 1.65 T = ' + N.linearB + ' T.',
      'Allowed flux base: 1.65 × ' + N.area + ' = ' + N.flux + ' Wb.',
      'Not allowed: any formula that turns ' + N.linearB + ' T or ' + N.ihvLine + ' A into an inrush current or a relay setting.'
    ],
    summary: [
      'Review checks the linear target and the saturation stop.',
      'The 0.7 residual remains an illustration.',
      'Inrush current and the relay setting stay with the study.'
    ],
    quiz: [
      { q: 'A reviewer is asked for the inrush setting from this lesson. What is handed over?', a: 'The study of this unit on this bus. ' + N.linearB + ' T only shows why the core saturates.' },
      { q: 'Is there a universal multiple of ' + N.ihvLine + ' A for the first peak?', a: 'No. Residual flux, closing angle, source impedance and winding resistance all change it. This page does not print a multiple.' },
      { q: 'What may the differential use so inrush does not trip it?', a: 'The second harmonic, as a restraint, plus a setting the study supports. This page does not give the setting.' },
      { q: 'What is wrong with reporting ' + N.linearB + ' T as the core density?', a: 'It is the linear extrapolation. Grain-oriented steel saturates near 2 T, so the core does not reach ' + N.linearB + ' T.' }
    ]
  },
  {
    n: 15, slug: 'decisions', short: 'Special-type decisions',
    description: 'Decide whether the sheet is an autotransformer or a two-winding unit before writing power, and what furnace, converter and earthing duty each add.',
    learn: [
      'Name the machine as an autotransformer or as two windings before any power or current is written.',
      'Keep through power and transformed power as two named lines on an autotransformer.',
      'Add the extra duty for a furnace, a converter, or an earthing unit without changing the induced-voltage equation.'
    ],
    derivation: [
      'A step-down autotransformer has a series winding and a common winding that share a terminal. Power that passes from one system voltage to the other is the through power. Power that the windings actually transform is smaller, because part of the through power is conducted rather than transformed. For a common star connection the transformed fraction is 1 minus the low line voltage over the high line voltage. The windings, the tap-changer duty and much of the frame follow the transformed power. The terminals and the system still see the through power. Using the through power to buy copper overbuilds the windings. Using the transformed power as the system rating understates the terminal current. The decision is to write both, with their names, after the sheet has been named as an autotransformer.',
      'The same voltages can be read as a two-winding unit. That reading has its own terminal currents and no transformed-power line of the autotransformer kind. The decision that has to come first is which machine the sheet is. A furnace transformer adds a low secondary voltage, a very high secondary current, a wide tap range, and bracing for repeated mechanical duty. A converter transformer adds harmonics, and a direct-current component in the current is a flux problem an ordinary power specification does not ask about. An earthing transformer, zigzag or star-delta, is sized for a short-time neutral current unless the contract also asks it to carry load. In every case the induced-voltage equation still holds. The specification adds the duty. Oil-immersed or dry is a separate choice.'
    ],
    svg: {
      label: 'Name the machine before the power',
      lines: [L('Auto or two-winding first'), L('Through power and winding power', '#f5a623'), L('Special duty is an extra line', '#9fb0c4')],
      caption: 'The induced-voltage equation does not choose the duty. The sheet has to name it.'
    },
    tradeoff: [
      'One power on the nameplate is simpler to buy and ambiguous to design. Through power tells the system what the terminals carry. Transformed power tells the factory what the windings do. Printing only 500 MVA on the 400/220 kV autotransformer example overstates the copper. Printing only the transformed power understates the high-voltage terminal current. The trade-off is a second line on the calculation sheet against a unit that is built for the wrong power. Special duty has the same shape: a furnace specified as an ordinary distribution unit misses the current, the taps and the bracing.'
    ],
    decision: [
      'For the teaching autotransformer, freeze 500 MVA as through power at 400/220 kV, and freeze the transformed power as 500 × (400 − 220) / 400, which is ' + N.autoMVA + ' MVA. Keep the high-voltage terminal current, ' + N.i400 + ' A at 500 MVA through, under the name terminal current. Do not decide that an autotransformer rating is the sum of terminal currents. If the sheet is instead the two-winding reading, do not put ' + N.autoMVA + ' MVA on it. Furnace, converter and earthing units each get the extra duty line before copper or bracing is chosen.'
    ],
    mistakes: [
      'Sizing the autotransformer copper for 500 MVA through.',
      'Stating the system rating as ' + N.autoMVA + ' MVA.',
      'Adding terminal currents and calling the sum the autotransformer rating.'
    ],
    checks: [
      'The sheet says autotransformer or two-winding before the numbers.',
      'Through power and transformed power are both named on the autotransformer sheet.',
      'Terminal current is not labelled as transformed power.',
      'Furnace, converter or earthing duty is an extra line when that machine is the one being specified.'
    ],
    examples: [
      {
        title: 'the autotransformer lines to freeze',
        paras: ['The teaching sheet is 500 MVA through, 400/220 kV, common star. Both powers are frozen here. The terminal current is frozen under its own name.'],
        lines: [
          'Through power: 500 MVA.',
          'Transformed power: 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA.',
          'High-voltage terminal current at 500 MVA through: ' + N.i400 + ' A. It is not the winding rating.'
        ]
      },
      {
        title: 'the extra line a special unit needs',
        paras: ['The voltage equation is unchanged. The decision is the duty the ordinary two-winding specification does not contain.'],
        lines: [
          'Furnace: high secondary current, wide taps, bracing for repeated mechanical duty.',
          'Converter: harmonics, and a possible direct-current component in the current.',
          'Earthing: a short-time neutral current, unless the contract also asks the unit to carry load.'
        ]
      }
    ],
    formulas: [
      'Transformed power = through power × (1 − low voltage / high voltage).',
      '500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA on this autotransformer sheet.',
      'High-voltage line current = through power / (√3 × high voltage) = ' + N.i400 + ' A at 500 MVA and 400 kV.'
    ],
    summary: [
      'Name autotransformer or two-winding before writing power.',
      'This autotransformer example transforms ' + N.autoMVA + ' MVA and passes 500 MVA.',
      'Furnace, converter and earthing units add a duty line. They do not replace the voltage equation.'
    ],
    quiz: [
      { q: 'Which power sizes the series winding of this autotransformer example?', a: N.autoMVA + ' MVA transformed, not the 500 MVA through rating. The system still sees 500 MVA.' },
      { q: 'What is ' + N.i400 + ' A on the autotransformer sheet?', a: 'The high-voltage terminal current at 500 MVA through and 400 kV. It is not the transformed power.' },
      { q: 'Why is a furnace transformer not an ordinary unit with a low voltage?', a: 'The secondary current, the tap range and the repeated mechanical duty are part of the specification. The induced-voltage equation is the same.' },
      { q: 'What is an earthing transformer sized for, unless the contract adds load?', a: 'A short-time neutral current. It is not sized for continuous throughput.' }
    ]
  },
  {
    n: 15, slug: 'practice', short: 'Special-type arithmetic',
    description: 'Compute transformed power for the 500 MVA, 400/220 kV autotransformer teaching sheet, and keep the high-voltage terminal current under its own name.',
    learn: [
      'Compute the transformed fraction from 220 kV and 400 kV.',
      'Multiply that fraction by 500 MVA and match ' + N.autoMVA + ' MVA.',
      'Compute the high-voltage terminal current from the through power, and do not call it the winding power.'
    ],
    derivation: [
      'Line voltages on this teaching sheet are 400 kV and 220 kV. Their ratio is 220 / 400 = 0.55. The fraction of through power that is conducted rather than transformed is that ratio, so the transformed fraction is 1 − 0.55 = 0.45. The same fraction is (400 − 220) / 400. Both writings are one arithmetic. Through power is 500 MVA, so transformed power is 500 × 0.45 MVA, which is 500 × (400 − 220) / 400. The course string for that product is ' + N.autoMVA + ' MVA. The series winding is sized around that transformed power. The nameplate the system uses remains 500 MVA through.',
      'Terminal current is a different question. At the high-voltage terminals the through power and the line voltage fix the line current: 500 MVA at 400 kV is ' + N.i400 + ' A. That current enters the terminal. It is not the current that corresponds to ' + N.autoMVA + ' MVA alone, and it is not found by adding the two terminal currents of a two-winding reading. This practice stays on the autotransformer sheet. The low-voltage terminal current of the separate two-winding sheet is a different example and is not added here. Furnace current, converter harmonic current and earthing neutral current are extra duties. They are not hidden inside ' + N.autoMVA + '.'
    ],
    svg: {
      label: 'Transformed power beside terminal current',
      lines: [L('500 × (400-220)/400'), L('Transformed ' + N.autoMVA + ' MVA', '#f5a623'), L('400 kV current ' + N.i400 + ' A', '#9fb0c4')],
      caption: N.autoMVA + ' MVA sizes the windings of this autotransformer. ' + N.i400 + ' A is the high-voltage terminal current.'
    },
    tradeoff: [
      'Working only the 0.45 fraction makes the copper story clear and leaves the terminal current off the sheet. Working only ' + N.i400 + ' A makes the bushing story clear and leaves the designer sizing copper for 500 MVA. The practice sheet needs both numbers, each with a name. Dropping either one is faster to calculate and wrong to build. The special-unit duties are not given a substitute number here, because a furnace current or an earthing current that was not in the enquiry would be an invented duty.'
    ],
    decision: [
      'Publish 220 / 400 = 0.55, 1 − 0.55 = 0.45, and 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA on the autotransformer sheet. Publish ' + N.i400 + ' A as the high-voltage line current at 500 MVA through. Do not add a second terminal current to ' + N.i400 + ' A and do not replace ' + N.autoMVA + ' MVA with that sum. If the duty is furnace, converter or earthing, write the extra duty in words and wait for the enquiry to supply the current the ordinary formula does not contain.'
    ],
    mistakes: [
      'Using 500 × 0.55 as the transformed power. 0.55 is the conducted fraction.',
      'Calling ' + N.i400 + ' A the current of the ' + N.autoMVA + ' MVA winding power.',
      'Adding the two terminal currents of a two-winding sheet and calling the sum this autotransformer rating.'
    ],
    checks: [
      '220 / 400 is written as 0.55 before the subtraction from 1.',
      '500 × (400 − 220) / 400 is written as ' + N.autoMVA + ' MVA.',
      'The high-voltage current ' + N.i400 + ' A is tied to 500 MVA through, not to ' + N.autoMVA + ' MVA.',
      'No sum of terminal currents is labelled as the rating.'
    ],
    examples: [
      {
        title: 'transformed power on the autotransformer sheet',
        paras: ['Both writings of the fraction are shown so a reviewer can see they are one step. The product is the winding power of this example only.'],
        lines: [
          '220 / 400 = 0.55, and 1 − 0.55 = 0.45.',
          '(400 − 220) / 400 = 0.45, the same transformed fraction.',
          '500 × 0.45 = 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA.'
        ]
      },
      {
        title: 'the terminal current that stays beside it',
        paras: ['The high-voltage line current uses the through power and the high-voltage line. It answers a terminal question. It does not resize the ' + N.autoMVA + ' MVA windings.'],
        lines: [
          'Through power 500 MVA at 400 kV line.',
          'Line current = 500×10⁶ / (√3 × 400×10³) = ' + N.i400 + ' A.',
          'That current is not added to another terminal current to rate the autotransformer.'
        ]
      }
    ],
    formulas: [
      'Voltage ratio = 220 / 400 = 0.55. Transformed fraction = 1 − 0.55 = 0.45.',
      'Transformed power = 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA.',
      'High-voltage terminal current = 500 MVA / (√3 × 400 kV) = ' + N.i400 + ' A.'
    ],
    summary: [
      'The transformed fraction on this sheet is 0.45.',
      'The windings transform ' + N.autoMVA + ' MVA. The system passes 500 MVA.',
      'The high-voltage terminal current is ' + N.i400 + ' A and is not a second rating.'
    ],
    quiz: [
      { q: 'What is 220 / 400 on this sheet?', a: '0.55. The transformed fraction is 1 − 0.55 = 0.45, which is also (400 − 220) / 400.' },
      { q: 'What is 500 × (400 − 220) / 400?', a: N.autoMVA + ' MVA transformed. The through rating stays 500 MVA.' },
      { q: 'What is the 400 kV line current at 500 MVA through?', a: N.i400 + ' A. It is the terminal current. It is not the transformed-power current.' },
      { q: 'Does this practice add two terminal currents to rate the autotransformer?', a: 'No. Adding terminal currents is a different and wrong reading. This sheet keeps ' + N.autoMVA + ' MVA and ' + N.i400 + ' A under separate names.' }
    ]
  },
  {
    n: 15, slug: 'review', short: 'Special-type review',
    description: 'Review the autotransformer sheet beside a separate two-winding current sheet so the terminal currents are never added into an autotransformer rating.',
    learn: [
      'Place the autotransformer results and the two-winding terminal currents on separate labelled sheets.',
      'Reject a sum of those terminal currents offered as the autotransformer rating.',
      'Confirm that a special duty was specified as a duty, not as a change to the voltage equation.'
    ],
    derivation: [
      'The review holds two sheets that share a voltage pair and must not share a conclusion. Sheet one is the autotransformer: 500 MVA through, 400/220 kV, transformed power 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA, high-voltage terminal current ' + N.i400 + ' A at the through power. Sheet two is a separate two-winding reading of 500 MVA at the same 400/220 kV nameplate voltages. Its terminal currents are ' + N.i400 + ' A on the high-voltage line and ' + N.i220 + ' A on the low-voltage line. The high-voltage current matches because both readings put 500 MVA on a 400 kV line. The low-voltage current belongs only to the two-winding sheet. Adding ' + N.i400 + ' A to ' + N.i220 + ' A does not produce an autotransformer rating, and adding ' + N.autoMVA + ' MVA to either current double-counts the unit.',
      'A special unit is reviewed the same way: the ordinary equation is still there, and the extra duty is a separate sentence. A furnace sheet that quotes only a low secondary voltage has not specified the current, the tap range, or the repeated mechanical duty. A converter sheet that quotes only a power has not mentioned harmonics or a direct-current component. An earthing sheet that quotes a continuous throughput has changed the duty unless the contract actually asks the unit to carry load. The review sends those blanks back. It does not invent the missing current.'
    ],
    svg: {
      label: 'Two sheets that must stay apart',
      lines: [L('Auto: ' + N.autoMVA + ' MVA transformed'), L('Two-winding: ' + N.i400 + ' A, ' + N.i220 + ' A', '#f5a623'), L('Do not add those currents', '#9fb0c4')],
      caption: 'The two-winding currents are a separate sheet. Their sum is not the autotransformer rating.'
    },
    tradeoff: [
      'One combined table is easier to file and is how the two readings get added. Two short sheets take more lines and keep ' + N.autoMVA + ' MVA away from ' + N.i220 + ' A. The high-voltage current ' + N.i400 + ' A will look like a duplicate, because the through-power formula is the same. That resemblance is the trap. The trade-off is a repeated current, correctly named twice, against a single table that treats a sum of amperes as a megavolt-ampere rating. The review keeps the two sheets.'
    ],
    decision: [
      'Accept the autotransformer sheet only when it shows 500 MVA through, ' + N.autoMVA + ' MVA transformed, and ' + N.i400 + ' A as the high-voltage terminal current. Accept the two-winding sheet only when it shows ' + N.i400 + ' A and ' + N.i220 + ' A as terminal currents of that separate reading. Reject any line that adds those two currents, or that adds ' + N.autoMVA + ' MVA to them. Reject a furnace, converter or earthing sheet that has no extra duty sentence. Do not repair the rejection by inventing a current.'
    ],
    mistakes: [
      'Adding ' + N.i400 + ' A and ' + N.i220 + ' A and calling the sum the autotransformer rating.',
      'Putting ' + N.autoMVA + ' MVA on the two-winding current sheet.',
      'Treating a converter or a furnace as specified once the induced-voltage equation has been written.'
    ],
    checks: [
      'The autotransformer sheet and the two-winding sheet have different titles.',
      'Transformed power on the auto sheet is ' + N.autoMVA + ' MVA.',
      'The two-winding terminal currents are ' + N.i400 + ' A and ' + N.i220 + ' A, and they are not added.',
      'Special duty, if claimed, is written as duty and not as a new voltage equation.'
    ],
    examples: [
      {
        title: 'the autotransformer sheet after review',
        paras: ['This sheet is allowed to carry the transformed power and the high-voltage terminal current. It is not allowed to import the low-voltage current of the other reading.'],
        lines: [
          'Through: 500 MVA at 400/220 kV.',
          'Transformed: 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA.',
          'High-voltage terminal current: ' + N.i400 + ' A. No second current is added to it.'
        ]
      },
      {
        title: 'the separate two-winding current sheet',
        paras: ['This sheet exists so the terminal currents of a two-winding reading are visible. It does not rate the autotransformer, and its currents are not added together.'],
        lines: [
          'Same nameplate voltages, read as two windings: 500 MVA, 400/220 kV.',
          'High-voltage terminal current ' + N.i400 + ' A. Low-voltage terminal current ' + N.i220 + ' A.',
          'Those two currents are not added, and ' + N.autoMVA + ' MVA is not added to them.'
        ]
      }
    ],
    formulas: [
      'Autotransformer: 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA transformed.',
      'Two-winding terminal currents, separate sheet: ' + N.i400 + ' A at 400 kV and ' + N.i220 + ' A at 220 kV, both at 500 MVA.',
      'No formula on this page adds those two currents into a rating.'
    ],
    summary: [
      'The autotransformer sheet holds ' + N.autoMVA + ' MVA and ' + N.i400 + ' A.',
      'The two-winding sheet holds ' + N.i400 + ' A and ' + N.i220 + ' A.',
      'Adding the terminal currents does not rate the autotransformer.'
    ],
    quiz: [
      { q: 'Why must the two-winding currents stay off the autotransformer power?', a: 'They are a different reading of the same voltages. Adding them to ' + N.autoMVA + ' MVA double-counts the unit.' },
      { q: 'What are the two-winding terminal currents at 500 MVA, 400/220 kV?', a: N.i400 + ' A at 400 kV and ' + N.i220 + ' A at 220 kV. Their sum is not an autotransformer rating.' },
      { q: 'Which current appears on both sheets, and why is that not permission to merge them?', a: N.i400 + ' A, because both put 500 MVA on a 400 kV line. The other number differs: transformed power on one sheet, low-voltage current on the other.' },
      { q: 'An earthing transformer is sized for continuous throughput. True or false?', a: 'False, unless the contract also asks it to carry load. It is sized for a short-time neutral current.' }
    ]
  },
  {
    n: 16, slug: 'decisions', short: 'Site decisions',
    description: 'Decide which commissioning checks use the factory record, and which life, moisture and transport figures stay with the enquiry and the edition.',
    learn: [
      'Judge a site ratio against the nameplate line ratio, not against the turns ratio.',
      'Use the stated oil swing as a level check, not as a new expansion coefficient.',
      'Leave life in years, a moisture limit and a transport acceleration with the enquiry and the edition.'
    ],
    derivation: [
      'Installation proves that the unit which arrived is the unit which was tested. Ratio, vector group, winding resistance, bushing capacitance where a test tap exists, cooler rotation, and a trip test of Buchholz, pressure relief and the electrical relays are that kind of check. The pass value is the factory record or the edition already named. It is not a limit written on site because the tank is now in front of the crew. For the running example a ratio read line to line is judged against 27.5, which is 11000 / 400. The turns ratio 1000 / 21 is not that line ratio. The decision is to bring the factory record to site, not to invent a second ratio.',
      'Oil level is the same kind of comparison. The course already computed the expansion of 800 L over 40 K at 0.0007 per kelvin as ' + N.oilExpand + ' L. On site that volume is the swing the conservator must be able to show between the cold fill and that temperature. If the oil that was filled has a different coefficient, the inputs change and the product is recomputed. The decision does not invent a new coefficient. Life, moisture and transport are the quantities this decision refuses to number. A life in years, a moisture limit and a transport acceleration come from the enquiry and the edition. A vacuum hold time and a residual moisture belong in the procedure for that unit. The loading-guide edition, IEC 60076-7 or IEEE C57.91, holds the relative ageing rate. This page does not print the rate.'
    ],
    svg: {
      label: 'Site decisions that stay with the record',
      lines: [L('Line ratio reference 27.5'), L('Oil swing ' + N.oilExpand + ' L', '#f5a623'), L('Life stays with the enquiry', '#9fb0c4')],
      caption: '27.5 and ' + N.oilExpand + ' L come from earlier lessons. Years, moisture and transport acceleration do not.'
    },
    tradeoff: [
      'A commissioning report that invents a life, a moisture limit or a transport acceleration looks complete and cannot be traced to the enquiry or the edition. A report that cites 27.5 and ' + N.oilExpand + ' L, and leaves the other three blank, looks thin and is the honest scope of this lesson. The trade-off is a shorter site note against numbers nobody on this page is entitled to choose. Buchholz, pressure relief and the electrical relays are trip-tested against the record. Their settings are not rewritten here.'
    ],
    decision: [
      'Freeze two site references from work already done: the line ratio 27.5 from 11000 / 400, and the oil swing ' + N.oilExpand + ' L from 800 × 0.0007 × 40. Freeze the trip test of Buchholz, pressure relief and the electrical relays as a comparison with the factory record. Do not freeze a life in years, a moisture limit, or a transport acceleration. Write that those three come from the enquiry and the edition. Do not freeze a vacuum hold time or an ageing rate. Those stay in the procedure and in the loading-guide edition.'
    ],
    mistakes: [
      'Judging a line-to-line ratio against 1000 / 21.',
      'Treating ' + N.oilExpand + ' L as a new site coefficient rather than 800 × 0.0007 × 40.',
      'Filling a blank life, moisture limit or transport acceleration from memory.'
    ],
    checks: [
      'The line-ratio reference is 27.5, from 11000 / 400.',
      'The oil swing is ' + N.oilExpand + ' L, with 800 L, 0.0007 per kelvin and 40 K written beside it.',
      'Buchholz, pressure relief and the electrical relays are trip-tested against the record.',
      'Life in years, moisture limit and transport acceleration are still blank, pending the enquiry and the edition.'
    ],
    examples: [
      {
        title: 'two references the site is allowed to use',
        paras: ['Both numbers were fixed before the unit was moved. Site compares the tank and the ratio reading with them. Site does not create them.'],
        lines: [
          'Line terminals: 11000 / 400 = 27.5. The turns ratio 1000 / 21 is not this reference.',
          'Oil: 800 × 0.0007 × 40 = ' + N.oilExpand + ' L, the swing the level must be able to show.',
          'A different oil coefficient replaces 0.0007. It is not invented on the day.'
        ]
      },
      {
        title: 'three lines the site decision leaves open',
        paras: ['The open lines are real duties. They are not calculated from 27.5 or from ' + N.oilExpand + ' L. The enquiry and the edition supply them.'],
        lines: [
          'Life in years: the enquiry and the edition, not this page.',
          'Moisture limit: the enquiry and the edition, not a number chosen beside the conservator.',
          'Transport acceleration: the enquiry and the edition, not a figure added in the yard.'
        ]
      }
    ],
    formulas: [
      'Line-ratio reference = 11000 / 400 = 27.5. Turns 1000 / 21 are not that ratio.',
      'Oil swing = 800 × 0.0007 × 40 = ' + N.oilExpand + ' L for the stated inputs.',
      'No formula here converts those results into a life, a moisture limit, or a transport acceleration.'
    ],
    summary: [
      'Site ratio uses 27.5. Site oil level uses ' + N.oilExpand + ' L.',
      'Trip tests compare Buchholz, pressure relief and the electrical relays with the record.',
      'Life, moisture and transport acceleration come from the enquiry and the edition.'
    ],
    quiz: [
      { q: 'A site ratio test reads line to line on the running example. What is the reference?', a: '27.5, from 11000 / 400. The turns ratio 1000 / 21 is not the line ratio.' },
      { q: 'Where does ' + N.oilExpand + ' L come from?', a: '800 × 0.0007 × 40. It is the swing the conservator level must be able to show, not a new coefficient.' },
      { q: 'Where does a life in years, a moisture limit, or a transport acceleration come from?', a: 'The enquiry and the edition. This lesson does not invent them.' },
      { q: 'Where does a relative ageing rate come from?', a: 'The loading-guide edition, IEC 60076-7 or IEEE C57.91. This page does not print the rate.' }
    ]
  },
  {
    n: 16, slug: 'practice', short: 'Life arithmetic',
    description: 'Recompute the stated oil swing and the line-ratio reference used on site, and keep both of those products away from any life or moisture limit.',
    learn: [
      'Recompute 800 × 0.0007 × 40 and match the course oil swing.',
      'Recompute 11000 / 400 and keep it apart from the turns ratio.',
      'State the course print of the turns path without replacing the nameplate ratio.'
    ],
    derivation: [
      'The conservator check is a product of three stated inputs. Volume filled in the example is 800 L. The expansion coefficient used with that example is 0.0007 per kelvin. The temperature swing used with that example is 40 K. Volume times coefficient times swing is 800 × 0.0007 × 40, and the course string is ' + N.oilExpand + ' L. On the level glass that volume is the distance the oil must be allowed to move between the cold mark and the hot condition those inputs describe. If the glass cannot show it, one of the three inputs is not the tank in front of you. The practice does not replace the product with a life in years. Hotter cellulose ages faster, and the rate sits in the loading-guide edition. The rate is not this product.',
      'The ratio check is a quotient of two nameplate voltages. 11000 / 400 = 27.5, which is the reference for a test read line to line. The turns chosen in the lesson are 1000 on the high-voltage winding and 21 on the low-voltage winding. Their quotient is not 27.5. The course also prints (1000 / 21) / √3 as ' + N.lineFromTurns + ', the turns path after the star-delta factor Chapter 11 places between the windings and the lines. A site reading on the line terminals is still judged against 27.5. The turns print is not a new acceptance number, and neither print is a moisture limit or a transport acceleration. Those come from the enquiry and the edition.'
    ],
    svg: {
      label: 'Two products the site practice recomputes',
      lines: [L('800 × 0.0007 × 40'), L(N.oilExpand + ' L on the level glass', '#f5a623'), L('11000 / 400 = 27.5', '#9fb0c4')],
      caption: 'Both products are earlier results used as checks. Neither one is a life.'
    },
    tradeoff: [
      'Recomputing the oil product from 800, 0.0007 and 40 takes a line a crew might rather skip, and it is the only way to see which input fails when the glass cannot cover ' + N.oilExpand + ' L. Replacing 27.5 with the turns ratio 1000 / 21 makes the site sheet match the winding drawing and fails the line-terminal test. Using ' + N.lineFromTurns + ' in place of 27.5 is the same class of mistake: the turns path is a course print, and the nameplate line ratio is the reference. The trade-off is one extra labelled number against a ratio judged on the wrong terminals.'
    ],
    decision: [
      'Work 800 × 0.0007 × 40 until it matches ' + N.oilExpand + ' L, and work 11000 / 400 until it matches 27.5. Record (1000 / 21) / √3 as the course print ' + N.lineFromTurns + ', and write that the line-terminal reference remains 27.5. Do not convert either result into a life in years, a moisture limit, or a transport acceleration. If a different coefficient is stated by the oil that was filled, replace 0.0007 and recompute the product. Do not invent the coefficient, the hold time, or the ageing rate.'
    ],
    mistakes: [
      'Calling 1000 / 21 the line-ratio reference.',
      'Replacing 27.5 with ' + N.lineFromTurns + ' as the acceptance value for a line-terminal test.',
      'Reading ' + N.oilExpand + ' L as a remaining life, a moisture limit, or a transport acceleration.'
    ],
    checks: [
      '800 × 0.0007 × 40 is shown equal to ' + N.oilExpand + ' L.',
      '11000 / 400 is shown equal to 27.5.',
      'The turns path ' + N.lineFromTurns + ' is labelled as the course print, not as the line-terminal reference.',
      'Life, moisture and transport acceleration are absent from the arithmetic.'
    ],
    examples: [
      {
        title: 'the conservator product',
        paras: ['Three inputs are already stated. The practice multiplies them and stops. A life, a moisture limit and a transport acceleration are not factors in the product.'],
        lines: [
          'Volume 800 L. Coefficient 0.0007 per kelvin. Swing 40 K.',
          '800 × 0.0007 × 40 = ' + N.oilExpand + ' L.',
          'If the level cannot show that swing, reopen the volume, the coefficient, or the swing. Do not invent a life.'
        ]
      },
      {
        title: 'the line ratio and the turns path',
        paras: ['The nameplate voltages fix the line reference. The turn counts fix a different quotient. The course prints the turns path after dividing by √3, and the site test on the lines still uses 27.5.'],
        lines: [
          '11000 / 400 = 27.5, the line-terminal reference.',
          'Turns 1000 / 21 are not 27.5.',
          '(1000 / 21) / √3 prints as ' + N.lineFromTurns + '. It does not replace 27.5 on a line-terminal test.'
        ]
      }
    ],
    formulas: [
      'ΔV = V × β × ΔT = 800 × 0.0007 × 40 = ' + N.oilExpand + ' L.',
      'Line-ratio reference = 11000 / 400 = 27.5.',
      'Turns path (1000 / 21) / √3 = ' + N.lineFromTurns + ', which is not the line-terminal acceptance value.'
    ],
    summary: [
      'The stated oil swing is ' + N.oilExpand + ' L.',
      'The line-terminal reference is 27.5. The turns path prints as ' + N.lineFromTurns + '.',
      'Neither result is a life, a moisture limit, or a transport acceleration.'
    ],
    quiz: [
      { q: 'What is 800 × 0.0007 × 40?', a: N.oilExpand + ' L. That is the swing the conservator level must be able to show for those inputs.' },
      { q: 'What is 11000 / 400?', a: '27.5, the reference for a ratio read line to line. 1000 / 21 is the turns ratio, not this number.' },
      { q: 'What does the course print for (1000 / 21) / √3?', a: N.lineFromTurns + '. A line-terminal test is still judged against 27.5.' },
      { q: 'Does this arithmetic produce a life in years?', a: 'No. A life in years, a moisture limit and a transport acceleration come from the enquiry and the edition.' }
    ]
  },
  {
    n: 16, slug: 'review', short: 'Site review',
    description: 'Review the conservator swing and the line-ratio reference, and confirm that life, moisture and transport acceleration remain open enquiry lines.',
    learn: [
      'Reopen volume, coefficient or swing when the conservator cannot show the stated expansion.',
      'Reject a site ratio that was compared with the turns instead of with 27.5.',
      'Confirm that life, moisture and transport acceleration were not invented in the report.'
    ],
    derivation: [
      'The review asks whether the crew compared the unit with its own record. A line-to-line ratio is acceptable only against 27.5, from 11000 / 400. A comparison against 1000 / 21 has used the turns. A comparison that substitutes the course print ' + N.lineFromTurns + ' has used the turns path after the √3 and has still missed the nameplate reference. Vector group, winding resistance, bushing capacitance where a test tap exists, and cooler rotation are the same class of check: the pass value is the record or the edition. A trip test that never operates Buchholz, pressure relief and the electrical relays has not finished the comparison, and a trip test that invents a new setting has gone past it.',
      'The oil review is the product V × β × ΔT. For the stated inputs it is ' + N.oilExpand + ' L. If the hot mark cannot show that swing, the fill volume, the coefficient of the oil that was filled, or the temperature swing does not match the tank. The review recomputes after one of those inputs is corrected. It does not add a life in years to explain the glass. Moisture and oxygen matter to cellulose, and they are controlled by the sealing, the breather or the bag, and by oil maintenance. The limit on moisture, the years of life, and the transport acceleration are not implied by ' + N.oilExpand + ' L or by 27.5. They come from the enquiry and the edition. A vacuum hold time stays in the procedure. An ageing rate stays in IEC 60076-7 or IEEE C57.91.'
    ],
    svg: {
      label: 'What the site review sends back',
      lines: [L('Reopen V, beta, or the swing'), L('Line reference stays 27.5', '#f5a623'), L('Years and moisture stay open', '#9fb0c4')],
      caption: 'A failed level check reopens three inputs. It does not create a life or a moisture limit.'
    },
    tradeoff: [
      'Sending a report back because the life, the moisture limit and the transport acceleration are blank feels slow when the ratio and the oil swing already match. Filling them so the report looks closed attaches the unit to numbers the enquiry never gave. The trade-off is an incomplete-looking page against a false service life. This review leaves the three lines open and keeps 27.5 and ' + N.oilExpand + ' L, which are the comparisons the earlier lessons actually support.'
    ],
    decision: [
      'Pass the ratio line only if the reference written beside a line-terminal reading is 27.5. Pass the oil line only if ' + N.oilExpand + ' L is traceable to 800 × 0.0007 × 40, or to a replacement coefficient taken from the oil that was filled. Fail the report if a life in years, a moisture limit, or a transport acceleration has been written without the enquiry and the edition. Fail it if Buchholz, pressure relief or the electrical relays were given a new setting on site instead of a trip test against the record. Do not complete the failed lines with a remembered number.'
    ],
    mistakes: [
      'Accepting 1000 / 21 or ' + N.lineFromTurns + ' as the line-terminal reference in place of 27.5.',
      'Explaining a short conservator by inventing a shorter life instead of reopening V, β or ΔT.',
      'Writing a moisture limit or a transport acceleration because the oil swing was already known.'
    ],
    checks: [
      'Line-terminal ratio reference is 27.5.',
      'Oil swing ' + N.oilExpand + ' L still shows its three inputs.',
      'Buchholz, pressure relief and the electrical relays were trip-tested, not retuned.',
      'Life, moisture limit and transport acceleration are either quoted from the enquiry and the edition or left blank.'
    ],
    examples: [
      {
        title: 'the conservator cannot cover the swing',
        paras: ['The glass is short of ' + N.oilExpand + ' L. The review has three inputs to reopen and three quantities it must not invent in their place.'],
        lines: [
          'Product on the sheet: 800 × 0.0007 × 40 = ' + N.oilExpand + ' L.',
          'Reopen the fill volume, the coefficient of the oil that was filled, or the 40 K swing.',
          'Do not replace the gap with a life, a moisture limit, or a transport acceleration.'
        ]
      },
      {
        title: 'the ratio line a reviewer repeats',
        paras: ['Three candidates are often written next to one reading. Only one of them is the line-terminal reference of the running example.'],
        lines: [
          'Accept 27.5, from 11000 / 400.',
          'Reject 1000 / 21. That is the turns ratio.',
          'Reject ' + N.lineFromTurns + ' as a substitute acceptance value. It is the course print of the turns path.'
        ]
      }
    ],
    formulas: [
      'If the level fails, reopen one factor of V × β × ΔT. The stated product is ' + N.oilExpand + ' L.',
      'Line reference = 11000 / 400 = 27.5. Turns path print = ' + N.lineFromTurns + '.',
      'No review formula on this page yields years, a moisture limit, or a transport acceleration.'
    ],
    summary: [
      'A short conservator reopens volume, coefficient or swing.',
      'A line-terminal ratio is judged against 27.5.',
      'Life, moisture and transport acceleration stay with the enquiry and the edition.'
    ],
    quiz: [
      { q: 'The conservator cannot cover ' + N.oilExpand + ' L. What is reopened?', a: 'The fill volume, the expansion coefficient of the oil that was filled, and the temperature swing. The product is V × β × ΔT.' },
      { q: 'Which ratio number does the review accept for a line-terminal test?', a: '27.5. Not 1000 / 21, and not the turns-path print ' + N.lineFromTurns + ' used as a replacement limit.' },
      { q: 'What does the review do with a blank life, moisture limit and transport acceleration?', a: 'It leaves them blank unless the enquiry and the edition supplied them. It does not invent the three numbers.' },
      { q: 'A vacuum hold time is missing. Where does it belong?', a: 'In the procedure for that unit. This page does not invent one. The ageing rate stays in IEC 60076-7 or IEEE C57.91.' }
    ]
  },
  {
    n: 17, slug: 'decisions', short: 'Protection decisions',
    description: 'Match Buchholz, pressure relief and differential to the signal each one sees, and keep the teaching current-transformer scalings off any slope.',
    learn: [
      'Match each device class to a different signal: gas, pressure, or a current difference.',
      'Keep restricted earth fault and overcurrent as further signals, not as duplicates of the differential.',
      'Treat the teaching current-transformer ratios as scalings, not as a slope or a pickup.'
    ],
    derivation: [
      'Protection is a set of device classes that do not see the same event. Differential protection compares current into the transformer with current out, after the ratio and the vector group are compensated. An internal fault unbalances that comparison. Magnetising inrush also unbalances it, which is why the second harmonic from the inrush wave is a restraint and not a reason to switch the relay off. Restricted earth-fault protection looks at the neutral and the phase residual of one winding. It is there for earth faults near the neutral that a biased differential may be too coarse to see. Overcurrent sees a sustained high current and is graded with the relays downstream. Buchholz, in the pipe to the conservator, sees slow gas as an alarm and a surge of oil as a trip. A pressure-relief device sees a fast rise of tank pressure. Gas and pressure are not a current difference, and a current difference is not gas.',
      'The current transformers have to reproduce the primary current, including under fault, up to the multiple the study asks. That multiple is not chosen in this paragraph, and neither is an accuracy class or a knee point. The lesson only scales two stated ratios so the mismatch before compensation is visible: 100/5 on the high-voltage line and 2000/5 on the low-voltage line. Those ratios are example choices, not a recommended pair. The secondaries they produce are teaching scalings of the rated currents. They are not relay slopes and they are not pickup settings. After compensation, spill remains from ratio error, tap position and magnetising current. The bias slope sits above that spill. The slope is a study output. This decision does not give a percentage.'
    ],
    svg: {
      label: 'Device class beside the signal it sees',
      lines: [L('Buchholz sees gas or oil'), L('Differential sees current', '#f5a623'), L('Slope is not on this page', '#9fb0c4')],
      caption: 'Each device class is chosen for a different signal. The teaching scalings are not a slope.'
    },
    tradeoff: [
      'One relay specified for every fault is a short purchase list and a blind spot. Differential current comparison will not see a slow oil problem that produces no current difference. Buchholz will not see a fault that produces no gas. A biased differential may be too coarse for an earth fault near the neutral, which is why restricted earth fault is a separate decision. Adding those classes costs devices and removes gaps. Inventing a slope so the differential line looks finished costs honesty: the slope has to clear the spill of this unit, and this page has not computed that spill.'
    ],
    decision: [
      'Freeze five device classes as five signals: differential for a compensated current difference, restricted earth fault for an earth fault near the neutral, overcurrent for a sustained high current graded downstream, Buchholz for gas and oil surge, and pressure relief for tank pressure. Freeze the teaching ratios 100/5 and 2000/5 as example scalings of ' + N.ihvLine + ' A and ' + N.ilvLine + ' A, not as a recommended pair and not as settings. Do not freeze a percentage slope, a pickup, or an instruction to switch the differential off for inrush. The second-harmonic restraint and the slope both wait for the study.'
    ],
    mistakes: [
      'Treating a Buchholz alarm and a differential trip as the same event.',
      'Reading the 100/5 and 2000/5 example as a recommended pair or as a slope.',
      'Deciding to switch the differential off for every energisation.'
    ],
    checks: [
      'Each device class is tied to one signal.',
      'Inrush restraint is named without a setting.',
      'The current-transformer ratios are marked as teaching scalings.',
      'No percentage slope and no pickup are written.'
    ],
    examples: [
      {
        title: 'five signals, five decisions',
        paras: ['The decision is which physical event each class is there to see. A later study may set thresholds. This example does not.'],
        lines: [
          'Differential: current difference after ratio and vector-group compensation.',
          'Buchholz: gas or an oil surge in the pipe. Pressure relief: tank pressure.',
          'Restricted earth fault: earth faults near the neutral. Overcurrent: sustained current, graded downstream.'
        ]
      },
      {
        title: 'what the current-transformer choice is not',
        paras: ['The ratios are chosen so two secondaries can be calculated in the next part. Choosing them does not choose a relay slope or a pickup.'],
        lines: [
          'Example only: 100/5 on the high-voltage line, 2000/5 on the low-voltage line.',
          'They scale ' + N.ihvLine + ' A and ' + N.ilvLine + ' A. They are not a recommended pair.',
          'The bias slope stays above spill the study measures. No percentage is set here.'
        ]
      }
    ],
    formulas: [
      'Secondary = primary × (secondary rating / primary rating), a scaling, not a setting.',
      'The example ratios are 100/5 and 2000/5. No slope formula is attached.',
      'Inrush restraint uses the second harmonic plus a setting the study supports. The setting is not written here.'
    ],
    summary: [
      'Buchholz, pressure relief and differential see different signals.',
      'The teaching ratios are scalings of rated current, not slopes or pickups.',
      'The slope and the inrush setting come from the study.'
    ],
    quiz: [
      { q: 'Which device sees a slow accumulation of gas?', a: 'The Buchholz relay, as an alarm. Differential protection sees a current difference, not gas.' },
      { q: 'Why is restricted earth fault not the same decision as a biased differential?', a: 'It is there for earth faults near the neutral that a biased differential may be too coarse to see.' },
      { q: 'Does inrush require the differential to be switched off?', a: 'No. The restraint uses the second harmonic, or a setting the study supports. This page does not give the setting.' },
      { q: 'What is wrong with filing 100/5 and 2000/5 as the slope?', a: 'They are teaching scalings, not a recommended pair and not a slope. This page does not give a percentage slope or a pickup.' }
    ]
  },
  {
    n: 17, slug: 'practice', short: 'CT secondary arithmetic',
    description: 'Scale the lesson line currents through the stated 100/5 and 2000/5 teaching ratios, and name the secondaries as currents before compensation.',
    learn: [
      'Multiply the high-voltage line current by 5/100 and match the course secondary.',
      'Multiply the low-voltage line current by 5/2000 and match the other secondary.',
      'State why the two secondaries differ, and why that difference is not a fault or a slope.'
    ],
    derivation: [
      'A current transformer copies primary current into a secondary current in the ratio of its ratings. The copy used here is secondary = primary × (secondary rating / primary rating). On the high-voltage line the example ratio is 100/5, so the factor is 5/100. The primary is the lesson line current ' + N.ihvLine + ' A, not the delta winding current. The product is ' + N.ihvLine + ' × 5 / 100, which the course prints as ' + N.ctHv + ' A. On the low-voltage line the example ratio is 2000/5, so the factor is 5/2000. The primary is ' + N.ilvLine + ' A. The product is ' + N.ilvLine + ' × 5 / 2000, which the course prints as ' + N.ctLv + ' A. Both products are teaching scalings. They are not relay slopes and they are not pickup settings.',
      'The two secondaries are not equal. Nothing is wrong with the transformer because of that inequality. The ratios were chosen for the example, not matched to each other, and they are not a recommended pair. Ratio compensation removes the difference, and it has to remove the 330° of Dyn11 as well, which is 11 × 30°. A modern relay does both in settings. An older scheme does the phase shift by connecting the current transformers in delta on the star side. After that compensation, what remains is spill from ratio error, tap position and magnetising current. The bias slope is set above that spill by the study. This arithmetic stops at ' + N.ctHv + ' A and ' + N.ctLv + ' A. It does not invent the percentage the slope will use.'
    ],
    svg: {
      label: 'Teaching secondaries before compensation',
      lines: [L('HV 100/5 → ' + N.ctHv + ' A'), L('LV 2000/5 → ' + N.ctLv + ' A', '#f5a623'), L('Not a slope or a pickup', '#9fb0c4')],
      caption: 'The ratios 100/5 and 2000/5 are example choices. The secondaries are currents, not settings.'
    },
    tradeoff: [
      'Leaving the secondaries uncompensated makes the mismatch obvious, which is the point of the example, and it is not how the relay is left in service. Compensating on this page without showing ' + N.ctHv + ' A and ' + N.ctLv + ' A first hides the reason the settings exist. The trade-off is a pair of ugly currents against a slope written too early. Show the ugly pair, name it as the state before compensation, and refuse the slope. A pickup copied from either secondary would be the same mistake in amperes instead of in percent.'
    ],
    decision: [
      'Compute ' + N.ihvLine + ' × 5 / 100 and accept it only if it matches ' + N.ctHv + ' A. Compute ' + N.ilvLine + ' × 5 / 2000 and accept it only if it matches ' + N.ctLv + ' A. Label both as secondaries before compensation, from example ratios that are not a recommended pair. Then write the jobs compensation still has: remove the ratio difference, and remove the 330° of Dyn11. Do not write a percentage slope, a pickup equal to either secondary, or a decision to switch the differential off.'
    ],
    mistakes: [
      'Using the high-voltage winding current instead of the line current ' + N.ihvLine + ' A in the 100/5 scaling.',
      'Treating ' + N.ctHv + ' A and ' + N.ctLv + ' A as a fault because they differ.',
      'Adopting either secondary as a pickup, or the ratio of the two as a slope.'
    ],
    checks: [
      'High-voltage secondary is ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.',
      'Low-voltage secondary is ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A.',
      'Both are labelled as values before compensation.',
      'No percentage slope and no pickup are printed.'
    ],
    examples: [
      {
        title: 'the high-voltage teaching secondary',
        paras: ['The primary is the line current of the 1000 kVA lesson unit. The ratio is an example choice. The product is a scaling of that current by 5/100.'],
        lines: [
          'Primary ' + N.ihvLine + ' A. Example ratio 100/5.',
          'Secondary = ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.',
          'This is not a pickup and not a slope.'
        ]
      },
      {
        title: 'the low-voltage teaching secondary',
        paras: ['The low-voltage line current is much larger, and the example ratio is much larger, so the secondary is a different number. Compensation is what makes the relay compare them. The arithmetic does not do that comparison.'],
        lines: [
          'Primary ' + N.ilvLine + ' A. Example ratio 2000/5.',
          'Secondary = ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A.',
          'Dyn11 still requires the 330° shift to be removed. No slope is calculated.'
        ]
      }
    ],
    formulas: [
      'HV secondary = ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.',
      'LV secondary = ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A.',
      'No formula here converts those two currents into a percentage slope or a pickup.'
    ],
    summary: [
      'The teaching secondaries are ' + N.ctHv + ' A and ' + N.ctLv + ' A.',
      'They differ because the example ratios differ. That is not a fault.',
      'Compensation and the slope come next, and the slope is not given here.'
    ],
    quiz: [
      { q: 'What is ' + N.ihvLine + ' × 5 / 100?', a: N.ctHv + ' A, the high-voltage secondary on the example 100/5. It is not a pickup.' },
      { q: 'What is ' + N.ilvLine + ' × 5 / 2000?', a: N.ctLv + ' A, the low-voltage secondary on the example 2000/5. The relay compensates. The two secondaries are not left unmatched.' },
      { q: 'Why do the two secondaries differ?', a: 'The example ratios 100/5 and 2000/5 were not chosen as a matched pair. The difference is removed by ratio compensation, together with the 330° of Dyn11.' },
      { q: 'Where does the bias slope come from?', a: 'The study, set above the spill that remains after ratio and vector-group compensation. This page does not give a percentage slope.' }
    ]
  },
  {
    n: 17, slug: 'review', short: 'Protection review',
    description: 'Review the protection lines so a teaching current-transformer scaling is not filed as a slope, a pickup, or a reason to take a relay out of service.',
    learn: [
      'Check that each device class is still attached to its own signal.',
      'Check that ' + N.ctHv + ' A and ' + N.ctLv + ' A are still labelled as secondaries before compensation.',
      'Reject a percentage slope, a pickup, or an instruction to switch the differential off.'
    ],
    derivation: [
      'A protection review looks for a signal that was reassigned. Buchholz belongs to gas and to an oil surge in the pipe. Pressure relief belongs to tank pressure. Differential belongs to a current difference after compensation. If the sheet says the differential will catch a slow accumulation of gas, the review fails, because that event may produce no current difference. If the sheet says Buchholz will see an earth fault near the neutral, the review fails, because that is the restricted-earth-fault job when a biased differential is too coarse. Overcurrent remains the sustained-current function, graded with the relays downstream. None of these sentences contains a setting. A review that adds one has left the lesson.',
      'The numerical review is only the two scalings. ' + N.ihvLine + ' × 5 / 100 must still equal ' + N.ctHv + ' A, and ' + N.ilvLine + ' × 5 / 2000 must still equal ' + N.ctLv + ' A. The ratios 100/5 and 2000/5 must still be described as example choices, not as a recommended pair. The 330° of Dyn11 must still be named as work compensation has to do. What the review must not find is a percentage written as the bias slope, a pickup set equal to either secondary, or a note that the differential is switched off because inrush is unbalanced. Spill after compensation, and the slope that sits above it, are the study. The second harmonic is the restraint class. The threshold is not on this page.'
    ],
    svg: {
      label: 'Review keeps scalings away from settings',
      lines: [L('Compensate, then study the spill'), L(N.ctHv + ' A and ' + N.ctLv + ' A', '#f5a623'), L('Second harmonic is restraint', '#9fb0c4')],
      caption: 'The two amperes are teaching secondaries. They are not a slope and not a pickup.'
    },
    tradeoff: [
      'A review that demands a slope before it will sign the sheet produces a number and destroys the point of the lesson. A review that signs ' + N.ctHv + ' A and ' + N.ctLv + ' A as if they were already the relay inputs leaves the Dyn11 shift undone. The middle path is the one this page can support: the secondaries match the scalings, the device classes match the signals, and the slope, the pickup and the harmonic threshold are explicitly absent. That absence is a pass, not a missing attachment.'
    ],
    decision: [
      'Pass the sheet when Buchholz, pressure relief, differential, restricted earth fault and overcurrent each keep their own signal, when the secondaries are ' + N.ctHv + ' A and ' + N.ctLv + ' A before compensation, and when no percentage slope or pickup has been added. Fail the sheet when inrush is handled by switching the differential off. Return the slope and the restraint setting to the study. Do not invent either number in the margin of the review.'
    ],
    mistakes: [
      'Signing a percentage slope that was not in the study.',
      'Using ' + N.ctHv + ' A or ' + N.ctLv + ' A as a pickup setting.',
      'Treating unequal secondaries as evidence of an internal fault before compensation is applied.'
    ],
    checks: [
      'Device classes still match gas, pressure, current difference, near-neutral earth fault, and sustained current.',
      'The scalings still match ' + N.ctHv + ' A and ' + N.ctLv + ' A.',
      'Dyn11 compensation of 330° is still named as remaining work.',
      'Slope, pickup and the instruction to switch the relay off are all absent.'
    ],
    examples: [
      {
        title: 'the numerical pass',
        paras: ['The only amperes the review expects are the two teaching secondaries. Any other ampere, and any percentage offered as a slope, fails the sheet.'],
        lines: [
          N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A on the example 100/5.',
          N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A on the example 2000/5.',
          'Neither ampere is a pickup. No percentage slope is attached.'
        ]
      },
      {
        title: 'the signal pass',
        paras: ['The review walks the event, not the brand of the relay. An event with no current difference is invisible to the differential. An event with no gas is invisible to Buchholz.'],
        lines: [
          'Slow gas: Buchholz alarm. Not a differential trip.',
          'Earth fault near the neutral: restricted earth fault may see it when a biased differential is too coarse.',
          'Inrush: second-harmonic restraint from the study. The differential stays in service.'
        ]
      }
    ],
    formulas: [
      'Check: ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.',
      'Check: ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A.',
      'There is no accepted formula on this page for a percentage slope or a pickup.'
    ],
    summary: [
      'Review matches signals to device classes.',
      'Review matches the two teaching secondaries to ' + N.ctHv + ' A and ' + N.ctLv + ' A.',
      'A missing slope is a pass. An invented slope is a fail.'
    ],
    quiz: [
      { q: 'The two secondaries differ. Has the review found a fault?', a: 'No. ' + N.ctHv + ' A and ' + N.ctLv + ' A are the currents before compensation. The ratios were an example, not a matched pair.' },
      { q: 'What does the review do with a percentage written as the bias slope?', a: 'It rejects it. The slope comes from the study, set above spill after compensation. This page does not give a percentage.' },
      { q: 'Is ' + N.ctLv + ' A a pickup?', a: 'No. It is ' + N.ilvLine + ' A scaled by 5/2000. A pickup is a setting. This lesson does not set one.' },
      { q: 'Inrush unbalances the differential. What is the accepted response on this page?', a: 'A second-harmonic restraint whose setting the study supports. Switching the relay off for every energisation is not the design.' }
    ]
  },
  {
    n: 18, slug: 'decisions', short: 'Tender decisions',
    description: 'Decide which tender lines make two loss offers comparable, and leave each evaluation rate as a symbol the buyer still has to write on the enquiry.',
    learn: [
      'List the lines two tenders must fill in the same way before a loss score means anything.',
      'Keep enquiry unit weights distinct from a money rate.',
      'Leave each evaluation rate as a symbol, with no amount written on this page.'
    ],
    derivation: [
      'A tender can be ranked only on lines every bidder filled in the same way. Rated power and cooling stages, voltages, vector group, taps, impedance, no-load loss, load loss, the test list, and the penalties for missing a guarantee are those lines. A loss without the measurement conditions is not comparable: rated voltage and frequency for no-load, rated current and a stated reference temperature for load loss. An impedance without a base is not comparable. Factory acceptance and site acceptance are the inspections the contract schedules. What they witness is the list in the contract. The decision is to freeze that list before anyone adds a loss score.',
      'Losses become a score only after the buyer says how a kilowatt is counted. Two different structures must not be mixed. The course example enquiry declares 6 evaluation units per kilowatt of no-load loss and 2 units per kilowatt of load loss. Those weights are the buyer enquiry in the example. They are not a recommendation, and they are not a money rate. The money structure, when the buyer uses one, is a rate times kilowatts: a no-load rate symbol Rn times the no-load kilowatts, plus a load rate symbol Rl times the load kilowatts. For the stated losses of offer A that shape is Rn × 1.4 kW + Rl × 10.5 kW. Rn and Rl stay symbols. This decision does not write an amount for either of them. Inventing the weights after the bids are open is a different enquiry.'
    ],
    svg: {
      label: 'Comparable offers and an unfilled rate',
      lines: [L('Same loss measurement'), L('Unit weights 6 and 2', '#f5a623'), L('Rn and Rl stay symbols', '#9fb0c4')],
      caption: 'The weights 6 and 2 are the example enquiry. The money rates are symbols with no amount.'
    },
    tradeoff: [
      'Asking for a full capitalisation before the measurement conditions match makes a neat ranking of numbers that are not the same quantity. Waiting for matched conditions, and for the buyer to fill Rn and Rl, delays the ranking and keeps it meaningful. The no-load weight can sit above the load weight because no-load loss is there whenever the unit is energised, while load loss follows the square of current. That is a reason a buyer might choose unequal weights. It is not a formula that prints 6 and 2 for every enquiry. Using those two weights outside the example, or filling Rn with a remembered amount, is the expensive version of a fast decision.'
    ],
    decision: [
      'Freeze the comparable lines: power, cooling stages, voltages, vector group, taps, impedance on a stated base, no-load loss, load loss, the measurement conditions, and the contract list for factory and site acceptance. Freeze the example score as unit weights 6 and 2, applied only where the enquiry declared them. Freeze the money structure as Rn × kilowatts of no-load loss plus Rl × kilowatts of load loss, and leave Rn and Rl blank. For the stated losses 1.4 kW and 10.5 kW the unfilled line is Rn × 1.4 + Rl × 10.5. Do not write an amount, and do not treat 6 and 2 as those amounts.'
    ],
    mistakes: [
      'Ranking losses that were not measured at the same voltage, current and reference temperature.',
      'Treating the example weights 6 and 2 as a money rate.',
      'Writing a number for Rn or Rl that the buyer did not put on the enquiry.'
    ],
    checks: [
      'Measurement conditions are named before any score.',
      'The unit weights 6 and 2 are attributed to the example enquiry.',
      'The money line is Rn × kW + Rl × kW, with the symbols unfilled.',
      'The stated losses 1.4 kW and 10.5 kW are labelled as inputs, not as a rate.'
    ],
    examples: [
      {
        title: 'the lines that make two offers comparable',
        paras: ['Until these lines match, a lower loss number is not yet a better offer. The decision freezes the list and does not score it.'],
        lines: [
          'Same power, cooling stages, voltages, vector group, taps and impedance base.',
          'No-load loss at rated voltage and frequency. Load loss at rated current and a stated reference temperature.',
          'Factory and site acceptance witness the list in the contract, not a private list added here.'
        ]
      },
      {
        title: 'two structures that must not be mixed',
        paras: ['The example enquiry scores in units. A money evaluation scores with rates the buyer writes. Both can use the same stated kilowatts. They are not the same column.'],
        lines: [
          'Example enquiry: 6 units per no-load kilowatt and 2 units per load kilowatt.',
          'Money structure: Rn × 1.4 kW + Rl × 10.5 kW, with Rn and Rl left as symbols.',
          'No amount is written for Rn or Rl on this page.'
        ]
      }
    ],
    formulas: [
      'Example unit score = (no-load kW × 6) + (load kW × 2), only for this enquiry example.',
      'Money structure = Rn × no-load kW + Rl × load kW. For the stated losses, Rn × 1.4 + Rl × 10.5.',
      'Rn and Rl are symbols the buyer fills. This page does not assign them an amount.'
    ],
    summary: [
      'Comparable offers share measurement conditions.',
      'Weights 6 and 2 belong to the example enquiry, not to a money rate.',
      'The rate stays a symbol in Rn × kilowatts + Rl × kilowatts.'
    ],
    quiz: [
      { q: 'What has to match before two loss guarantees can be ranked?', a: 'The measurement: rated voltage and frequency for no-load, rated current and a stated reference temperature for load loss.' },
      { q: 'What are 6 and 2 in this lesson?', a: 'Evaluation units per kilowatt declared by the example enquiry. They are not a money rate and not a recommendation.' },
      { q: 'How is a money evaluation written for the stated losses 1.4 kW and 10.5 kW?', a: 'Rn × 1.4 + Rl × 10.5. Rn and Rl stay symbols. This page does not fill in an amount.' },
      { q: 'The enquiry stated no weights. What can still be ranked?', a: 'The guaranteed kilowatts, separately from whatever money figure the buyer holds. Inventing weights after the bids are open is a different enquiry.' }
    ]
  },
  {
    n: 18, slug: 'practice', short: 'Loss score arithmetic',
    description: 'Score the stated no-load and load losses with the enquiry unit weights, then place the same kilowatts beside a rate symbol that has no amount.',
    learn: [
      'Compute the example unit score for offer A from 1.4 kW and 10.5 kW.',
      'Compute the example unit score for offer B from 1.7 kW and 9.0 kW.',
      'Write the stated losses beside unfilled rate symbols, and do not confuse either score with percent resistance.'
    ],
    derivation: [
      'The example enquiry multiplies kilowatts by the weights it declared: 6 per kilowatt of no-load loss and 2 per kilowatt of load loss. Offer A states 1.4 kW no-load and 10.5 kW load. The no-load term is 1.4 × 6 = 8.4. The load term is 10.5 × 2 = 21. The sum is 8.4 + 21 = 29.4, which the course prints as ' + N.capA + ' units. Offer B states 1.7 kW no-load and 9.0 kW load. The no-load term is 1.7 × 6 = 10.2. The load term is 9.0 × 2 = 18. The sum is 10.2 + 18 = 28.2, which the course prints as ' + N.capB + ' units. The difference is ' + N.capA + ' − ' + N.capB + ' = ' + N.capDiff + ' units, in favour of B on this loss score alone. The weights are the example enquiry. They are not a money rate.',
      'The same kilowatts sit in a second structure that this practice refuses to finish. A money evaluation is Rn × no-load kilowatts plus Rl × load kilowatts. Using the stated losses of offer A, that is Rn × 1.4 kW + Rl × 10.5 kW. Rn and Rl are symbols the buyer fills. No amount is printed. Offer B would be Rn × 1.7 + Rl × 9.0 with the same unfilled symbols. A third, different reading of 10.5 kW is percent resistance of the 1000 kVA lesson unit: load-loss kilowatts over rated kilovolt-amperes, times 100, which the course prints as ' + N.pctR + ' percent. That percentage is not the capitalisation score and not a rate. The practice keeps the three readings apart.'
    ],
    svg: {
      label: 'Unit score and an unfilled rate',
      lines: [L('A ' + N.capA + '   B ' + N.capB), L('Gap ' + N.capDiff + ' units', '#f5a623'), L('Rn×1.4 + Rl×10.5', '#9fb0c4')],
      caption: 'The gap is ' + N.capDiff + ' units on the example weights. The rate symbols have no amount.'
    },
    tradeoff: [
      'Offer A has the lower no-load loss and the higher load loss. Offer B is the other way round. With weights 6 and 2, the no-load term dominates enough that B scores ' + N.capDiff + ' units lower. A buyer who put a higher weight on load loss could rank them the other way, which is why the weights have to be the enquiry and not a habit. Filling Rn and Rl with a guessed amount would produce a money total this page could not defend. Leaving the symbols blank leaves the unit score honest and the money column empty, which is the correct empty.'
    ],
    decision: [
      'Publish offer A as 1.4 × 6 + 10.5 × 2 = ' + N.capA + ' units and offer B as 1.7 × 6 + 9.0 × 2 = ' + N.capB + ' units, difference ' + N.capDiff + ' units on losses alone. Publish the money line as Rn × 1.4 + Rl × 10.5 for the stated losses, with Rn and Rl unfilled. Publish ' + N.pctR + ' percent only as the percent resistance of 10.5 kW on 1000 kVA, and not as a substitute for either score. Do not add an amount to the unit gap.'
    ],
    mistakes: [
      'Adding the unit scores ' + N.capA + ' and ' + N.capB + ' instead of subtracting them.',
      'Writing an amount next to Rn or Rl.',
      'Quoting ' + N.pctR + ' percent as the capitalised value of 10.5 kW.'
    ],
    checks: [
      'Offer A shows 1.4 × 6 + 10.5 × 2 = ' + N.capA + '.',
      'Offer B shows 1.7 × 6 + 9.0 × 2 = ' + N.capB + '.',
      'The gap is ' + N.capDiff + ' units, labelled as the example weights only.',
      'Rn × 1.4 + Rl × 10.5 has no amount, and ' + N.pctR + ' percent is labelled as percent resistance.'
    ],
    examples: [
      {
        title: 'the example unit weights',
        paras: ['Both offers use 6 and 2 because that is the enquiry in the example. The arithmetic is the working already fixed in the course, tied to the course strings.'],
        lines: [
          'A: 1.4 × 6 + 10.5 × 2 = 8.4 + 21 = ' + N.capA + ' units.',
          'B: 1.7 × 6 + 9.0 × 2 = 10.2 + 18 = ' + N.capB + ' units.',
          'Gap: ' + N.capA + ' − ' + N.capB + ' = ' + N.capDiff + ' units, in favour of B on losses alone.'
        ]
      },
      {
        title: 'the rate symbols and the percent-resistance reading',
        paras: ['Two further readings of the stated 1.4 kW and 10.5 kW are easy to mix with the unit score. One is unfinished on purpose. The other is a different definition.'],
        lines: [
          'Money structure for the stated losses: Rn × 1.4 kW + Rl × 10.5 kW.',
          'Rn and Rl are symbols. No amount is entered.',
          'Percent resistance of 10.5 kW on 1000 kVA is ' + N.pctR + ' percent, which is not the loss score.'
        ]
      }
    ],
    formulas: [
      'A = 1.4 × 6 + 10.5 × 2 = ' + N.capA + ' units. B = 1.7 × 6 + 9.0 × 2 = ' + N.capB + ' units.',
      'Gap = ' + N.capA + ' − ' + N.capB + ' = ' + N.capDiff + ' units on the example weights.',
      'Money line = Rn × 1.4 + Rl × 10.5, symbols unfilled. Percent resistance = 10.5 / 1000 × 100 = ' + N.pctR + ' percent.'
    ],
    summary: [
      'On weights 6 and 2, A is ' + N.capA + ' and B is ' + N.capB + '.',
      'B is lower by ' + N.capDiff + ' units on the loss score alone.',
      'The money rate is still the unfilled symbols Rn and Rl.'
    ],
    quiz: [
      { q: 'What is 1.4 × 6 + 10.5 × 2?', a: N.capA + ' units, the example score of offer A. The weights are the enquiry example, not a money rate.' },
      { q: 'By how many units does B beat A on these weights?', a: N.capDiff + ' units. B is ' + N.capB + ' and A is ' + N.capA + '. No money amount is in the difference.' },
      { q: 'What is written for Rn × 1.4 + Rl × 10.5?', a: 'The structure only. Rn and Rl stay symbols the buyer fills. This page does not print an amount.' },
      { q: 'What is 10.5 kW on 1000 kVA as a percent resistance?', a: N.pctR + ' percent. That is load-loss kilowatts over rated kilovolt-amperes, times 100. It is not the capitalisation score.' }
    ]
  },
  {
    n: 18, slug: 'review', short: 'Tender review',
    description: 'Review a loss score so the enquiry unit weights, the symbolic evaluation rate and the stated measurement conditions stay in separate sentences.',
    learn: [
      'Check that both offers were scored with the same weights and the same measurement conditions.',
      'Check that the gap equals the course difference and that no amount was attached to it.',
      'Reject a percent resistance used as if it were the capitalisation score.'
    ],
    derivation: [
      'The review repeats the unit arithmetic rather than trusting the totals. Offer A is 1.4 × 6 + 10.5 × 2. The parts are 8.4 and 21, and the sum must be the course string ' + N.capA + '. Offer B is 1.7 × 6 + 9.0 × 2. The parts are 10.2 and 18, and the sum must be ' + N.capB + '. The gap must be ' + N.capDiff + ' units. If a sheet shows a different gap, a weight was changed or a kilowatt was misread. The weights 6 and 2 are valid only as the example enquiry. A review that finds them described as a market rate fails the sheet. A review that finds an amount written beside Rn or Rl fails it as well, because those symbols were left for the buyer.',
      'Comparability is reviewed before the ranking is believed. Both no-load figures must be at rated voltage and frequency. Both load figures must be at rated current and the same stated reference temperature. Factory acceptance and site acceptance must still be the contract list, not a list this lesson added. The stated losses 1.4 kW and 10.5 kW remain labelled inputs of offer A. Their percent-resistance reading on the 1000 kVA unit is ' + N.pctR + ' percent, from 10.5 / 1000 × 100. If the sheet uses ' + N.pctR + ' as the score in place of ' + N.capA + ', it has changed the subject. The buyer may later add a money figure in the same units as the score. This page still has no amount to add, so the review does not insert one.'
    ],
    svg: {
      label: 'Review separates score, rate and percent resistance',
      lines: [L('Gap is the loss score only'), L(N.capDiff + ' units, rate unfilled', '#f5a623'), L(N.pctR + ' percent is not the score', '#9fb0c4')],
      caption: 'Three readings stay apart: the unit gap, the unfilled rate, and percent resistance.'
    },
    tradeoff: [
      'Signing the lower unit score as the winning tender ignores the money figure the buyer has not put on this page, and it ignores a mismatch in how the losses were measured. Refusing to sign until Rn, Rl and the measurement conditions are all visible can leave the example score unused. The review this lesson can actually finish is narrower. It can sign that ' + N.capDiff + ' is the gap on weights 6 and 2, and it can refuse every reading that turns that gap into an amount or into ' + N.pctR + ' percent. The buyer ranks the rest.'
    ],
    decision: [
      'Pass the loss score only when A is ' + N.capA + ', B is ' + N.capB + ', and the gap is ' + N.capDiff + ' units on the example weights, with measurement conditions stated and matched. Pass the money line only when it still reads Rn × 1.4 + Rl × 10.5, or Rn × 1.7 + Rl × 9.0, with the symbols unfilled. Fail a sheet that prints an amount, that calls 6 and 2 a money rate, or that substitutes ' + N.pctR + ' percent for the capitalisation. Do not repair a fail by inventing the missing rate.'
    ],
    mistakes: [
      'Declaring B the purchased unit because it leads by ' + N.capDiff + ' units, with the money line still blank.',
      'Filling Rn or Rl after the offers are open and calling it the original enquiry.',
      'Replacing ' + N.capA + ' with the percent resistance ' + N.pctR + '.'
    ],
    checks: [
      'A recomputes to ' + N.capA + ' and B recomputes to ' + N.capB + '.',
      'The gap is ' + N.capDiff + ' units and is labelled as weights 6 and 2.',
      'Rn and Rl have no amount beside them.',
      'Percent resistance ' + N.pctR + ' is not used as the loss score.'
    ],
    examples: [
      {
        title: 'the gap the review will sign',
        paras: ['Signing here means the arithmetic matches the course strings. It does not mean a purchase was awarded. The money symbols are still blank.'],
        lines: [
          'A = 8.4 + 21 = ' + N.capA + ' units from 1.4 kW and 10.5 kW.',
          'B = 10.2 + 18 = ' + N.capB + ' units from 1.7 kW and 9.0 kW.',
          'Gap ' + N.capDiff + ' units. No amount is added to the gap.'
        ]
      },
      {
        title: 'two lines the review will not sign',
        paras: ['Both lines use real course numbers and still fail, because each number has been given the wrong job.'],
        lines: [
          'An amount written next to Rn × 1.4 + Rl × 10.5 is rejected. The symbols stay blank.',
          N.pctR + ' percent is the resistance reading of 10.5 kW on 1000 kVA, not a substitute for ' + N.capA + '.',
          'Weights invented after the bids are open are a different enquiry, not a correction of this one.'
        ]
      }
    ],
    formulas: [
      'Review identity: (1.4 × 6 + 10.5 × 2) − (1.7 × 6 + 9.0 × 2) = ' + N.capDiff + '.',
      'Money structure that passes: Rn × stated kW + Rl × stated kW, symbols unfilled.',
      'Percent resistance that must not be confused with the score: 10.5 / 1000 × 100 = ' + N.pctR + ' percent.'
    ],
    summary: [
      'The signable gap is ' + N.capDiff + ' units on the example weights.',
      'The money rate remains a pair of symbols.',
      'Percent resistance is a different reading of 10.5 kW.'
    ],
    quiz: [
      { q: 'What gap is the review allowed to sign?', a: N.capDiff + ' units, from ' + N.capA + ' minus ' + N.capB + ', on weights 6 and 2. It is not a purchase award.' },
      { q: 'What is wrong with a number written beside Rn?', a: 'Rn is the buyer symbol. This page does not print an amount for the rate. Filling it after the bids are open is a different enquiry.' },
      { q: 'Why is ' + N.pctR + ' percent not the score of offer A?', a: 'It is 10.5 kW over 1000 kVA, times 100. The example score of offer A is ' + N.capA + ' units from the weights 6 and 2.' },
      { q: 'What makes the two loss figures comparable in the review?', a: 'The same measurement conditions: rated voltage and frequency for no-load, rated current and a stated reference temperature for load loss.' }
    ]
  },
  {
    n: 19, slug: 'decisions', short: 'Glossary decisions',
    description: 'Lock one course sense for each word the lessons already use, and name the quantities this glossary still refuses to print as a finished number.',
    learn: [
      'Give one sense each to volts per turn, net area, cooling class, clock number, percent resistance and percent reactance.',
      'Keep transformed power tied to the autotransformer fraction already computed.',
      'List the quantities the glossary will not number.'
    ],
    derivation: [
      'A glossary is a decision about sense, not a new design. Volts per turn means the induced RMS volts in one turn for sinusoidal flux, 4.44 f B A, with B the peak density. On the lesson unit that is 11 V, from 11000 / 1000, and 231 / 21 prints as ' + N.vpt + ' V. Net core area means the steel that carries the flux. At 11 V, 50 Hz and 1.65 T it is ' + N.area + ' m². Gross area is that net area divided by a stacking factor, and the course example of that step is a different chapter. Cooling class means four letters naming the internal medium, how it moves, the external medium and how that moves. Two ratings are two stages, not a tolerance. Clock number means the low-voltage lag behind the high voltage in steps of 30°. Clock 11 is 11 × 30°, which is 330°.',
      'Percent resistance means load-loss kilowatts divided by rated kilovolt-amperes, times 100. For 10.5 kW on 1000 kVA the course print is ' + N.pctR + ' percent. Percent reactance means leakage reactance voltage as a percent of rated voltage. It is not a loss. The lesson print is ' + N.pctX + ' percent, already fixed where impedance was computed. Transformed power means through power times (1 − low voltage / high voltage). On the autotransformer sheet that is ' + N.autoMVA + ' MVA. Routine, type and special are test categories in the general standard. The edition decides which measurement sits in which category. The decision of this glossary is to stop at those senses. Insulation levels, temperature-rise limits, inrush as a multiple of rated current, relay slopes, moisture limits and evaluation amounts stay unnumbered. Each one lives in an edition, a datasheet, or the buyer enquiry.'
    ],
    svg: {
      label: 'Words locked to one course sense',
      lines: [L('One sense for each word'), L('Area ' + N.area + ' m²', '#f5a623'), L('Unnumbered tables stay out', '#9fb0c4')],
      caption: 'The glossary collects course senses. It does not add a table the lessons refused.'
    },
    tradeoff: [
      'A glossary that adds the missing tables is more useful as a pocket book and false as a record of this course. A glossary that only points back at ' + N.area + ' m², ' + N.pctR + ' percent and ' + N.autoMVA + ' MVA looks small and stays one design. The trade-off is convenience against a second, unofficial data book. Clock number, cooling class and the test categories are included as words because the lessons already used them. They are not included as permission to invent the lag of an unstated group, a fan step, or a test list.'
    ],
    decision: [
      'Lock the senses above, and lock the numbers only where a chapter already printed them: ' + N.vpt + ' V per turn, ' + N.area + ' m², ' + N.pctR + ' percent, ' + N.pctX + ' percent reactance, and ' + N.autoMVA + ' MVA transformed. Lock 330° as 11 × 30°, the clock the vector lesson already used. Refuse a glossary line that numbers an insulation level, a temperature-rise limit, an inrush multiple, a relay slope, a moisture limit, or an evaluation amount. Those blanks are the decision, not an unfinished page.'
    ],
    mistakes: [
      'Defining percent reactance as a loss. The loss percentage is percent resistance, ' + N.pctR + ' on the stated 10.5 kW.',
      'Defining transformed power as the sum of terminal currents.',
      'Adding a rise limit or a relay slope so the glossary looks complete.'
    ],
    checks: [
      'Each defined word has one sense, and that sense matches the chapter that introduced it.',
      'Volts per turn, net area, percent resistance and transformed power point at existing course strings.',
      'Clock 11 is 330°, from 11 × 30°, not a new angle.',
      'Insulation levels, rise limits, inrush multiples, slopes, moisture limits and evaluation amounts are absent.'
    ],
    examples: [
      {
        title: 'four senses that already have a course string',
        paras: ['The decision does not recompute these in full. It locks the word to the string the earlier chapter owns, so a later edit cannot give the word a second meaning.'],
        lines: [
          'Volts per turn on the lesson turns: 231 / 21 = ' + N.vpt + ' V, the same 11 V as 11000 / 1000.',
          'Net area at 11 V, 50 Hz and 1.65 T: ' + N.area + ' m².',
          'Transformed power on the autotransformer sheet: ' + N.autoMVA + ' MVA. Percent resistance: ' + N.pctR + ' percent.'
        ]
      },
      {
        title: 'senses that stay qualitative',
        paras: ['Some course words are decisions about category. Numbering them would invent an edition the contract has not named.'],
        lines: [
          'Cooling class: four letters. Two ratings are two stages.',
          'Routine, type and special: categories. The edition places each measurement.',
          'No insulation level, rise limit, inrush multiple, slope, moisture limit, or evaluation amount is added.'
        ]
      }
    ],
    formulas: [
      'Volts per turn = 4.44 f B A. Lesson print: 231 / 21 = ' + N.vpt + ' V.',
      'Percent resistance = load-loss kW / rated kVA × 100. Here ' + N.pctR + ' percent. Percent reactance is not that loss.',
      'Transformed power = through power × (1 − low / high) = ' + N.autoMVA + ' MVA on the autotransformer sheet.'
    ],
    summary: [
      'Each course word keeps one sense.',
      'Numbers in the glossary are strings earlier chapters already printed.',
      'Edition-dependent tables stay out of the glossary.'
    ],
    quiz: [
      { q: 'What does volts per turn mean in this course?', a: 'Induced RMS volts in one turn for sinusoidal flux, 4.44 f B A. The lesson print of 231 / 21 is ' + N.vpt + ' V.' },
      { q: 'What is percent resistance, as distinct from percent reactance?', a: 'Load-loss kilowatts over rated kilovolt-amperes, times 100. The stated 10.5 kW on 1000 kVA is ' + N.pctR + ' percent. Percent reactance is not a loss. The lesson print is ' + N.pctX + ' percent.' },
      { q: 'What is clock 11?', a: '11 × 30° = 330° of low-voltage lag behind the high voltage. That is the sense already used. It is not a new angle.' },
      { q: 'Name a table this glossary will not print.', a: 'Insulation levels, temperature-rise limits, an inrush multiple, a relay slope, a moisture limit, or an evaluation amount. Each depends on an edition, a datasheet, or the enquiry.' }
    ]
  },
  {
    n: 19, slug: 'practice', short: 'Self-check arithmetic',
    description: 'Recompute net core area, the linear density target, transformed power and the loss-score gap from the inputs that already fixed each course result.',
    learn: [
      'Recompute net area, the linear density target and the normal peak flux from inputs already fixed.',
      'Recompute transformed power, the loss-score gap and percent resistance as existing course strings.',
      'Recompute the teaching current-transformer secondaries and the oil swing without producing a new result.'
    ],
    derivation: [
      'A self-check is a second pass over arithmetic the course has already closed. It is not a new design. Net area uses the lesson volts per turn, the lesson frequency and the lesson density: 11 / (4.44 × 50 × 1.65). The course string is ' + N.area + ' m². The normal peak flux on that area at 1.65 T is ' + N.flux + ' Wb. The inrush illustration asks a linear core for (2 + 0.7) × 1.65 T, and the course string is ' + N.linearB + ' T. Grain-oriented steel saturates near 2 T, so this recomputation still does not put ' + N.linearB + ' T into the iron, and it still does not produce an inrush current. If the recomputed string disagrees with the chapter that owns it, the course has split. The repair is in that chapter, not in a fresh number invented here.',
      'The same rule covers the later results. Transformed power on the autotransformer sheet is 500 × (400 − 220) / 400, and the string is ' + N.autoMVA + ' MVA. It is not the sum of the two-winding terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A. The loss-score gap is ' + N.capA + ' − ' + N.capB + ', and the string is ' + N.capDiff + ' units on the example weights. Percent resistance is 10.5 / 1000 × 100, and the string is ' + N.pctR + ' percent. The teaching secondaries are ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A and ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A. The oil swing is 800 × 0.0007 × 40 = ' + N.oilExpand + ' L. Each of these is a recomputation of a string that already exists. None of them is a life, a slope, a moisture limit, or an amount for a rate symbol.'
    ],
    svg: {
      label: 'Self-check lands on existing course strings',
      lines: [L('Area ' + N.area + ' m²'), L('Auto ' + N.autoMVA + ' MVA', '#f5a623'), L('Gap ' + N.capDiff + ' units', '#9fb0c4')],
      caption: 'Each figure is recomputed from the inputs that already fixed it. No new result is added.'
    },
    tradeoff: [
      'Checking one headline number is quick and lets the rest of the course drift. Checking every string takes a page and catches a split between the area chapter, the inrush illustration, the autotransformer sheet and the loss score. The trade-off is time against a glossary that silently disagrees with the chapter it cites. This practice spends the time. It does not spend it on a new combined index, because a product of ' + N.area + ' and ' + N.capDiff + ' would be a number the course never defined.'
    ],
    decision: [
      'Recompute only existing strings, and stop when the print matches. Required matches: area ' + N.area + ' m², flux ' + N.flux + ' Wb, linear target ' + N.linearB + ' T, transformed power ' + N.autoMVA + ' MVA, loss gap ' + N.capDiff + ' units, percent resistance ' + N.pctR + ' percent, secondaries ' + N.ctHv + ' A and ' + N.ctLv + ' A, oil swing ' + N.oilExpand + ' L. Do not add the two-winding currents into a new rating. Do not convert ' + N.linearB + ' T into a current multiple. Do not fill a rate symbol.'
    ],
    mistakes: [
      'Producing a new numerical index by combining two course strings.',
      'Treating a mismatch as a reason to edit the glossary instead of the chapter that owns the input.',
      'Adding ' + N.i400 + ' A to ' + N.i220 + ' A during the autotransformer check.'
    ],
    checks: [
      '11 / (4.44 × 50 × 1.65) matches ' + N.area + ' m².',
      '(2 + 0.7) × 1.65 T matches ' + N.linearB + ' T, still labelled as a linear target.',
      '500 × (400 − 220) / 400 matches ' + N.autoMVA + ' MVA, and the terminal currents are not added.',
      'The loss gap matches ' + N.capDiff + ', and no new string appears.'
    ],
    examples: [
      {
        title: 'area, flux and the linear target',
        paras: ['These three strings belong to the core and to the inrush illustration. The self-check repeats the inputs and does not extend them into a current.'],
        lines: [
          '11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².',
          '1.65 T on that area is ' + N.flux + ' Wb.',
          '(2 + 0.7) × 1.65 T = ' + N.linearB + ' T. The steel saturates near 2 T, so the core does not reach it.'
        ]
      },
      {
        title: 'three later strings, still not new results',
        paras: ['Each line lands on a course string. The two-winding currents are named so they are not folded into the transformed power. The rate symbols are not given amounts.'],
        lines: [
          '500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA. Do not add ' + N.i400 + ' A and ' + N.i220 + ' A.',
          N.capA + ' − ' + N.capB + ' = ' + N.capDiff + ' units. 10.5 / 1000 × 100 = ' + N.pctR + ' percent.',
          N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A, and 800 × 0.0007 × 40 = ' + N.oilExpand + ' L.'
        ]
      }
    ],
    formulas: [
      'A = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m². Linear target = (2 + 0.7) × 1.65 T = ' + N.linearB + ' T.',
      'Transformed power = 500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA. Loss gap = ' + N.capDiff + ' units.',
      'Percent resistance = ' + N.pctR + ' percent. Secondaries ' + N.ctHv + ' A and ' + N.ctLv + ' A. Oil swing ' + N.oilExpand + ' L.'
    ],
    summary: [
      'Every self-check result is an existing course string.',
      'The linear target and the terminal currents are not turned into new ratings.',
      'A mismatch is repaired in the chapter that owns the input.'
    ],
    quiz: [
      { q: 'What is 11 / (4.44 × 50 × 1.65)?', a: N.area + ' m², the net area already fixed for 11 V, 50 Hz and 1.65 T.' },
      { q: 'What is (2 + 0.7) × 1.65 T?', a: N.linearB + ' T. Recomputing it does not make it a current multiple, and the core still does not reach it.' },
      { q: 'What is 500 × (400 − 220) / 400?', a: N.autoMVA + ' MVA. That recomputation is not the sum of ' + N.i400 + ' A and ' + N.i220 + ' A.' },
      { q: 'What is ' + N.capA + ' minus ' + N.capB + '?', a: N.capDiff + ' units, the loss-score gap already fixed. It is not a new index and not an amount for a rate symbol.' }
    ]
  },
  {
    n: 19, slug: 'review', short: 'Glossary review',
    description: 'Review the glossary against the chapters that own each word, and reject any self-check that prints a result the course did not already hold.',
    learn: [
      'Check each glossary sense against the chapter that introduced the word.',
      'Check that every number in the self-check is an existing course string.',
      'Reject a new result, including a current multiple, a slope, a life, or an amount.'
    ],
    derivation: [
      'The glossary review is a consistency pass. Volts per turn must still mean 4.44 f B A, and 231 / 21 must still print ' + N.vpt + '. Net area must still be ' + N.area + ' m² from 11 / (4.44 × 50 × 1.65), and the flux on it must still be ' + N.flux + ' Wb. The linear target must still be ' + N.linearB + ' T from (2 + 0.7) × 1.65, with 0.7 still an illustration and with saturation still near 2 T. Transformed power must still be ' + N.autoMVA + ' MVA from 500 × (400 − 220) / 400, kept off the two-winding currents ' + N.i400 + ' A and ' + N.i220 + ' A. The loss gap must still be ' + N.capDiff + ' units. Percent resistance must still be ' + N.pctR + ' percent, and percent reactance must still be the separate lesson print ' + N.pctX + ' percent. Clock 11 must still be 330°.',
      'The fail condition is a number that was not already a course string or a stated input. An inrush multiple of ' + N.ihvLine + ' A, a percentage slope beside ' + N.ctHv + ' A and ' + N.ctLv + ' A, a life in years beside ' + N.oilExpand + ' L, a moisture limit, a transport acceleration, and an amount beside the rate symbols Rn and Rl are all fails. So is a sum of ' + N.i400 + ' A and ' + N.i220 + ' A offered as the autotransformer rating. The review does not invent a replacement. It sends the word back to the chapter that owns it, and it sends the unnumbered tables back to the edition, the datasheet, or the enquiry. Routine, type and special stay categories. The edition, not this glossary, places each test.'
    ],
    svg: {
      label: 'Review rejects any new numerical result',
      lines: [L('Recompute, do not extend'), L(N.linearB + ' T stays the target', '#f5a623'), L(N.pctR + ' percent is not a slope', '#9fb0c4')],
      caption: 'A self-check that prints a new result has left the glossary. The course strings are the whole list.'
    },
    tradeoff: [
      'A reviewer who wants the glossary to be a data book will keep asking for the rise limit, the slope and the life. Supplying them makes a single page that answers the questions the lessons refused, and it breaks the rule that every number is already fixed. Refusing them makes the reader open the edition and the enquiry, which is slower and is the point. The trade-off is a short glossary against a false one. This review signs only the strings already printed, from ' + N.area + ' m² through ' + N.autoMVA + ' MVA to ' + N.capDiff + ' units.'
    ],
    decision: [
      'Pass the glossary when every numerical self-check lands on an existing string: ' + N.vpt + ', ' + N.area + ', ' + N.flux + ', ' + N.linearB + ', ' + N.autoMVA + ', ' + N.capDiff + ', ' + N.pctR + ', ' + N.pctX + ', ' + N.ctHv + ', ' + N.ctLv + ' and ' + N.oilExpand + ', plus the stated 27.5 line ratio and the stated 330° clock. Fail it when any new result appears, in particular an inrush multiple, a relay slope, a life in years, a moisture limit, a transport acceleration, an evaluation amount, or a sum of the two-winding terminal currents used as an autotransformer rating. Do not patch the failure with a remembered table.'
    ],
    mistakes: [
      'Letting the glossary invent a string the owning chapter does not have.',
      'Using ' + N.pctR + ' percent as a relay slope because both are percentages.',
      'Merging the autotransformer ' + N.autoMVA + ' MVA with the two-winding currents ' + N.i400 + ' A and ' + N.i220 + ' A.'
    ],
    checks: [
      'Each word still has the sense of the chapter that introduced it.',
      'The self-check strings match the course prints and no others.',
      'The linear target is still not a current, and the teaching secondaries are still not a slope.',
      'Life, moisture, transport acceleration, rise limits and evaluation amounts are still absent.'
    ],
    examples: [
      {
        title: 'a self-check the review passes',
        paras: ['The passed check is a list of identities. Every right-hand side is a course string. Nothing on the list is a setting or a life.'],
        lines: [
          '11 / (4.44 × 50 × 1.65) = ' + N.area + ' m², and (2 + 0.7) × 1.65 T = ' + N.linearB + ' T.',
          '500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA, and ' + N.capA + ' − ' + N.capB + ' = ' + N.capDiff + '.',
          '10.5 / 1000 × 100 = ' + N.pctR + ' percent. 800 × 0.0007 × 40 = ' + N.oilExpand + ' L.'
        ]
      },
      {
        title: 'a self-check the review returns',
        paras: ['The returned check is one that uses a real course string as the input to a result the course never printed. The review deletes the new result. It does not replace it.'],
        lines: [
          'A multiple of ' + N.ihvLine + ' A built from ' + N.linearB + ' T is returned.',
          'A percentage slope built from ' + N.ctHv + ' A and ' + N.ctLv + ' A is returned.',
          'An amount written for Rn × 1.4 + Rl × 10.5, or a life written beside ' + N.oilExpand + ' L, is returned.'
        ]
      }
    ],
    formulas: [
      'Passed identities include A = ' + N.area + ' m², linear target = ' + N.linearB + ' T, and transformed power = ' + N.autoMVA + ' MVA.',
      'Passed identities include the loss gap ' + N.capDiff + ', percent resistance ' + N.pctR + ', and oil swing ' + N.oilExpand + ' L.',
      'No passed formula creates a current multiple, a slope, a life, a moisture limit, a transport acceleration, or an amount for Rn or Rl.'
    ],
    summary: [
      'The glossary passes when it only repeats course strings and course senses.',
      'A new numerical result fails the review.',
      'Unnumbered tables go back to the edition, the datasheet, or the enquiry.'
    ],
    quiz: [
      { q: 'The self-check prints a new inrush multiple. What does the review do?', a: 'It rejects the multiple. ' + N.linearB + ' T stays the linear target. The core does not reach it, and no multiple of ' + N.ihvLine + ' A is added.' },
      { q: 'May ' + N.ctHv + ' A and ' + N.ctLv + ' A be reviewed into a slope?', a: 'No. They are the teaching secondaries, ' + N.ihvLine + ' × 5 / 100 and ' + N.ilvLine + ' × 5 / 2000. A percentage slope is not a course string.' },
      { q: 'What is the allowed recomputation of the autotransformer power?', a: '500 × (400 − 220) / 400 = ' + N.autoMVA + ' MVA. Adding ' + N.i400 + ' A and ' + N.i220 + ' A is not that recomputation.' },
      { q: 'Where do a life, a moisture limit and an evaluation amount belong if the glossary has no number for them?', a: 'With the enquiry and the edition, or with the buyer for the rate symbols. The review does not invent them. The oil check remains ' + N.oilExpand + ' L, and the loss gap remains ' + N.capDiff + ' units.' }
    ]
  }
];
module.exports = specs.map(render);
