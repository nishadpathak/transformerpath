/* Sub-lessons for chapters 8-13. Printed numbers are course-math.js strings. */
'use strict';
var N = require('./course-math').N;
var render = require('./sublesson-render').render;
function L(text, color) { return { text: text, color: color || '#e8edf4' }; }
var specs = [
  {
    n: 8, slug: 'decisions', short: 'Dry-type decisions',
    description: 'Choosing cast resin or varnish impregnation, and why the contract must name the insulation system together with a dry-type cooling code. State both.',
    learn: [
      'Separate cast resin from vacuum-pressure impregnation before any cooling letter is copied.',
      'See why an oil cooling code is the wrong family of letters on a unit with no oil.',
      'Leave the insulation system and the temperature rise to the contract and the named edition.'
    ],
    derivation: [
      'A dry-type transformer insulates and cools without a tank of mineral oil. Two constructions are different processes, not two names for one coil. Cast resin encapsulates the winding in a filled solid resin, so the dielectric around the conductor is a solid body. Vacuum-pressure impregnation drives varnish into a wound coil under vacuum and then under pressure, and the coil is cured afterwards. The varnish fills the spaces it can reach. It does not build the same solid envelope as a casting. Both remove a liquid spill. Neither removes fire behaviour, clearance, partial discharge, or a named insulation system from the specification. The current equation does not choose between them. Power and voltage already did that work.',
      'Cooling letters have to name the medium that is actually there. In the oil-immersed code used in this course, the first letter of ONAN or ONAF is O because the internal medium is oil. A dry-type unit has no internal oil, so those letters describe a different machine. Dry-type cooling letters are a different code. The list is the edition of the dry-type document, not the oil temperature-rise part. IEC 60076-11 is the dry-type part of the IEC 60076 family. IEEE practice keeps its own dry-type documents inside the C57 family. IEC 60085 designates a thermal class. It does not hand over a universal temperature rise, and this page does not invent a resin class or a rise in kelvin. The contract names the insulation system.'
    ],
    svg: {
      label: 'Dry-type choices that oil letters do not settle',
      lines: [L('Cast resin or varnish impregnation'), L('Cooling code is not ONAN', '#f5a623'), L('Contract names the insulation', '#9fb0c4')],
      caption: 'Construction, cooling letters and the insulation system are three lines. Indoor siting does not fill them in.'
    },
    tradeoff: [
      'Indoor siting is a common reason to look at dry type, because there is no oil to contain. It is not an automatic choice. A site rule may still require a fire behaviour, an enclosure, or a clearance that a catalogue shape does not have. Cast resin and a varnished coil also present different surfaces to the air ducts, so the thermal path is part of the choice. The trade-off is that path, and the fire line the site actually wrote, against the wish to send a short enquiry. Copying an oil rise table makes the sheet look finished and leaves the factory judging the unit against the wrong document.'
    ],
    decision: [
      'Freeze cast resin or vacuum-pressure impregnation as the construction. Name the edition of IEC 60076-11 or the IEEE dry-type document in the C57 family, and write the insulation system as a contract line. Do not print ONAN or ONAF on a unit with no oil. Do not copy the oil-example current densities onto the conductors. The 1000 kVA, 11 kV/0.4 kV, 50 Hz, Dyn11 unit used below is a teaching example, not a rating that can be ordered from this page.'
    ],
    mistakes: [
      'Treating cast resin and varnish impregnation as the same process.',
      'Copying ONAN onto a cast-resin plate because the kilovolt-amperes looked familiar.',
      'Inventing a resin temperature class, or a single kelvin rise, and calling it common to every dry-type job.'
    ],
    checks: [
      'Construction is cast resin or vacuum-pressure impregnation, in words.',
      'Cooling letters are not an oil code.',
      'The contract names the insulation system, and the edition is named.',
      'No temperature rise has been copied from an oil table.'
    ],
    examples: [
      {
        title: 'two constructions, one wrong cooling code',
        paras: ['A designer writes “cast resin, ONAN” on the teaching example. The construction can be discussed. The cooling code cannot, because ONAN names oil as the internal medium and this unit has none.'],
        lines: [
          'Cast resin: a solid resin around the winding.',
          'Varnish impregnation: vacuum, then pressure, then cure.',
          'ONAN is an oil code. Dry-type letters are a different code, from the named edition.'
        ]
      },
      {
        title: 'what the contract still has to say',
        paras: ['Removing the oil does not close the thermal line. IEC 60085 can designate a class. The rise that belongs to that class on a dry-type unit is in the dry-type edition. This example leaves both the class and the rise unnamed on purpose.'],
        lines: [
          'Family: IEC 60076-11, or the IEEE dry-type document the contract picks.',
          'Insulation system: named by the contract, not by this lesson.',
          'Site fire rule: quoted from the site, not assumed because there is no tank.'
        ]
      }
    ],
    formulas: [
      'Line current is still power over root-three times line voltage. Resin does not appear in it.',
      'Oil cooling letters in this course start with O for oil. A dry-type code does not.',
      'Thermal class designation and the dry-type temperature-rise table are different documents. The edition supplies the rise.'
    ],
    summary: [
      'Cast resin and varnish impregnation are different processes.',
      'Dry-type cooling letters are not ONAN or ONAF.',
      'The contract names the insulation system. This page invents no resin class and no universal rise.'
    ],
    quiz: [
      { q: 'What is the difference between cast resin and vacuum-pressure impregnation?', a: 'Cast resin encapsulates the winding in a solid resin. Vacuum-pressure impregnation fills a wound coil with varnish under vacuum and pressure, then cures it. They are both dry-type processes and they are not the same process.' },
      { q: 'Why is ONAN the wrong code on a cast-resin unit?', a: 'In the oil-immersed code, the first letter O means oil. A dry-type unit has no internal oil, so its cooling letters are a different code. The edition of the dry-type document lists them.' },
      { q: 'Does IEC 60085 state the temperature rise to print on this unit?', a: 'No. IEC 60085 designates thermal classes. The rise for a dry-type unit is in the edition of the dry-type standard the contract names. This lesson does not invent that rise.' },
      { q: 'An indoor room is specified. Is the unit therefore dry type?', a: 'Not from the room alone. Indoor siting is a reason to consider dry type. Fire behaviour, enclosure and clearance are still the site rule, and the insulation system is still a contract line.' }
    ]
  },
  {
    n: 8, slug: 'practice', short: 'Dry-type currents',
    description: 'Line currents of the 1000 kVA teaching unit stay put when resin replaces oil, but conductor area from an oil density must not be copied across.',
    learn: [
      'Compute the teaching-unit line currents and see that resin never enters the equation.',
      'Keep the delta winding current distinct from the line current on the high-voltage side.',
      'Refuse the oil-example conductor areas unless a new density is stated for the air path.'
    ],
    derivation: [
      'Three-phase line current is power divided by root-three times line voltage, with power in volt-amperes when voltage is in volts. Oil, resin, varnish and air do not appear. On the teaching example the power is the stated 1000 kVA and the line voltages are the stated 11 kV and 0.4 kV. The high-voltage winding is delta, so the winding current is the line current divided by root three, which is the same arithmetic as power divided by three times the line voltage. The low-voltage winding is star, so the line current is the winding current. Changing the insulation changes the thermal path. It does not change this split.',
      'Conductor area is winding current divided by a current density the designer states. Chapter 4 stated 3.0 A/mm² on the low-voltage winding and 2.8 A/mm² on the high-voltage winding for an oil example. Those densities produced the areas this course prints. A cast-resin or varnished coil gives the heat a different path: through the solid or the varnish, then along air ducts, with no oil and no conservator. The density that path can carry is set with the insulation system the contract names. Copying the oil areas forward is a silent decision to keep the oil densities. Say the new density, or do not print the oil areas as if they had survived the change of construction.'
    ],
    svg: {
      label: 'Line current is unchanged when the oil is removed',
      lines: [L('HV line ' + N.ihvLine + ' A'), L('HV winding ' + N.ihvW + ' A', '#f5a623'), L('LV line ' + N.ilvLine + ' A', '#9fb0c4')],
      caption: 'These currents belong to 1000 kVA and the stated voltages. They do not contain the word resin.'
    },
    tradeoff: [
      'A higher current density saves copper and window space and raises the load loss and the temperature the insulation has to survive. On an oil unit the designer can point at oil ducts and a tank. On a dry-type unit the same density number is a different thermal claim, because the heat crosses resin or varnish and air. The trade-off is copper mass against the temperature class the contract named. This page does not pick a replacement density. Picking one without the insulation system would only invent a second oil example.'
    ],
    decision: [
      'Record the teaching example as 1000 kVA, 11 kV/0.4 kV, 50 Hz, Dyn11, and compute the currents before any resin thickness is drawn. Use the high-voltage winding current, not the line current, if a conductor on the delta is being discussed. Leave conductor area open until a density is stated for this thermal path. Do not treat the unit as a catalogue rating. It is the same fictional specification the oil chapters use, so the currents can be compared.'
    ],
    mistakes: [
      'Expecting the line current to fall because the tank of oil has gone.',
      'Sizing the high-voltage conductor with the line current. On this delta the winding current is the smaller one.',
      'Quoting the oil-example areas as the cast-resin areas without stating a new density.'
    ],
    checks: [
      'Power and both line voltages are written with units.',
      'High-voltage line current and high-voltage winding current are both shown.',
      'The oil densities are labelled as the oil example, not as a dry-type result.',
      'The page still calls the unit a teaching example.'
    ],
    examples: [
      {
        title: 'currents that resin does not change',
        paras: ['Stated inputs: 1000 kVA, 11 000 V high voltage, 400 V low voltage, Dyn11. Per-phase power is the three-phase rating divided by three. Frequency is not used in the current.'],
        lines: [
          'High-voltage line current = ' + N.ihvLine + ' A.',
          'High-voltage winding current, delta = ' + N.ihvW + ' A.',
          'Low-voltage line current = ' + N.ilvLine + ' A. Per phase, ' + N.kvaPh + ' kVA.'
        ]
      },
      {
        title: 'oil areas that stay on the oil sheet',
        paras: ['The stated oil-example densities are 3.0 A/mm² low voltage and 2.8 A/mm² high voltage. The course areas belong to those densities and to the currents above. A dry-type sheet may reprint the currents. It may not reprint the areas until it states its own density.'],
        lines: [
          'Low-voltage oil-example area: ' + N.areaLv + ' mm².',
          'High-voltage oil-example area: ' + N.areaHv + ' mm².',
          'Those areas are not a dry-type result. The thermal path changed.'
        ]
      }
    ],
    formulas: [
      'I_line = S / (√3 U_line). Here, ' + N.ihvLine + ' A at 11 kV and ' + N.ilvLine + ' A at 0.4 kV.',
      'I_winding on the delta = ' + N.ihvW + ' A for this teaching example.',
      'Conductor area = winding current / stated density. The oil densities do not travel with the resin.'
    ],
    summary: [
      'Line current is independent of oil, resin and varnish.',
      'The delta winding uses ' + N.ihvW + ' A, not the line current.',
      'Oil-example areas stay on the oil sheet until a dry-type density is stated.'
    ],
    quiz: [
      { q: 'What is the high-voltage line current of the teaching example?', a: N.ihvLine + ' A. It is 1 000 000 divided by root-three times 11 000. Resin is not in that quotient.' },
      { q: 'What current would size a high-voltage conductor on this delta?', a: 'The winding current, ' + N.ihvW + ' A. The line current, ' + N.ihvLine + ' A, is larger by the root-three of the delta connection.' },
      { q: 'Why are ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm² not the cast-resin areas?', a: 'They come from the stated oil-example densities 3.0 and 2.8 A/mm². The dry-type thermal path is different, so the density has to be stated again.' },
      { q: 'Does 50 Hz change these currents?', a: 'No. Current at a stated power and voltage does not use frequency. Frequency enters the flux equation, which is a core question, not a resin question.' }
    ]
  },
  {
    n: 8, slug: 'review', short: 'Dry-type review',
    description: 'A dry-type review looks for copied oil cooling letters, an invented resin class, and line currents that have drifted away from the teaching unit.',
    learn: [
      'Re-read a dry-type sheet for oil letters, oil densities and an invented rise.',
      'Confirm the teaching-unit currents still match the power and the voltages.',
      'State what this course still will not invent for a dry-type unit.'
    ],
    derivation: [
      'A review is a comparison with the lines that were supposed to be independent. Construction is one line. Cooling letters are another. The insulation system is a third. Current is fixed by power and voltage and should still equal the teaching-example strings if nobody has changed the rating while changing the resin. If the high-voltage current on the conductor is the line current, the review stops there, because the delta has been forgotten and every later copper figure is large by about root three. If the cooling code still begins with the oil letter, the review stops there too, because the thermal calculations that follow are attached to a fluid the tank does not hold.',
      'Temperature rise is not a review item this course can tick with a number. IEC 60085 designates classes. The dry-type edition, IEC 60076-11 in IEC practice or the dry-type document inside IEEE C57, holds the rise that belongs to the insulation system the contract named. A remembered kelvin value is not that edition. A remembered resin class is not that contract. Leaving the rise blank is the correct result of the review when the enquiry has not named the edition and the insulation system. Filling the blank from an oil table imports the wrong family of rules.'
    ],
    svg: {
      label: 'What a dry-type review still has open',
      lines: [L('Currents: teaching-example values'), L('Cooling letters: not an oil code', '#f5a623'), L('Rise: open until the edition', '#9fb0c4')],
      caption: 'Open thermal lines stay open. They are not filled from the oil chapters.'
    },
    tradeoff: [
      'A sheet with every box filled is easier to circulate and harder to defend. Inventing a resin class or a rise lets the later thermal page look complete. It also teaches a number the edition or the contract was supposed to supply. The trade-off is pace against a review that can be repeated. This course stops at the currents, which are determined, and at the construction choice, which has to be stated in words.'
    ],
    decision: [
      'Accept the dry-type teaching example only where the currents match ' + N.ihvLine + ' A, ' + N.ihvW + ' A and ' + N.ilvLine + ' A, the construction is named, and the cooling letters are not an oil code. Send the insulation system, the temperature rise and any fire performance back to the contract and the named edition. Do not let a later chapter start on the oil areas ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm² unless the density has been stated again for air and resin or varnish.'
    ],
    mistakes: [
      'Passing a sheet because the kilovolt-amperes match, without reading the cooling letters.',
      'Writing a resin class from memory so the box is not empty.',
      'Using an oil temperature-rise table because the voltages matched an oil unit.'
    ],
    checks: [
      'Line currents match the teaching example, or the rating change is explicit.',
      'Delta winding current is the conductor current on the high voltage.',
      'Cooling letters are a dry-type code, not ONAN, ONAF or another oil code.',
      'No resin class, no kelvin rise and no insulation-resistance minimum has been invented.'
    ],
    examples: [
      {
        title: 'the current check the reviewer repeats',
        paras: ['The rating line is still the stated 1000 kVA at 11 kV and 0.4 kV. Only those currents are consistent with that line. A redraw that changes one of them has changed the rating or the arithmetic.'],
        lines: [
          'High-voltage line: ' + N.ihvLine + ' A.',
          'High-voltage winding: ' + N.ihvW + ' A.',
          'Low-voltage line: ' + N.ilvLine + ' A.'
        ]
      },
      {
        title: 'three oil imports to send back',
        paras: ['The following travel with oil-immersed practice and do not become true because the winding is now in resin. Each one is a different document or a different stated density.'],
        lines: [
          'ONAN or ONAF as the cooling code.',
          'Areas ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm² without a new density.',
          'A temperature rise taken from the oil part of IEC 60076. The dry-type part is IEC 60076-11.'
        ]
      }
    ],
    formulas: [
      'I_line = S / (√3 U_line), unchanged by construction.',
      'Dry-type cooling letters are a different code from the oil letters O, N, F and D used for ONAN and ONAF.',
      'A rise in kelvin is not produced by this page. It is read from the named dry-type edition once the insulation system is named.'
    ],
    summary: [
      'Review the currents, the construction and the cooling letters separately.',
      'An empty rise line is correct when the edition is unnamed.',
      'Oil areas and oil rise tables do not follow the resin.'
    ],
    quiz: [
      { q: 'A cast-resin sheet says ONAN. What fails first?', a: 'The cooling code. ONAN names oil as the internal medium. Dry-type letters are a different code, taken from the dry-type edition.' },
      { q: 'Which document is the dry-type part in IEC practice?', a: 'IEC 60076-11, in the edition the contract names. IEC 60076-2 is the temperature-rise part used for liquid-immersed units. Do not swap them.' },
      { q: 'The conductor area is still ' + N.areaLv + ' mm². What question do you ask?', a: 'Whether a density was stated for the resin or varnish and the air ducts. That area belongs to the stated oil-example density of 3.0 A/mm².' },
      { q: 'Why does this review print no insulation-resistance minimum?', a: 'This course does not invent one. A minimum, if the contract uses one, is in the named edition or in the contract, not in a remembered figure.' }
    ]
  },
  {
    n: 9, slug: 'decisions', short: 'What the sheet freezes',
    description: 'What the fictional 1000 kVA sheet freezes, which loss figures stay stated inputs, and why 231 V is retained as the integer turn choice on that sheet.',
    learn: [
      'List the lines the worked sheet is allowed to treat as fixed.',
      'Keep 1.4 kW and 10.5 kW as stated inputs, not as a steel-curve result.',
      'Accept the integer low-voltage turns and show the voltage they actually induce.'
    ],
    derivation: [
      'The worked sheet is one chain, and a later chapter is not free to break a link quietly. The stated specification is 1000 kVA, three-phase, 50 Hz, 11 kV/0.4 kV, Dyn11, with the high voltage on delta and the low voltage on star. The stated turn choice is 1000 high-voltage turns, so the volts per turn on 11 000 V are 11. The stated peak flux density is 1.65 T. Net core area then follows from volts per turn, frequency and that density, and the course prints it. Low-voltage turns are the integer 21, so the induced phase voltage is 21 times 11, which is 231 V. The nominal star phase voltage at 400 V line is 400 divided by root three. Those two voltages are not the same number, and the sheet keeps both.',
      'No-load loss of 1.4 kW and load loss of 10.5 kW are stated inputs on this sheet. They are not the output of a steel curve, a mass and a joint factor, because that curve is not in front of you. A real no-load loss would need the grade, the density, the joints and the frequency. Load loss would need the conductor, the eddy component and a reference temperature. Putting the two stated figures on the sheet lets later chapters add them. It does not turn them into a calculation this chapter performed, and it does not turn them into a guarantee. Percent impedance is not frozen here either. It needs a leakage geometry this page has not drawn.'
    ],
    svg: {
      label: 'Lines the worked sheet freezes',
      lines: [L('11 V/turn, 1.65 T, 1000 turns'), L('LV induces 231 V, not ' + N.vlv + ' V', '#f5a623'), L('Losses 1.4 kW and 10.5 kW stated', '#9fb0c4')],
      caption: 'The losses are inputs. The 231 V figure is the integer turn choice.'
    },
    tradeoff: [
      'Integer turns make the volts per turn a clean 11 and leave the induced low-voltage voltage at 231 V instead of the nominal phase voltage. Fewer low-voltage turns would raise volts per turn if the voltage were held, and the flux would rise with it. More turns would lower the density for the same core area, or allow a smaller area for the same density. The trade-off is a turn count a winder can build against how far 231 V sits from the nominal phase voltage. Hiding the gap makes the sheet look exact. Showing it is the decision a reviewer can check.'
    ],
    decision: [
      'Freeze the teaching specification, the 1000 and 21 turns, 11 V per turn and 1.65 T. Record the induced voltage as 231 V and the nominal phase voltage beside it. Keep 1.4 kW and 10.5 kW labelled as stated inputs. Do not open a leakage-reactance calculation on this page, and do not adjust 231 V back to the nominal phase voltage without changing the turns and then recomputing every line that contains 11 V. The unit remains a teaching example, not a rating.'
    ],
    mistakes: [
      'Deriving 1.4 kW from 1.65 T as if a steel curve had been integrated.',
      'Replacing 231 V with the nominal phase voltage while leaving 21 turns on the drawing.',
      'Adding a percent impedance because the kilovolt-amperes were known.'
    ],
    checks: [
      'Turns, volts per turn and flux density are stated before area is used.',
      '231 V and the nominal phase voltage are both on the sheet.',
      '1.4 kW and 10.5 kW are labelled as inputs.',
      'Leakage geometry is still absent, or it is explicitly postponed.'
    ],
    examples: [
      {
        title: 'the lines that are already decided',
        paras: ['These are choices and stated inputs, not results of a test and not limits from IEC 60076 or IEEE C57. Area and current are computed from them in the next part.'],
        lines: [
          '1000 kVA, 11 kV/0.4 kV, 50 Hz, Dyn11. High voltage is delta.',
          '1000 high-voltage turns, 11 V per turn, 1.65 T, 21 low-voltage turns.',
          'Stated losses: no-load 1.4 kW, load 10.5 kW. Not a steel-curve output.'
        ]
      },
      {
        title: 'the voltage the integer turns actually induce',
        paras: ['Twenty-one turns at 11 V per turn induce 231 V. The nominal low-voltage phase voltage on this star is 400 divided by root three. The course prints both, and the difference is the turn choice.'],
        lines: [
          'Induced phase voltage: 231 V.',
          'Nominal phase voltage: ' + N.vlv + ' V.',
          'Difference printed by the course: ' + N.lvDelta + ' V. It is not a test tolerance.'
        ]
      }
    ],
    formulas: [
      'Volts per turn on the delta = 11 000 / 1000 = 11 V.',
      'Induced low-voltage voltage = 21 × 11 = 231 V, against nominal ' + N.vlv + ' V.',
      'No-load loss and load loss on this sheet are the stated 1.4 kW and 10.5 kW. Area does not produce them.'
    ],
    summary: [
      'The worked sheet freezes specification, turns and 1.65 T.',
      '231 V is the cost of 21 integer turns.',
      '1.4 kW and 10.5 kW stay inputs. Impedance waits for geometry.'
    ],
    quiz: [
      { q: 'Why is the induced low-voltage voltage 231 V?', a: 'Because 21 turns at 11 V per turn is 231 V. The nominal star phase voltage is ' + N.vlv + ' V. The course difference is ' + N.lvDelta + ' V, from the integer turn count.' },
      { q: 'Are 1.4 kW and 10.5 kW a steel-curve result?', a: 'No. They are stated inputs so later chapters can add them. A real no-load loss needs the grade curve, the mass and the joints.' },
      { q: 'What is still not frozen on this sheet?', a: 'Leakage geometry, and therefore percent reactance. Short-circuit force and a tank drawing are later chapters as well. Each one needs inputs this page does not have.' },
      { q: 'Is this 1000 kVA unit a rating you can order?', a: 'No. It is a teaching example that keeps one set of numbers through the design chapters.' }
    ]
  },
  {
    n: 9, slug: 'practice', short: 'Area, current, copper',
    description: 'Core area, winding currents and copper for the teaching unit, printed from course strings, while stated losses stay inputs, not a steel-curve result.',
    learn: [
      'Recompute net core area from 11 V per turn, 50 Hz and 1.65 T.',
      'Lay the three currents and the oil-example copper on one sheet.',
      'Show the line-voltage ratio and the turns check as two different figures.'
    ],
    derivation: [
      'For sinusoidal flux, volts per turn equal 4.44 times frequency times peak density times net core area. Rearranged, net area is volts per turn divided by 4.44 times frequency times B. On this sheet the volts per turn are 11, the frequency is the stated 50 Hz and B is the chosen 1.65 T. The course prints that area, and it prints the check that multiplies 4.44, 50, 1.65 and the area back toward 11 V. Peak flux is density times that net area, and the course prints the flux as well. Gross area would divide by a stacking factor. This practice uses the net area the voltage equation wants.',
      'Current does not use the core. High-voltage line current is the stated 1000 kVA at 11 kV. High-voltage winding current divides by the delta. Low-voltage line current is the stated power at 400 V. Conductor areas use the stated oil-example densities 3.0 A/mm² and 2.8 A/mm², and the course prints the copper those areas make on one limb once the 21 low-voltage turns and the 1000 high-voltage turns are counted. None of that arithmetic produces 1.4 kW or 10.5 kW. Those remain the stated losses. The line-voltage ratio of 11 kV to 0.4 kV is not the turns ratio 1000 to 21, because the unit is delta-star and because 231 V was chosen against 400 divided by root three.'
    ],
    svg: {
      label: 'The teaching chain from volts per turn to current',
      lines: [L('Area ' + N.area + ' m² at 1.65 T'), L('HV ' + N.ihvLine + ' A line, ' + N.ihvW + ' A delta', '#f5a623'), L('LV ' + N.ilvLine + ' A', '#9fb0c4')],
      caption: 'One fictional unit. A later chapter that changes a current or the area has drifted.'
    },
    tradeoff: [
      'The window has to hold the copper, the ducts and the major insulation. If it fails, the first lever is volts per turn, because that choice sets both the core area and the number of turns. Raising volts per turn enlarges the core and shortens the winding. Lowering it does the opposite. Impedance is a poor first lever here: the copper does not fit because of turns and section, not because a leakage gap was still unchosen. Recomputing only the current, and leaving 11 V in the core formula, splits the sheet in two.'
    ],
    decision: [
      'Publish one sheet: area ' + N.area + ' m², check ' + N.coreCheck + ' V, currents ' + N.ihvLine + ' A, ' + N.ihvW + ' A and ' + N.ilvLine + ' A, and copper ' + N.copper + ' mm² per limb at the stated densities. Keep 231 V, ' + N.vlv + ' V and ' + N.lvDelta + ' V visible. Quote the line ratio and the turns check with their names. Do not replace either loss with a number computed from the area. The area came from voltage and density. The losses were typed in as inputs.'
    ],
    mistakes: [
      'Using gross area in the volts-per-turn check.',
      'Adding 1.4 kW to the core formula as if loss were an input to area.',
      'Calling 1000/21 the line-voltage ratio of this Dyn11 unit.'
    ],
    checks: [
      'The area check returns to about 11 V, using the course string.',
      'Line current and delta winding current are both present.',
      'Copper is tied to the stated 3.0 and 2.8 A/mm² densities.',
      'Line ratio and turns check are labelled as different figures.'
    ],
    examples: [
      {
        title: 'area and the voltage check',
        paras: ['Stated inputs: 11 V per turn, 50 Hz, 1.65 T. Net area is 11 divided by 4.44 times 50 times 1.65. The course prints the area and the back-check, which rounds to the 11 V we started from.'],
        lines: [
          'Net area = ' + N.area + ' m².',
          'Check: 4.44 × 50 × 1.65 × that area = ' + N.coreCheck + ' V.',
          'Peak flux printed for this area at 1.65 T: ' + N.flux + ' Wb.'
        ]
      },
      {
        title: 'currents, copper and the two ratios',
        paras: ['Currents use 1000 kVA and the stated voltages. Copper uses the stated densities and the stated turns. The line-voltage ratio uses 11 kV and 0.4 kV. The turns check uses 1000 turns, 21 turns and the delta-star connection.'],
        lines: [
          'Currents: line ' + N.ihvLine + ' A, delta winding ' + N.ihvW + ' A, low voltage ' + N.ilvLine + ' A.',
          'Areas ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm². Copper per limb ' + N.copper + ' mm².',
          'Line ratio ' + N.lineName + '. Turns check ' + N.lineFromTurns + '. They differ.'
        ]
      }
    ],
    formulas: [
      'A = E_t / (4.44 f B) = ' + N.area + ' m² at 11 V, 50 Hz and 1.65 T.',
      '231 / 21 = ' + N.vpt + ' V per turn, the same 11 V as the high-voltage winding.',
      'Line-voltage ratio ' + N.lineName + ' is not the turns check ' + N.lineFromTurns + ' on this delta-star unit.'
    ],
    summary: [
      'Area, currents and copper now sit on one teaching sheet.',
      'The losses are still the stated 1.4 kW and 10.5 kW.',
      'The line ratio and the turns check are different numbers, and both are shown.'
    ],
    quiz: [
      { q: 'What net area does 11 V, 50 Hz and 1.65 T give?', a: N.area + ' m². The check 4.44 × 50 × 1.65 × that area is ' + N.coreCheck + ' V, rounding to 11 V.' },
      { q: 'What is 231 divided by 21?', a: N.vpt + ' V per turn. That is the same volts per turn as 11 000 divided by 1000.' },
      { q: 'Why is the line ratio not 1000/21?', a: 'On this delta-star unit the line-voltage ratio is not the turns ratio. The nameplate line ratio is ' + N.lineName + '. The turns check is ' + N.lineFromTurns + '. They differ because of the connection and because 231 V was chosen against ' + N.vlv + ' V.' },
      { q: 'Does the core area calculate the 1.4 kW?', a: 'No. No-load loss on this sheet is a stated input. Area comes from volts per turn, frequency and the chosen density.' }
    ]
  },
  {
    n: 9, slug: 'review', short: 'Sheet consistency',
    description: 'Checking the 1000 kVA sheet so a later chapter cannot quietly replace the turns, the flux density, or the losses that were only ever stated inputs.',
    learn: [
      'Repeat the chain a later chapter is not allowed to contradict.',
      'Reject a sheet that recomputes 1.4 kW from the core area.',
      'Say what still has to be redrawn if the window will not hold the copper.'
    ],
    derivation: [
      'Consistency is a product, not a new design. If the area is still the course area, the density is still 1.65 T and the volts per turn are still 11 at 50 Hz, the back-check prints the course voltage. If a redraw changes the area and leaves 11 V in the text, the sheet has two cores. Current is the same kind of check. The high-voltage line, the delta winding and the low-voltage line are fixed by 1000 kVA and the two voltages. A later force calculation that starts from a different high-voltage current is no longer this unit. Copper per limb is fixed only while the turns and the stated densities 3.0 and 2.8 A/mm² are fixed. Change the density and the copper changes. Say so.',
      'The losses are the check that fails most quietly. Nothing in the area formula emits 1.4 kW, and nothing in the current formula emits 10.5 kW. A reviewer who “improves” the no-load loss by reading a curve that is not on the table has left the teaching sheet. The sum of the stated losses is what an earlier heat page was allowed to cool. It is still not a guarantee. The line-voltage ratio and the turns check are the other pair to keep intact. They differ because the connection is delta-star and because the induced voltage is 231 V rather than the nominal phase voltage. Collapsing them into one number hides the turn choice.'
    ],
    svg: {
      label: 'Checks a later chapter must still match',
      lines: [L(N.area + ' m² and ' + N.coreCheck + ' V'), L(N.ihvW + ' A in the delta winding', '#f5a623'), L('Losses stay 1.4 and 10.5 kW', '#9fb0c4')],
      caption: 'Drift in any one of these lines means the sheet is no longer the teaching example.'
    },
    tradeoff: [
      'A tighter window can be chased by trimming copper, by raising current density, or by changing volts per turn and redrawing the core. Trimming copper without a new density understates the thermal duty. Changing volts per turn is more work and it keeps the physics in one chain: area, turns and induced voltage move together. The trade-off is a local copper fix against a sheet that later chapters can still trust. This review prefers the chain. Impedance is not the tool that makes copper fit.'
    ],
    decision: [
      'Pass the sheet only when area, voltage check, currents, turns and the stated losses agree with this course, and when ' + N.lineName + ' and ' + N.lineFromTurns + ' are both present with a reason for the difference. If the window will not hold ' + N.copper + ' mm² of copper plus ducts and major insulation, reopen volts per turn first and recompute every line that contains 11 V. Do not invent a leakage gap to absorb the overflow. Do not promote the teaching example into a rating.'
    ],
    mistakes: [
      'Letting a later page use a new high-voltage current without saying the rating changed.',
      'Treating ' + N.lvDelta + ' V as a tolerance band around the nominal phase voltage.',
      'Filling a missing impedance with a remembered percent because the sheet looked unfinished.'
    ],
    checks: [
      'Back-check on the core is ' + N.coreCheck + ' V.',
      'Both losses are still the stated inputs.',
      'Line ratio and turns check are not collapsed into one figure.',
      'A window failure reopens volts per turn, not a made-up impedance.'
    ],
    examples: [
      {
        title: 'the product a reviewer multiplies again',
        paras: ['The area was 11 divided by 4.44 times 50 times 1.65. Multiplying back is the review. If the product is no longer the course check, the area or the density has moved.'],
        lines: [
          'Area ' + N.area + ' m² at the chosen 1.65 T.',
          'Back-check ' + N.coreCheck + ' V, rounding to 11 V per turn.',
          'Flux on that net area: ' + N.flux + ' Wb, the course string.'
        ]
      },
      {
        title: 'two ratios that must both survive',
        paras: ['A line-to-line reading of 11 kV and 0.4 kV is not the winding turns. The turns check divides the turn count by root three because the high voltage is delta and the low voltage is star, and it still carries the 231 V choice against the nominal phase voltage.'],
        lines: [
          'Nameplate line ratio: ' + N.lineName + '.',
          'Turns check: ' + N.lineFromTurns + '.',
          'Nominal phase ' + N.vlv + ' V, induced 231 V, gap ' + N.lvDelta + ' V.'
        ]
      }
    ],
    formulas: [
      'E_t = 4.44 f B A, and the course check is ' + N.coreCheck + ' V.',
      'Line ratio ' + N.lineName + ' and turns check ' + N.lineFromTurns + ' stay on separate lines.',
      'Stated losses remain 1.4 kW no-load and 10.5 kW load. Area does not replace them.'
    ],
    summary: [
      'Later chapters inherit one area, one set of currents and two stated losses.',
      'The 231 V gap stays visible.',
      'A tight window reopens volts per turn before anyone invents an impedance.'
    ],
    quiz: [
      { q: 'The window will not hold the copper. What is reopened first?', a: 'Volts per turn. It sets the core area and the number of turns. Impedance is not the first lever when the copper does not fit.' },
      { q: 'A later page quotes a different high-voltage line current. What has happened?', a: 'The sheet has left this teaching example. The line current here is ' + N.ihvLine + ' A from 1000 kVA at 11 kV.' },
      { q: 'Why must both ' + N.lineName + ' and ' + N.lineFromTurns + ' stay on the sheet?', a: 'They are not the same figure. The connection is delta-star, and 231 V was chosen against ' + N.vlv + ' V. Collapsing them hides the turn choice.' },
      { q: 'May a reviewer replace 1.4 kW using the core mass?', a: 'Not on this sheet. No-load loss is a stated input. A curve and a mass are not in the worked example.' }
    ]
  },
  {
    n: 10, slug: 'decisions', short: 'Resistance and reactance',
    description: 'Why percent resistance and percent reactance stay separate results, and how lag, lead and unity each change the sign or the size of regulation.',
    learn: [
      'Separate percent resistance, from the stated load loss, from percent reactance, from the stated geometry.',
      'Apply the approximate regulation formula at lag, lead and unity without swapping the sign.',
      'Keep the efficiency strings as teaching ratios from the stated losses.'
    ],
    derivation: [
      'Percent resistance on the rated kilovolt-ampere base is load loss in kilowatts divided by rated kilovolt-amperes, times 100. The load loss on this sheet is the stated 10.5 kW, not a result drawn from a steel curve, and the rating is the stated 1000 kVA, so the course percent resistance is the string printed for that quotient. Percent reactance is not a loss. It is the leakage reactance between the windings, turned into a percent with the current and the voltage of the winding the reactance was referred to. The course value comes from the stated geometry in the practice part. Neither percent is a standard limit, and neither is a tolerance from IEC 60076 or IEEE C57. A unit can meet a loss line and miss an impedance line, because the two lines have different physics.',
      'Approximate percent regulation is percent resistance times the cosine of the load angle, plus percent reactance times the sine. At the stated 0.8 lagging power factor of the example, the cosine is 0.8 and the sine term used in the course arithmetic is 0.6, and the two terms add. The course result is the lagging regulation. At 0.8 leading, the reactance term subtracts. For these inputs that result is negative: the reactance term is large enough to change the sign. At unity power factor the sine is zero, so the reactance term drops out and the approximate regulation is the percent resistance alone. Negative regulation in this approximation means the formula is returning a rise of voltage as load is applied. It is not a tolerance band around a nameplate.'
    ],
    svg: {
      label: 'One resistance, two regulation signs',
      lines: [L('%R ' + N.pctR + ', %X ' + N.pctX), L('0.8 lag ' + N.reg + ' percent', '#f5a623'), L('0.8 lead ' + N.regLead + ' percent', '#9fb0c4')],
      caption: 'The lead result is negative for these inputs because the reactance term subtracts.'
    },
    tradeoff: [
      'A higher leakage reactance drops the short-circuit current and usually raises the regulation on a lagging load. A lower reactance holds the voltage up on that lagging load and lets a larger current flow into a fault. The resistance term is the stated load loss. This page states no evaluation rate. The trade-off the designer actually writes is regulation and fault level against copper loss, using a geometry that can be built. Treating the course percent reactance as “the standard value” skips that choice. It is only the value the stated dimensions produced.'
    ],
    decision: [
      'Publish percent resistance ' + N.pctR + ' and percent reactance ' + N.pctX + ' as separate results, each traced to its input: the stated 10.5 kW for resistance, the stated geometry for reactance. Report regulation three ways for this example: ' + N.reg + ' percent at 0.8 lag, ' + N.regLead + ' percent at 0.8 lead, and ' + N.pctR + ' percent at unity. Report the teaching efficiencies ' + N.eta1 + ', ' + N.eta08 + ' and ' + N.etaHalf + ' as ratios from the stated losses. Do not call those ratios guarantees. A guarantee, where the contract has one, is a loss line measured by the tests the named edition lists.'
    ],
    mistakes: [
      'Calling percent reactance a loss, or calling percent resistance an impedance tolerance.',
      'Using the lagging formula for a leading load, so the reactance term is added twice in spirit and the sign stays positive.',
      'Reading unity-power-factor regulation as zero. The sine term is zero. The resistance term remains.'
    ],
    checks: [
      'Percent resistance is traced to 10.5 kW and 1000 kVA.',
      'Percent reactance is traced to geometry, not to a standard limit.',
      'Lead regulation is the negative course string for these inputs.',
      'Efficiency ratios are not described as guarantees.'
    ],
    examples: [
      {
        title: 'three regulation lines from one formula',
        paras: ['The approximate formula is percent resistance times cosine plus percent reactance times sine. The power factor 0.8 and the sine component 0.6 are the stated components of this example. Unity sets the sine to zero.'],
        lines: [
          '0.8 lag, terms add: ' + N.reg + ' percent.',
          '0.8 lead, reactance subtracts: ' + N.regLead + ' percent.',
          'Unity: ' + N.pctR + ' percent, which is the percent resistance alone.'
        ]
      },
      {
        title: 'efficiencies that stay ratios',
        paras: ['No-load loss stays the stated 1.4 kW whenever the unit is excited. Load loss is the stated 10.5 kW only at rated current. The course divides output by output plus those losses at three described conditions. None of the quotients is a guaranteed efficiency.'],
        lines: [
          'Rated current, unity power factor: ' + N.eta1 + '.',
          'Rated current, stated 0.8 power factor: ' + N.eta08 + '.',
          'Half current, unity power factor: ' + N.etaHalf + '.'
        ]
      }
    ],
    formulas: [
      '%R = (stated load loss in kW / rated kVA) × 100 = ' + N.pctR + ' here.',
      'Approximate regulation = %R cos φ + %X sin φ. Lead subtracts the reactance term.',
      'At unity, regulation is ' + N.pctR + ' percent. At 0.8 lead it is ' + N.regLead + ' percent.'
    ],
    summary: [
      'Resistance and reactance are separate. Neither is a standard limit.',
      'Lead regulation is negative for these inputs. Unity regulation is the resistance term.',
      'The efficiency strings are teaching ratios, not guarantees.'
    ],
    quiz: [
      { q: 'What is unity-power-factor regulation in the approximate formula?', a: 'The percent resistance alone, ' + N.pctR + ' percent. The sine is zero, so the reactance term drops out. It is not zero regulation.' },
      { q: 'Why is the 0.8 leading result negative?', a: 'The reactance term subtracts. For these inputs that term outweighs the resistance term, and the course prints ' + N.regLead + ' percent.' },
      { q: 'Is ' + N.pctX + ' percent a tolerance from IEC 60076?', a: 'No. It is the reactance from the stated geometry. A tolerance, if any, is in the named edition or in a tighter line the contract wrote.' },
      { q: 'Is ' + N.eta1 + ' a guaranteed efficiency?', a: 'No. It is the teaching ratio at rated current and unity power factor from the stated losses 1.4 kW and 10.5 kW. A guarantee is a contractual loss line, measured as the named edition requires.' }
    ]
  },
  {
    n: 10, slug: 'practice', short: 'Regulation practice',
    description: 'Leakage reactance from the stated geometry, then the regulation and efficiency strings the course already prints for this one teaching unit.',
    learn: [
      'Walk from the stated radial build-up to percent reactance without adding a new correction.',
      'Place lag, lead and unity regulation on the same percent resistance and percent reactance.',
      'Compute the half-current loss sum and the infinite-bus current from the course strings.'
    ],
    derivation: [
      'A textbook estimate of leakage inductance for a concentric pair, referred to the winding whose turns and current you insert, uses the permeability of free space, the turns squared, the mean diameter of the leakage path, the equivalent radial gap, and the equivalent winding height. The equivalent gap is the oil gap plus one third of the two radial builds. The chapter states the dimensions used for the arithmetic: mean diameter 0.45 m, height 0.70 m, oil gap 0.012 m, radial builds 0.025 m and 0.040 m, and 1000 turns on the winding the reactance is referred to. Reactance is 2 pi times frequency times that inductance, at the stated 50 Hz. Percent reactance is winding current times reactance, divided by the winding voltage, times 100. The current is the delta winding current and the voltage is 11 000 V. The course prints the gap, the inductance, the ohmic reactance and the percent.',
      'That estimate leaves out end effects and the tank. A design office applies those corrections. This practice does not invent them. Percent resistance stays the stated-loss quotient. Regulation then uses the approximate formula already stated, with 0.8 and 0.6 as the lagging components of this example, the reactance term subtracted at 0.8 lead, and the sine omitted at unity. Efficiency at rated current keeps the whole stated load loss. At half rated current the load loss follows the square of current and the stated 1.4 kW no-load loss stays, and the course prints that loss sum and that ratio. On an infinite bus the symmetrical current is about rated current divided by the per-unit impedance. Using the rounded percent reactance as the impedance magnitude is an approximation, because resistance is not zero. The course still prints that current, the current multiple and the force ratio. The force ratio is not a hoop stress.'
    ],
    svg: {
      label: 'From a stated gap to a percent reactance',
      lines: [L('Gap ' + N.aGap + ' m'), L('X = ' + N.Xohm + ' ohm', '#f5a623'), L('%X = ' + N.pctX + ' percent', '#9fb0c4')],
      caption: 'Stated dimensions only. The percent is not a limit from a standard.'
    },
    tradeoff: [
      'The radial gap and the winding height are the levers inside this estimate. A larger gap or a shorter height raises leakage reactance, which raises lagging regulation and lowers the infinite-bus current. Copper loss, which set the percent resistance, does not move when only the gap changes. The trade-off is voltage drop and fault current against a duct that still cools and still insulates. Changing the gap after the percent has been copied into a fault study, without recomputing the course chain, leaves the study on a different transformer.'
    ],
    decision: [
      'Use the stated dimensions, publish ' + N.aGap + ' m, ' + N.L + ' H, ' + N.Xohm + ' ohm and ' + N.pctX + ' percent, and keep ' + N.pctR + ' percent beside them. Then publish ' + N.reg + ', ' + N.regLead + ' and the unity result ' + N.pctR + ', plus ' + N.eta1 + ', ' + N.eta08 + ', ' + N.heatHalf + ' kW and ' + N.etaHalf + '. For the fault line, publish ' + N.isc + ' A, multiple ' + N.scMult + ' and force ratio ' + N.force + ', and say that IEC 60076-5 adds factors the edition owns. Do not present any of these as a test pass band.'
    ],
    mistakes: [
      'Inserting the high-voltage line current into the percent-reactance formula. The reactance was referred to the winding, so the current is the delta winding current.',
      'Dropping the stated 1.4 kW at half current because “the load is light”.',
      'Squaring the current multiple by hand and calling the new number a hoop stress. The course force ratio is already the square, and it is still not a stress.'
    ],
    checks: [
      'Dimensions are labelled as the stated geometry.',
      'Percent reactance uses ' + N.ihvW + ' A and 11 000 V.',
      'Lead regulation is negative and unity regulation is the resistance term.',
      'Half-current losses still contain 1.4 kW.'
    ],
    examples: [
      {
        title: 'the leakage chain on the stated dimensions',
        paras: ['Stated inputs: mean diameter 0.45 m, height 0.70 m, oil gap 0.012 m, radial builds 0.025 m and 0.040 m, 1000 turns, 50 Hz. The equivalent gap adds one third of the two builds to the oil gap. The course prints each later step.'],
        lines: [
          'Equivalent gap = ' + N.aGap + ' m.',
          'Inductance ' + N.L + ' H. Reactance ' + N.Xohm + ' ohm, referred to the high-voltage winding.',
          'Percent reactance = ' + N.pctX + ', using winding current ' + N.ihvW + ' A and 11 000 V. Percent resistance = ' + N.pctR + '.'
        ]
      },
      {
        title: 'regulation, half load and the infinite bus',
        paras: ['Lag adds the reactance term. Lead subtracts it, and the result is negative for these inputs. At half current the course loss sum is not half of the full-load loss, because the no-load term does not scale. The infinite-bus current uses the rounded reactance as if it were the whole impedance.'],
        lines: [
          'Regulation: lag ' + N.reg + ' percent, lead ' + N.regLead + ' percent, unity ' + N.pctR + ' percent.',
          'Half-current loss sum ' + N.heatHalf + ' kW. Teaching ratio ' + N.etaHalf + '.',
          'Infinite-bus current ' + N.isc + ' A. Multiple ' + N.scMult + '. Force ratio ' + N.force + '.'
        ]
      }
    ],
    formulas: [
      'a = oil gap + (build one + build two) / 3 = ' + N.aGap + ' m on the stated dimensions.',
      '%X = (I_winding × X / V_winding) × 100 = ' + N.pctX + ' here.',
      'Half-current loss sum ' + N.heatHalf + ' kW = stated 1.4 kW plus load loss scaled by the square of current.'
    ],
    summary: [
      'The geometry chain ends at ' + N.pctX + ' percent, not at a standard limit.',
      'Lead, lag and unity are three uses of one formula.',
      'Force ratio ' + N.force + ' is not a mechanical stress. The edition adds the factors.'
    ],
    quiz: [
      { q: 'Which current goes into the percent-reactance step?', a: 'The high-voltage winding current, ' + N.ihvW + ' A, because the reactance is referred to that winding. The line current is ' + N.ihvLine + ' A.' },
      { q: 'What does the course print for 0.8 lead?', a: N.regLead + ' percent. The reactance term subtracts, and for these inputs the result is negative.' },
      { q: 'What is the half-current loss sum?', a: N.heatHalf + ' kW. The stated 1.4 kW remains, and the stated 10.5 kW is scaled by the square of the half-current fraction.' },
      { q: 'Is ' + N.force + ' a hoop stress?', a: 'No. It is the square of the current ratio from this rounded impedance. IEC 60076-5 adds factors that belong to the edition. This number is not a stress.' }
    ]
  },
  {
    n: 10, slug: 'review', short: 'Loss and regulation',
    description: 'Revisiting loss and regulation mistakes: a leading result read as lag, and a teaching efficiency that must not be treated as a contract guarantee.',
    learn: [
      'Catch a lead result that was computed with the lagging sign.',
      'Keep rated-current 0.8 power factor distinct from half current.',
      'Reject any reading that turns the course percents into tolerances.'
    ],
    derivation: [
      'The review starts from the two origins. Percent resistance changes only when the stated load loss or the rated kilovolt-amperes change. Percent reactance changes when the stated geometry, the turns or the referral winding changes. A sheet that moves one of them and leaves the regulation untouched has skipped the formula. The sign is the next check. Lagging load adds the reactance term and the course prints a positive percent. Leading load subtracts it and, for these inputs, prints a negative percent. Unity leaves only the resistance term. Swapping lead and lag does not merely change a decimal. It changes whether the approximation says the voltage falls or rises as load is applied.',
      'Efficiency has the same kind of trap. At rated current the stated load loss stays 10.5 kW even when the power factor is 0.8, because the current is still the rated current. The output is smaller, and the course ratio for that condition is not the half-current ratio. At half current the load loss scales with the square of current and the stated no-load loss does not, so the loss sum is the half-current string, not half of 1.4 plus 10.5. None of these ratios is a guaranteed efficiency. The infinite-bus current and the force ratio are teaching scales from the rounded reactance. They are not pass values, and they are not a substitute for the factors in the edition of IEC 60076-5.'
    ],
    svg: {
      label: 'Three efficiencies that are not one number',
      lines: [L('Unity, rated current ' + N.eta1), L('0.8 power factor ' + N.eta08, '#f5a623'), L('Half current ' + N.etaHalf, '#9fb0c4')],
      caption: 'Same stated losses, three operating descriptions. None is a guarantee.'
    },
    tradeoff: [
      'A single “efficiency” on a data sheet is easy to compare and wrong as soon as the current or the power factor changes. Publishing the three course ratios is more writing and it stops a half-current figure being sold as a full-load figure. The trade-off is a short advertisement against a sheet a reviewer can tie to 1.4 kW, 10.5 kW and a stated current. This course keeps the three ratios and refuses the advertisement. It also refuses to attach a money rate to the losses. No rate was stated.'
    ],
    decision: [
      'Accept a regulation line only when the power factor and the sign are written beside it: ' + N.reg + ' percent lag, ' + N.regLead + ' percent lead, ' + N.pctR + ' percent at unity. Accept an efficiency only when the current and the power factor are written beside ' + N.eta1 + ', ' + N.eta08 + ' or ' + N.etaHalf + '. Reject a tolerance written next to ' + N.pctX + ' or ' + N.pctR + ' unless the named edition or the contract is quoted, and even then this lesson does not supply the band. Reject a steel-curve story for the 1.4 kW.'
    ],
    mistakes: [
      'Quoting ' + N.eta08 + ' as the half-current efficiency. That string is rated current at the stated 0.8 power factor.',
      'Explaining 1.4 kW as the integral of a loss curve at 1.65 T. It is a stated input.',
      'Treating ' + N.isc + ' A as a tested short-circuit current rather than an infinite-bus estimate from the rounded reactance.'
    ],
    checks: [
      'Lead, lag and unity are three labelled results.',
      'Half-current losses are ' + N.heatHalf + ' kW, not a halved full-load loss.',
      'Percent reactance and percent resistance are not called limits.',
      'No money rate has been attached to the losses.'
    ],
    examples: [
      {
        title: 'the sign a reviewer recomputes',
        paras: ['Same percent resistance and same percent reactance. Only the treatment of the sine term changes. The lead result must come back negative for these inputs. If it comes back positive, the lagging formula was used on a leading load.'],
        lines: [
          'Lag, terms add: ' + N.reg + ' percent.',
          'Lead, reactance term subtracted: ' + N.regLead + ' percent.',
          'Unity, sine omitted: ' + N.pctR + ' percent.'
        ]
      },
      {
        title: 'two uses of the number 0.8',
        paras: ['The stated 0.8 power factor at rated current keeps the full stated load loss, because the current is rated. A current of 0.8 of rated is a different sentence: load loss then scales by the square of that fraction, and the no-load loss still stays. The course half-current example is the square of one half, not the square of 0.8.'],
        lines: [
          'Rated current, 0.8 power factor: ratio ' + N.eta08 + '.',
          'Half current, unity: loss sum ' + N.heatHalf + ' kW, ratio ' + N.etaHalf + '.',
          'Rated current, unity: ratio ' + N.eta1 + '. Load loss is still the stated 10.5 kW.'
        ]
      }
    ],
    formulas: [
      'Lagging regulation ' + N.reg + ' percent. Leading regulation ' + N.regLead + ' percent.',
      'Unity regulation = %R = ' + N.pctR + ' percent in the approximate formula.',
      'η is output over output plus losses, at a stated current. The three course ratios are not guarantees.'
    ],
    summary: [
      'The sign of regulation is part of the result.',
      '0.8 power factor at rated current is not half current.',
      'Course percents are calculations from stated inputs, not tolerances.'
    ],
    quiz: [
      { q: 'A sheet lists leading regulation as a positive percent. What should you suspect?', a: 'The lagging formula was used. At 0.8 lead the reactance term subtracts, and the course result ' + N.regLead + ' percent is negative for these inputs.' },
      { q: 'Which ratio is half current at unity power factor?', a: N.etaHalf + ', with loss sum ' + N.heatHalf + ' kW. ' + N.eta08 + ' is rated current at the stated 0.8 power factor.' },
      { q: 'Where does ' + N.pctR + ' percent come from?', a: 'The stated load loss of 10.5 kW divided by the stated 1000 kVA, times 100. It is not a tolerance and not a no-load loss.' },
      { q: 'What does the force ratio still need before it is a winding stress?', a: 'The factors in the edition of IEC 60076-5, and the winding construction. ' + N.force + ' is only the square of the current ratio from this rounded impedance.' }
    ]
  },
  {
    n: 11, slug: 'decisions', short: 'Test categories',
    description: 'Sorting routine, type and special into categories whose real membership is the named edition, and saying which ratio a line-terminal test uses.',
    learn: [
      'Treat routine, type and special as categories, and take the actual list from the named edition.',
      'Compare a line-terminal ratio with the nameplate line ratio, not with the raw turns.',
      'Refuse to invent a tolerance, a dielectric voltage or an insulation-resistance minimum.'
    ],
    derivation: [
      'A factory test is a measurement with a procedure and, where resistance matters, a reference temperature. IEC 60076-1 sorts tests into routine tests, done on every unit, type tests, done on a unit of the type, and special tests, done when the contract asks. Which measurement sits in which category can move when the edition moves. IEEE practice pairs a general requirement with a test code in the C57 family, and that pairing is also an edition. A teaching list can name the subjects a designer expects to meet in some category: ratio and vector group, winding resistance, no-load loss and current, load loss and short-circuit impedance, dielectric tests, and a temperature-rise test when it is required. The list is not a claim that every subject is routine in every edition, and it is not a column of pass numbers. This page prints no percent tolerance, no insulation-resistance minimum and no test voltage.',
      'The ratio check is the measurement that is easy to aim at the wrong figure. On the teaching unit the line-voltage ratio of 11 kV to 0.4 kV is ' + N.lineName + '. The turns are the stated 1000 on the delta and 21 on the star. The turns check the course prints is ' + N.lineFromTurns + '. On a delta-star unit the turns ratio is not the line-voltage ratio: the high-voltage line voltage is the winding voltage, and the low-voltage line voltage is root three times the phase voltage. The figures also differ because the induced phase voltage was chosen as 231 V, against 400 divided by root three, which the course prints as ' + N.vlv + ' V. A meter on the line terminals is compared with ' + N.lineName + '. It is not compared with 1000 over 21, and it is not repaired by swapping line and phase after the reading.'
    ],
    svg: {
      label: 'Line ratio and turns check are different readings',
      lines: [L('Line ratio ' + N.lineName), L('Turns check ' + N.lineFromTurns, '#f5a623'), L('Edition owns the pass band', '#9fb0c4')],
      caption: 'The two course figures differ because of the delta-star connection and the 231 V turn choice.'
    },
    tradeoff: [
      'Writing the measured ratio, and showing it beside both course figures, is more awkward than a tick that says the ratio was acceptable. The awkward line is the one a later reader can tie to Dyn11 and to the integer turns. Inventing a percent band so the gap looks closed teaches a tolerance the edition, or a tighter sentence in the contract, was supposed to supply. The trade-off is a short tick against a report that still names the edition. This course keeps the report and leaves the band unprinted.'
    ],
    decision: [
      'Decide the categories first, then open the named edition of IEC 60076 or the IEEE C57 test document and use its list. On this teaching unit, judge a line-to-line ratio against ' + N.lineName + ' and keep ' + N.lineFromTurns + ' on the sheet as the turns check, with the connection and the 231 V choice written as the reason they differ. Keep the open-circuit loss measurement and the short-circuit loss measurement as separate tests. The stated 1.4 kW and 10.5 kW are lesson inputs, not pass limits created here. Do not add a dielectric voltage. Um and the edition own that number.'
    ],
    mistakes: [
      'Calling every test on a remembered list a routine test, in every edition.',
      'Comparing a line-terminal reading with 1000 over 21.',
      'Printing a percent tolerance, or an insulation-resistance minimum, so the box is not empty.'
    ],
    checks: [
      'The edition is named before any result is called a pass.',
      'Routine, type and special are described as categories.',
      'Line ratio ' + N.lineName + ' and turns check ' + N.lineFromTurns + ' are both labelled.',
      'No-load loss and load loss are separate measurements.'
    ],
    examples: [
      {
        title: 'where a line-terminal meter is aimed',
        paras: ['The teaching nameplate is 11 kV to 0.4 kV, Dyn11. The meter reads line to line. The turns are a winding fact. The connection puts a root-three between those turns and the line terminals, and the 231 V choice moves the result off the exact nameplate ratio.'],
        lines: [
          'Nameplate line ratio: ' + N.lineName + '.',
          'Turns check: ' + N.lineFromTurns + '.',
          'Nominal phase voltage ' + N.vlv + ' V. Induced voltage 231 V. Gap ' + N.lvDelta + ' V.'
        ]
      },
      {
        title: 'two loss tests that are not one row',
        paras: ['No-load loss is an open-circuit measurement at rated voltage and frequency. Load loss is a short-circuit measurement at rated current, corrected to the reference temperature the edition names. The lesson inputs are 1.4 kW and 10.5 kW. They stay separate. Neither is a band this page invented.'],
        lines: [
          'Open-circuit subject: the stated no-load loss, 1.4 kW.',
          'Short-circuit subject: the stated load loss, 10.5 kW.',
          'Impedance is a third result. The teaching estimate is ' + N.pctX + ' percent, not a tolerance.'
        ]
      }
    ],
    formulas: [
      'Line-voltage ratio of 11 kV to 0.4 kV = ' + N.lineName + '.',
      'Turns check on this Dyn11 unit = ' + N.lineFromTurns + '. It is not the line ratio.',
      'Categories are routine, type and special. Membership is the named edition, not a private pass list.'
    ],
    summary: [
      'The edition decides which test is routine, type or special.',
      'A line-terminal ratio is judged against ' + N.lineName + '.',
      'This page invents no tolerance and no insulation-resistance minimum.'
    ],
    quiz: [
      { q: 'Which ratio should a line-to-line measurement use?', a: N.lineName + ', the nameplate line ratio of 11 kV to 0.4 kV. The turns check is ' + N.lineFromTurns + '. They differ because the unit is delta-star and because 231 V was chosen against ' + N.vlv + ' V.' },
      { q: 'Are routine, type and special a fixed list of pass limits?', a: 'No. They are categories. Which measurement sits in which category is a property of the named edition. This lesson prints no pass limit.' },
      { q: 'No-load loss and load loss are one test. True or false?', a: 'False. Open-circuit at rated voltage, and short-circuit at rated current, are different measurements. The stated inputs 1.4 kW and 10.5 kW stay on separate lines.' },
      { q: 'Where is the pass band on impedance?', a: 'In the edition named in the contract, or in a tighter band the contract wrote. ' + N.pctX + ' percent is the teaching estimate from stated geometry. It is not that band.' }
    ]
  },
  {
    n: 11, slug: 'practice', short: 'Line and turns ratios',
    description: 'Setting the nameplate line ratio beside the turns check on the Dyn11 teaching unit, and stating why those two course figures are not the same number.',
    learn: [
      'Compute the nameplate line ratio and the turns check from the course strings.',
      'Explain the gap with the connection and with 231 V against the nominal phase voltage.',
      'Keep winding resistance, no-load loss and load loss as different procedures.'
    ],
    derivation: [
      'Start from the terminals a ratio meter can touch. High-voltage line voltage in the teaching example is 11 000 V. Low-voltage line voltage is 400 V. Their quotient is the nameplate line ratio, and the course prints it as ' + N.lineName + '. The windings are not in that quotient yet. The high-voltage winding has the stated 1000 turns and sees the line voltage because it is delta. The low-voltage winding has the stated 21 turns and sees a phase voltage because it is star. Dividing the turn count by root three produces the turns check the course prints, ' + N.lineFromTurns + '. If the induced phase voltage were exactly 400 divided by root three, that check would land on the nameplate ratio. It does not, because 21 turns at 11 V per turn induce 231 V, and 231 divided by 21 is ' + N.vpt + ' V per turn. The nominal phase voltage is ' + N.vlv + ' V. The course difference is ' + N.lvDelta + ' V.',
      'The same sheet has three other procedures that must not be averaged into the ratio. Winding resistance is temperature-sensitive and is corrected to the reference temperature the named edition states. This practice does not invent that temperature or a correction result. No-load loss is measured with the secondary open, at rated voltage and frequency. The lesson input for that line is the stated 1.4 kW, which is not a steel-curve output. Load loss and short-circuit impedance are measured at rated current. The lesson load loss is the stated 10.5 kW, which is where percent resistance ' + N.pctR + ' came from, and the teaching reactance is ' + N.pctX + ' percent from the stated geometry. A tolerance around either figure is still the edition. Dielectric voltages are still Um and the edition. They are not computed from ' + N.lineName + '.'
    ],
    svg: {
      label: 'Two ratios for one Dyn11 teaching unit',
      lines: [L('11 kV / 0.4 kV = ' + N.lineName), L('Turns check ' + N.lineFromTurns, '#f5a623'), L('231 V versus ' + N.vlv + ' V', '#9fb0c4')],
      caption: 'Say the connection and the turn choice. Do not force the two ratios to one number.'
    },
    tradeoff: [
      'Integer turns made the volts per turn exact and left a small gap between the turns check and the nameplate line ratio. Changing to a non-integer turn count could close the gap and would be a different winding. Leaving the gap, and writing both course figures, keeps the sheet honest. Forcing the measured ratio onto ' + N.lineFromTurns + ' because it is "more precise" aims the test at the winding instead of the terminals. The trade-off is a tidy single number against a report that matches how the meter was connected.'
    ],
    decision: [
      'Publish ' + N.lineName + ' as the line-terminal reference and ' + N.lineFromTurns + ' as the turns check. Under them, write that they differ because the connection is delta-star and because 231 V was chosen against ' + N.vlv + ' V. Publish 231 divided by 21 as ' + N.vpt + ' V per turn so the high-voltage 11 V per turn is visibly the same choice. Do not publish a pass percent. Do not publish an insulation-resistance minimum. If the contract has a tighter band than the edition, quote the contract. Do not recall one.'
    ],
    mistakes: [
      'Dividing 11 000 by 400 and then "adjusting" the answer to 1000 over 21.',
      'Treating ' + N.lvDelta + ' V as a test tolerance instead of the integer-turn gap.',
      'Adding the stated 1.4 kW and 10.5 kW into one loss because the report had one spare row.'
    ],
    checks: [
      'Both course ratios are printed, with names.',
      'The 231 V choice and ' + N.vlv + ' V are both visible.',
      'Resistance correction is left to the reference temperature in the edition.',
      'No dielectric voltage has been calculated from the ratio.'
    ],
    examples: [
      {
        title: 'the two quotients, written once',
        paras: ['Stated inputs: 11 000 V, 400 V, 1000 turns, 21 turns, Dyn11, 11 V per turn. The line quotient does not use the turns. The turns check does not ignore root three. The phase-voltage gap is the same turn choice seen in volts.'],
        lines: [
          'Line ratio ' + N.lineName + '.',
          'Turns check ' + N.lineFromTurns + '.',
          '231 / 21 = ' + N.vpt + ' V per turn. Nominal phase ' + N.vlv + ' V. Difference ' + N.lvDelta + ' V.'
        ]
      },
      {
        title: 'what the loss rows are allowed to say',
        paras: ['Each row names the procedure and the lesson input. None of the rows is a tolerance. Percent resistance is the stated load loss on the 1000 kVA base. Percent reactance is the geometry result. They are not pass bands.'],
        lines: [
          'No-load row: stated 1.4 kW, open-circuit, rated voltage and frequency.',
          'Load row: stated 10.5 kW, which is percent resistance ' + N.pctR + '.',
          'Reactance row: ' + N.pctX + ' percent from the stated geometry, not from a standard limit.'
        ]
      }
    ],
    formulas: [
      'Nameplate line ratio = 11 000 / 400 = ' + N.lineName + '.',
      'Turns check = ' + N.lineFromTurns + ', because the line ratio is not the turns ratio on Dyn11.',
      '231 V against ' + N.vlv + ' V is why the turns check is not exactly the nameplate ratio.'
    ],
    summary: [
      'Write both ratios every time the meter is line to line.',
      'The gap is the connection plus the 231 V choice.',
      'Loss rows stay separate, and no pass percent is added.'
    ],
    quiz: [
      { q: 'What does 11 000 divided by 400 equal in this course?', a: N.lineName + '. That is the line-voltage ratio. It is the reference for a line-terminal measurement.' },
      { q: 'What is the turns check, and why is it not the same?', a: N.lineFromTurns + '. The unit is delta-star, so the turns ratio is not the line ratio, and 231 V was chosen against ' + N.vlv + ' V.' },
      { q: 'What is 231 divided by 21?', a: N.vpt + ' V per turn, the same 11 V per turn as the high-voltage winding.' },
      { q: 'Why is no insulation-resistance minimum on this sheet?', a: 'The course does not invent one. If a minimum is used, it comes from the named edition or the contract, not from memory.' }
    ]
  },
  {
    n: 11, slug: 'review', short: 'Test sheet review',
    description: 'Reading a factory-test sheet for invented pass bands, and keeping no-load loss, load loss and the line ratio as three separate results. Name the edition.',
    learn: [
      'Send back a tolerance, a test voltage or an insulation-resistance minimum that was recalled.',
      'Confirm the line ratio and the turns check have not been collapsed.',
      'Confirm the two loss tests were not merged to match a single efficiency ratio.'
    ],
    derivation: [
      'A test review asks three questions before it looks at a decimal. Which edition is named? Which category does that edition give this measurement? Which terminals were connected? If the edition is missing, a pass mark has nowhere to live, and the review stops. If the category was copied from a previous job, the review asks for the edition again, because routine, type and special move. If the ratio was taken line to line and then compared with the raw turns, the connection was ignored. On this unit that mistake replaces ' + N.lineName + ' with a turns figure the meter did not read. The turns check ' + N.lineFromTurns + ' belongs on the sheet as a check, labelled as a check.',
      'The loss lines fail in a different way. Someone adds the stated 1.4 kW to the stated 10.5 kW, divides, and writes one of the teaching efficiencies, ' + N.eta1 + ', ' + N.eta08 + ' or ' + N.etaHalf + ', as if the factory had proved a single number. Those ratios are arithmetic on stated inputs. They are not test passes, and they are not guarantees. The factory measures no-load loss and load loss separately. Impedance is a third result. The teaching percent reactance ' + N.pctX + ' and percent resistance ' + N.pctR + ' explain the lesson. They do not replace the measured values, and they do not contain the tolerance. A reviewer who writes "within the usual percent" has invented the band this course refuses to print.'
    ],
    svg: {
      label: 'Three results a test review refuses to merge',
      lines: [L('Ratio versus ' + N.lineName), L('No-load and load loss, apart', '#f5a623'), L('No invented percent band', '#9fb0c4')],
      caption: 'A missing edition is an open line. It is not filled with a remembered tolerance.'
    },
    tradeoff: [
      'A completed test sheet with a pass on every row is what a programme wants to file. Leaving the band blank until the edition is opened looks unfinished. Filling it from the last unit teaches the wrong limit if the edition or Um changed. The trade-off is filing speed against a review that can be repeated on the next unit. This course files the categories, the two ratios and the separate loss lines, and it leaves the numerical band to the named edition.'
    ],
    decision: [
      'Accept the test sheet for this teaching example only when the edition is named, the line-terminal comparison uses ' + N.lineName + ', the turns check ' + N.lineFromTurns + ' is explained by the delta-star connection and by 231 V against ' + N.vlv + ' V, and the stated losses remain two inputs. Reject an insulation-resistance minimum, a dielectric voltage, or a percent tolerance that is not quoted from that edition or from the contract. Reject a single efficiency written as the test result. The ratios ' + N.eta1 + ', ' + N.eta08 + ' and ' + N.etaHalf + ' stay in the loss chapter as teaching arithmetic.'
    ],
    mistakes: [
      'Marking the ratio against the turns check and calling the nameplate ratio a rounding error.',
      'Using ' + N.reg + ' percent, which is a regulation estimate, as an impedance tolerance.',
      'Treating a temperature-rise test voltage, or any insulation level, as something the ratio formula can produce.'
    ],
    checks: [
      'Edition named. Categories not frozen from memory.',
      'Line ratio and turns check both present, with the reason they differ.',
      'No-load loss, load loss and impedance are three rows.',
      'No recalled minimum and no recalled percent band.'
    ],
    examples: [
      {
        title: 'a ratio row the reviewer rewrites',
        paras: ['The draft says the ratio reference is 1000 over 21. The meter was connected line to line on the Dyn11 teaching unit. The reference is the nameplate line ratio. The turns check stays, with its reason.'],
        lines: [
          'Replace the reference with ' + N.lineName + '.',
          'Keep the turns check ' + N.lineFromTurns + ' and label it as a check.',
          'Reason: delta-star connection, and 231 V against ' + N.vlv + ' V.'
        ]
      },
      {
        title: 'numbers that are not test limits',
        paras: ['The loss chapter printed regulation, efficiency and a force ratio for the teaching geometry. None of those strings is a factory pass value. A review that copies them into the pass column has changed their meaning.'],
        lines: [
          'Regulation ' + N.reg + ' percent is an approximation at 0.8 lag, not a tolerance.',
          'Efficiencies ' + N.eta1 + ', ' + N.eta08 + ' and ' + N.etaHalf + ' are not guarantees.',
          'Force ratio ' + N.force + ' is not a stress and not a test limit.'
        ]
      }
    ],
    formulas: [
      'Line-terminal reference = ' + N.lineName + '. Turns check = ' + N.lineFromTurns + '.',
      'Open-circuit loss and short-circuit loss are different measurements.',
      'A tolerance is read from the named edition or the contract. It is not derived from ' + N.pctX + '.'
    ],
    summary: [
      'No edition, no pass mark.',
      'The meter and the turns check are not interchangeable on Dyn11.',
      'Teaching ratios from the loss chapter are not test limits.'
    ],
    quiz: [
      { q: 'The draft compares the line reading with the turns check only. What is missing?', a: 'The nameplate line ratio ' + N.lineName + '. The turns check ' + N.lineFromTurns + ' is a different figure because of the connection and the 231 V choice versus ' + N.vlv + ' V.' },
      { q: 'May ' + N.eta1 + ' be written as the efficiency test result?', a: 'No. It is a teaching ratio from the stated losses. The tests measure no-load loss and load loss separately. Those ratios are not guarantees.' },
      { q: 'A sheet says the impedance is acceptable because it is near ' + N.pctX + ' percent. What is missing?', a: 'The band from the named edition or the contract. ' + N.pctX + ' percent is the estimate from the stated geometry. It is not a tolerance.' },
      { q: 'Who decides whether the temperature-rise test is routine?', a: 'The named edition. Routine, type and special are categories. Their membership is not a private list, and this page does not print a rise limit.' }
    ]
  },
  {
    n: 12, slug: 'decisions', short: 'Which document governs',
    description: 'Pointing each design question at an IEC 60076 or IEEE C57 subject, and recording why the contract must still name the edition before a limit is used.',
    learn: [
      'Point a design question at the IEC 60076 or IEEE C57 subject that actually contains it.',
      'Keep the oil temperature-rise part distinct from the dry-type part.',
      'Treat a family name without an edition as an open line.'
    ],
    derivation: [
      'IEC 60076 and IEEE C57 are families. A part number is safe to teach where the subject of that part has been stable, and the edition in the contract is the text. If a part has been revised or withdrawn, the contract has to name what replaced it. This lesson does not guess a replacement, and it does not invent a clause number inside a part. In IEC practice the subjects used in this course are: IEC 60076-1 for general requirements, IEC 60076-2 for temperature rise of liquid-immersed transformers, IEC 60076-3 for insulation levels and dielectric tests, IEC 60076-5 for the ability to withstand short circuit, IEC 60076-7 for the mineral-oil loading guide, IEC 60076-10 for the determination of sound levels, and IEC 60076-11 for dry-type transformers. IEC 60085 designates thermal class. It does not set the dry-type rise.',
      'In IEEE practice the general requirement used for many liquid-immersed units is IEEE C57.12.00, and the test code that pairs with it is IEEE C57.12.90. The loading guide used in that practice is IEEE C57.91. Dissolved-gas guidance for mineral oil is published in that family as IEEE C57.104. It is a guide. The interpretation numbers change with the edition, and they are not copied here. A number taken from the wrong edition is worse than no number. Insulation levels need an Um and the edition of the insulation document. Temperature-rise limits need the cooling document that matches the construction: the liquid-immersed part for an oil unit, the dry-type part for a cast-resin or varnished unit. Sound levels, bushing rules, tap-changer rules and oil specifications are further subjects. Each one is an edition, not a figure this page can mint.'
    ],
    svg: {
      label: 'Each question points at a subject, then an edition',
      lines: [L('Oil rise: IEC 60076-2'), L('Dry type: IEC 60076-11', '#f5a623'), L('Edition is still the contract', '#9fb0c4')],
      caption: 'The titles are the subjects. The edition supplies the numbers. This page does not.'
    },
    tradeoff: [
      'Citing both families in one sentence looks thorough and decides nothing when the families differ. A shorter citation that names one edition, one Um and one sentence about conflicts is easier to test against. The trade-off is a broad sentence that cannot lose an argument, against a list a factory can build and a test sheet can use. This course prefers the list. It also prefers an empty insulation level to a level copied from a table whose edition was not the one in the contract.'
    ],
    decision: [
      'For each open question, name the family, the subject and the edition. Use IEC 60076-2 for an oil-immersed rise and IEC 60076-11 for a dry-type unit. Use IEC 60076-3 only after Um is known, and still do not copy a level into this lesson. Use IEC 60076-5 for short-circuit withstand, remembering that the teaching force ratio ' + N.force + ' is not a clause of that document and not a stress. If both IEC 60076 and IEEE C57 are cited, the contract says which governs when they differ. Do not let the teaching ratios ' + N.lineName + ' or ' + N.pctX + ' stand in for a rule the standard was supposed to supply.'
    ],
    mistakes: [
      'Swapping IEC 60076-2 and IEC 60076-11 because both mention temperature.',
      'Reading IEEE C57.104 as a routine pass-or-fail test and copying a number from memory.',
      'Writing "meet the standard" with no edition, then treating a later argument as a design change.'
    ],
    checks: [
      'The subject matches the question: oil rise, dry type, insulation, short circuit or loading.',
      'The edition is named, or the line is explicitly open.',
      'Um is present before anyone discusses an insulation level.',
      'A guide is not described as a pass limit.'
    ],
    examples: [
      {
        title: 'two rise questions, two parts',
        paras: ['An oil-immersed unit and the cast-resin teaching example can share 1000 kVA and the same voltages. They do not share a temperature-rise document. The currents are still ' + N.ihvLine + ' A and ' + N.ilvLine + ' A. The rise is not a current.'],
        lines: [
          'Oil-immersed rise: IEC 60076-2, edition named in the contract.',
          'Dry type: IEC 60076-11. Thermal class designation is IEC 60085.',
          'Neither part number is a kelvin value. This page prints none.'
        ]
      },
      {
        title: 'a teaching number that is not a standard limit',
        paras: ['The geometry chapter produced a percent reactance and a force ratio. Short-circuit withstand lives in IEC 60076-5, in the edition named for the job. The course figures explain the lesson. They are not the factors that edition adds.'],
        lines: [
          'Teaching reactance: ' + N.pctX + ' percent, from stated geometry.',
          'Teaching force ratio: ' + N.force + '. Not a hoop stress.',
          'The edition of IEC 60076-5 is still unopened on this page.'
        ]
      }
    ],
    formulas: [
      'No formula on this page produces an insulation level, a temperature rise or a sound level.',
      'Line ratio ' + N.lineName + ' comes from 11 kV and 0.4 kV, not from IEC 60076-3.',
      'If both families are cited, the contract states which document governs a conflict.'
    ],
    summary: [
      'Name the subject and the edition.',
      'Oil rise and dry type are different parts.',
      'Guides and teaching ratios are not pass limits copied into the lesson.'
    ],
    quiz: [
      { q: 'Which IEC part is the temperature-rise document for an oil-immersed unit?', a: 'IEC 60076-2, in the edition the contract names. IEC 60076-11 is the dry-type part. Do not swap them.' },
      { q: 'Why does this lesson not print insulation levels?', a: 'They are tabulated against Um in a numbered edition. A copied table without that edition is how a wrong test voltage gets into a design.' },
      { q: 'Is IEEE C57.104 a pass-or-fail test in this course?', a: 'No. It is a dissolved-gas guide. The numbers in it belong to the edition you open. This course does not reprint them.' },
      { q: 'Does ' + N.pctX + ' percent come from IEEE C57.12.00?', a: 'No. It comes from the stated leakage geometry and the stated losses of the teaching example. It is not a standard limit and not a tolerance.' }
    ]
  },
  {
    n: 12, slug: 'practice', short: 'Open specification lines',
    description: 'Listing what stays open when one sentence cites both standard families and never says which document governs if the two families conflict. Count the gaps.',
    learn: [
      'Count the gaps in a sentence that only names IEC 60076 and IEEE C57.',
      'Attach the teaching-unit questions to subjects without inventing the missing numbers.',
      'Separate a loading guide and a dissolved-gas guide from a routine test list.'
    ],
    derivation: [
      'An enquiry that says the transformer shall comply with IEC 60076 and IEEE C57 has named two families and chosen no rule. Count the gaps. There is no edition, so the temperature-rise table is not identified. There is no Um, so the insulation levels in the insulation document are not identified. There is no statement of which family wins if the two differ. There is no test list beyond the family name, so routine, type and special are not yet a list. Closing the gaps is a list of part editions, the Um, and one sentence about conflicts. It is not a search for a typical value. The teaching unit does not fill them either. Its line ratio ' + N.lineName + ' is 11 kV divided by 0.4 kV. Its percent reactance ' + N.pctX + ' is the stated geometry. Neither number is an insulation level or a tolerance the family name implied.',
      'Practice continues by pointing each remaining question at a subject and stopping. Oil temperature rise points at IEC 60076-2. Dry type points at IEC 60076-11, with IEC 60085 only as the class designation. Short-circuit withstand points at IEC 60076-5, and the teaching current ' + N.isc + ' A and force ratio ' + N.force + ' stay labelled as the infinite-bus arithmetic, not as that document. Loading points at IEC 60076-7 or IEEE C57.91. The ageing expression is in the edition. This page does not copy an exponent. Dissolved gas points at the guide IEEE C57.104, which is not a routine test limit. Bushings, tap-changers and mineral oil point at their own component documents. The edition in the order is the text. A part title is not a permission to invent the table inside it.'
    ],
    svg: {
      label: 'A family name still leaves four gaps',
      lines: [L('No edition, no Um'), L('No conflict rule', '#f5a623'), L('No test list beyond the name', '#9fb0c4')],
      caption: 'Naming IEC 60076 and IEEE C57 together does not choose a rule.'
    },
    tradeoff: [
      'Leaving four gaps on the enquiry is uncomfortable, and it is shorter than a wrong table. Filling Um, a rise and a tolerance from the last contract makes this unit look specified and ties it to another job\'s edition. The trade-off is a complete-looking sheet against a list the test engineer can open. This practice counts the gaps and stops. The teaching arithmetic stays available so nobody needs to borrow a limit to have a number on the page.'
    ],
    decision: [
      'Write the gaps down before any design number is reviewed: edition, Um, conflict rule, test list. Then attach each teaching question to a subject and leave the subject\'s table uncopied. Keep ' + N.lineName + ', ' + N.lineFromTurns + ', ' + N.pctR + ', ' + N.pctX + ', ' + N.reg + ' and ' + N.regLead + ' labelled as course results from stated inputs. Do not promote them into IEC 60076 or IEEE C57. Do not add a sound level, a rise in kelvin, or a dissolved-gas number. The 1000 kVA unit remains a teaching example, not a rating those families produced.'
    ],
    mistakes: [
      'Treating "comply with both families" as a completed specification.',
      'Using the teaching regulation ' + N.reg + ' percent as if it were the tolerance in the general requirement.',
      'Copying a loading-guide exponent from memory because the part number was recognised.'
    ],
    checks: [
      'Edition, Um, conflict rule and test list are either present or marked open.',
      'Oil and dry-type questions point at different parts.',
      'Teaching percents are labelled as course results.',
      'No sound level and no dissolved-gas number has been added.'
    ],
    examples: [
      {
        title: 'four gaps in one sentence',
        paras: ['The sentence is: the transformer shall comply with IEC 60076 and IEEE C57. Nothing in that sentence identifies an edition, an Um, a winner in a conflict, or a test list. The repair is a list, not a guessed table.'],
        lines: [
          'Edition of the parts that apply: still open.',
          'Um: still open, so insulation levels are not identified.',
          'Which family governs a conflict: still open. Test list: still only a family name.'
        ]
      },
      {
        title: 'course results that must keep their labels',
        paras: ['These strings are already fixed by the teaching specification, the stated losses and the stated geometry. They can sit on the calculation sheet. They cannot sit in the standards column as limits.'],
        lines: [
          'Line ratio ' + N.lineName + '. Turns check ' + N.lineFromTurns + '.',
          'Percent resistance ' + N.pctR + '. Percent reactance ' + N.pctX + '.',
          'Regulation ' + N.reg + ' percent lag, ' + N.regLead + ' percent lead. Not tolerances.'
        ]
      }
    ],
    formulas: [
      'There is no formula here for an insulation level or a temperature-rise limit.',
      'A family name plus a missing edition is an open line, not a compliance claim.',
      'Course results such as ' + N.pctX + ' percent stay labelled as geometry, not as IEEE C57.12.00.'
    ],
    summary: [
      'Count edition, Um, conflict rule and test list before reviewing a number.',
      'Point each question at a subject, then stop.',
      'Teaching regulation and reactance are not the missing limits.'
    ],
    quiz: [
      { q: 'Name two things still open in "comply with IEC 60076 and IEEE C57".', a: 'The editions, and which family governs if they differ. Um is also open, so insulation levels are not identified. The test list is only the family name.' },
      { q: 'Where does a loading question go?', a: 'IEC 60076-7 or IEEE C57.91, in the edition the contract names. The ageing expression is in that edition. This page does not copy an exponent.' },
      { q: 'Why is ' + N.isc + ' A not the short-circuit rule?', a: 'It is the infinite-bus estimate from the rounded teaching reactance. IEC 60076-5 adds factors that belong to the edition. ' + N.force + ' is the force ratio, not a stress.' },
      { q: 'What is IEEE C57.12.90 for, next to IEEE C57.12.00?', a: 'IEEE C57.12.00 is the general requirement used for many liquid-immersed units. IEEE C57.12.90 is the test code that pairs with it. Name the editions.' }
    ]
  },
  {
    n: 12, slug: 'review', short: 'Standards sheet review',
    description: 'Returning a standards sheet that swaps the dry-type part with the oil rise part, or that uses a dissolved-gas guide as a pass-or-fail limit.',
    learn: [
      'Reject a swapped oil and dry-type citation.',
      'Reject a guide that has been turned into a pass limit.',
      'Reject a teaching percent that has been relabelled as a standard limit.'
    ],
    derivation: [
      'The review is a matching exercise. The question on the sheet has a subject. The citation has to be that subject, and it has to carry an edition. An oil temperature rise cited to the dry-type part, or a cast-resin unit cited to the liquid-immersed rise part, fails the match even if both numbers are inside IEC 60076. An insulation level with no Um fails even if IEC 60076-3 is the right subject, because the table is entered with Um and the edition. A short-circuit paragraph that offers ' + N.force + ' as the withstand criterion has confused the teaching square of current with the document that adds the factors. A dissolved-gas paragraph that offers a pass or fail has confused IEEE C57.104, a guide, with a routine test.',
      'The second pass looks for numbers that migrated from the teaching sheet into the standards column. ' + N.lineName + ' is the line ratio of 11 kV to 0.4 kV. ' + N.pctR + ' is the stated 10.5 kW on 1000 kVA. ' + N.pctX + ' is the stated geometry. ' + N.reg + ' and ' + N.regLead + ' are the approximate regulation at the stated 0.8 lag and 0.8 lead. ' + N.eta1 + ', ' + N.eta08 + ' and ' + N.etaHalf + ' are teaching efficiencies and are not guarantees. None of them becomes a limit because a family name was written above it. If both families are cited and the conflict sentence is missing, the review sends the sheet back before it argues about a decimal. The 1000 kVA unit is still a teaching example. A standard family did not rate it.'
    ],
    svg: {
      label: 'A citation has to match the subject',
      lines: [L('Subject, then edition'), L('Guides are not pass limits', '#f5a623'), L('Course percents stay course percents', '#9fb0c4')],
      caption: 'A wrong part is not repaired by a familiar number from the teaching sheet.'
    },
    tradeoff: [
      'Correcting a citation is slower than accepting a familiar part number. Accepting it lets an oil rise rule govern a dry-type offer, or lets a guide govern a routine test. The trade-off is a smooth review against a sheet whose parts still match the questions. This review takes the slower pass. It also refuses to "help" a missing limit by inserting ' + N.pctX + ' or a remembered insulation level. An empty cell is the honest result.'
    ],
    decision: [
      'Return the sheet when the part does not match the construction, when the edition or Um is missing, when a guide is used as a pass limit, or when a course result has been relabelled as a requirement of IEC 60076 or IEEE C57. Accept it when each question names a subject and an edition, the conflict rule is one sentence if both families appear, and the teaching numbers keep their labels. Do not invent clause numbers to make the citation look precise. A part and an edition are the precision this course allows.'
    ],
    mistakes: [
      'Letting IEC 60076-11 stand as the rise rule for an oil-immersed unit.',
      'Quoting a dissolved-gas limit from memory under IEEE C57.104.',
      'Calling ' + N.regLead + ' percent a standard regulation limit. It is the leading teaching result, and it is negative for these inputs.'
    ],
    checks: [
      'Oil and dry-type citations match the construction.',
      'Um and edition are present before an insulation level is discussed.',
      'IEEE C57.104 is described as a guide.',
      'Course strings are not in the limit column.'
    ],
    examples: [
      {
        title: 'a dry-type offer with an oil citation',
        paras: ['The offer is the cast-resin reading of the teaching unit. The rise line cites the liquid-immersed part. The currents can stay. The citation cannot. Dry-type cooling letters are also a different code from ONAN, which is a separate review from Chapter 8.'],
        lines: [
          'Construction: cast resin or varnish. Part to open: IEC 60076-11.',
          'Do not open IEC 60076-2 for that rise.',
          'Currents remain ' + N.ihvLine + ' A and ' + N.ilvLine + ' A. They do not choose the part.'
        ]
      },
      {
        title: 'labels a reviewer writes back onto the numbers',
        paras: ['Each course string gets its origin in one line. The origin is the defence against relabelling. A standard limit would name an edition and a table. These do not.'],
        lines: [
          N.pctR + ' percent: stated 10.5 kW on 1000 kVA. Not a tolerance.',
          N.pctX + ' percent: stated geometry. Not a standard limit.',
          N.etaHalf + ': half-current teaching ratio. Not a guarantee.'
        ]
      }
    ],
    formulas: [
      'Match the part to the subject, then name the edition.',
      'No formula in the family name produces ' + N.lineName + ' or ' + N.pctX + '.',
      'A guide is not turned into a pass limit by being filed with the test list.'
    ],
    summary: [
      'Wrong part, missing edition, or a guide used as a limit: the sheet goes back.',
      'Teaching percents keep their origins.',
      'Clause numbers are not invented to decorate a citation.'
    ],
    quiz: [
      { q: 'A cast-resin offer cites IEC 60076-2 for the rise. What do you do?', a: 'Send it back. IEC 60076-2 is the liquid-immersed temperature-rise part. The dry-type part is IEC 60076-11. The contract names the edition and the insulation system.' },
      { q: 'Someone files IEEE C57.104 under routine tests with a numerical limit. What is wrong?', a: 'It is a dissolved-gas guide. The numbers belong to the edition. This course does not treat it as a pass-or-fail test and does not reprint the numbers.' },
      { q: 'Can ' + N.reg + ' percent fill a missing impedance tolerance?', a: 'No. It is the approximate regulation at 0.8 lag for these inputs. A tolerance is in the named edition or the contract. ' + N.pctX + ' percent is the geometry result, also not a tolerance.' },
      { q: 'Both families are named and they differ. What sentence is missing?', a: 'Which document governs. Until that sentence exists, the enquiry has not chosen a rule. The teaching example does not choose it either.' }
    ]
  },
  {
    n: 13, slug: 'decisions', short: 'Clock position',
    description: 'Placing the low-voltage vector on the clock, and why Dyn11 is the 11 o\'clock position, 30 degrees from 12, rather than the 1 o\'clock lag of clock 1.',
    learn: [
      'Read the clock digit as a position measured from 12 in steps of 30 degrees.',
      'Place Dyn11 at 11, 30 degrees from 12, and keep that mark off Dyn1.',
      'Treat a shared clock as necessary for a shared bus, and not sufficient.'
    ],
    derivation: [
      'The letters name the connections. D is delta, y is star, n means the neutral is brought out, and z is zigzag. The digit is the clock. Twelve is the reference mark. Each hour is 30 degrees. In the convention used with IEC 60076-1, the clock number times 30 degrees is the displacement from 12, taken as the lag of the low-voltage line-to-neutral vector behind the high-voltage vector. Dyn11 puts that low-voltage vector at the 11 o\'clock position. On the face, the 11 mark is 30 degrees from 12. The lag sentence of the convention walks eleven steps and ends on that same mark. Eleven steps are not a different group from the 11 o\'clock position. They are the long way of naming it. Say which sentence you are using, and do not shorten eleven steps into one step.',
      'One step of lag is 30 degrees at the 1 o\'clock position. That is clock 1, Dyn1, on the other side of 12 from Dyn11. The vectors do not coincide. Tie those terminals together and the voltage difference drives a circulating current through the small impedance between the units. Same letters with a different digit are a different unit. The delta on a distribution Dyn11 is a path for third-harmonic magnetising current, and the star brings a neutral out for a four-wire load. Those are reasons the group is common. They are not a rule that every unit is Dyn11. Clock 0 sits on the reference and is in phase with it. A shared digit is necessary before two units operate in parallel. It does not settle ratio, taps, percent impedance or phase sequence.'
    ],
    svg: {
      label: 'Dyn11 and Dyn1 sit on opposite sides of 12',
      lines: [L('Dyn11: 11 mark, 30 degrees'), L('Dyn1: 1 mark, one lag step', '#f5a623'), L('The marks do not coincide', '#9fb0c4')],
      caption: 'Thirty degrees from 12 at 11 o\'clock is not the 30 degree lag of clock 1.'
    },
    tradeoff: [
      'A single group such as Dyn11 simplifies spares and a four-wire low-voltage board. Forcing that group onto a unit whose system needs a different displacement creates a bus that cannot be tied. Keeping the specified digit, even when it is less common, keeps the vectors on the marks the system asked for. The trade-off is convenience of one catalogue group against the displacement the two voltage vectors actually have. The letters and the digit are both part of the choice. Copying Dyn11 because the voltages matched is how Dyn1 and Dyn11 end up on one drawing.'
    ],
    decision: [
      'Draw the high-voltage vector at 12 and the low-voltage vector at the clock digit. For Dyn11, that is the 11 o\'clock position, 30 degrees from 12. Do not describe it as the one-step lag, which is Dyn1. Record the lag convention as the clock number times 30 degrees from 12, so the eleven-step sentence and the 11 o\'clock mark are one connection. Refuse a parallel connection between those two digits. Then list the checks the digit does not settle: line-voltage ratio, tap position, percent impedance for sharing, and phase sequence. On the teaching unit the line ratio to discuss is ' + N.lineName + ', not the turns check ' + N.lineFromTurns + '.'
    ],
    mistakes: [
      'Calling Dyn11 a 30 degree lag. That lag is clock 1, at 1 o\'clock.',
      'Treating the eleven-step lag and the 11 o\'clock mark as two different groups.',
      'Closing a second breaker because both nameplates say Dyn, and ignoring the digit.'
    ],
    checks: [
      'The reference mark is 12, and the step is 30 degrees.',
      'Dyn11 is at 11, 30 degrees from 12. Dyn1 is at 1.',
      'A shared digit is not the whole parallel check.',
      'The teaching line ratio ' + N.lineName + ' is not replaced by the turns.'
    ],
    examples: [
      {
        title: 'two clocks that must not share a bus',
        paras: ['Both units are delta high voltage, star low voltage, neutral out. Only the digit differs. The positions are opposite sides of 12. The voltage vectors do not coincide, so the units must not operate in parallel.'],
        lines: [
          'Dyn11: 11 o\'clock, 30 degrees from 12.',
          'Dyn1: 1 o\'clock, one step of lag, also 30 degrees, on the other side.',
          'Displacement from 12 is the clock number times 30 degrees. Do not shorten clock 11 to one step.'
        ]
      },
      {
        title: 'what a matching digit still leaves open',
        paras: ['Two Dyn11 units can be discussed for a shared bus. The digit match is the displacement check only. The teaching unit still has a line ratio, a turns check and a teaching reactance that are not decided by the clock.'],
        lines: [
          'Line ratio to match at the taps in use: ' + N.lineName + ' on this nameplate.',
          'Turns check ' + N.lineFromTurns + ' is not that line ratio.',
          'Teaching reactance ' + N.pctX + ' percent is not a sharing rule from the clock.'
        ]
      }
    ],
    formulas: [
      'Displacement from 12 = clock number × 30 degrees, in the lag convention.',
      'Dyn11 is the 11 o\'clock position, 30 degrees from 12. Dyn1 is the one-step lag.',
      'A shared clock does not set the line ratio ' + N.lineName + ' or the reactance ' + N.pctX + ' percent.'
    ],
    summary: [
      'Dyn11 sits at 11, 30 degrees from 12. Dyn1 sits at 1.',
      'The eleven-step lag ends on that same 11 o\'clock mark.',
      'The digit is necessary for a shared bus and it is not sufficient.'
    ],
    quiz: [
      { q: 'Where does Dyn11 sit, and how far is that mark from 12?', a: 'At the 11 o\'clock position, 30 degrees from 12. The clock number times 30 degrees is the displacement from 12 in the lag convention, and that long walk ends on the same mark.' },
      { q: 'What is clock 1?', a: 'The 1 o\'clock position, one step of lag, 30 degrees on the other side of 12. Dyn1 and Dyn11 do not coincide and must not operate in parallel.' },
      { q: 'Both units are Dyn11. What is still unchecked?', a: 'Line-voltage ratio, tap position, percent impedance for load sharing, and phase sequence. On the teaching unit the line ratio is ' + N.lineName + ', not the turns check ' + N.lineFromTurns + '.' },
      { q: 'Does the delta in Dyn11 mean every unit should be Dyn11?', a: 'No. The delta gives a path for third-harmonic magnetising current and the star gives a neutral. That is why the group is common. It is not a rule for every specification.' }
    ]
  },
  {
    n: 13, slug: 'practice', short: 'Clock step practice',
    description: 'Working the clock step so Dyn11 stays off the Dyn1 mark, then listing the ratio, tap and impedance checks that a shared clock still leaves open.',
    learn: [
      'Apply the 30 degree step without moving Dyn11 onto the clock 1 mark.',
      'Separate the terminal ratio from the turns check before talking about a shared bus.',
      'List the checks that remain after the digits match.'
    ],
    derivation: [
      'Practice starts on the face, not in a table of groups. Put the high-voltage vector at 12. Count hours. Each hour is 30 degrees. The clock number times that step is the displacement from 12 used as lag with IEC 60076-1. Clock 11 is the eleventh hour, which is the 11 o\'clock position, and that position is 30 degrees from 12 by the short side of the face. Clock 1 is the first hour, 30 degrees of lag, at 1 o\'clock. Writing "30 degrees" without saying which side of 12 is how Dyn11 gets drawn as Dyn1. Clock 0 is the reference itself, in phase: the clock numbers run 0 to 11, and a full count of hours returns to the reference mark — there is no clock 12. None of these positions is a tolerance. Two positions either coincide or they do not.',
      'After the positions are drawn, the terminal numbers of the teaching unit still have to be handled separately. The line-voltage ratio is ' + N.lineName + '. The turns check is ' + N.lineFromTurns + '. They differ because the connection is delta-star and because 231 V was chosen against ' + N.vlv + ' V. A shared bus cares about the line ratio at the taps in use, not about the raw turns. Percent impedance for load sharing is a further line. The teaching value ' + N.pctX + ' percent is the stated geometry, not a required match and not a standard limit. Phase sequence has to be the same. A Yd11 and a Dyn11 share the digit 11 and still need the voltages and the neutral checked, because the letters have put the star on opposite windings. The neutral the system needs may not be the neutral the second unit has.'
    ],
    svg: {
      label: 'Count hours from 12 before comparing nameplates',
      lines: [L('Step = 30 degrees'), L('11 is not 1', '#f5a623'), L('Digit match is not enough', '#9fb0c4')],
      caption: 'The 11 o\'clock mark is 30 degrees from 12. Clock 1 is the other 30 degrees.'
    },
    tradeoff: [
      'Checking only the digit is fast and it catches Dyn11 against Dyn1, which is the failure that circulates current as soon as the second breaker closes. Stopping there misses a ratio error or a reversed phase sequence, which also circulate current, or a reactance mismatch, which shares load badly without being a displacement error. The trade-off is a one-line nameplate check against the rest of the list. This practice does the digit first, because it is cheap and decisive, and then it refuses to treat the digit as the whole decision.'
    ],
    decision: [
      'For any pair, draw both digits from 12 in 30 degree steps and do not connect them in parallel unless the marks coincide. Dyn11 and Dyn1 do not. If the marks do coincide, compare line ratios at the taps that will be used, compare phase sequence, and only then discuss percent impedance as a sharing question. On the teaching unit, use ' + N.lineName + ' for the line terminals and keep ' + N.lineFromTurns + ' as the turns check with its reason. Do not use ' + N.pctX + ' percent as a maximum difference the standard requires. No such difference is stated in this course.'
    ],
    mistakes: [
      'Counting clock 11 as one hour because someone said "30 degrees" and stopped.',
      'Matching Yd11 to Dyn11 on the digit and ignoring which winding has the neutral.',
      'Using the turns check ' + N.lineFromTurns + ' as the ratio the two buses must share.'
    ],
    checks: [
      'Each digit is a side of 12, not only a phrase "30 degrees".',
      'Dyn11 and Dyn1 are recorded as different marks.',
      'Line ratio, taps, impedance and phase sequence are still open after a digit match.',
      'No numerical impedance-match band has been invented.'
    ],
    examples: [
      {
        title: 'clock 11, clock 1 and clock 0',
        paras: ['The step is 30 degrees. The direction of the lag convention is away from 12 by the clock number times that step. The face also lets you see that 11 is one hour from 12 on the short side. Both descriptions have to name the side.'],
        lines: [
          'Clock 11: 11 o\'clock, 30 degrees from 12. Not clock 1.',
          'Clock 1: 1 o\'clock, a single 30 degree lag.',
          'Clock 0: on the reference, in phase. The clock numbers run 0 to 11.'
        ]
      },
      {
        title: 'a Dyn11 pair that is only half checked',
        paras: ['Both nameplates say Dyn11, 11 kV to 0.4 kV. The digit match is done. The teaching line ratio is the nameplate quotient. The turns check is closer to it than the raw turns are, and it is still not a reason to skip taps and phase sequence. The teaching reactance is not a required match.'],
        lines: [
          'Displacement: both at 11. That check passes.',
          'Line ratio of this nameplate: ' + N.lineName + '. Turns check: ' + N.lineFromTurns + '.',
          'Still open: taps in use, phase sequence, and sharing. ' + N.pctX + ' percent is not a limit.'
        ]
      }
    ],
    formulas: [
      'One hour = 30 degrees. Displacement from 12 = clock number × 30 degrees.',
      'Dyn11 is 30 degrees from 12 at 11 o\'clock. Dyn1 is 30 degrees of lag at 1 o\'clock.',
      'Parallel operation still needs ratio, taps, impedance sharing and phase sequence.'
    ],
    summary: [
      'Say which side of 12 the 30 degrees is on.',
      'Clock 11 and clock 1 do not coincide.',
      'A shared digit leaves ratio, taps, impedance and phase sequence.'
    ],
    quiz: [
      { q: 'Why is "30 degrees" not enough to identify Dyn11?', a: 'The 11 o\'clock mark is 30 degrees from 12, and clock 1 is also 30 degrees from 12, on the other side. The side is the whole distinction.' },
      { q: 'What does the lag convention multiply?', a: 'The clock number times 30 degrees, as the displacement from 12. For clock 11 that is eleven steps, landing on the 11 o\'clock mark. It is not one step.' },
      { q: 'Yd11 and Dyn11 share a digit. What can still be wrong?', a: 'The star, and therefore the neutral, is on a different winding. Voltages and the neutral the system needs still have to be checked. The digit is only the displacement.' },
      { q: 'Which teaching ratio is the line-terminal comparison?', a: N.lineName + '. The turns check is ' + N.lineFromTurns + '. They differ because of the delta-star connection and the 231 V choice against ' + N.vlv + ' V.' }
    ]
  },
  {
    n: 13, slug: 'review', short: 'Shared bus checks',
    description: 'Judging a shared bus from displacement first, then from ratio, taps, impedance and phase sequence, and inventing no numerical tolerance at all.',
    learn: [
      'Reject a parallel connection whose clock marks do not coincide.',
      'Continue the review after a digit match, in a fixed order.',
      'Keep teaching percents out of the tolerance column.'
    ],
    derivation: [
      'A shared bus fails on displacement before it fails on a percent. If one low-voltage vector is at 11 and the other is at 1, the marks are 30 degrees from 12 on opposite sides, and the units must not operate in parallel. The review does not need a current calculation to refuse that connection. The clock number times 30 degrees has already placed them. After the marks coincide, the review does not stop. Ratio at the taps in use comes next, because a displacement match with a wrong ratio still drives a circulating current. Phase sequence comes with it. Percent impedance is the sharing question, and it is not a pass-fail band this course can print. The teaching reactance ' + N.pctX + ' percent and the teaching resistance ' + N.pctR + ' percent explain one unit. They do not say how close a second unit must be.',
      'The teaching unit adds one more trap. A reviewer who knows the turns may substitute ' + N.lineFromTurns + ' for the nameplate ratio ' + N.lineName + '. Those figures differ because the connection is delta-star and because the induced voltage is 231 V rather than ' + N.vlv + ' V. The bus sees line terminals, so the nameplate line ratio is the reference, and the turns check is the explanation of why a winding calculation is not exact. Regulation signs from the loss chapter do not belong in this review as limits. ' + N.reg + ' percent is 0.8 lag. ' + N.regLead + ' percent is 0.8 lead and is negative for these inputs. Neither is a clock, and neither is a tolerance on impedance. Efficiency ratios are not guarantees and they do not decide whether two breakers may close.'
    ],
    svg: {
      label: 'Order of a shared-bus review',
      lines: [L('1. Marks coincide, or stop'), L('2. Ratio, taps, sequence', '#f5a623'), L('3. Sharing, with no invented band', '#9fb0c4')],
      caption: 'Displacement is first because the vectors either coincide or they do not.'
    },
    tradeoff: [
      'Stopping at "both say Dyn11" is a fast review and an incomplete one. Walking ratio, taps, sequence and impedance takes longer and still cannot end in a percent this page is allowed to invent. The trade-off is a confident tick against a list whose last item is deliberately open. This review keeps the list open. A contract may set how close two impedances must be. The named edition may speak to ratio. Those texts are not replaced by ' + N.pctX + ' or by ' + N.lineFromTurns + '.'
    ],
    decision: [
      'Refuse Dyn11 with Dyn1, and refuse any pair whose marks do not coincide, before any percent is discussed. If the marks coincide, require the line ratios at the intended taps, the phase sequence, and a sharing discussion that does not invent a band. For the teaching unit, require ' + N.lineName + ' as the line reference and a written reason that ' + N.lineFromTurns + ' differs, namely the connection and the 231 V choice against ' + N.vlv + ' V. Do not close the review by quoting ' + N.reg + ' or ' + N.eta1 + '. Those belong to load behaviour of one unit. They are not a parallel-connection rule, and the efficiencies are not guarantees.'
    ],
    mistakes: [
      'Approving Dyn11 with Dyn1 because both digits "are about 30 degrees".',
      'Skipping phase sequence because the clock digit matched.',
      'Inventing a percent window around ' + N.pctX + ' so two units look acceptable to share load.'
    ],
    checks: [
      'Opposite sides of 12 are an immediate refusal.',
      'A digit match is followed by ratio, taps and phase sequence.',
      'No impedance-match percent has been created.',
      'Line ratio and turns check have not been swapped.'
    ],
    examples: [
      {
        title: 'an immediate refusal',
        paras: ['One nameplate is Dyn11 and the other is Dyn1. Both are 11 kV to 0.4 kV. The voltages matching does not move the clock. The low-voltage marks are on opposite sides of 12.'],
        lines: [
          'Dyn11: 11 o\'clock, 30 degrees from 12.',
          'Dyn1: 1 o\'clock, 30 degrees of lag.',
          'Do not operate them in parallel. Do not compute a circulating current to discover that.'
        ]
      },
      {
        title: 'a digit match that is not a finished review',
        paras: ['Both units are Dyn11. The teaching unit contributes its terminal ratio and its turns check so the reviewer does not mix them. Impedance sharing is discussed without a new limit. The stated losses do not enter the displacement check.'],
        lines: [
          'Digit: both at 11. Continue.',
          'Line reference ' + N.lineName + '. Turns check ' + N.lineFromTurns + '. Do not swap them.',
          'Sharing: ' + N.pctX + ' percent is this unit\'s geometry, not a match band. Stated losses 1.4 kW and 10.5 kW are not a clock.'
        ]
      }
    ],
    formulas: [
      'Clock digit × 30 degrees is the displacement from 12. Dyn11 is the 11 o\'clock mark, 30 degrees from 12.',
      'A shared bus also needs ratio, taps, phase sequence and an impedance discussion with no invented band.',
      'Nameplate line ratio ' + N.lineName + ' stays distinct from the turns check ' + N.lineFromTurns + '.'
    ],
    summary: [
      'Non-coincident marks stop the review.',
      'Coincident marks open ratio, taps, sequence and sharing.',
      'No tolerance is invented to finish the list.'
    ],
    quiz: [
      { q: 'Dyn11 and Dyn1 share 11 kV and 0.4 kV. May they operate in parallel?', a: 'No. Dyn11 is the 11 o\'clock position, 30 degrees from 12. Dyn1 is the 1 o\'clock lag. The marks do not coincide.' },
      { q: 'Both units are Dyn11. Is the review finished?', a: 'No. Check line ratio at the taps, phase sequence, and impedance as a sharing question. Do not invent a percent band. On the teaching unit the line ratio is ' + N.lineName + '.' },
      { q: 'Why is the turns check not the ratio the bus uses?', a: 'The bus uses line terminals. The turns check is ' + N.lineFromTurns + ', which differs from ' + N.lineName + ' because of the delta-star connection and the 231 V choice against ' + N.vlv + ' V.' },
      { q: 'Does a negative leading regulation, ' + N.regLead + ' percent, authorise the second breaker?', a: 'No. That string is the approximate regulation at 0.8 lead for one teaching unit. It is not a clock result and not a tolerance. The efficiencies are not guarantees either.' }
    ]
  }
];

module.exports = specs.map(render);
