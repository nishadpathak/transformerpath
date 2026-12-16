/* Sub-lessons for chapters 4–7. */
'use strict';

var N = require('./course-math').N;
var render = require('./sublesson-render').render;
function L(text, color) { return { text: text, color: color || '#e8edf4' }; }

var specs = [
  {
    n: 4, slug: 'decisions', short: 'Current-density decisions',
    description: 'How a designer chooses current density as an input, and why a lower density buys copper and loss while a higher density buys a smaller winding.',
    learn: [
      'Treat current density as a choice, not a value the standard prints for every winding.',
      'See that conductor area is current divided by the chosen density.',
      'Keep HV winding current and HV line current apart on a delta.'
    ],
    derivation: [
      'Current density J is current divided by conductor area. Rearranged, the area the copper must provide is I / J. The current is fixed by the rating and the connection. J is not. A higher J uses less copper and raises the I²R loss of that winding, and it raises the temperature the cooling must remove. A lower J does the opposite. Neither direction is free.',
      'On the lesson unit the LV line current is the winding current because the LV is star. The HV is delta, so the conductor current is the winding current ' + N.ihvW + ' A, not the line current ' + N.ihvLine + ' A. The example densities 3.0 A/mm² on the LV and 2.8 A/mm² on the HV are choices of this course. They are not limits from IEC 60076 or IEEE C57.'
    ],
    svg: {
      label: 'Conductor area is current over a chosen density',
      lines: [L('LV at 3.0 A/mm² → ' + N.areaLv + ' mm²'), L('HV at 2.8 A/mm² → ' + N.areaHv + ' mm²', '#f5a623'), L('Densities are example choices', '#9fb0c4')],
      caption: 'Change the density and the area changes. The current does not.'
    },
    tradeoff: [
      'Dropping the LV density from 3.0 to 2.5 A/mm² increases the LV copper area from ' + N.areaLv + ' mm² to ' + N.lvAt25 + ' mm². The winding gets larger, the load loss of that copper falls, and the tank has to hold a bigger coil. The trade-off is copper and size against watts. The watts are not a fixed percent. They follow the resistance of the conductor that was just enlarged.'
    ],
    decision: [
      'Publish the currents first, then the densities as labelled choices, then the areas. For the running sheet use 3.0 A/mm² and 2.8 A/mm² and show the 2.5 A/mm² alternative so the copper movement is visible. Do not copy a density from a generator transformer onto this distribution example because both are “copper”.'
    ],
    mistakes: [
      'Sizing the HV conductor with ' + N.ihvLine + ' A.',
      'Calling 3.0 A/mm² a standard density.',
      'Forgetting that a lower density increases area and therefore the space the winding asks from the window.'
    ],
    checks: [
      'Connection and current match.',
      'Each density is labelled as a choice.',
      'Area = current / density, with the units stated.',
      'A second density is shown when the sheet claims the first was optimised.'
    ],
    examples: [
      {
        title: 'areas at the course densities',
        paras: ['LV current is the line current. HV current is the delta winding current.'],
        lines: [
          'LV area at 3.0 A/mm² = ' + N.ilvLine + ' / 3.0 = ' + N.areaLv + ' mm².',
          'HV area at 2.8 A/mm² = ' + N.ihvW + ' / 2.8 = ' + N.areaHv + ' mm².',
          'LV area at 2.5 A/mm² = ' + N.ilvLine + ' / 2.5 = ' + N.lvAt25 + ' mm².'
        ]
      },
      {
        title: 'what the density choice does not fix',
        paras: ['Area is fixed by I and J. Eddy loss and stray loss are not.'],
        lines: [
          'I²R falls when area rises and length is unchanged, because resistance is inverse to area.',
          'Length is not unchanged if the larger conductor forces a larger mean turn.',
          'Eddy loss inside a thick conductor can rise even while I²R falls. Strand size is a further choice.'
        ]
      }
    ],
    formulas: [
      'Conductor area = winding current / chosen density.',
      'LV at 3.0 A/mm²: ' + N.areaLv + ' mm². HV at 2.8 A/mm²: ' + N.areaHv + ' mm².',
      'Those densities are course choices, not standard limits.'
    ],
    summary: [
      'Density is an input.',
      'The delta uses winding current.',
      '2.5 A/mm² on the LV needs ' + N.lvAt25 + ' mm².'
    ],
    quiz: [
      { q: 'LV copper area at 3.0 A/mm²?', a: N.areaLv + ' mm².' },
      { q: 'Why is the HV current ' + N.ihvW + ' A and not ' + N.ihvLine + ' A?', a: 'The HV winding is delta. The conductor carries the winding current.' },
      { q: 'What happens to LV area at 2.5 A/mm²?', a: 'It rises to ' + N.lvAt25 + ' mm².' },
      { q: 'Is 3.0 A/mm² required by IEC 60076?', a: 'No. It is a teaching choice on this sheet.' }
    ]
  },
  {
    n: 4, slug: 'practice', short: 'Conductor arithmetic',
    description: 'Practice the lesson-unit conductor areas, a copper-volume sketch from the stated turns, and the fill of an assumed window.',
    learn: [
      'Recompute both conductor areas from the printed currents and densities.',
      'Build a copper-section total only from those areas and the stated turns.',
      'Label the window area used for fill as assumed.'
    ],
    derivation: [
      'A first copper tally multiplies each conductor area by the turns of that winding and adds the windings. It is not a mass. Mass needs the mean turn length and the density of copper. This page stops at the area tally ' + N.copper + ' mm²·turns, which is ' + N.copperM2 + ' m²·turns. The mean turn is a drawing dimension and is not invented here.',
      'Fill is that tally divided by a window area. The course uses 0.08 m² only as a stated window so the percent has somewhere to land. Fill comes out at ' + N.fill + ' percent. A real window is the drawing. Insulation, ducts and the space factor sit inside the same window and are not subtracted in this sketch, so the percent is an upper-bound illustration of copper area over a stated window, not a build factor.'
    ],
    svg: {
      label: 'Copper tally over a stated window',
      lines: [L('Tally ' + N.copperM2 + ' m²·turns'), L('Window assumed 0.08 m²', '#f5a623'), L('Fill ' + N.fill + ' percent', '#9fb0c4')],
      caption: 'The window 0.08 m² is assumed so the division can be shown. It is not a core drawing.'
    },
    tradeoff: [
      'A high fill looks like a compact design and leaves no room for ducts and paper. A low fill looks wasteful and may be the only way to get the cooling duct the thermal chapter needs. The arithmetic cannot choose the fill. It can only show copper area against a window someone has stated. If the window changes, the percent changes and the areas do not.'
    ],
    decision: [
      'Report areas ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm², the tally, and the fill against the assumed 0.08 m² window. Mark the window assumed. Do not send the fill percent to a factory as a space factor. Space factor is what remains after insulation and ducts, and this sketch has not removed them.'
    ],
    mistakes: [
      'Treating ' + N.fill + ' percent as a measured space factor.',
      'Using the gross core area as the window.',
      'Adding HV line current into the copper tally.'
    ],
    checks: [
      'Areas match current / density.',
      'Turns used in the tally are 21 and 1000.',
      'The window is labelled assumed.',
      'Fill is not described as a space factor from a standard.'
    ],
    examples: [
      {
        title: 'the copper tally',
        paras: ['LV turns 21 and HV turns 1000 are the lesson turn choice.'],
        lines: [
          '21 × ' + N.areaLv + ' + 1000 × ' + N.areaHv + ' = ' + N.copper + ' mm²·turns.',
          'In square metres that tally is ' + N.copperM2 + ' m²·turns.',
          'Mass is this tally times mean-turn length times copper density. Length is not on this page.'
        ]
      },
      {
        title: 'fill against an assumed window',
        paras: ['Window area 0.08 m² is stated only so the ratio exists.'],
        lines: [
          'Fill = (' + N.copperM2 + ' / 0.08) × 100 = ' + N.fill + ' percent.',
          'Insulation and ducts are still inside the 0.08 m².',
          'Replace 0.08 m² when a drawing exists. Do not keep ' + N.fill + ' percent.'
        ]
      }
    ],
    formulas: [
      'Tally = Σ (turns × conductor area).',
      'Here the tally is ' + N.copper + ' mm²·turns.',
      'Fill percent uses an assumed window of 0.08 m² and is ' + N.fill + ' percent.'
    ],
    summary: [
      'Areas are ' + N.areaLv + ' and ' + N.areaHv + ' mm².',
      'The tally is not a mass.',
      'Fill uses an assumed window.'
    ],
    quiz: [
      { q: 'What is the copper tally?', a: N.copper + ' mm²·turns, from 21 LV turns and 1000 HV turns.' },
      { q: 'Why is fill not a space factor?', a: 'The sketch does not subtract insulation and ducts from the assumed 0.08 m² window.' },
      { q: 'What extra datum turns the tally into mass?', a: 'Mean turn length, and the density of copper. Neither is fixed by the current.' },
      { q: 'What is ' + N.copperM2 + '?', a: 'The same tally in square-metre turns.' }
    ]
  },
  {
    n: 4, slug: 'review', short: 'Winding review',
    description: 'Review a winding sheet for a swapped delta current, a density presented as a limit, and a fill percent treated as a build record.',
    learn: [
      'Recompute both areas before accepting the sheet.',
      'Reject a density that is not labelled as a choice.',
      'Keep eddy-loss and duct questions open when the sheet has not asked them.'
    ],
    derivation: [
      'The winding page owns I / J and the tally of turns times area. It does not own the short-circuit force, the impulse gradient, or the eddy loss of a thick strand. Those need geometry and frequency content this sheet has not drawn. A review that “passes” the winding because the areas multiply back to the currents has checked the arithmetic. It has not checked the duty.',
      'The force chapter will use the leakage geometry. The thermal chapter will use the loss. If this review lets a fill percent stand in for a duct layout, both of those chapters start from a fiction. Send the sheet on with the areas signed and the window still marked assumed.'
    ],
    svg: {
      label: 'Signed areas, open mechanical questions',
      lines: [L('Signed: ' + N.areaLv + ' and ' + N.areaHv + ' mm²'), L('Open: strand, duct, force', '#f5a623'), L('Density was a choice', '#9fb0c4')],
      caption: 'Arithmetic can be right while the strand and the duct are still undecided.'
    },
    tradeoff: [
      'Stopping the review at I / J is fast and leaves the eddy-loss risk in the drawing. Extending the review into strand size needs the conductor dimensions and the stray field, which may not exist yet. The honest stop is to sign the area and to list strand size, duct and mean turn as open, rather than to invent them so the sheet looks finished.'
    ],
    decision: [
      'Accept ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm² for the stated densities. Do not accept ' + N.fill + ' percent as evidence the winding fits. Ask for the HV current basis if the sheet used ' + N.ihvLine + ' A. That would be the line, and it would oversize the delta conductor by about √3.'
    ],
    mistakes: [
      'Signing fill as a factory space factor.',
      'Letting 3.0 A/mm² be described as “the standard”.',
      'Ignoring a mean-turn note that is blank and still quoting a copper mass.'
    ],
    checks: [
      'HV area uses ' + N.ihvW + ' A.',
      'LV area uses ' + N.ilvLine + ' A.',
      'Densities are labelled as choices.',
      'Mass is absent, or the mean turn is shown as an input.'
    ],
    examples: [
      {
        title: 'the multiply-back check',
        paras: ['Area times density returns the current the sheet started from.'],
        lines: [
          N.areaLv + ' mm² × 3.0 A/mm² = ' + N.ilvLine + ' A.',
          N.areaHv + ' mm² × 2.8 A/mm² = ' + N.ihvW + ' A.',
          'If the HV product is ' + N.ihvLine + ' A, the sheet used the line current.'
        ]
      },
      {
        title: 'the alternative density is still a choice',
        paras: ['2.5 A/mm² is another teaching input, not a corrected design.'],
        lines: [
          'LV area becomes ' + N.lvAt25 + ' mm².',
          'The current is unchanged.',
          'Load loss changes only after resistance is recomputed from the new area and the real length.'
        ]
      }
    ],
    formulas: [
      'J × area = current, in consistent units.',
      'Running areas: ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm².',
      'Fill ' + N.fill + ' percent is not a signed build factor.'
    ],
    summary: [
      'Sign the areas. Do not sign the fill.',
      'Delta current is ' + N.ihvW + ' A.',
      'Strand, duct and mean turn stay open until drawn.'
    ],
    quiz: [
      { q: 'What does area × density check?', a: 'That the area and the current still match. It does not check force or eddy loss.' },
      { q: 'Why reject a copper mass with no mean turn?', a: 'Mass needs length. The tally of areas and turns is not a mass.' },
      { q: 'What is wrong with an HV area based on ' + N.ihvLine + ' A?', a: 'That is the line current. The delta conductor carries ' + N.ihvW + ' A.' },
      { q: 'Is ' + N.fill + ' percent a space factor?', a: 'No. The window was assumed and insulation was not subtracted.' }
    ]
  },
  {
    n: 5, slug: 'decisions', short: 'Insulation decisions',
    description: 'How a designer separates a teaching stress quotient from a withstand, and why clearance, creepage and oil-paper build are different decisions.',
    learn: [
      'Read a kilovolt-per-millimetre quotient as arithmetic, not as a withstand.',
      'Separate clearance through a duct from creepage along a surface.',
      'Leave the insulation level to the edition and the voltage class.'
    ],
    derivation: [
      'A uniform-field quotient is voltage divided by distance. 50 kV across 20 mm is 2.5 kV/mm. 100 kV across 40 mm is the same 2.5 kV/mm. The equality shows the arithmetic. It does not show that the two builds are the same design. Edges, oil gaps in series with paper, and the impulse wave all move the stress off the average. Withstand is a test the edition names at a voltage this page does not choose.',
      'Creepage is the distance along a surface. It depends on the pollution at the site and on the selection standard the contract names. A single millimetre-per-kilovolt would hide the pollution class. This course does not print one.'
    ],
    svg: {
      label: 'Same average quotient, not the same build',
      lines: [L('50 kV / 20 mm = ' + N.stress + ' kV/mm'), L('100 kV / 40 mm = ' + N.stress + ' kV/mm', '#f5a623'), L('Quotient is not a withstand', '#9fb0c4')],
      caption: 'Both quotients are ' + N.stress + '. The builds are not interchangeable.'
    },
    tradeoff: [
      'A larger duct lowers the average stress and costs window space that the winding also wants. A thinner duct does the reverse and raises the chance that the non-uniform field at an edge exceeds what the oil gap can hold. The trade-off is not settled by matching 2.5 kV/mm. It is settled by the insulation structure and by the test voltage the edition requires, which is still an open line.'
    ],
    decision: [
      'Use the 2.5 kV/mm pair only to teach that equal quotients are not equal designs. Specify the insulation system (oil-paper or a dry system) and leave the test level to the named edition. Do not convert ' + N.stress + ' into a “permitted stress” on a drawing.'
    ],
    mistakes: [
      'Printing 2.5 kV/mm as a limit from IEC 60076.',
      'Using a creepage factor from memory.',
      'Treating a longer gap at the same quotient as proof the design is unchanged.'
    ],
    checks: [
      'Any kV/mm figure is labelled as a quotient.',
      'The test voltage is either from the named edition or marked open.',
      'Creepage is tied to a pollution class, or left open.',
      'Oil-paper and dry insulation are not given the same duct rules.'
    ],
    examples: [
      {
        title: 'two gaps, one quotient',
        paras: ['Both voltages and distances are teaching numbers, not test levels.'],
        lines: [
          '50 / 20 = ' + N.stress + ' kV/mm.',
          '100 / 40 = ' + N.stress + ' kV/mm.',
          'The second gap has twice the voltage and twice the distance. The edge field is a different problem.'
        ]
      },
      {
        title: 'what the quotient does not choose',
        paras: ['The lesson unit is 11 kV. That voltage class does not, by itself, print an impulse level on this page.'],
        lines: [
          'Insulation level depends on the edition and the specified Um.',
          'Creepage depends on the pollution class.',
          'Neither is derived from ' + N.stress + ' kV/mm.'
        ]
      }
    ],
    formulas: [
      'Average quotient = voltage / distance.',
      '50 kV / 20 mm = 100 kV / 40 mm = ' + N.stress + ' kV/mm in this teaching pair.',
      'Withstand is a test, not this quotient.'
    ],
    summary: [
      'Equal average stress is not an equal design.',
      'Creepage follows pollution class.',
      'Test levels stay with the edition.'
    ],
    quiz: [
      { q: 'What is 50 / 20?', a: N.stress + ' kV/mm, a teaching quotient.' },
      { q: 'Why is 100 kV across 40 mm not the same design?', a: 'The average matches. Edges, series oil and paper, and the wave shape do not.' },
      { q: 'Why is there no millimetre-per-kilovolt for creepage?', a: 'Creepage depends on the pollution class and the selection standard the contract names.' },
      { q: 'Does 11 kV fix the impulse level on this page?', a: 'No. The edition and the specified insulation level do that.' }
    ]
  },
  {
    n: 5, slug: 'practice', short: 'Stress arithmetic',
    description: 'Practice the two teaching stress quotients and the reason a series oil gap and a paper sheet do not share voltage by thickness alone.',
    learn: [
      'Compute both quotients and see that they match.',
      'State why series dielectrics share voltage by capacitance, not by thickness alone.',
      'Keep 110 kV in the bushing example from being copied in as a test level.'
    ],
    derivation: [
      'In a series stack the charge is common, so the voltage on a layer is inverse to its capacitance. Capacitance of a simple layer rises when the dielectric constant rises or the thickness falls, and it falls when the area falls. A thinner layer therefore takes less of the series voltage, not more. A shorter electrode takes more. Thickness alone, with no permittivity, is not the divider.',
      'The bushing arithmetic that shows this uses a teaching total of 110 kV and relative capacitances 1, 1, 1, 1 and 0.5. It is worked in the bushing chapter. This insulation page only needs the rule: do not split a duct voltage in proportion to millimetres unless the materials and the areas are the same.'
    ],
    svg: {
      label: 'Series voltage follows capacitance',
      lines: [L('Thinner layer: higher C, less V'), L('Shorter foil: lower C, more V', '#f5a623'), L('Thickness alone does not split V', '#9fb0c4')],
      caption: 'The divider is capacitance. A thinner dielectric takes a smaller share.'
    },
    tradeoff: [
      'Adding paper in series with oil raises the structure’s strength in a way a larger oil duct also claims to, and the two fixes spend the window differently. Paper takes less radial build for a given improvement and needs the oil to impregnate it. A pure oil gap is simpler and more sensitive to particles and moisture. The choice is a construction choice. The average kV/mm does not make it.'
    ],
    decision: [
      'When a sheet splits a duct into millimetres of oil and millimetres of paper and then assigns voltage by those millimetres, send it back. Ask for the capacitances or for a field plot. Keep the 2.5 kV/mm pair as the illustration of an average, and do not let it become the acceptance number.'
    ],
    mistakes: [
      'Splitting voltage in proportion to thickness across different materials.',
      'Saying a thinner layer takes more voltage. It takes less if it is the same material and the same area, because its capacitance is higher.',
      'Importing 110 kV from the bushing example as an 11 kV test level.'
    ],
    checks: [
      'Materials in series are named.',
      'Voltage shares are not proportional to thickness unless the materials match.',
      'The 2.5 kV/mm pair is labelled teaching arithmetic.',
      'No withstand number appears without an edition.'
    ],
    examples: [
      {
        title: 'the matching quotients',
        paras: ['Repeat the pair so the units stay visible.'],
        lines: [
          '50 kV / 20 mm = ' + N.stress + ' kV/mm.',
          '100 kV / 40 mm = ' + N.stress + ' kV/mm.',
          'Equal quotients, unequal builds.'
        ]
      },
      {
        title: 'a thickness split that is not a voltage split',
        paras: ['Two layers in series, same area, same material, thicknesses 1 and 2.'],
        lines: [
          'Capacitance is inverse to thickness, so the thin layer has twice the capacitance.',
          'Voltage is inverse to capacitance, so the thin layer takes half the voltage of the thick layer, not twice.',
          'The 1:2 thickness ratio is a teaching divider, not a duct on the 1000 kVA unit.'
        ]
      }
    ],
    formulas: [
      'Average quotient = V / d.',
      'Series voltage share is inverse to capacitance.',
      'For the same material and area, a thinner layer has higher capacitance and a smaller voltage share.'
    ],
    summary: [
      '2.5 kV/mm is an average, twice.',
      'Series dielectrics split by capacitance.',
      'A thinner layer takes less voltage, not more.'
    ],
    quiz: [
      { q: 'Which layer takes more voltage, the thinner or the thicker, for the same material and area?', a: 'The thicker layer. The thinner layer has higher capacitance and takes less of the series voltage.' },
      { q: 'What do 50/20 and 100/40 share?', a: 'The quotient ' + N.stress + ' kV/mm. Not the design.' },
      { q: 'Is 110 kV an insulation level for the 11 kV unit?', a: 'No. It is the teaching total in the bushing example.' },
      { q: 'When may voltage be split by thickness?', a: 'When the layers are the same material and the areas match, and even then the thicker layer takes more voltage.' }
    ]
  },
  {
    n: 5, slug: 'review', short: 'Insulation review',
    description: 'Review an insulation note for a quotient used as a limit, a creepage factor from memory, and a thinner layer blamed for taking more voltage.',
    learn: [
      'Reject 2.5 kV/mm as an acceptance limit.',
      'Confirm the thinner-layer sentence points the right way.',
      'Leave test levels and pollution class open when the enquiry has not named them.'
    ],
    derivation: [
      'The review recomputes 50/20 and 100/40 and then asks what the number was allowed to do. If a drawing says “stress 2.5, therefore acceptable”, the quotient has been promoted into a limit this course does not own. If a note says the thin layer is the weak layer because it is thin, the capacitance divider has been reversed. Thinness raises capacitance and lowers that layer’s share of a series voltage. A short electrode, not a thin dielectric, is what takes more than its share.',
      'The 11 kV lesson unit still has no impulse level and no pollution class on this page. A review that fills either from memory has added a fact the specification did not contain.'
    ],
    svg: {
      label: 'Review questions on an insulation note',
      lines: [L('Quotient is not a limit'), L('Thin layer takes less series V', '#f5a623'), L('Test level still open', '#9fb0c4')],
      caption: 'Three checks before the insulation note can leave the chapter.'
    },
    tradeoff: [
      'A reviewer who demands a field plot for every duct will stop a teaching sheet that was only showing an average. A reviewer who accepts the average as a withstand will pass a drawing that has not been designed. The line this course uses is: averages may be shown, and they must be labelled as averages. Acceptance waits for the edition’s test and for the structure.'
    ],
    decision: [
      'Pass the note only if ' + N.stress + ' kV/mm is called a quotient, the thin-layer sentence gives the thin layer less series voltage, and no creepage millimetre and no test voltage have been invented. Otherwise return it to the author of the sheet.'
    ],
    mistakes: [
      'Writing “within 2.5 kV/mm” as a pass.',
      'Assigning the larger series voltage to the thinner layer.',
      'Adding a pollution class the site has not stated.'
    ],
    checks: [
      'Both quotients are shown and labelled.',
      'Series-voltage direction matches capacitance.',
      'No clause number is attached to a withstand.',
      'Creepage is open or tied to a named class.'
    ],
    examples: [
      {
        title: 'the arithmetic the reviewer repeats',
        paras: ['The pair is small enough to redo by hand.'],
        lines: [
          '50 / 20 = ' + N.stress + '.',
          '100 / 40 = ' + N.stress + '.',
          'The review then asks whether the sheet treated the match as a permit. It is not one.'
        ]
      },
      {
        title: 'the sentence that fails the review',
        paras: ['A bad note says “the thin layer is overstressed because it is thin.”'],
        lines: [
          'For one material and one area, thin means higher capacitance.',
          'Higher capacitance means a smaller share of the series voltage.',
          'The note has the direction backwards and goes back.'
        ]
      }
    ],
    formulas: [
      'V/d = ' + N.stress + ' kV/mm for both teaching gaps.',
      'V_layer ∝ 1/C_layer in a series string.',
      'C rises when thickness falls, for the same material and area.'
    ],
    summary: [
      'Do not promote the quotient into a limit.',
      'The thin layer takes less series voltage.',
      'Test level and pollution class stay open until named.'
    ],
    quiz: [
      { q: 'What fails if a sheet says the thin layer takes more voltage?', a: 'The direction. A thinner dielectric has higher capacitance and takes less of the series voltage.' },
      { q: 'May ' + N.stress + ' kV/mm be used as a pass limit?', a: 'No. It is the teaching quotient 50/20 and 100/40.' },
      { q: 'What is still open for the 11 kV unit?', a: 'The insulation test level and the pollution class, until the edition and the site name them.' },
      { q: 'Why show both 50/20 and 100/40?', a: 'To show that equal averages are not the same design.' }
    ]
  }
];

module.exports = specs.map(render);
