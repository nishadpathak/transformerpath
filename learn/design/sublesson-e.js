/* Sub-lessons for chapters 20 to 26. Printed numbers are course-math.js strings. */
'use strict';

var N = require('./course-math').N;
var render = require('./sublesson-render').render;

function L(text, color) { return { text: text, color: color || '#e8edf4' }; }

var specs = [
  {
    n: 20, slug: 'decisions', short: 'Oil service decisions',
    description: 'How a service sheet separates warranty, named spare parts and an oil sample, and which of those lines the contract still has to close. Inputs stay named.',
    learn: [
      'Separate a warranty period from a loading-guide thermal life.',
      'Name spare parts, and treat an oil sample as an input with a stated density.',
      'Leave dissolved-gas meaning with the guide edition that is open.'
    ],
    derivation: [
      'A warranty is a period and a list of duties in the contract. Thermal life is a calculation in the loading-guide edition at a stated hot-spot temperature. Those two results can be written on one service sheet and they still answer different questions. Copying the warranty years into the life column changes both meanings. Spares follow the same rule. A bushing of a stated type and creep, a fan of a stated duty, and a gasket of a stated compound are parts a store can pick. The phrase one set of spares names a box. Oil treatment, oil reclamation, and a retrofit of a cooler or a bushing are separate work orders. Each one follows the manufacturer procedure for that part.',
      'The oil lines start only after the sample and the density are named. This mineral-oil example uses 800 L and 0.87 kg per litre, so the oil mass is 800 times 0.87, which is 696 kg. The 0.87 kg/L figure is the density stated for this example. Mineral-oil density varies, and the oil specification has the density of the oil that is in the tank. Moisture in the example is 20 mg/kg, a laboratory result used as an input. Kilograms of water equal that oil mass in kilograms times the milligrams per kilogram, divided by 1 000 000. The division produces kilograms. Whether 20 mg/kg is acceptable is the oil specification and the contract. A dissolved-gas arrangement can only list gases a laboratory has already measured. IEEE C57.104, for mineral oil, is a guide whose tables belong to the edition that is open.'
    ],
    svg: {
      label: 'Three service lines that stay separate',
      lines: [L('Warranty: a contract period'), L('Spares: named parts', '#f5a623'), L('Oil sample: an input', '#9fb0c4')],
      caption: 'The warranty period, the spare-parts list and the oil sample are three decisions. A kilovolt-ampere rating settles none of them.'
    },
    tradeoff: [
      'A short service sheet is easy to issue and hard to use. Leaving the warranty, the life calculation, the spare parts and the oil limit as four open lines forces the contract to speak. Filling any of them from memory makes the sheet look finished and teaches a number the enquiry or the guide edition was supposed to choose. The trade-off is pace against a sheet a later engineer can still audit. This course keeps the sample inputs labelled and sends the limit back to the oil specification.'
    ],
    decision: [
      'Freeze the service sheet as three sentences: the warranty is the contract period, the spares are named parts, and the oil sample is an input at a stated density. Record 800 L, 0.87 kg/L and 20 mg/kg as the example inputs, and record that 20 mg/kg is a laboratory result used for arithmetic. Do not treat the loading-guide life as the warranty. Do not let a dissolved-gas list decide that the unit has failed. The guide edition does that work, and only after the laboratory has measured the gases.'
    ],
    mistakes: [
      'Reading a warranty of a stated number of years as the loading-guide life.',
      'Accepting one set of spares without a bushing type, a fan duty or a gasket compound.',
      'Treating 20 mg/kg, or the water mass that follows from it, as a pass or a fail.'
    ],
    checks: [
      'Warranty and thermal life are two sentences.',
      'Every spare line names a part.',
      'Oil density and moisture are labelled inputs.',
      'Dissolved-gas meaning is left with the guide edition.'
    ],
    examples: [
      {
        title: 'what the service sheet is allowed to freeze',
        paras: ['The running distribution unit is 1000 kVA. That rating does not choose the warranty, the spares or the oil limit. The example oil volume is the same 800 L used later for expansion.'],
        lines: [
          'Warranty: a contract period and a list of duties.',
          'Spares: a bushing of a stated type, a fan of a stated duty, a gasket of a stated compound.',
          'Oil: 800 L at 0.87 kg/L is 696 kg, and 20 mg/kg is an input.'
        ]
      },
      {
        title: 'the water line the decision must keep in kilograms',
        paras: ['Kilograms of water equal the oil mass in kilograms times the moisture in milligrams per kilogram, divided by 1 000 000. The quotient of that division is a mass in kilograms.'],
        lines: [
          '696 times 20 / 1 000 000 = 0.01392 kg.',
          '0.01392 kg is ' + N.waterG + ' g.',
          'The gram figure is the kilogram result converted. The quotient itself is 0.01392 kg.'
        ]
      }
    ],
    formulas: [
      'Oil mass = volume times density. Here, 800 L times 0.87 kg/L = 696 kg.',
      'Water in kilograms = oil mass in kilograms times (mg/kg) / 1 000 000.',
      '696 times 20 / 1 000 000 = 0.01392 kg = ' + N.waterG + ' g.'
    ],
    summary: [
      'Warranty is a contract. Thermal life is a loading-guide calculation.',
      'A spare list names parts.',
      '20 mg/kg and 0.87 kg/L are inputs. The water quotient is 0.01392 kg.'
    ],
    quiz: [
      { q: 'What is a warranty on this sheet?', a: 'A period and a list of duties in the contract. Thermal life is a separate calculation in the loading-guide edition at a stated hot-spot temperature.' },
      { q: 'What is missing from the words one set of spares?', a: 'The parts. A bushing of a stated type, a fan of a stated duty, and a gasket of a stated compound still have to be named.' },
      { q: 'What can a dissolved-gas tool decide?', a: 'It can arrange gases a laboratory has already measured. The interpretation values belong to the guide edition. The tool does not decide that a unit has failed.' },
      { q: 'Why is 0.87 kg/L written beside 800 L?', a: 'It is the density stated for this mineral-oil example. The oil specification has the density of the oil in the tank. 800 times 0.87 = 696 kg.' }
    ]
  },
  {
    n: 20, slug: 'practice', short: 'Water mass arithmetic',
    description: 'Practice turning 800 litres at a stated density and 20 mg/kg into kilograms of water, then into the gram figure the course prints. Density stays an input.',
    learn: [
      'Turn 800 L at 0.87 kg/L into an oil mass of 696 kg.',
      'Compute kilograms of water by dividing by 1 000 000, then convert that mass into grams.',
      'Keep 20 mg/kg labelled as a laboratory input.'
    ],
    derivation: [
      'Two unit paths reach the same gram figure, and they are not the same division. The kilogram path is the one that must be stated first. Oil mass is 800 L times 0.87 kg/L = 696 kg. Kilograms of water equal oil mass in kilograms times (mg/kg) / 1 000 000. So 696 times 20 / 1 000 000 = 0.01392 kg. The division by 1 000 000 converts milligrams into kilograms because a kilogram is one million milligrams. Calling that quotient grams skips the unit. The gram figure is the kilogram result times 1000, which is ' + N.waterG + ' g. ' + N.waterG + ' is the string this course prints for that gram mass.',
      'The milligram path stays in milligrams until the last step. 696 kg times 20 mg/kg = 13920 mg. 13920 mg is ' + N.waterG + ' g because 1000 mg is 1 g. Both paths are the same water. The path that divides by 1 000 000 reports kilograms on the way. Change the density or the reported moisture and both results change. Keeping  ' + N.waterG + '  after the inputs have changed is a stale sheet. Whether 20 mg/kg is acceptable is still the oil specification. The size of the gram figure does not decide a drying job on its own. Drying is justified by comparing the laboratory result with the limit in that specification.'
    ],
    svg: {
      label: 'Kilograms of water, then grams',
      lines: [L('800 L x 0.87 = 696 kg'), L('Quotient 0.01392 kg', '#f5a623'), L(N.waterG + ' g after conversion', '#9fb0c4')],
      caption: '696 times 20 / 1 000 000 is 0.01392 kg. The gram figure ' + N.waterG + ' g is that mass converted. 20 mg/kg is an input.'
    },
    tradeoff: [
      'Reporting only grams hides the unit of the division. Reporting only the 20 mg/kg hides the volume, so two tanks with the same concentration carry different masses of water. The useful sheet shows the concentration, the density, the oil mass, the kilogram quotient and the gram figure. That is more ink. It is also the only way a reviewer can see that 0.01392 kg and ' + N.waterG + ' g are one result. The trade-off is a longer line against a unit error that makes the water look a thousand times larger.'
    ],
    decision: [
      'Work the example in this order: 800 times 0.87 = 696 kg of oil, then 696 times 20 / 1 000 000 = 0.01392 kg of water, then 0.01392 kg = ' + N.waterG + ' g. State 0.87 kg/L and 20 mg/kg as inputs. Stop there. The decision to dry the oil waits for the oil specification. The decision to call the unit failed waits for the guide edition and for gases the laboratory has measured. IEEE C57.104 tables stay in that edition.'
    ],
    mistakes: [
      'Calling 696 times 20 / 1 000 000 a result in grams. The quotient is 0.01392 kg.',
      'Keeping ' + N.waterG + ' g after the density or the moisture has changed.',
      'Using 0.87 kg/L as a universal mineral-oil density. It is stated for this example.'
    ],
    checks: [
      'Volume, density and moisture are written with units.',
      'The quotient of the million division is in kilograms.',
      'The gram figure matches ' + N.waterG + ' g for these inputs.',
      'No pass or fail is attached to the mass.'
    ],
    examples: [
      {
        title: '696 kilograms, then 0.01392 kilograms',
        paras: ['Density 0.87 kg/L and moisture 20 mg/kg are inputs. The oil volume is the stated 800 L.'],
        lines: [
          'Oil mass: 800 times 0.87 = 696 kg.',
          'Water: 696 times 20 / 1 000 000 = 0.01392 kg.',
          '0.01392 kg = ' + N.waterG + ' g. The gram string is N.waterG.'
        ]
      },
      {
        title: 'the milligram path to the same grams',
        paras: ['Staying in milligrams until the end reaches the same gram figure. It does not change the kilogram identity of the other division.'],
        lines: [
          '696 kg times 20 mg/kg = 13920 mg.',
          '13920 mg = ' + N.waterG + ' g.',
          'Both paths describe one sample. Neither path is a limit.'
        ]
      }
    ],
    formulas: [
      'Mass of oil = 800 L times 0.87 kg/L = 696 kg.',
      'Water in kilograms = 696 times (20 mg/kg) / 1 000 000 = 0.01392 kg.',
      'Grams = 0.01392 kg times 1000 = ' + N.waterG + ' g.'
    ],
    summary: [
      'The million division returns 0.01392 kg.',
      N.waterG + ' g is that kilogram mass converted.',
      '20 mg/kg remains an input, not a verdict.'
    ],
    quiz: [
      { q: 'What is 800 times 0.87?', a: '696 kg of oil, at the density stated for this example.' },
      { q: 'What is 696 times 20 / 1 000 000?', a: '0.01392 kg of water. The quotient is kilograms. It is not a gram figure.' },
      { q: 'How many grams is 0.01392 kg?', a: N.waterG + ' g. That is the course string for this sample. 13920 mg is the same gram figure.' },
      { q: 'Does ' + N.waterG + ' g mean the oil has failed?', a: 'No. 20 mg/kg was an input. The limit is the oil specification and the contract. The arithmetic only turns the result into a mass.' }
    ]
  },
  {
    n: 20, slug: 'review', short: 'Service sheet review',
    description: 'A review of service-sheet mistakes: warranty read as thermal life, an unnamed spare, and a moisture quotient called grams. The gram figure is a mass.',
    learn: [
      'Reject a sheet that equates warranty years with thermal life.',
      'Reject a water mass whose quotient was labelled in grams.',
      'Send dissolved-gas limits and oil limits back to the edition and the specification.'
    ],
    derivation: [
      'A reviewer recomputes the mass before reading any verdict. 800 times 0.87 is 696 kg. 696 times 20 / 1 000 000 is 0.01392 kg. Only after that kilogram is written does the conversion to ' + N.waterG + ' g get checked. If the sheet prints ' + N.waterG + ' as the direct result of the million division, the unit is wrong even though the digits match the gram string. The digits match because 0.01392 kg is ' + N.waterG + ' g. The words around the digits are the review. A sheet that then says the oil has failed has skipped the specification. The same discipline applies to a dissolved-gas list. The arrangement of measured gases is not the guide.',
      'The rest of the service sheet is language, and the reviewer treats it as language. A warranty period that has been set equal to a loading-guide life needs to be split again. A spare line that says one set needs the part names written in. A drying recommendation needs the laboratory moisture set beside the oil specification, not beside the size of ' + N.waterG + '. Changing 0.87 kg/L or 20 mg/kg without changing the grams is the stale-number failure. This page does not invent a moisture limit, a life in years, or a spare quantity. Those belong to the contract, the oil specification, or the guide edition.'
    ],
    svg: {
      label: 'What the service review signs',
      lines: [L('Signs: 0.01392 kg of water'), L('Signs: ' + N.waterG + ' g converted', '#f5a623'), L('Open: limit, life, spares', '#9fb0c4')],
      caption: 'The review can sign the arithmetic for the stated inputs. The limit, the life and the spare parts stay open until the contract names them.'
    },
    tradeoff: [
      'Signing a complete-looking service sheet closes the file. It also freezes a life, a limit or a spare list the enquiry never wrote. Sending the sheet back feels slow. The reviewer’s trade-off is to sign only the arithmetic that recomputes, and to mark every other number as still open. A later chapter that needs a moisture limit has to fetch it. It does not inherit one from ' + N.waterG + ' g.'
    ],
    decision: [
      'Accept the example only for these labelled inputs: 800 L, 0.87 kg/L, 20 mg/kg, oil mass 696 kg, water 0.01392 kg, and ' + N.waterG + ' g. Reject a warranty that has been copied into the life column. Reject an unnamed spare set. Reject a dissolved-gas conclusion that does not cite the guide edition and the laboratory measurements. The service decision is complete when those rejections are written on the sheet.'
    ],
    mistakes: [
      'Printing ' + N.waterG + ' as the quotient of 696 times 20 / 1 000 000. That quotient is 0.01392 kg.',
      'Equating the warranty period with the loading-guide life.',
      'Letting a dissolved-gas arrangement declare a failure.'
    ],
    checks: [
      '0.01392 kg is shown before ' + N.waterG + ' g.',
      'Warranty and life are different lines.',
      'Spares name a bushing, a fan and a gasket compound, or they are marked open.',
      'No moisture limit or gas limit is invented on this page.'
    ],
    examples: [
      {
        title: 'the unit check a reviewer repeats',
        paras: ['The gram string and the kilogram quotient are one mass. The review fails if the sheet calls the quotient grams.'],
        lines: [
          'Quotient: 0.01392 kg.',
          'Converted mass: ' + N.waterG + ' g.',
          '13920 mg is the same ' + N.waterG + ' g by the milligram path.'
        ]
      },
      {
        title: 'lines that stay off the signed sheet',
        paras: ['The following are real service questions. This course leaves them with the document that owns them.'],
        lines: [
          'Moisture limit: the oil specification and the contract.',
          'Dissolved-gas interpretation: the guide edition, for the liquid and the compartment.',
          'Thermal life: the loading-guide edition at a stated hot-spot temperature.'
        ]
      }
    ],
    formulas: [
      'Water in kilograms = oil mass in kilograms times (mg/kg) / 1 000 000.',
      '0.01392 kg times 1000 = ' + N.waterG + ' g.',
      'A limit is not implied by either of those two lines.'
    ],
    summary: [
      'Sign 0.01392 kg and ' + N.waterG + ' g for these inputs only.',
      'Warranty, life and spares are separate sentences.',
      'Gas tables and moisture limits stay in their own documents.'
    ],
    quiz: [
      { q: 'Why is 0.01392 kg written before the gram figure?', a: 'Because 696 times 20 / 1 000 000 returns kilograms. ' + N.waterG + ' g is the conversion of that kilogram mass.' },
      { q: 'A warranty period equals the loading-guide life. True or false?', a: 'False. Warranty is a contract. Thermal life is a calculation in the loading-guide edition at a stated hot-spot temperature.' },
      { q: 'A spare list says one set of spares. What does the review ask for?', a: 'The parts. A bushing of a stated type, a fan of a stated duty, and a gasket of a stated compound.' },
      { q: 'Can the gram figure, on its own, order a drying job?', a: 'No. Drying is justified by comparing 20 mg/kg with the oil specification. ' + N.waterG + ' g only says how much water that input implies in 696 kg.' }
    ]
  },
  {
    n: 21, slug: 'decisions', short: 'Bushing grade decisions',
    description: 'How a designer chooses bushing construction, foil grading and site creepage, and which voltage the 110 kV example is allowed to be. The class stays open.',
    learn: [
      'Distinguish oil-impregnated paper, resin-impregnated paper and resin-impregnated synthetics.',
      'Choose foil lengths so the series capacitances, and therefore the voltages, are the ones intended.',
      'Leave creepage with the pollution class, and leave the 110 kV example as a teaching total.'
    ],
    derivation: [
      'A condenser bushing inserts conducting foils so the voltage shares across many partial capacitances instead of crowding at the flange. Oil-impregnated paper uses paper and oil. Resin-impregnated paper and resin-impregnated synthetics use a solid resin and do not depend on a porcelain full of oil in the same way. The three names are three constructions. The current rating, the highest voltage for equipment, the creep and the cantilever load are still a specification. IEC 60137 is the bushing standard in IEC practice. The IEEE bushing documents sit in the C57 series. The decision is to name the edition. A bushing on the cover, above the oil, is a serious fire risk. This lesson does not rank causes of fire, and it does not quote a survey.',
      'In a series string the charge is common, so the voltage shares inversely with capacitance. That single sentence is the grading decision. A shorter foil has less area, less capacitance, and takes more of the voltage. A thinner dielectric raises capacitance and takes less of the series voltage. The designer chooses the foil lengths so those capacitances are intended. The test tap brings a foil out so capacitance and dissipation factor can be measured. The acceptable change from the factory value is in the bushing standard edition or the manufacturer instruction. Creepage is chosen for the pollution at the site and for the voltage. The pollution class is in the selection standard the contract names. This page does not replace that class with a single creepage factor.'
    ],
    svg: {
      label: 'Grading decisions before any foil is cut',
      lines: [L('OIP, RIP and RIS differ'), L('Series voltage is inverse to C', '#f5a623'), L('Creepage follows the site', '#9fb0c4')],
      caption: 'Construction, series grading and creepage are three decisions. The 110 kV used later is a teaching total, not a test level.'
    },
    tradeoff: [
      'A shorter foil saves a drawing change and takes more than its share of the voltage. A thinner dielectric looks like a tighter bushing and takes less of the series voltage, which pushes the share onto the neighbouring layers. Either change can be the right design if the capacitances are recomputed. Either change is a grading error if the voltages are assumed to stay put. The trade-off is a convenient foil against a series string that no longer matches the intention. Creepage has its own trade-off: a longer creep costs porcelain or polymer, and a class copied from another site hides the pollution the contract was supposed to name.'
    ],
    decision: [
      'Name the construction, the edition, and the pollution class as open until the enquiry writes them. Decide that series voltage will be shared inversely with capacitance, so a shorter foil is reviewed as a layer that takes more voltage and a thinner dielectric is reviewed as a layer that takes less. Keep the later 110 kV figure as a teaching total chosen so the shares sum in a round way. It is not a test voltage from IEC 60076-3. Keep the average-stress quotient ' + N.stress + ' kV/mm, from 50 kV across 20 mm and from 100 kV across 40 mm, as a teaching quotient. It is not a withstand, and it is not a bushing acceptance test.'
    ],
    mistakes: [
      'Treating oil-impregnated paper, resin-impregnated paper and resin-impregnated synthetics as one insulation.',
      'Assuming a shorter foil takes less voltage because it looks smaller.',
      'Printing a universal creepage factor in place of the pollution class.'
    ],
    checks: [
      'The construction is named as OIP, RIP or RIS.',
      'The edition of the bushing standard is named or marked open.',
      'Series voltage is stated to vary inversely with capacitance.',
      'Creepage is tied to a pollution class, or the class is marked open.'
    ],
    examples: [
      {
        title: 'what a shorter foil and a thinner dielectric do',
        paras: ['Both changes are drawing errors until the capacitances are recomputed. They move the voltage in opposite directions.'],
        lines: [
          'A shorter foil has less area and less capacitance, so it takes more voltage.',
          'A thinner dielectric raises capacitance, so that layer takes less of the series voltage.',
          'The 3D bushing can show the foils. It does not replace the division.'
        ]
      },
      {
        title: 'the stress quotient this decision refuses to promote',
        paras: ['Average stress in a uniform gap is voltage divided by distance. Two teaching pairs are used so the quotient is visible. Neither pair is a test level.'],
        lines: [
          '50 kV across 20 mm gives ' + N.stress + ' kV/mm.',
          '100 kV across 40 mm gives the same ' + N.stress + ' kV/mm.',
          'Both are teaching quotients. A withstand is a demonstrated test. This page does not print one.'
        ]
      }
    ],
    formulas: [
      'Series string: voltage share is inverse to capacitance.',
      'A shorter foil lowers capacitance and raises that layer voltage.',
      'Average stress ' + N.stress + ' kV/mm = 50/20 = 100/40, a teaching quotient, not a withstand.'
    ],
    summary: [
      'OIP, RIP and RIS are different constructions.',
      'Series voltage follows the inverse of capacitance.',
      'Creepage follows the pollution class. The 110 kV example is a teaching total.'
    ],
    quiz: [
      { q: 'What do OIP, RIP and RIS name?', a: 'Three constructions: oil-impregnated paper, resin-impregnated paper and resin-impregnated synthetics. They are not one insulation.' },
      { q: 'A foil is cut shorter than the drawing. What happens to its voltage?', a: 'Area and capacitance fall, so that layer takes more of the series voltage. Charge is common, and voltage is charge over capacitance.' },
      { q: 'A dielectric is thinner than the drawing. What happens to its share?', a: 'Capacitance rises, so that layer takes less of the series voltage. The neighbouring layers take what it gave up.' },
      { q: 'Why is there no single creepage factor on this page?', a: 'Creepage depends on the pollution class at the site and on the selection standard the contract names. A single factor would hide that choice.' }
    ]
  },
  {
    n: 21, slug: 'practice', short: 'Series layer arithmetic',
    description: 'Practice on five series layers at a teaching 110 kV, with the half-capacitance layer taking the larger share of that voltage. Shares must sum by rounding.',
    learn: [
      'Add the reciprocals of five relative capacitances and get 6.',
      'Give each unit-capacitance layer 18.33 kV and the half-capacitance layer 36.67 kV at a teaching 110 kV.',
      'Show that the rounded shares return to 110 kV within 0.01 kV.'
    ],
    derivation: [
      'Five layers in series. Four have relative capacitance 1. One has relative capacitance 0.5. Charge is the same through a series string, and the voltage on a layer is charge divided by capacitance, so the small capacitance takes the most voltage. The sum of the reciprocals is 1 + 1 + 1 + 1 + 1/0.5. The last term is 2, so the sum is 6. The equivalent relative capacitance is 1/6. At a teaching total of 110 kV, each unit-capacitance layer has 110/6 = 18.33 kV. The half-capacitance layer has (110/6) / 0.5 = 36.67 kV. The 110 kV was chosen so the shares sum in a round way. It is not a test voltage, and it is not a level from IEC 60076-3.',
      'The check uses the rounded shares, not a fresh unrounded division. Four times 18.33 kV is 73.32 kV. 73.32 + 36.67 = 109.99 kV, which rounds to the 110 kV applied. The 0.01 kV is rounding of 18.33 and 36.67, not a measurement error and not a missing layer. Grading is the job of choosing the foil lengths so the capacitances, and therefore these voltages, are what the designer intended. A foil shorter than the drawing has less area and less capacitance, so it takes more than its share. A dielectric thinner than the drawing has higher capacitance, so that layer takes a smaller share of the series voltage. The same arithmetic is why ' + N.stress + ' kV/mm must stay a quotient: 50 divided by 20, and 100 divided by 40, with no withstand attached.'
    ],
    svg: {
      label: 'Five layers at a teaching 110 kV',
      lines: [L('Four layers at 18.33 kV'), L('Half-capacitance layer 36.67 kV', '#f5a623'), L('Rounded sum returns 110 kV', '#9fb0c4')],
      caption: 'Relative capacitances 1, 1, 1, 1 and 0.5. Sum of reciprocals = 6. The 110 kV is a teaching total, not a test level.'
    },
    tradeoff: [
      'Printing 18.33 kV and 36.67 kV looks more precise than the inputs deserve. The inputs are relative capacitances and a round 110 kV chosen for the lesson. Keeping one more digit would make 4 times 18.333 and 36.667 land closer to 110 before anyone rounds. The lesson rounds to two decimals and then shows the 0.01 kV gap on purpose. The trade-off is a clean pair of shares against a sum that is 109.99 kV until it is rounded back. Hiding the 0.01 kV teaches the reader that rounded parts always add to the original total. They do not.'
    ],
    decision: [
      'Publish the five shares as 18.33, 18.33, 18.33, 18.33 and 36.67 kV, and publish the sum 109.99 kV rounding to 110 kV. State that 110 kV is a teaching total. State that the half-capacitance layer holds 36.67 kV because series voltage is inverse to capacitance. Do not promote 18.33 kV into a layer test, and do not promote ' + N.stress + ' kV/mm into a withstand. The stress figure is 50/20 and also 100/40. The decision to accept a bushing still belongs to the bushing standard edition, the dissipation-factor instruction, and the pollution class.'
    ],
    mistakes: [
      'Giving the relative-capacitance 0.5 layer 18.33 kV, the same as a unit layer.',
      'Saying the thinner dielectric takes more voltage. It takes less of the series voltage.',
      'Treating 109.99 kV as a measurement miss. It is rounding of 18.33 and 36.67.'
    ],
    checks: [
      'Reciprocals: 1 + 1 + 1 + 1 + 2 = 6.',
      'Unit layer: 110/6 = 18.33 kV.',
      'Half-capacitance layer: 36.67 kV.',
      '4 times 18.33 + 36.67 = 109.99 kV, rounding to 110 kV.'
    ],
    examples: [
      {
        title: 'the half-capacitance layer',
        paras: ['Relative capacitances are 1, 1, 1, 1 and 0.5. Applied voltage is 110 kV only so the shares sum in a round way.'],
        lines: [
          'Sum of reciprocals = 6. Equivalent relative capacitance = 1/6.',
          'Unit layer: 110/6 = 18.33 kV.',
          'Half-capacitance layer: (110/6) / 0.5 = 36.67 kV.'
        ]
      },
      {
        title: 'the rounding check and the stress quotient',
        paras: ['The voltage check uses the printed two-decimal shares. The stress lines are a separate teaching quotient and are not layer voltages.'],
        lines: [
          '4 times 18.33 + 36.67 = 73.32 + 36.67 = 109.99 kV.',
          '109.99 kV rounds to the teaching 110 kV.',
          N.stress + ' kV/mm equals 50/20 and equals 100/40. It is not a withstand.'
        ]
      }
    ],
    formulas: [
      'Sum of reciprocals = 1 + 1 + 1 + 1 + 1/0.5 = 6.',
      '110/6 = 18.33 kV on a unit layer. (110/6)/0.5 = 36.67 kV on the half-capacitance layer.',
      '4 times 18.33 + 36.67 = 109.99 kV, which rounds to 110 kV.'
    ],
    summary: [
      'The small series capacitance takes the large voltage.',
      '18.33 kV and 36.67 kV are the teaching shares.',
      '109.99 kV is rounding. ' + N.stress + ' kV/mm is a different quotient, not a withstand.'
    ],
    quiz: [
      { q: 'Which layer takes 36.67 kV, and why?', a: 'The layer with relative capacitance 0.5. Series charge is common. Voltage is inverse to capacitance. (110/6)/0.5 = 36.67 kV.' },
      { q: 'What do four unit layers hold together?', a: '4 times 18.33 = 73.32 kV. With 36.67 kV the sum is 109.99 kV, which rounds to the teaching 110 kV.' },
      { q: 'The 110 kV is a test voltage from IEC 60076-3. True or false?', a: 'False. It was chosen so the shares sum in a round way. It is not a test level.' },
      { q: 'What is ' + N.stress + ' kV/mm?', a: 'The teaching quotient 50/20, which is also 100/40. It is an average in a uniform gap. It is not a withstand and not a layer voltage from the 110 kV example.' }
    ]
  },
  {
    n: 21, slug: 'review', short: 'Bushing grade review',
    description: 'A review of grading mistakes: a short foil given less voltage, a thin dielectric given more, and a teaching stress read as a withstand. Inverse shares.',
    learn: [
      'Catch a grading note that gives the short foil the smaller voltage.',
      'Catch a note that gives the thin dielectric the larger series share.',
      'Refuse a creepage factor and refuse ' + N.stress + ' kV/mm as a withstand.'
    ],
    derivation: [
      'The review recomputes the string before it reads the prose. Reciprocals 1 + 1 + 1 + 1 + 2 = 6. Unit share 110/6 = 18.33 kV. Half-capacitance share 36.67 kV. Sum of the rounded shares 109.99 kV, rounding to 110 kV. Any note that assigns 18.33 kV to the relative-capacitance 0.5 layer has inverted the rule. The reviewer then checks the words about geometry. A shorter foil has less area, less capacitance, and takes more voltage. A thinner dielectric raises capacitance and takes less of the series voltage. Those two sentences were reversed in earlier drafts of this course. The review exists so they stay in this direction. The 3D bushing can show the foils. It does not replace the division.',
      'Two further numbers are easy to promote and the review leaves them where they are. The test tap measures capacitance and dissipation factor. The acceptable change from the factory value is in the bushing standard edition or the manufacturer instruction. This page does not print a single percent for every construction. Creepage depends on the pollution class. The review rejects a millimetre-per-kilovolt written in place of that class, and it rejects any numeric creepage factor offered from memory. The figure ' + N.stress + ' kV/mm is 50/20 and also 100/40. It is a teaching quotient for a uniform gap. It is not a bushing withstand, not a layer voltage, and not a reason to accept the 36.67 kV share. Fire risk from a cover bushing is named so it is not forgotten. Causes of fire are not ranked, and no survey is quoted.'
    ],
    svg: {
      label: 'The grading review keeps the inverse share',
      lines: [L('Short foil: more voltage'), L('Thin dielectric: less voltage', '#f5a623'), L(N.stress + ' kV/mm is not a withstand', '#9fb0c4')],
      caption: 'A shorter foil takes more voltage. A thinner dielectric takes less of the series voltage. The stress quotient is not an acceptance test.'
    },
    tradeoff: [
      'A reviewer who rewrites the foil schedule in the meeting saves a cycle and can also invent a capacitance. The disciplined review sends the geometry back to the capacitance sum and signs only 18.33 kV, 36.67 kV and the 109.99 kV rounding check. That is slower. It keeps the teaching 110 kV from turning into a test level, and it keeps ' + N.stress + ' kV/mm from turning into a clearance rule. The trade-off is a shorter meeting against a bushing whose layer voltages no longer match the foils.'
    ],
    decision: [
      'Sign the five-layer example only as relative capacitances 1, 1, 1, 1 and 0.5 at a teaching 110 kV, with shares 18.33 kV and 36.67 kV and a rounded sum of 109.99 kV. Sign the direction of the two geometry rules: shorter foil, more voltage; thinner dielectric, less of the series voltage. Reject a universal creepage factor. Reject ' + N.stress + ' kV/mm as a withstand. Reject any ranking of fire causes. The bushing decision is then ready for the edition, the pollution class and the manufacturer instruction to fill the lines this page left open.'
    ],
    mistakes: [
      'Giving the shorter foil less voltage.',
      'Giving the thinner dielectric more of the series voltage.',
      'Calling ' + N.stress + ' kV/mm a withstand because 50/20 and 100/40 both equal it.'
    ],
    checks: [
      '36.67 kV sits on the relative capacitance 0.5.',
      '109.99 kV is explained as rounding.',
      'Creepage is a pollution class, with no numeric factor printed.',
      'The test-tap limit is left in the edition or the manufacturer instruction.'
    ],
    examples: [
      {
        title: 'the inverse-share check',
        paras: ['The reviewer points at the small capacitance and expects the large voltage. The teaching total is 110 kV.'],
        lines: [
          'Unit layers: 18.33 kV each.',
          'Half-capacitance layer: 36.67 kV.',
          '4 times 18.33 + 36.67 = 109.99 kV, rounding to 110 kV.'
        ]
      },
      {
        title: 'two quotients the review will not sign as limits',
        paras: ['The stress arithmetic and the creepage choice are both real. This page signs neither of them as an acceptance rule.'],
        lines: [
          N.stress + ' kV/mm = 50 kV / 20 mm = 100 kV / 40 mm.',
          'That quotient is an average in a uniform gap, not a withstand.',
          'Creepage stays with the pollution class. No creepage factor is printed.'
        ]
      }
    ],
    formulas: [
      'Voltage share is inverse to series capacitance.',
      '110/6 = 18.33 kV. (110/6)/0.5 = 36.67 kV. Sum of rounded shares = 109.99 kV.',
      N.stress + ' kV/mm = 50/20 = 100/40, teaching quotient only.'
    ],
    summary: [
      'The smallest capacitance takes the largest voltage.',
      'Shorter foil and thinner dielectric move the share in opposite directions.',
      'Creepage, dissipation factor and withstand stay outside this arithmetic.'
    ],
    quiz: [
      { q: 'A note says the short foil takes less voltage. What is wrong?', a: 'A shorter foil has less area and less capacitance. In a series string it takes more voltage, not less.' },
      { q: 'A note says the thin dielectric takes more of the series voltage. What is wrong?', a: 'A thinner dielectric raises capacitance. That layer takes less of the series voltage. The neighbours take a larger share.' },
      { q: 'Why does 109.99 kV still pass the check?', a: 'It is 4 times 18.33 + 36.67, the sum of the rounded shares. It rounds to the teaching 110 kV. The 0.01 kV is rounding, not a missing layer.' },
      { q: 'What is the test tap for?', a: 'Measuring capacitance and dissipation factor. The limit on the change from the factory value is in the bushing standard edition or the manufacturer instruction.' }
    ]
  },
  {
    n: 22, slug: 'decisions', short: 'Tap duty decisions',
    description: 'How a designer separates off-circuit taps from on-load taps, and which range, step and resistor this example is allowed to assume. The time stays open.',
    learn: [
      'Separate a de-energised tap-changer from an on-load tap-changer.',
      'Treat the example range, step and transition resistor as choices, not as a range limit.',
      'Leave the bridging time with the mechanism manufacturer.'
    ],
    derivation: [
      'A de-energised tap-changer, also called an off-circuit changer, is operated only with the transformer isolated. An on-load tap-changer changes taps while the unit carries current. It does that with a selector, which chooses the next tap without breaking current, and a diverter, which transfers the current. During the transfer a transition impedance bridges two taps so the load current is not interrupted and the taps are not shorted through a plain copper link. The impedance in this example is a resistor. Older designs used a reactor. Oil interruption and vacuum interruption are two ways to break the arc in the diverter. The duty, including the number of operations, is the manufacturer rating for that model. An automatic voltage regulator tells the mechanism when to step. It does not change the step voltage.',
      'The oil in an on-load compartment is switched in, so its dissolved gas is read against the guidance for that tap-changer design. It is not read, unchanged, against the main-tank mineral-oil guide. Mixing the two diagnoses condemns a healthy winding or misses a diverter problem. The range, the step and the resistor on the worked example are choices for the 11 kV winding of the running unit. Plus or minus 10 percent in 1.25 percent steps is that choice. It is not a maximum the changer is allowed to have, and it is not a limit this course invents. A contract can name a different range. This page records the choice and refuses to promote it.'
    ],
    svg: {
      label: 'Tap duty is chosen before the step voltage',
      lines: [L('Off-circuit: unit isolated'), L('On-load: selector and diverter', '#f5a623'), L('Range is an example choice', '#9fb0c4')],
      caption: 'Off-circuit and on-load are different duties. The plus or minus 10 percent range is this example, not a range limit.'
    },
    tradeoff: [
      'An on-load changer carries load through the tap change and needs a selector, a diverter, a transition resistor and a compartment whose gas is interpreted on its own. A de-energised changer is simpler and can be used only when the transformer is isolated. Choosing on-load because the last unit had it spends mechanism duty the enquiry may not need. Choosing off-circuit because the voltage looked familiar blocks a unit that must regulate while loaded. The trade-off is mechanism complexity against the operational need to move taps on load. The regulator decision is separate: it chooses when to step, and the step voltage stays the winding voltage times the step fraction.'
    ],
    decision: [
      'Record the duty first: isolated for a de-energised changer, or on load for a selector and a diverter. Record the example as plus or minus 10 percent in 1.25 percent steps on the 11 kV winding, with a 5 ohm transition resistor, and write that those three numbers are choices. Do not write them as a tap range limit. Leave the bridging time blank. The energy in the resistor is the circulating current, the resistance, and the time the mechanism actually bridges. Inventing that time leaves the arithmetic and starts fiction. Leave diverter-gas interpretation with the guidance for that tap-changer design.'
    ],
    mistakes: [
      'Operating a de-energised changer while the unit carries load.',
      'Reading plus or minus 10 percent as the maximum range a changer may have.',
      'Using main-tank gas guidance unchanged on the diverter compartment.'
    ],
    checks: [
      'Off-circuit and on-load are named as different duties.',
      'The range, the step and the 5 ohm resistor are labelled as example choices.',
      'No maximum tap range is invented.',
      'Bridging time is blank, waiting for the mechanism.'
    ],
    examples: [
      {
        title: 'what the example is allowed to assume',
        paras: ['The running unit winding in this example is 11 kV. The range, the step and the resistor are choices written beside that winding. They are not taken from a range table.'],
        lines: [
          'Choice: plus or minus 10 percent in 1.25 percent steps.',
          'Choice: transition resistor 5 ohm.',
          'Open: the milliseconds the mechanism actually bridges.'
        ]
      },
      {
        title: 'two oil volumes with two gas readings',
        paras: ['The main tank and the on-load compartment are different oils for interpretation, even when both are mineral oil.'],
        lines: [
          'Main-tank gas follows the main-tank guide edition.',
          'Diverter gas follows the guidance for that tap-changer design.',
          'Normal switching generates gas in the diverter. That gas is not a winding verdict.'
        ]
      }
    ],
    formulas: [
      'Steps each side = range percent / step percent, for the range and step the example chose.',
      'Step voltage = step fraction times winding voltage. The result is used only as that step voltage.',
      'Circulating current = step voltage / transition resistance, during the bridge. The time stays with the mechanism.'
    ],
    summary: [
      'De-energised means isolated. On-load means selector and diverter.',
      'Plus or minus 10 percent is this example, not a range limit.',
      'Diverter gas is not read with the main-tank guide.'
    ],
    quiz: [
      { q: 'What does a de-energised tap-changer require that an on-load changer does not?', a: 'The transformer isolated. An on-load changer transfers current while the unit carries load, through a selector and a diverter.' },
      { q: 'Is plus or minus 10 percent a tap range limit?', a: 'No. It is the range chosen for this example, with 1.25 percent steps and a 5 ohm resistor. A contract can name a different range. This page does not invent a maximum.' },
      { q: 'What does the automatic voltage regulator change?', a: 'It tells the mechanism when to step. It does not change the step voltage. Step voltage is the step fraction times the winding voltage.' },
      { q: 'Can main-tank gas guidance be used unchanged on the diverter compartment?', a: 'No. The diverter generates gas in normal switching. The interpretation has to be the one for that tap-changer design.' }
    ]
  },
  {
    n: 22, slug: 'practice', short: 'Tap step arithmetic',
    description: 'Practice counting 17 positions from a stated range and step, then the step voltage and the circulating current in a stated resistor. It is an example only.',
    learn: [
      'Count 8 steps each side of the principal tap, and 17 positions in all.',
      'Compute the step voltage as 0.0125 times 11000 V and call that result only a step voltage.',
      'Divide that step voltage by 5 ohm and call the current a circulating current during the bridge.'
    ],
    derivation: [
      'The example range is 10 percent each side of the principal tap, and the example step is 1.25 percent. Steps each side are 10 / 1.25 = 8. Positions are the 8 above, the 8 below, and the principal tap: 8 + 8 + 1 = 17. Voltage at plus 10 percent of 11 kV is 11000 times 1.10 = 12100 V. Voltage at minus 10 percent is 11000 times 0.90 = 9900 V. Those two voltages are the ends of this example range. They are not a capability limit of every changer. The step voltage is 0.0125 times 11000 = ' + N.stepV + ' V. ' + N.stepV + ' is the course string for that step voltage. It is used only as the voltage across the transition resistor while two taps are bridged.',
      'The circulating current in the example resistor is that step voltage divided by 5 ohm: ' + N.stepV + ' / 5 = ' + N.circ + ' A. ' + N.circ + ' is the course string for that current. It is the current in the resistor during the bridge. It is not a continuous winding rating, and it is not a tap range. The energy is that current, the 5 ohm, and the time the mechanism actually bridges. This page does not have that time, so it does not print an energy. ' + N.circ + ' A is the same order as the high-voltage winding current of the running unit, ' + N.ihvW + ' A. That nearness is a coincidence of the 5 ohm and the ' + N.stepV + ' V chosen here. It is not a design rule, and the two currents are not equal. The 3D model can show the selector and the diverter. The resistor value is still this calculation.'
    ],
    svg: {
      label: 'Seventeen positions and the example resistor current',
      lines: [L('8 + 8 + 1 = 17 positions'), L('Step voltage ' + N.stepV + ' V', '#f5a623'), L(N.circ + ' A through 5 ohm', '#9fb0c4')],
      caption: 'The range, the 1.25 percent step and the 5 ohm resistor are choices. ' + N.stepV + ' V is the step voltage. ' + N.circ + ' A is the circulating current while the taps are bridged.'
    },
    tradeoff: [
      'A finer step means more positions and a smaller step voltage, so the circulating current in a given resistor falls. A coarser step means fewer positions and a larger step voltage, so the same resistor carries more current during the bridge. The example fixes both the 1.25 percent step and the 5 ohm so the arithmetic can be checked. Changing either number changes ' + N.stepV + ' or ' + N.circ + '. The trade-off on a real mechanism is regulation smoothness against resistor duty and the number of positions. This page does not pick a winner. It shows one stated combination and stops before inventing the bridging time that would turn current into energy.'
    ],
    decision: [
      'Publish 17 positions, 12100 V, 9900 V, step voltage ' + N.stepV + ' V and circulating current ' + N.circ + ' A for this example only. Use ' + N.stepV + ' only as 0.0125 times 11000. Use ' + N.circ + ' only as that step voltage divided by 5 ohm, and only for the bridging interval. Do not use either string as a range limit or as the high-voltage winding current. The winding current remains ' + N.ihvW + ' A. State that the match in order of magnitude is a coincidence. Leave the bridging time with the manufacturer of the mechanism.'
    ],
    mistakes: [
      'Using ' + N.stepV + ' V as a maximum tap voltage rather than as the step voltage.',
      'Using ' + N.circ + ' A as the high-voltage winding current. That current is ' + N.ihvW + ' A.',
      'Inventing the bridging milliseconds so the resistor energy can be printed.'
    ],
    checks: [
      '10 / 1.25 = 8 steps each side, and 8 + 8 + 1 = 17.',
      '12100 V and 9900 V are plus and minus 10 percent of 11000 V.',
      'Step voltage is ' + N.stepV + ' V from 0.0125 times 11000.',
      'Circulating current is ' + N.circ + ' A from ' + N.stepV + ' / 5, with the time still open.'
    ],
    examples: [
      {
        title: '17 positions and the two end voltages',
        paras: ['The principal tap is the 11 kV point of this example. The steps are equal 1.25 percent choices on either side.'],
        lines: [
          'Steps each side: 10 / 1.25 = 8.',
          'Positions: 8 + 8 + 1 = 17.',
          'Ends of the example range: 12100 V and 9900 V.'
        ]
      },
      {
        title: 'step voltage and circulating current',
        paras: ['Both results use the course strings. Both exist for the bridging interval of this example. The winding current is a different current.'],
        lines: [
          'Step voltage: 0.0125 times 11000 = ' + N.stepV + ' V.',
          'Circulating current: ' + N.stepV + ' / 5 = ' + N.circ + ' A.',
          'High-voltage winding current of the running unit: ' + N.ihvW + ' A. The nearness to ' + N.circ + ' A is a coincidence.'
        ]
      }
    ],
    formulas: [
      'Positions = steps above + steps below + the principal tap = 17 in this example.',
      'Step voltage = 0.0125 times 11000 = ' + N.stepV + ' V.',
      'Circulating current = ' + N.stepV + ' / 5 ohm = ' + N.circ + ' A, during the bridge only.'
    ],
    summary: [
      'Seventeen positions come from eight steps each side plus the principal tap.',
      N.stepV + ' V is the step voltage. ' + N.circ + ' A is the resistor current during the bridge.',
      'The bridging time is not on this page.'
    ],
    quiz: [
      { q: 'How many positions does plus or minus 10 percent in 1.25 percent steps give?', a: '17. Eight steps each side is 10/1.25, plus the principal tap.' },
      { q: 'What is the step voltage on the 11 kV winding?', a: '0.0125 times 11000 = ' + N.stepV + ' V. That string is only the step voltage of this example.' },
      { q: 'What current circulates through 5 ohm at that step voltage?', a: N.circ + ' A. ' + N.stepV + ' / 5 = ' + N.circ + '. The energy also needs the bridging time from the mechanism. This page does not have that time.' },
      { q: N.circ + ' A is near the high-voltage winding current. Is that a design rule?', a: 'No. It is a coincidence of the 5 ohm and the ' + N.stepV + ' V chosen here. The winding current is ' + N.ihvW + ' A. The two are not set equal.' }
    ]
  },
  {
    n: 22, slug: 'review', short: 'Tap duty review',
    description: 'A review of tap-changer mistakes: an invented bridging time, a range treated as a limit, and diverter gas read as main-tank gas. Ask the maker for time.',
    learn: [
      'Re-check 17 positions, the step voltage and the circulating current against the stated choices.',
      'Reject an invented bridging time and an invented tap-range limit.',
      'Keep diverter oil on the tap-changer guidance, not on the main-tank guide.'
    ],
    derivation: [
      'The review repeats the arithmetic in the order the lesson fixed it. 10 / 1.25 = 8. 8 + 8 + 1 = 17. 11000 times 1.10 = 12100. 11000 times 0.90 = 9900. 0.0125 times 11000 = ' + N.stepV + ' V. ' + N.stepV + ' / 5 = ' + N.circ + ' A. Any sheet that uses ' + N.stepV + ' for a purpose other than the step voltage, or ' + N.circ + ' for a purpose other than the circulating current in the 5 ohm resistor during the bridge, has left the lesson. A sheet that then multiplies ' + N.circ + ' by an invented number of milliseconds has created an energy the mechanism did not supply. The reviewer asks for the mechanism time and leaves the energy blank until it arrives.',
      'The language around the numbers is the rest of the review. Plus or minus 10 percent is the example range. A sentence that calls it the maximum permitted range has invented a limit. The de-energised changer still requires the transformer to be isolated. The on-load changer still needs the selector and the diverter. Diverter gas still follows the tap-changer guidance. The nearness of ' + N.circ + ' A to ' + N.ihvW + ' A is still a coincidence of this 5 ohm and this step voltage. The review signs the five numerical results for the stated choices and signs nothing else. The 3D model remains a picture of the selector and the diverter. It does not contain the resistor energy.'
    ],
    svg: {
      label: 'What the tap review will sign',
      lines: [L('Signs: 17 positions'), L('Signs: ' + N.stepV + ' V and ' + N.circ + ' A', '#f5a623'), L('Open: bridging time', '#9fb0c4')],
      caption: 'Seventeen positions, the step voltage and the circulating current can be signed for this example. The bridging time stays with the mechanism.'
    },
    tradeoff: [
      'Publishing a round bridging time makes the resistor energy easy to quote and impossible to defend. Waiting for the mechanism data leaves a blank on the sheet. The review trade-off is the blank. A blank bridging time is the correct result when the manufacturer has not spoken. Filling it teaches a millisecond count the next reader will copy onto a different mechanism. The same trade-off applies to the range: writing the example plus or minus 10 percent as a limit makes the sheet look complete and makes the next contract inherit a number it never chose.'
    ],
    decision: [
      'Sign 17 positions, 12100 V, 9900 V, ' + N.stepV + ' V and ' + N.circ + ' A, each with the job the lesson gave it. ' + N.stepV + ' is the step voltage from 0.0125 times 11000. ' + N.circ + ' is ' + N.stepV + ' divided by 5 ohm during the bridge. Reject an energy that needed an invented time. Reject a sentence that turns the example range into a tap range limit. Reject a diverter-gas reading taken from the main-tank guide. Reject any claim that ' + N.circ + ' A was chosen to match ' + N.ihvW + ' A.'
    ],
    mistakes: [
      'Inventing the bridging time.',
      'Promoting the example plus or minus 10 percent into a range limit.',
      'Setting ' + N.circ + ' equal to the winding current ' + N.ihvW + ' A.'
    ],
    checks: [
      'Position count is 8 + 8 + 1.',
      'Step voltage and circulating current use ' + N.stepV + ' and ' + N.circ + ' only in those roles.',
      'Bridging time is still blank.',
      'Diverter gas and main-tank gas are different readings.'
    ],
    examples: [
      {
        title: 'the five numbers the review repeats',
        paras: ['Each number has one job. The review fails if a number is reused for a second job.'],
        lines: [
          '17 positions, from 8 + 8 + 1.',
          'Step voltage ' + N.stepV + ' V, from 0.0125 times 11000.',
          'Circulating current ' + N.circ + ' A, from ' + N.stepV + ' / 5, bridge interval only.'
        ]
      },
      {
        title: 'a coincidence that must stay labelled',
        paras: ['The resistor current and the high-voltage winding current of the 1000 kVA unit land in the same order of magnitude for these choices.'],
        lines: [
          'Resistor current during the bridge: ' + N.circ + ' A.',
          'Winding current: ' + N.ihvW + ' A.',
          'The nearness is a coincidence of 5 ohm and ' + N.stepV + ' V. It is not a design rule.'
        ]
      }
    ],
    formulas: [
      'Steps each side = 10 / 1.25 = 8. Positions = 17.',
      'Step voltage = ' + N.stepV + ' V. Circulating current = ' + N.circ + ' A.',
      'Energy needs the mechanism bridging time, which this page does not invent.'
    ],
    summary: [
      'Sign the position count, the end voltages, the step voltage and the circulating current.',
      'Leave the bridging time blank.',
      'Do not turn the example range into a limit.'
    ],
    quiz: [
      { q: 'Which strings may the review sign, and as what?', a: N.stepV + ' V as the step voltage, and ' + N.circ + ' A as the circulating current in 5 ohm during the bridge. Not as a range limit and not as a winding rating.' },
      { q: 'Why is resistor energy absent?', a: 'Energy needs the bridging time. That time belongs to the mechanism. A lesson that invents the milliseconds has left the arithmetic.' },
      { q: 'Voltage at plus 10 percent and at minus 10 percent of 11 kV?', a: '12100 V and 9900 V. Those are the ends of this example range. They are not a universal changer limit.' },
      { q: 'What fails if diverter gas is read on the main-tank guide?', a: 'Normal switching gas can be read as a winding problem, or a diverter problem can be missed. The interpretation has to match the compartment.' }
    ]
  },
  {
    n: 23, slug: 'decisions', short: 'Impulse share decisions',
    description: 'How a designer reads the first instant of a grounded-neutral surge, and which share belongs to the line end turns in the teaching model. U stays unnamed.',
    learn: [
      'Contrast the initial capacitive distribution with the final linear distribution.',
      'Read the sinh ratio as the voltage still remaining, and the diagram share as one minus that remainder.',
      'Leave the surge voltage U with the edition that assigns it to the highest voltage for equipment.'
    ],
    derivation: [
      'A lightning impulse rises so quickly that the winding inductance does not yet carry the current. The first distribution is set by the series capacitance from turn to turn and the capacitance from the winding to ground. Their ratio is written alpha = square root of ground capacitance over series capacitance. A large alpha means the line end turns hold a large share of the surge at that first instant. After the transient dies, a grounded-neutral winding settles to a linear distribution: each fraction of the turns holds that fraction of the voltage. The oscillation between those two distributions is what the line end insulation has to survive. The decision at this stage is to keep those two distributions separate, and to keep U unnamed.',
      'For a uniform winding with a grounded neutral, the teaching expression for the initial voltage, with x the fraction of the winding measured from the line end, is u/U = sinh(alpha times (1 - x)) / sinh(alpha). It is a lumped model. A real winding is not perfectly uniform, and a design office computes the transient. The model is here because it makes the line end concentration visible without inventing a test voltage. The sinh ratio at a point is the voltage still remaining there, as a fraction of U. The share held by the turns between the line and that point is one minus the remainder. A diagram that prints the share is not printing the sinh ratio. Saying the two are equal was the earlier error. This decision keeps them apart before any number is attached.'
    ],
    svg: {
      label: 'Remainder and share are different readings',
      lines: [L('x is measured from the line'), L('u/U is the remainder', '#f5a623'), L('Share is 1 minus u/U', '#9fb0c4')],
      caption: 'The sinh ratio is the voltage remaining at x. The share held by the turns from the line to x is one minus that remainder. U is not chosen here.'
    },
    tradeoff: [
      'Interleaving, a static ring or a shield raises series capacitance and lowers alpha. The initial distribution moves closer to the final linear one, and the line end share falls. The winding is harder to build. Leaving the series capacitance small keeps a simple disc and concentrates the first instant of the surge on the line end turns. The trade-off is build complexity against line end stress in the teaching model. Neither choice cancels the impulse. The line end turns are still designed for the test, and the test voltage is still the one in the standard table for the highest voltage for equipment in the contract. This lesson does not choose that voltage.'
    ],
    decision: [
      'Adopt the grounded-neutral uniform-winding model, with x measured from the line end, and with u/U equal to the sinh ratio. Decide that any diagram of the line end share prints one minus that ratio, not the ratio itself. Decide that alpha falls when series capacitance rises, so doubling series capacitance divides alpha by the square root of 2. Leave U as U. The edition of IEC 60076-3 assigns the impulse test to the highest voltage for equipment, and this page does not print that table. The decision is a distribution model, not a choice of test level.'
    ],
    mistakes: [
      'Reading the sinh ratio as the share drawn on the diagram.',
      'Measuring x from the neutral. In this model x starts at the line end.',
      'Letting the model choose the impulse test voltage.'
    ],
    checks: [
      'Alpha is the square root of ground capacitance over series capacitance.',
      'The sinh ratio is labelled as the remainder.',
      'The diagram share is labelled as one minus the remainder.',
      'U is unnamed.'
    ],
    examples: [
      {
        title: 'what the first instant is allowed to decide',
        paras: ['The model distributes a voltage U. It does not select U. The final distribution of a grounded neutral is linear after the transient dies.'],
        lines: [
          'Initial distribution: capacitive, set by alpha.',
          'Final distribution: each fraction of the turns holds that fraction of U.',
          'The test voltage that belongs to the highest voltage for equipment stays in the edition.'
        ]
      },
      {
        title: 'the two readings at one point',
        paras: ['At any x the formula returns the remaining voltage. The turns already passed, from the line to that x, hold the rest.'],
        lines: [
          'Remainder at x: sinh(alpha times (1 - x)) / sinh(alpha).',
          'Share from the line to x: 1 minus that remainder.',
          'A diagram of the share prints the second line.'
        ]
      }
    ],
    formulas: [
      'alpha = square root of (ground capacitance / series capacitance).',
      'u/U = sinh(alpha times (1 - x)) / sinh(alpha), x from the line end.',
      'Share held from the line to x = 1 minus u/U. The diagram share is that difference.'
    ],
    summary: [
      'The first instant is capacitive. The final grounded-neutral distribution is linear.',
      'The sinh ratio is the remainder. The line end share is one minus the remainder.',
      'U stays with the edition.'
    ],
    quiz: [
      { q: 'What is alpha?', a: 'The square root of ground capacitance over series capacitance. A large alpha concentrates the first instant of the surge at the line end.' },
      { q: 'What does the sinh ratio represent?', a: 'The voltage still remaining at that x, as a fraction of U. It is not the share held by the turns between the line and x.' },
      { q: 'What does the diagram print for those turns?', a: 'One minus the sinh ratio. That difference is the share. The diagram share and the sinh ratio are different numbers.' },
      { q: 'Does the formula set the impulse test voltage?', a: 'No. It distributes a voltage U that the edition assigns to the highest voltage for equipment. This lesson does not choose U.' }
    ]
  },
  {
    n: 23, slug: 'practice', short: 'Line end arithmetic',
    description: 'Practice at alpha 10 and at the alpha after series capacitance doubles, separating the remaining voltage from the line end share. The two figures differ.',
    learn: [
      'At alpha 10 and x = 0.1, read the sinh ratio as the remaining fraction.',
      'Subtract that remainder from 1 to get the share held by the first 10 percent of the turns.',
      'Repeat the subtraction after series capacitance doubles and alpha falls by the square root of 2.'
    ],
    derivation: [
      'Alpha is stated as 10. At 10 percent of the winding from the line, x = 0.1, so alpha times (1 - x) = 9. The teaching ratio is sinh(9) / sinh(10) = ' + N.u10 + '. That string is the remaining voltage, u/U, at x = 0.1. The first 10 percent of the turns therefore holds 1 minus ' + N.u10 + ', which is ' + N.hold10 + ' of the surge at that first instant. ' + N.hold10 + ' is the share. ' + N.u10 + ' is the remainder. They add to 1, and they are not interchangeable. On the final distribution those same turns hold 0.10 of U. The initial share ' + N.hold10 + ' is much larger than 0.10, which is why the line end insulation sees the oscillation between the two distributions.',
      'Interleaving, a static ring or a shield raises series capacitance. If series capacitance doubles, alpha falls by the square root of 2, from 10 to ' + N.alpha2 + '. Alpha does not double. The same point then sits at a remainder u/U = ' + N.u10b + ', so the first 10 percent holds ' + N.hold10b + ' of U. The drop from ' + N.hold10 + ' to ' + N.hold10b + ' is why interleaving is used on high-voltage disc windings. It moves the initial distribution closer to the final one. It does not cancel the impulse. The diagram that shows ' + N.hold10 + ' and ' + N.hold10b + ' is showing shares. The sinh ratios on that diagram, if they are printed at all, are ' + N.u10 + ' and ' + N.u10b + '. U itself remains unnamed.'
    ],
    svg: {
      label: 'Line end share before and after series capacitance doubles',
      lines: [L('Remainder ' + N.u10 + ' of U'), L('First 10% holds ' + N.hold10, '#f5a623'), L('New share ' + N.hold10b, '#9fb0c4')],
      caption: 'At alpha = 10 and x = 0.1 the sinh ratio is the remainder ' + N.u10 + '. The share is ' + N.hold10 + '. After series capacitance doubles, alpha is ' + N.alpha2 + ', the remainder is ' + N.u10b + ' and the share is ' + N.hold10b + '.'
    },
    tradeoff: [
      'Doubling series capacitance buys a fall in the line end share from ' + N.hold10 + ' to ' + N.hold10b + ' in this model, and it costs a more elaborate winding. Stopping at alpha 10 leaves ' + N.hold10 + ' of the surge on the first tenth of the turns at the first instant, against 0.10 on the final distribution. The trade-off is visible only if the share and the remainder stay labelled. If someone plots ' + N.u10 + ' as though it were the share, the interleaving looks weaker than it is, because ' + N.u10 + ' is the smaller remainder, not the large line end share. The arithmetic is cheap. Misnaming the share reverses the design conversation.'
    ],
    decision: [
      'Publish four strings and their jobs. At alpha 10 and x = 0.1 the remainder is ' + N.u10 + ' and the share is ' + N.hold10 + '. After series capacitance doubles, alpha is ' + N.alpha2 + ', the remainder is ' + N.u10b + ' and the share is ' + N.hold10b + '. State that the diagram shares are ' + N.hold10 + ' and ' + N.hold10b + '. State that the sinh ratios are the remainders. Do not choose U. Do not describe interleaving as cancelling the impulse. The line end turns are still designed for the test the edition assigns.'
    ],
    mistakes: [
      'Saying the diagram share equals the sinh ratio. The share is ' + N.hold10 + '. The ratio is the remainder ' + N.u10 + '.',
      'Doubling alpha when series capacitance doubles. Alpha becomes ' + N.alpha2 + '.',
      'Comparing the initial share with the final 0.10 and then cancelling the impulse in words.'
    ],
    checks: [
      'sinh(9) / sinh(10) is printed as ' + N.u10 + ', the remainder.',
      '1 minus that remainder is ' + N.hold10 + ', the share.',
      'Doubled series capacitance gives alpha ' + N.alpha2 + ', remainder ' + N.u10b + ', share ' + N.hold10b + '.',
      'U is still unnamed.'
    ],
    examples: [
      {
        title: 'alpha 10 at one tenth of the winding',
        paras: ['x = 0.1 from the line end. Alpha = 10 is stated. U is left as U.'],
        lines: [
          'Remainder u/U = sinh(9) / sinh(10) = ' + N.u10 + '.',
          'Share of the first 10 percent = 1 minus ' + N.u10 + ' = ' + N.hold10 + '.',
          'Final distribution share of those turns = 0.10 of U.'
        ]
      },
      {
        title: 'series capacitance doubled',
        paras: ['Doubling series capacitance divides alpha by the square root of 2. The new figures are a remainder and a share, in that order.'],
        lines: [
          'New alpha = 10 / square root of 2 = ' + N.alpha2 + '.',
          'New remainder at x = 0.1 = ' + N.u10b + '.',
          'New share of the first 10 percent = ' + N.hold10b + '.'
        ]
      }
    ],
    formulas: [
      'At alpha = 10 and x = 0.1, the remainder is ' + N.u10 + '.',
      'The share held by the first 10 percent is ' + N.hold10 + ', which is 1 minus ' + N.u10 + '.',
      'After series capacitance doubles, alpha = ' + N.alpha2 + ', remainder = ' + N.u10b + ', share = ' + N.hold10b + '.'
    ],
    summary: [
      'The sinh ratio ' + N.u10 + ' is the voltage still remaining.',
      'The first 10 percent holds ' + N.hold10 + ' at the first instant.',
      'Doubling series capacitance moves that share to ' + N.hold10b + ' and does not cancel the impulse.'
    ],
    quiz: [
      { q: 'At alpha = 10, what fraction of U remains at x = 0.1?', a: 'sinh(9) / sinh(10) = ' + N.u10 + '. That is the remainder. The first tenth holds ' + N.hold10 + ' of the surge at that first instant.' },
      { q: 'What does doubling series capacitance do to alpha?', a: 'Divides alpha by the square root of 2. 10 / square root of 2 = ' + N.alpha2 + '. The line end share falls from ' + N.hold10 + ' to ' + N.hold10b + ' in this model.' },
      { q: 'Why is ' + N.u10 + ' not the height of the share diagram?', a: 'The diagram share is 1 minus the sinh ratio, which is ' + N.hold10 + '. ' + N.u10 + ' is the voltage still remaining at x = 0.1.' },
      { q: 'Interleaving cancels the impulse. True or false?', a: 'False. It moves the initial distribution closer to the final one by raising series capacitance. The line end turns are still designed for the test. This page does not choose the test voltage.' }
    ]
  },
  {
    n: 23, slug: 'review', short: 'Impulse share review',
    description: 'A review of impulse mistakes: the sinh ratio read as the diagram share, a doubled alpha, and a test voltage this model does not set. U stays unnamed here.',
    learn: [
      'Recompute the remainder and the share at alpha 10 before accepting a diagram.',
      'Check that doubled series capacitance produced ' + N.alpha2 + ', not 20.',
      'Confirm that U is still unnamed.'
    ],
    derivation: [
      'A reviewer who looks only at the picture will sign the wrong fraction if the picture was labelled with the sinh ratio. The check is arithmetic. At alpha 10 and x = 0.1, sinh(9) / sinh(10) = ' + N.u10 + '. That is the remaining voltage. One minus ' + N.u10 + ' = ' + N.hold10 + '. That is the share the first 10 percent holds. The two strings add to 1. If the diagram prints ' + N.hold10 + ', the caption may say so, and it must not say that ' + N.hold10 + ' equals the sinh ratio. If the diagram prints ' + N.u10 + ', it is a remainder diagram. The earlier mistake was to use one label for both. The review keeps a single job for each string. On the final distribution the same turns hold 0.10. The gap between ' + N.hold10 + ' and 0.10 is the point of the model.',
      'The second check is the direction alpha moves. Raising series capacitance lowers alpha. Doubling series capacitance divides alpha by the square root of 2 and produces ' + N.alpha2 + ', with remainder ' + N.u10b + ' and share ' + N.hold10b + '. A sheet that prints alpha = 20 after that change has inverted the square root. A sheet that says the impulse is gone because the share fell has overclaimed. The share fell from ' + N.hold10 + ' to ' + N.hold10b + ' inside a teaching model of a uniform winding. The design office still computes the real transient. The edition still assigns U. The review signs the four strings and the sentence that U is unnamed. It does not sign a basic insulation level.'
    ],
    svg: {
      label: 'The review separates the sinh ratio from the share',
      lines: [L('Diagram share ' + N.hold10), L('Sinh ratio ' + N.u10, '#f5a623'), L('Those two differ', '#9fb0c4')],
      caption: 'The diagram share of the first 10 percent is ' + N.hold10 + '. The sinh ratio at x = 0.1 is the remainder ' + N.u10 + '. They are not the same reading.'
    },
    tradeoff: [
      'A single number on the figure is easier to remember and easier to misuse. Printing both ' + N.u10 + ' and ' + N.hold10 + ', with the words remainder and share, takes more space and survives a review. The same choice appears after the capacitance change: ' + N.u10b + ' beside ' + N.hold10b + '. The trade-off is a crowded figure against a figure that cannot be quoted backwards. This course keeps both numbers. A reviewer who deletes the remainder to simplify the slide has recreated the mistake the slide was drawn to prevent.'
    ],
    decision: [
      'Accept the impulse page only when the remainder ' + N.u10 + ' and the share ' + N.hold10 + ' are both present and labelled, and when the doubled-capacitance case shows alpha ' + N.alpha2 + ', remainder ' + N.u10b + ' and share ' + N.hold10b + '. Reject a diagram whose share label equals the sinh ratio. Reject alpha = 20 as the result of doubling series capacitance. Reject any numerical choice of U. The line end insulation is still designed for the test. The test voltage remains the table in the edition for the highest voltage for equipment named in the contract.'
    ],
    mistakes: [
      'Equating the diagram share with the sinh ratio.',
      'Raising alpha when series capacitance rises.',
      'Printing a test voltage the model never contained.'
    ],
    checks: [
      N.u10 + ' is labelled remainder and ' + N.hold10 + ' is labelled share.',
      'The two add to 1, within the three-decimal print.',
      'The second alpha is ' + N.alpha2 + ', not 20.',
      'No impulse test level is printed.'
    ],
    examples: [
      {
        title: 'the pair a reviewer reads off the figure',
        paras: ['The figure for alpha 10 may show either reading if the words are right. It may not show one number under the other name.'],
        lines: [
          'Remainder: ' + N.u10 + '.',
          'Share of the first 10 percent: ' + N.hold10 + '.',
          'Final share of the same turns: 0.10 of U.'
        ]
      },
      {
        title: 'the pair after series capacitance doubles',
        paras: ['The second figure uses the same rule. The share is still one minus the remainder. Alpha has fallen.'],
        lines: [
          'Alpha: ' + N.alpha2 + '.',
          'Remainder: ' + N.u10b + '.',
          'Share: ' + N.hold10b + '.'
        ]
      }
    ],
    formulas: [
      'Remainder at alpha 10, x = 0.1: ' + N.u10 + '. Share: ' + N.hold10 + '.',
      'alpha after series capacitance doubles: ' + N.alpha2 + '.',
      'New remainder ' + N.u10b + '. New share ' + N.hold10b + '. U is not in this list.'
    ],
    summary: [
      'Sign the remainder and the share as different strings.',
      'Sign the fall in alpha when series capacitance doubles.',
      'Leave the test voltage in the edition.'
    ],
    quiz: [
      { q: 'What must a diagram of the first 10 percent show if it claims to be the share?', a: N.hold10 + ' at alpha 10. The sinh ratio ' + N.u10 + ' is the remainder, not that share.' },
      { q: 'What is wrong with alpha = 20 after series capacitance doubles?', a: 'Doubling series capacitance divides alpha by the square root of 2. The new alpha is ' + N.alpha2 + '.' },
      { q: 'What do ' + N.u10 + ' and ' + N.hold10 + ' add to?', a: '1, within the three-decimal print. They are a remainder and the share that remains when the remainder is removed.' },
      { q: 'What does the review refuse to add?', a: 'A value for U. The formula distributes U. The edition assigns the impulse test to the highest voltage for equipment. This page does not choose it.' }
    ]
  },
  {
    n: 24, slug: 'decisions', short: 'Fire and bund choices',
    description: 'How a designer keeps fire behaviour and spill containment as two lines, and which site rule fixes the bund in this example. Rain stays outside this sum.',
    learn: [
      'Keep fire behaviour and spill containment as separate specification lines.',
      'Size the example bund only for the site rule that was actually written.',
      'Refuse to rank fire causes, quote a survey, or assign a probability.'
    ],
    derivation: [
      'The fire point of the liquid changes how a fire can start and how it behaves. Mineral oil, natural ester, synthetic ester and silicone liquid are different products with different specifications. IEC 60296 specifies mineral insulating oils. Ester liquids have their own specifications. Choosing a higher fire point does not, by itself, contain a spill, and it does not let a temperature-rise design that was calculated for mineral oil travel onto another liquid without being reopened. Containment, whether a bund, a tank or an oil-water separator, answers where the liquid goes if it leaves the transformer. The decision is to write both lines. This page does not rank causes of fire, does not quote a survey, and does not invent a probability.',
      'Nitrogen injection, water deluge and pressure relief are different actions. Pressure relief limits tank pressure. A deluge is a fire-protection system designed for the site. Nitrogen injection tries to limit oxygen. Each one is sized by its supplier against the site rule. Naming the systems is the decision this chapter is allowed to take. Sizing a nozzle or a nitrogen cylinder is not. The bund decision is equally narrow. The site rule in the example says the bund must hold the full oil volume. That is this example rule, not a claim about every fire code. Rain, firefighting water and freeboard join the bund only if that same rule says they do.'
    ],
    svg: {
      label: 'Fire behaviour and containment are separate lines',
      lines: [L('Fire point: how it behaves'), L('Bund: where a spill goes', '#f5a623'), L('Expansion is a third line', '#9fb0c4')],
      caption: 'Fire behaviour, spill containment and thermal expansion answer three different questions. The example bund follows one stated site rule.'
    },
    tradeoff: [
      'A higher fire point can be the right liquid and still leave a spill to be contained. Specifying the liquid and omitting the bund saves a civil line and leaves the site without an answer for where the oil goes. Specifying a bund sized for mineral oil and then changing the liquid without reopening the thermal design saves a calculation and misstates the temperatures. The trade-off is a shorter specification against two lines that will be argued on site. This course writes both lines and stops. It does not trade a probability of ignition for a smaller bund, because it does not assign that probability.'
    ],
    decision: [
      'Write fire behaviour and containment as two sentences. Name IEC 60296 when the liquid is mineral oil, and name the ester specification when the liquid is an ester. Adopt, for this example only, the site rule that the bund holds the full 800 L, which is 0.800 cubic metres. Leave rain, firefighting water and freeboard off that figure. Keep the thermal expansion of the same 800 L on the conservator line, not on the bund. Leave nozzle size and nitrogen-cylinder size with the supplier. Do not rank causes of fire and do not quote a survey.'
    ],
    mistakes: [
      'Treating a higher fire point as a reason to delete the bund.',
      'Copying a mineral-oil thermal design onto an ester without saying so.',
      'Ranking causes of fire or attaching a probability this page does not have.'
    ],
    checks: [
      'Fire behaviour and containment are two sentences.',
      'The liquid specification is named.',
      'The bund rule is quoted as this example rule.',
      'No cause ranking, survey or probability is printed.'
    ],
    examples: [
      {
        title: 'two lines and the systems that are not the bund',
        paras: ['Pressure relief, deluge and nitrogen injection each have a supplier and a site rule. None of them is a bund volume.'],
        lines: [
          'Pressure relief limits tank pressure.',
          'A deluge is a fire-protection system for the site.',
          'Nitrogen injection tries to limit oxygen. This page does not size the cylinder.'
        ]
      },
      {
        title: 'the site rule the bund example is allowed to use',
        paras: ['The rule in the example is that the bund holds the full oil volume. It is not offered as every fire code.'],
        lines: [
          'Stated oil volume: 800 L.',
          'Under this rule the bund oil capacity is 0.800 cubic metres.',
          'Rain is extra only if the site rule says it is.'
        ]
      }
    ],
    formulas: [
      '800 L = 0.800 cubic metres, the bund example under the stated full-volume rule.',
      'Expansion of the same volume is a different formula and a different vessel.',
      'No nozzle flow and no cylinder mass are calculated here.'
    ],
    summary: [
      'Fire behaviour and containment stay on separate lines.',
      'The example bund holds 0.800 cubic metres because the stated rule says the full 800 L.',
      'Causes of fire are not ranked.'
    ],
    quiz: [
      { q: 'Does a higher fire point remove the bund?', a: 'No. Fire behaviour and containment are separate lines. A liquid that is harder to ignite can still spill. The bund stays at the volume the site rule named.' },
      { q: 'Which document does this chapter use for mineral insulating oil?', a: 'IEC 60296. Ester liquids have their own specifications. A mineral-oil thermal design is not carried onto an ester without saying so.' },
      { q: 'Pressure relief, deluge and nitrogen injection are one system. True or false?', a: 'False. Pressure relief limits tank pressure. A deluge is a fire-protection system. Nitrogen injection tries to limit oxygen. Each is sized by its supplier against the site rule.' },
      { q: 'Why does this page not size a nozzle or a nitrogen cylinder?', a: 'Those sizes belong to the supplier and the site rule. Naming the systems is not sizing them. This page also does not rank causes of fire or quote a survey.' }
    ]
  },
  {
    n: 24, slug: 'practice', short: 'Bund volume arithmetic',
    description: 'Practice converting the stated 800 litre oil volume into cubic metres for the bund, and keeping thermal expansion on its own line. The two volumes differ.',
    learn: [
      'Convert 800 L to 0.800 cubic metres for the example bund.',
      'Compute the thermal expansion of the same 800 L and keep it off the bund.',
      'Add rain only when the site rule says to add rain.'
    ],
    derivation: [
      'The example site rule says the bund holds the full oil volume. 800 L is 0.800 cubic metres. Under that rule the bund oil capacity is 0.800 cubic metres. The arithmetic stops at the oil. Rain, firefighting water and freeboard are extra if the site rule says they are. This page does not invent a rainfall depth or a firefighting volume to add. A high fire point does not shrink the 0.800 cubic metres. The liquid still leaves the tank if the tank is opened by a fault. If the liquid changes from mineral oil to an ester, the thermal design and the material compatibility are reopened, and the bund calculation is kept. IEC 60296 remains the mineral-oil specification. It is not an ester specification.',
      'Thermal expansion answers a different question: where the oil goes when it gets hot and stays in the tank. For the stated inputs, expansion is volume times 0.0007 per kelvin times 40 K. 800 times 0.0007 times 40 = ' + N.oilExpand + ' L. ' + N.oilExpand + ' is the course string for that expansion. It belongs to the conservator. It is not the bund volume. A reviewer who uses ' + N.oilExpand + ' L as the bund, or 0.800 cubic metres as the expansion, has mixed the two vessels. The 40 K is the temperature swing stated for the expansion example. It is not a temperature-rise limit from the standard. No probability of fire enters either line.'
    ],
    svg: {
      label: 'Spill volume and expansion volume',
      lines: [L('Bund example 0.800 m3'), L('Expansion ' + N.oilExpand + ' L', '#f5a623'), L('Different duties', '#9fb0c4')],
      caption: 'The bund example is 0.800 cubic metres because the stated rule holds the full 800 L. ' + N.oilExpand + ' L is thermal expansion of that oil over 40 K at 0.0007 per kelvin.'
    },
    tradeoff: [
      'A bund drawn for 0.800 cubic metres meets this example rule and may fail a site rule that adds rain. A bund drawn with an assumed rainfall meets a rule this page never wrote. The conservative habit is to add every volume one can imagine. The honest habit is to add only the volumes the site rule names. The trade-off is a bund that might be enlarged later against a bund that pretends to satisfy every fire code. This course takes the honest habit. The expansion line has the same discipline: ' + N.oilExpand + ' L is kept even though it looks small beside 0.800 cubic metres, because the small number is the conservator and the large number is the spill.'
    ],
    decision: [
      'Publish 0.800 cubic metres as the bund oil capacity under the stated full-volume rule, and publish ' + N.oilExpand + ' L as 800 times 0.0007 times 40. State that the two numbers serve different vessels. Do not add rain inside the 0.800. Do not reduce 0.800 because the fire point rose. Do not size a nozzle or a cylinder. Do not print a probability. The decision is complete when a reader can point to the bund and to the conservator and find a different volume on each.'
    ],
    mistakes: [
      'Using ' + N.oilExpand + ' L as the bund volume.',
      'Using 0.800 cubic metres as the thermal expansion.',
      'Shrinking the bund because the liquid has a higher fire point.'
    ],
    checks: [
      '800 L is written as 0.800 cubic metres.',
      'The site rule is quoted beside that volume.',
      'Expansion is ' + N.oilExpand + ' L from 800 times 0.0007 times 40.',
      'Rain is absent unless a site rule is quoted for it.'
    ],
    examples: [
      {
        title: '800 litres is 0.800 cubic metres',
        paras: ['The conversion is the whole bund calculation under this example rule. Nothing is added for weather.'],
        lines: [
          '800 L = 0.800 cubic metres.',
          'Bund oil capacity under the stated rule: 0.800 cubic metres.',
          'Rain, firefighting water and freeboard stay out of that figure.'
        ]
      },
      {
        title: 'the expansion that is not the bund',
        paras: ['The same 800 L appears in the expansion formula with a stated expansion coefficient and a stated temperature swing.'],
        lines: [
          '800 times 0.0007 times 40 = ' + N.oilExpand + ' L.',
          'That volume is the conservator example.',
          'The bund example remains 0.800 cubic metres.'
        ]
      }
    ],
    formulas: [
      '800 L = 0.800 cubic metres.',
      'Expansion = 800 times 0.0007 per kelvin times 40 K = ' + N.oilExpand + ' L.',
      'The bund uses the first line. The conservator uses the second.'
    ],
    summary: [
      'The example bund is 0.800 cubic metres of oil.',
      N.oilExpand + ' L is expansion, not containment.',
      'A higher fire point does not change either volume on its own.'
    ],
    quiz: [
      { q: 'The example site rule says the bund holds the full 800 L. How many cubic metres is that?', a: '0.800 cubic metres. Rain, firefighting water and freeboard are extra only if the site rule says they are.' },
      { q: 'Is ' + N.oilExpand + ' L the bund volume?', a: 'No. ' + N.oilExpand + ' L is thermal expansion of 800 L over 40 K at 0.0007 per kelvin. The bund example is the whole 800 L under a stated site rule.' },
      { q: 'Does a higher fire point shrink 0.800 cubic metres?', a: 'No. The liquid can still leave the tank. Fire behaviour and containment stay on separate lines.' },
      { q: 'What is 40 K in the expansion line?', a: 'The temperature swing stated for that example. It is not a temperature-rise limit taken from a standard.' }
    ]
  },
  {
    n: 24, slug: 'review', short: 'Fire and bund review',
    description: 'A review of containment mistakes: expansion used as the bund, a higher fire point used to shrink the spill, and an unstated probability. No ranking here.',
    learn: [
      'Reject a sheet that uses the expansion volume as the bund.',
      'Reject a sheet that deletes containment because the fire point rose.',
      'Reject any ranking of fire causes and any invented probability.'
    ],
    derivation: [
      'The review looks for two volumes and two vessels. 0.800 cubic metres is the bund under the stated rule that the full 800 L is held. ' + N.oilExpand + ' L is 800 times 0.0007 times 40, the expansion that belongs in the conservator example. If either number has been copied onto the other vessel, the sheet goes back. If rain has been added without a sentence from the site rule, the sheet goes back. If the fire point has been used to reduce 0.800 cubic metres, the sheet goes back. The liquid specification is checked next. Mineral oil points at IEC 60296. An ester points at the ester specification, and the thermal design is marked for reopening. A mineral-oil temperature rise carried across in silence is a review failure even when the bund volume was kept.',
      'The last check is what the page must not contain. No ordered list of fire causes. No quotation from a survey. No probability, expressed as a fraction or as a word such as rare. Pressure relief, deluge and nitrogen injection may be named, and they may not be sized. A nozzle diameter or a cylinder mass on this sheet was invented. The review signs 0.800 cubic metres and ' + N.oilExpand + ' L with their vessels written beside them, and it signs the refusal to rank causes. That refusal is part of the result, not an omission to be filled later from memory.'
    ],
    svg: {
      label: 'The containment review signs two volumes',
      lines: [L('Signs bund: 0.800 m3'), L('Signs expansion: ' + N.oilExpand + ' L', '#f5a623'), L('Signs no cause ranking', '#9fb0c4')],
      caption: 'Each volume keeps its vessel. The review also signs the refusal to rank causes of fire or to quote a survey.'
    },
    tradeoff: [
      'A review that adds a memorable fire story is easier to recall and harder to defend. A review that stops at 0.800 cubic metres, ' + N.oilExpand + ' L and the named systems is dull and auditable. The trade-off is colour against a sheet that cannot be quoted as a survey. This course keeps the dull sheet. A later site rule can add rain in a sentence of its own. It cannot inherit a probability this chapter declined to invent.'
    ],
    decision: [
      'Sign the bund example as 0.800 cubic metres of oil under the full-volume rule, and sign the expansion as ' + N.oilExpand + ' L for the conservator example. Sign IEC 60296 as the mineral-oil specification and leave ester liquids on their own specifications. Reject a reduced bund, a swapped volume, a sized nozzle and a sized cylinder. Reject every ranking of fire causes and every probability. The containment decision is finished when those rejections are as visible as the two volumes.'
    ],
    mistakes: [
      'Quoting ' + N.oilExpand + ' L as the oil the bund must hold.',
      'Deleting the bund because the fire point is higher.',
      'Adding a probability or a ranked cause of fire.'
    ],
    checks: [
      'Bund and expansion use different numbers and different vessels.',
      'The site rule is identified as this example rule.',
      'The liquid specification matches the liquid named.',
      'No survey, ranking or probability appears.'
    ],
    examples: [
      {
        title: 'the pair the reviewer recomputes',
        paras: ['Both numbers start from 800 L. They do not answer the same question.'],
        lines: [
          'Bund: 800 L = 0.800 cubic metres.',
          'Expansion: 800 times 0.0007 times 40 = ' + N.oilExpand + ' L.',
          'A high fire point changes neither line by itself.'
        ]
      },
      {
        title: 'systems the reviewer will name and not size',
        paras: ['Naming a system keeps it from being confused with the others. Sizing it belongs elsewhere.'],
        lines: [
          'Pressure relief: tank pressure. No device size is calculated here.',
          'Deluge: site fire protection. No nozzle is calculated here.',
          'Nitrogen injection: oxygen. No cylinder is calculated here.'
        ]
      }
    ],
    formulas: [
      'Bund example = 0.800 cubic metres = 800 L, under the stated rule.',
      'Expansion example = ' + N.oilExpand + ' L = 800 times 0.0007 times 40.',
      'No fire probability is part of either formula.'
    ],
    summary: [
      'Sign 0.800 cubic metres for the spill and ' + N.oilExpand + ' L for the expansion.',
      'Keep the liquid specification with the liquid.',
      'Do not rank causes of fire.'
    ],
    quiz: [
      { q: 'What does the review do with a bund labelled ' + N.oilExpand + ' L?', a: 'Sends it back. ' + N.oilExpand + ' L is the expansion example. The bund example is 0.800 cubic metres.' },
      { q: 'A note says the higher fire point removes the need for a bund. What is the review result?', a: 'Reject the note. Fire behaviour and containment are separate. A liquid that is harder to ignite can still spill.' },
      { q: 'May the review rank causes of fire or quote a survey?', a: 'No. This page does not rank causes of fire, does not quote a survey, and does not invent a probability.' },
      { q: 'Where does rain belong?', a: 'On the bund only if the site rule adds it. The 0.800 cubic metres in this example is the oil alone.' }
    ]
  },
  {
    n: 25, slug: 'decisions', short: 'Large unit decisions',
    description: 'How a designer reads a 500 MVA two-winding sheet apart from the 1000 kVA unit and from the autotransformer transformed power. The currents stay separate.',
    learn: [
      'Treat the 500 MVA sheet as a different unit from the 1000 kVA distribution example.',
      'Read the 400 kV and 220 kV terminal currents as separate currents.',
      'Keep the autotransformer transformed power off those terminal currents.'
    ],
    derivation: [
      'Chapter 15 read 400/220 kV and 500 MVA as an autotransformer and found a transformed power of ' + N.autoMVA + ' MVA, from 500 times (400 - 220) / 400. Through power in that reading stays 500 MVA. This chapter reads the same nameplate voltages as a two-winding unit so the terminal currents are visible, and it says so. The two readings are not added. The terminal currents are not added to each other. The 1000 kVA, 11 kV/0.4 kV distribution example is a different unit. Its line currents are ' + N.ihvLine + ' A and ' + N.ilvLine + ' A. They are not a scaled copy of the 500 MVA currents. The decision is to name which unit and which reading are on the sheet before any current is written.',
      'The connection assumed for the two-winding currents is star on the high voltage and delta on the low voltage. Turn count 1155 on the high-voltage phase is a choice. No-load loss 150 kW and load loss 800 kW at 500 MVA are stated targets, not a guarantee. Cooling stages 300/400/500 MVA, ONAN/ONAF/ODAF, are this example nameplate, not a required split. Flux density 1.7 T is the top of this course teaching band, not a standard maximum. A five-limb return area of half the wound limb is this example choice, because a balanced three-phase flux sums to zero and the return limbs are there for zero-sequence flux and for height. The drawing decides the split. Percent impedance still needs a leakage geometry this page does not invent.'
    ],
    svg: {
      label: 'Three readings that stay on separate sheets',
      lines: [L('1000 kVA is another unit'), L('500 MVA terminals stay apart', '#f5a623'), L('Auto power ' + N.autoMVA + ' MVA', '#9fb0c4')],
      caption: 'The distribution unit, the two-winding 500 MVA currents and the autotransformer transformed power are three readings. Terminal currents are not added.'
    },
    tradeoff: [
      'One 400/220 kV sheet that mixes the autotransformer transformed power with the two-winding terminal currents looks like a single design and cannot be built. Keeping the readings in separate columns takes more room and keeps ' + N.autoMVA + ' MVA from being added to a current. The same split applies to the 1000 kVA unit: borrowing its volts per turn or its currents makes the large sheet feel familiar and makes every later area wrong. The trade-off is a compact page against a page that names its unit. This course names the unit. The 3D 500 MVA model is a picture of a large power unit. It is not evidence that the model has 1155 turns.'
    ],
    decision: [
      'Freeze this chapter as the two-winding reading. Report the 400 kV terminal current and the 220 kV terminal current separately. Report ' + N.autoMVA + ' MVA only as the transformed power of the autotransformer reading, from 500 times (400 - 220) / 400, and leave through power at 500 MVA. Do not add the terminal currents. Do not add ' + N.autoMVA + ' to those currents. Do not import the 1000 kVA currents ' + N.ihvLine + ' A and ' + N.ilvLine + ' A. Leave the mean diameter, and therefore the percent impedance, uninvented. Leave the impulse voltage U with the edition.'
    ],
    mistakes: [
      'Adding the 400 kV terminal current to the 220 kV terminal current.',
      'Adding ' + N.autoMVA + ' MVA to either terminal current.',
      'Treating the 500 MVA sheet as a larger copy of the 1000 kVA unit.'
    ],
    checks: [
      'The sheet says two-winding or autotransformer, not both at once.',
      'The 1000 kVA unit is named as a different machine.',
      'Terminal currents are listed separately.',
      '150 kW, 800 kW, 1155 turns and 1.7 T are labelled as stated choices or targets.'
    ],
    examples: [
      {
        title: 'which power the decision is about',
        paras: ['500 MVA is the through rating on both readings. Only the autotransformer reading transforms ' + N.autoMVA + ' MVA.'],
        lines: [
          'Autotransformer transformed power: 500 times (400 - 220) / 400 = ' + N.autoMVA + ' MVA.',
          'Through power stays 500 MVA.',
          'This chapter currents are the two-winding terminal currents. They are not added to ' + N.autoMVA + '.'
        ]
      },
      {
        title: 'the distribution unit that must stay off this sheet',
        paras: ['The running 1000 kVA example has its own voltages and its own currents. They do not scale into 500 MVA.'],
        lines: [
          'Distribution high-voltage line current: ' + N.ihvLine + ' A.',
          'Distribution low-voltage line current: ' + N.ilvLine + ' A.',
          'Those currents belong to 11 kV and 0.4 kV, not to 400 kV and 220 kV.'
        ]
      }
    ],
    formulas: [
      'Transformed power of the autotransformer reading = 500 times (400 - 220) / 400 = ' + N.autoMVA + ' MVA.',
      'Two-winding terminal current = S / (square root of 3 times V), each voltage on its own line.',
      'The two terminal currents are not added. ' + N.autoMVA + ' MVA is not added to them.'
    ],
    summary: [
      'The 500 MVA sheet is not the 1000 kVA unit.',
      'Terminal currents stay separate.',
      N.autoMVA + ' MVA is the autotransformer transformed power, with through power still 500 MVA.'
    ],
    quiz: [
      { q: 'Is ' + N.autoMVA + ' MVA the winding power of this chapter unit?', a: 'Only if the unit is the autotransformer of Chapter 15. This chapter currents are the two-winding terminal currents. The two readings are not added.' },
      { q: 'Where does ' + N.autoMVA + ' come from?', a: '500 times (400 - 220) / 400. Through power stays 500 MVA. The figure is not a terminal current.' },
      { q: 'May the 400 kV current and the 220 kV current be added?', a: 'No. They are the two terminal currents of the two-winding reading. Each is reported on its own.' },
      { q: 'Are 150 kW and 800 kW a published guarantee?', a: 'No. They are stated targets for the arithmetic. The cooling stages 300/400/500 MVA are this example nameplate, not a required split.' }
    ]
  },
  {
    n: 25, slug: 'practice', short: 'Large unit arithmetic',
    description: 'Practice on the 400 kV and 220 kV terminal currents, the volts per turn, the limb area, and heat at three stated cooling stages. Each stage has its heat.',
    learn: [
      'Compute the two terminal currents and the delta winding current without adding them.',
      'Turn 1155 high-voltage turns into volts per turn and a limb area at 1.7 T.',
      'Scale only the load loss with the square of current across the three stated stages.'
    ],
    derivation: [
      'High-voltage line current is 500 times 10 to the 6, divided by the square root of 3 times 400 times 10 to the 3, which is ' + N.i400 + ' A. The star winding current is the same number. Low-voltage line current is 500 times 10 to the 6, divided by the square root of 3 times 220 times 10 to the 3, which is ' + N.i220 + ' A. Delta winding current is 500 times 10 to the 6, divided by 3 times 220 times 10 to the 3, which is ' + N.ilvW500 + ' A. These three currents are printed on separate lines. None of them is a sum of the others. High-voltage phase voltage is 400 kV divided by the square root of 3. At the chosen 1155 turns, volts per turn is ' + N.et500 + ' V. At 1.7 T, net area of a wound limb is ' + N.et500 + ' divided by 4.44 times 50 times 1.7, which is ' + N.a500 + ' square metres. Half of that, ' + N.a500half + ' square metres, is this example return-limb choice, not a required split.',
      'Load loss scales with current squared. No-load loss stays. At 300/500 = 0.6 of rated current, the load-loss factor is 0.36, so 800 times 0.36 plus 150 equals ' + N.lossOnan + ' kW. At 400/500 = 0.8, the factor is 0.64, so 800 times 0.64 plus 150 equals ' + N.lossOnaf + ' kW. At 500 MVA the total is 150 plus 800, which is ' + N.lossOdaf + ' kW. The heat at 300 MVA is not 0.6 times ' + N.lossOdaf + ' kW, because the 150 kW term does not scale. Each cooling stage removes its own total. The 150 kW and 800 kW remain stated targets. Impulse grading, if it is mentioned, uses the same alpha model as the impulse chapter, and the voltage U is still the test level the edition assigns. It is not chosen here.'
    ],
    svg: {
      label: 'Terminal currents and full-load heat',
      lines: [L('400 kV: ' + N.i400 + ' A'), L('220 kV: ' + N.i220 + ' A', '#f5a623'), L('500 MVA heat ' + N.lossOdaf + ' kW', '#9fb0c4')],
      caption: 'The terminal currents are separate. Heat at 500 MVA is ' + N.lossOdaf + ' kW for the stated 150 kW no-load loss and 800 kW load loss. The currents are not added.'
    },
    tradeoff: [
      'A five-limb core with return area ' + N.a500half + ' square metres shortens the yoke in this example and adds two limbs. A three-limb core avoids those limbs and must still provide a path for zero-sequence flux. The half-area split keeps a return flux of half a phase at the same 1.7 T. A different split is a different drawing. The trade-off is height and zero-sequence path against the extra steel. This page shows one choice. It does not turn the half into a rule. The cooling trade-off is similar: three stages remove ' + N.lossOnan + ', ' + N.lossOnaf + ' and ' + N.lossOdaf + ' kW. Scaling the full-load heat by the power fraction under-sizes the natural stage, because no-load loss is still there at 300 MVA.'
    ],
    decision: [
      'Publish ' + N.i400 + ' A, ' + N.i220 + ' A and ' + N.ilvW500 + ' A on three lines. Publish ' + N.et500 + ' V per turn and ' + N.a500 + ' square metres at 1.7 T, with ' + N.a500half + ' square metres labelled as the example return limb. Publish heat as ' + N.lossOnan + ' kW, ' + N.lossOnaf + ' kW and ' + N.lossOdaf + ' kW at the three stated stages. Do not add ' + N.i400 + ' to ' + N.i220 + '. Do not replace ' + N.lossOnan + ' with 0.6 times ' + N.lossOdaf + '. Keep ' + N.autoMVA + ' MVA on the autotransformer line only. Keep the 1000 kVA currents off this sheet.'
    ],
    mistakes: [
      'Adding ' + N.i400 + ' A and ' + N.i220 + ' A into one current.',
      'Reporting heat at 300 MVA as 0.6 times ' + N.lossOdaf + ' kW.',
      'Using the 1000 kVA volts per turn in place of ' + N.et500 + ' V.'
    ],
    checks: [
      'Each terminal current shows its own voltage in the denominator.',
      'Delta winding current is ' + N.ilvW500 + ' A, not the line current ' + N.i220 + ' A.',
      'Limb area uses ' + N.et500 + ', 50 Hz and 1.7 T.',
      'No-load loss is inside every stage total.'
    ],
    examples: [
      {
        title: 'currents, turns and area',
        paras: ['Star high voltage, delta low voltage, 1155 turns and 1.7 T are the stated choices for this sheet.'],
        lines: [
          '400 kV line current: ' + N.i400 + ' A. 220 kV line current: ' + N.i220 + ' A.',
          'Delta winding current: ' + N.ilvW500 + ' A. The line currents are not added.',
          'Volts per turn ' + N.et500 + ' V. Limb area ' + N.a500 + ' square metres. Return limb ' + N.a500half + ' square metres.'
        ]
      },
      {
        title: 'heat at the three stated stages',
        paras: ['Only the 800 kW load loss scales with the square of current. The 150 kW no-load loss is in every line.'],
        lines: [
          '300 MVA: 800 times 0.36 plus 150 = ' + N.lossOnan + ' kW.',
          '400 MVA: 800 times 0.64 plus 150 = ' + N.lossOnaf + ' kW.',
          '500 MVA: 150 plus 800 = ' + N.lossOdaf + ' kW.'
        ]
      }
    ],
    formulas: [
      'I at 400 kV = ' + N.i400 + ' A. I at 220 kV = ' + N.i220 + ' A. Delta winding current = ' + N.ilvW500 + ' A.',
      'Volts per turn = ' + N.et500 + ' V. Area at 1.7 T = ' + N.a500 + ' square metres.',
      'Heat = 150 plus 800 times (MVA/500) squared, giving ' + N.lossOnan + ', ' + N.lossOnaf + ' and ' + N.lossOdaf + ' kW.'
    ],
    summary: [
      'Terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A stay on separate lines.',
      'The limb area at 1.7 T is ' + N.a500 + ' square metres.',
      'Stage heat keeps the 150 kW term.'
    ],
    quiz: [
      { q: 'What is the 400 kV line current at 500 MVA?', a: N.i400 + ' A. 500 times 10 to the 6, divided by the square root of 3 times 400 times 10 to the 3. The 220 kV line current is ' + N.i220 + ' A. They are not added.' },
      { q: 'Why is the heat at 300 MVA not 0.6 times ' + N.lossOdaf + ' kW?', a: 'Only the load loss scales with current squared. 800 times 0.36 plus 150 = ' + N.lossOnan + ' kW.' },
      { q: 'What net area does ' + N.et500 + ' V per turn give at 1.7 T?', a: N.a500 + ' square metres. ' + N.et500 + ' divided by 4.44 times 50 times 1.7. The return limb ' + N.a500half + ' square metres is this example choice.' },
      { q: 'What is the delta winding current?', a: N.ilvW500 + ' A, from 500 times 10 to the 6 divided by 3 times 220 times 10 to the 3. It is not the line current ' + N.i220 + ' A.' }
    ]
  },
  {
    n: 25, slug: 'review', short: 'Large unit review',
    description: 'A review of the large-unit sheet: added terminal currents, heat scaled with power, and the 225 MVA figure mixed into those currents. Readings stay apart.',
    learn: [
      'Recompute both terminal currents and refuse their sum.',
      'Recompute stage heat with the no-load term left in.',
      'Keep ' + N.autoMVA + ' MVA and the 1000 kVA currents off the two-winding current lines.'
    ],
    derivation: [
      'The review starts by asking which machine is on the page. If the currents are ' + N.ihvLine + ' A or ' + N.ilvLine + ' A, the page is the 1000 kVA unit and it does not belong in this chapter. If the currents are ' + N.i400 + ' A and ' + N.i220 + ' A, the page is the 500 MVA two-winding reading, and the next question is whether anyone added them. The sum is not a current this course prints. The delta winding current ' + N.ilvW500 + ' A is checked against three times 220 kV in the denominator, not against the line-current formula. Volts per turn must be ' + N.et500 + ' from 400 kV over the square root of 3, divided by 1155. Limb area must be ' + N.a500 + ' at 1.7 T. A return limb may be ' + N.a500half + ' only with the words example choice beside it.',
      'Heat is checked in the same spirit. ' + N.lossOnan + ', ' + N.lossOnaf + ' and ' + N.lossOdaf + ' follow from 150 kW held constant and 800 kW scaled by 0.36, 0.64 and 1. A total that is 0.6 times ' + N.lossOdaf + ' has dropped the constant term. The autotransformer line is checked last and kept last. ' + N.autoMVA + ' MVA equals 500 times (400 - 220) / 400, and through power stays 500 MVA. A current that has ' + N.autoMVA + ' added to it, or a megavolt-ampere figure that has been added to ' + N.i400 + ', fails the review. Impedance is still absent, because the mean diameter was not invented. Impulse voltage U is still absent, because the edition owns it. The stated losses remain targets.'
    ],
    svg: {
      label: 'The large-unit review keeps every current on its own line',
      lines: [L('Keep ' + N.i400 + ' A'), L('Keep ' + N.i220 + ' A', '#f5a623'), L('Keep ' + N.autoMVA + ' MVA apart', '#9fb0c4')],
      caption: 'The 400 kV current, the 220 kV current and the autotransformer transformed power are reviewed as three different results. They are not added.'
    },
    tradeoff: [
      'A single total current is a convenient number for a busbar story and a wrong number for this sheet. Leaving ' + N.i400 + ' A and ' + N.i220 + ' A in separate cells forces the next calculation to pick a winding. The review trade-off is that extra cell. The same choice appears in the heat table: three totals, ' + N.lossOnan + ', ' + N.lossOnaf + ' and ' + N.lossOdaf + ', instead of one heat scaled by megavolt-amperes. The longer table is the one that still contains the 150 kW. A reviewer who collapses it to save space has resized the cooler.'
    ],
    decision: [
      'Sign ' + N.i400 + ' A, ' + N.i220 + ' A, ' + N.ilvW500 + ' A, ' + N.et500 + ' V, ' + N.a500 + ' square metres, and the three heats ' + N.lossOnan + ', ' + N.lossOnaf + ' and ' + N.lossOdaf + ' kW. Sign ' + N.a500half + ' only as the example return limb. Sign ' + N.autoMVA + ' MVA only on the autotransformer line, from 500 times (400 - 220) / 400. Reject every sum of the terminal currents. Reject every mix of those currents with the 1000 kVA currents or with ' + N.autoMVA + '. Reject a stage heat that scales ' + N.lossOdaf + ' directly with power.'
    ],
    mistakes: [
      'Printing one current that is ' + N.i400 + ' added to ' + N.i220 + '.',
      'Scaling ' + N.lossOdaf + ' kW by 0.6 or by 0.8 and calling it the stage heat.',
      'Placing ' + N.autoMVA + ' MVA in the current column.'
    ],
    checks: [
      'The unit is 500 MVA, 400/220 kV, two-winding, not the 1000 kVA unit.',
      'Star and delta currents are not swapped.',
      'Area recomputes from ' + N.et500 + ' at 1.7 T.',
      'Each stage heat still contains 150 kW.'
    ],
    examples: [
      {
        title: 'currents the reviewer refuses to total',
        paras: ['Each current already includes the 500 MVA rating at its own voltage. Adding them double-counts the rating in a meaningless unit.'],
        lines: [
          'High-voltage terminal: ' + N.i400 + ' A.',
          'Low-voltage terminal: ' + N.i220 + ' A.',
          'The review prints both and prints no sum.'
        ]
      },
      {
        title: 'heat the reviewer recomputes',
        paras: ['The no-load target stays in every stage. Only the load-loss target scales.'],
        lines: [
          N.lossOnan + ' kW at 300 MVA, not 0.6 times ' + N.lossOdaf + '.',
          N.lossOnaf + ' kW at 400 MVA.',
          N.lossOdaf + ' kW at 500 MVA, from 150 plus 800.'
        ]
      }
    ],
    formulas: [
      'I_400 = ' + N.i400 + ' A. I_220 = ' + N.i220 + ' A. No sum is formed.',
      'E_t = ' + N.et500 + ' V. A = ' + N.a500 + ' square metres at 1.7 T.',
      'Autotransformer line, kept separate: ' + N.autoMVA + ' MVA = 500 times (400 - 220) / 400.'
    ],
    summary: [
      'Sign the two terminal currents and do not add them.',
      'Sign stage heat with the no-load term kept.',
      'Keep ' + N.autoMVA + ' MVA on the autotransformer reading only.'
    ],
    quiz: [
      { q: 'What fails if the sheet shows a current equal to the 400 kV current plus the 220 kV current?', a: 'The review. ' + N.i400 + ' A and ' + N.i220 + ' A are separate terminal currents. This course does not add them.' },
      { q: 'What is the correct heat at 300 MVA for the stated losses?', a: N.lossOnan + ' kW, from 800 times 0.36 plus 150. It is not 0.6 times ' + N.lossOdaf + ' kW.' },
      { q: 'Where may ' + N.autoMVA + ' MVA appear?', a: 'On the autotransformer line, as 500 times (400 - 220) / 400. Through power stays 500 MVA. It is not added to ' + N.i400 + ' or ' + N.i220 + '.' },
      { q: 'Why are ' + N.ihvLine + ' A and ' + N.ilvLine + ' A rejected on this sheet?', a: 'They are the line currents of the 1000 kVA distribution unit. The 500 MVA sheet is a different unit.' }
    ]
  },
  {
    n: 26, slug: 'decisions', short: 'Formula sheet choices',
    description: 'How the formula sheet is used as a consistency check, and which tables this course deliberately leaves in the edition or an enquiry. Those tables stay out.',
    learn: [
      'Use the formula sheet to recompute a result the owning chapter already has.',
      'Read cooling letters as names of media and movement, with no rating hidden in the letters.',
      'Leave the omitted tables with the edition, the manufacturer, or the enquiry.'
    ],
    derivation: [
      'Every formula on this sheet was used in an earlier chapter with the units written beside it. The sheet is a consistency check. A new number that the owning chapter does not have is a drift, and the decision is to delete the drift rather than to adopt it. Induced volts per turn for sinusoidal flux are 4.44 times frequency times peak flux density times net area. The running check is 4.44 times 50 times 1.65 times ' + N.area + ', which returns ' + N.coreCheck + ' V and rounds to the 11 V per turn of the 1000-turn winding. That winding belongs to the 1000 kVA unit. The 500 MVA volts per turn, ' + N.et500 + ' V, stays on the large-unit line. Cooling letters are names: O oil, A air, N natural, F forced, D directed. In ODAF the D means directed oil flow. It is not a temperature rise and not a power. A number after a class, such as the teaching plate 20/25 MVA, is that nameplate stages, not a property of the letters.',
      'This course deliberately does not contain insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient. Each depends on the edition, the manufacturer, or the enquiry. Printing any of them here would freeze the wrong revision or invent a coefficient, a multiple, or a slope. The design calculator is a first-pass tool for the same equations the chapters used. The contract edition outranks both the calculator and this sheet. The decision is to keep the sheet short enough that a reader can see what was left out.'
    ],
    svg: {
      label: 'The formula sheet keeps the core check and names the omissions',
      lines: [L('Check: area returns 11 V'), L('Letters name media only', '#f5a623'), L('Omitted tables stay out', '#9fb0c4')],
      caption: 'The sheet recomputes the 11 V core check. Insulation levels, rise limits, tolerances and the other omitted tables stay in the edition, the manufacturer, or the enquiry.'
    },
    tradeoff: [
      'A formula sheet that also copies insulation levels, rise limits and loss-evaluation prices is the page people photograph. It is also the page that goes stale when the edition changes, and the page that hides which edition was copied. Leaving those tables out makes the sheet look incomplete. The trade-off is a complete-looking data book against a sheet that still matches the chapters. This course chooses the match. A radiator sized from an assumed heat-transfer coefficient would fill another gap and would teach a coefficient the manufacturer was supposed to own. The gap stays open.'
    ],
    decision: [
      'Adopt the sheet as a list of formulas the course actually used, each with units, plus an explicit list of what is absent. Keep the core identity, the current identity, the expansion identity, the autotransformer identity, the impulse distribution and the series-capacitance rule. State, in the same decision, that this course deliberately does not contain insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient. Say that each of those depends on the edition, the manufacturer, or the enquiry. Do not let the calculator outrank the contract.'
    ],
    mistakes: [
      'Copying an insulation level onto the sheet so the page looks finished.',
      'Reading the letter D in ODAF as a temperature rise or a power.',
      'Sizing a radiator from a heat-transfer coefficient this course never stated.'
    ],
    checks: [
      'Every number on the sheet can be found in the owning chapter.',
      'Cooling letters are glossed without a numeric limit.',
      'The omitted list names insulation levels, rises, tolerances, dissolved gas, creepage, loss-evaluation prices, inrush, relay slope, hoop stress and the radiator coefficient.',
      'Each omitted item is assigned to the edition, the manufacturer, or the enquiry.'
    ],
    examples: [
      {
        title: 'the core identity the sheet must keep',
        paras: ['The check uses the printed area of the 1000 kVA example. It is not the 500 MVA limb area.'],
        lines: [
          '4.44 times 50 = 222. 222 times 1.65 = 366.3.',
          '366.3 times ' + N.area + ' = ' + N.coreCheck + ' V, which rounds to 11.',
          'The 500 MVA volts per turn stay at ' + N.et500 + ' V, on their own line.'
        ]
      },
      {
        title: 'cooling letters without a rating attached',
        paras: ['The four-letter code names two media and how each one moves. Other fluids use other first letters. The edition of IEC 60076-2 is the list.'],
        lines: [
          'O oil, A air, N natural, F forced, D directed.',
          'D in ODAF is directed oil flow.',
          '20/25 MVA on a teaching plate is that nameplate stages, not a property of the letters.'
        ]
      }
    ],
    formulas: [
      'E_t = 4.44 f B A. The running check returns ' + N.coreCheck + ' V.',
      'I = S / (square root of 3 times V). Expansion = V times beta times delta T.',
      'The omitted tables are not formulas of this sheet. Each depends on the edition, the manufacturer, or the enquiry.'
    ],
    summary: [
      'The sheet checks the chapters. It does not extend them.',
      'Cooling letters are names.',
      'The omitted tables stay with the edition, the manufacturer, or the enquiry.'
    ],
    quiz: [
      { q: 'Which formula turns 11 V per turn back into core area?', a: 'Area = 11 / (4.44 times 50 times 1.65) = ' + N.area + ' square metres. The forward check returns ' + N.coreCheck + ' V.' },
      { q: 'What does the letter D in ODAF refer to?', a: 'Directed oil flow. It is not a temperature rise and not a power.' },
      { q: 'Why are insulation levels absent?', a: 'They are tabulated against Um in a numbered edition. A table copied here would hide which edition it came from. The same reason keeps the other omitted tables out.' },
      { q: 'The design calculator outranks the contract. True or false?', a: 'False. The calculator is a first-pass tool for the same equations. The contract edition outranks both the calculator and this sheet.' }
    ]
  },
  {
    n: 26, slug: 'practice', short: 'Formula sheet checks',
    description: 'Practice recomputing the 11 volt core check, the oil expansion and the autotransformer power from the same strings as earlier chapters. Same inputs only.',
    learn: [
      'Recompute the 11 V core check from 4.44, 50 Hz, 1.65 T and the printed area.',
      'Recompute the oil expansion and the autotransformer transformed power from the strings already fixed.',
      'Repeat the kilogram water path, the impulse share and the series-capacitance rule without new inputs.'
    ],
    derivation: [
      'The practice set uses no input that an earlier chapter did not label. Core: 4.44 times 50 = 222, 222 times 1.65 = 366.3, and 366.3 times ' + N.area + ' = ' + N.coreCheck + ' V, which rounds to 11 V per turn on the 1000-turn winding. If this product stops equalling 11, Chapter 3 and this sheet have parted. Expansion: 800 times 0.0007 times 40 = ' + N.oilExpand + ' L. That is the conservator example, not the bund of 0.800 cubic metres. Autotransformer: 500 times (400 - 220) / 400 = ' + N.autoMVA + ' MVA transformed, while through power stays 500 MVA. The two-winding terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A are recomputed only as separate currents. They are not added, and ' + N.autoMVA + ' is not added to them. The 1000 kVA currents ' + N.ihvLine + ' A and ' + N.ilvLine + ' A stay on the distribution unit.',
      'Three corrected identities are part of the same practice, because a formula sheet that drops them will be filled with the old mistakes. Kilograms of water equal oil mass in kilograms times (mg/kg) / 1 000 000. For the labelled sample, 696 times 20 / 1 000 000 = 0.01392 kg, which is ' + N.waterG + ' g. The quotient is kilograms. Series capacitors share voltage inversely with capacitance: at the teaching 110 kV the unit layer is 18.33 kV and the half-capacitance layer is 36.67 kV, and 4 times 18.33 plus 36.67 = 109.99 kV, rounding to 110 kV. The stress figure ' + N.stress + ' kV/mm is 50/20 and also 100/40, a teaching quotient, not a withstand. Impulse, grounded neutral, x from the line end: the sinh ratio at alpha 10 and x = 0.1 is the remainder ' + N.u10 + ', and the share is ' + N.hold10 + '. After series capacitance doubles, alpha is ' + N.alpha2 + ', the remainder is ' + N.u10b + ' and the share is ' + N.hold10b + '. Tap step voltage ' + N.stepV + ' V and circulating current ' + N.circ + ' A stay in those roles only.'
    ],
    svg: {
      label: 'Three recomputations the sheet must match',
      lines: [L('Core check ' + N.coreCheck + ' V'), L('Expansion ' + N.oilExpand + ' L', '#f5a623'), L('Auto ' + N.autoMVA + ' MVA', '#9fb0c4')],
      caption: 'The core check rounds to 11 V per turn. Expansion is ' + N.oilExpand + ' L. Autotransformer transformed power is ' + N.autoMVA + ' MVA. No new inputs are introduced.'
    },
    tradeoff: [
      'Recomputing ten identities is longer than recomputing the core line alone. The short practice is easier to finish and lets the water quotient, the layer voltages and the impulse share drift back to the versions this course already corrected. The trade-off is a quick core check against a sheet that still tells kilograms from grams, a remainder from a share, and a teaching 110 kV from a test level. This practice takes the longer list. It still refuses the tables the decision part left out: insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient. Each depends on the edition, the manufacturer, or the enquiry.'
    ],
    decision: [
      'Work the core check, the expansion and the autotransformer power until they match ' + N.coreCheck + ', ' + N.oilExpand + ' and ' + N.autoMVA + '. Work the water mass as 0.01392 kg then ' + N.waterG + ' g. Work the impulse share as one minus the sinh ratio. Work the series layers as 18.33 kV and 36.67 kV at a teaching 110 kV. Use ' + N.stepV + ' and ' + N.circ + ' only as step voltage and bridging current. Stop when a result would require an insulation level, a rise limit, a tolerance, a dissolved-gas value, a creepage distance, a loss-evaluation price, an inrush multiple, a relay slope, a hoop stress, or a radiator coefficient. Those are the tables this course deliberately does not contain.'
    ],
    mistakes: [
      'Calling 696 times 20 / 1 000 000 a gram result. The quotient is 0.01392 kg.',
      'Plotting the sinh ratio ' + N.u10 + ' as the diagram share. The share is ' + N.hold10 + '.',
      'Adding ' + N.i400 + ' A to ' + N.i220 + ' A while recomputing the large unit.'
    ],
    checks: [
      '366.3 times ' + N.area + ' returns ' + N.coreCheck + ' V.',
      '800 times 0.0007 times 40 returns ' + N.oilExpand + ' L.',
      '500 times (400 - 220) / 400 returns ' + N.autoMVA + ' MVA.',
      'No omitted table has been given a number during the practice.'
    ],
    examples: [
      {
        title: '11 volts, one more time',
        paras: ['The area string is the one Chapter 3 printed. The arithmetic is repeated so a later edit cannot drift unnoticed.'],
        lines: [
          '4.44 times 50 times 1.65 times ' + N.area + ' = ' + N.coreCheck + ' V.',
          'That rounds to 11 V per turn on the 1000-turn winding.',
          'The large-unit volts per turn remain ' + N.et500 + ' V at 1155 turns.'
        ]
      },
      {
        title: 'expansion and transformed power',
        paras: ['Both results are already fixed. The practice only shows that the sheet still has them.'],
        lines: [
          '800 times 0.0007 times 40 = ' + N.oilExpand + ' L of expansion.',
          '500 times (400 - 220) / 400 = ' + N.autoMVA + ' MVA transformed.',
          'Terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A stay unadded.'
        ]
      }
    ],
    formulas: [
      'E_t = 4.44 f B A = ' + N.coreCheck + ' V on the running area.',
      'Water in kilograms = oil mass in kilograms times (mg/kg) / 1 000 000 = 0.01392 kg = ' + N.waterG + ' g.',
      'u/U at alpha 10 and x = 0.1 is the remainder ' + N.u10 + '. The share is ' + N.hold10 + '.'
    ],
    summary: [
      'The core check, the expansion and the transformed power recompute.',
      'The water quotient stays in kilograms, and the impulse share stays one minus the remainder.',
      'The omitted tables are still omitted.'
    ],
    quiz: [
      { q: 'What does 4.44 times 50 times 1.65 times ' + N.area + ' return?', a: N.coreCheck + ' V, which rounds to the 11 V per turn of the 1000-turn winding.' },
      { q: 'Show the oil-expansion line for 800 L, 0.0007 per kelvin and 40 K.', a: '800 times 0.0007 times 40 = ' + N.oilExpand + ' L. That is not the bund volume of 0.800 cubic metres.' },
      { q: 'Show the autotransformer line for 500 MVA and 400/220 kV.', a: '500 times (1 - 220/400) = ' + N.autoMVA + ' MVA transformed, the same as 500 times (400 - 220) / 400. Through power stays 500 MVA. Terminal currents are not added.' },
      { q: 'What is the diagram share at alpha 10 and x = 0.1?', a: N.hold10 + ', which is 1 minus the remainder ' + N.u10 + '. The sinh ratio itself is the remainder, not the share.' }
    ]
  },
  {
    n: 26, slug: 'review', short: 'Omitted table review',
    description: 'A review of what this course deliberately does not contain, and why each omitted table still depends on an edition, a maker or an enquiry. Name the owner.',
    learn: [
      'Name every table this course deliberately does not contain.',
      'Assign each one to the edition, the manufacturer, or the enquiry.',
      'Confirm the kept formulas still match the corrected arithmetic.'
    ],
    derivation: [
      'The review reads the omission list as content, not as a blank to be filled. This course deliberately does not contain insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient. Insulation levels versus Um depend on the edition. Temperature-rise limits depend on the edition. Impedance and loss tolerances depend on the edition or on a tighter enquiry. Dissolved-gas interpretation values depend on the guide edition, the liquid and the compartment. Creepage by pollution class depends on the pollution class and the selection standard. Loss-evaluation prices depend on the enquiry. A universal inrush multiple depends on the design and the manufacturer. A relay slope depends on the enquiry or the manufacturer. Hoop stress depends on the manufacturer and the winding construction. A radiator design from an assumed heat-transfer coefficient depends on the manufacturer. None of those sentences is completed with a number on this sheet.',
      'What the review does sign is the arithmetic the chapters already corrected. The core check returns ' + N.coreCheck + ' V. Water in the labelled sample is 0.01392 kg, equal to ' + N.waterG + ' g, and the million division is not called grams. The series string at a teaching 110 kV puts 36.67 kV on the half-capacitance layer. ' + N.stress + ' kV/mm remains 50/20 and 100/40, not a withstand. ' + N.stepV + ' V and ' + N.circ + ' A remain the step voltage and the bridging current. The impulse remainder is ' + N.u10 + ' and the share is ' + N.hold10 + ', and after series capacitance doubles the share is ' + N.hold10b + ' at alpha ' + N.alpha2 + '. The bund example is 0.800 cubic metres and the expansion is ' + N.oilExpand + ' L. The 500 MVA terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A stay unadded, and the autotransformer transformed power stays ' + N.autoMVA + ' MVA. A reviewer who adds a new table, a new multiple, or a new coefficient has left the sheet.'
    ],
    svg: {
      label: 'The review signs the kept check and the refusal',
      lines: [L('Signs ' + N.coreCheck + ' V check'), L('Signs the omission list', '#f5a623'), L('Signs no new coefficient', '#9fb0c4')],
      caption: 'The core check can be signed. The omitted tables stay omitted. Each of them depends on the edition, the manufacturer, or the enquiry.'
    },
    tradeoff: [
      'Filling one omitted cell, just the inrush multiple or just the relay slope, makes that one chapter easier to finish and teaches a number the rest of the sheet has promised not to invent. The review trade-off is to leave every cell on the omission list empty, including hoop stress and the radiator coefficient, even when a later question would be shorter with a guess. A guessed heat-transfer coefficient is not a small convenience. It is a radiator design this course deliberately does not contain. The same is true of a guessed loss-evaluation price: the enquiry owns it.'
    ],
    decision: [
      'Sign the formula sheet when the kept identities recompute and when the omission list is complete. The list is insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient. Record that each depends on the edition, the manufacturer, or the enquiry. Reject a sheet that has grown a basic insulation level, a rise limit, a tolerance band, a gas limit, a creepage factor, a price, an inrush multiple, a slope, a hoop stress, or a heat-transfer coefficient. The contract edition remains above the calculator.'
    ],
    mistakes: [
      'Printing a universal inrush multiple because the sheet looked empty there.',
      'Printing a relay slope or a hoop stress from memory.',
      'Designing a radiator from an assumed heat-transfer coefficient.'
    ],
    checks: [
      'The omission list matches the ten items this course refuses.',
      'Each item names the edition, the manufacturer, or the enquiry.',
      'Kept numbers still match ' + N.coreCheck + ', ' + N.oilExpand + ', ' + N.autoMVA + ', ' + N.waterG + ', ' + N.hold10 + ' and ' + N.stress + '.',
      'Terminal currents ' + N.i400 + ' A and ' + N.i220 + ' A are still not added.'
    ],
    examples: [
      {
        title: 'the omission list the reviewer reads aloud',
        paras: ['Each line is a real table or a real design choice. The sheet records the owner and does not record a number.'],
        lines: [
          'Edition: insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas values, creepage by pollution class.',
          'Enquiry: loss-evaluation prices, and a relay slope when the enquiry sets it.',
          'Manufacturer: a universal inrush multiple is not universal, hoop stress, and a radiator from an assumed heat-transfer coefficient.'
        ]
      },
      {
        title: 'the identities the reviewer still recomputes',
        paras: ['The refusal to invent tables does not excuse a drift in the arithmetic the course did teach.'],
        lines: [
          'Core: ' + N.coreCheck + ' V, rounding to 11. Expansion: ' + N.oilExpand + ' L. Auto: ' + N.autoMVA + ' MVA.',
          'Water: 0.01392 kg = ' + N.waterG + ' g. Impulse share: ' + N.hold10 + ', remainder ' + N.u10 + '.',
          'Large-unit currents stay separate: ' + N.i400 + ' A and ' + N.i220 + ' A.'
        ]
      }
    ],
    formulas: [
      'Kept: E_t = 4.44 f B A, I = S / (square root of 3 times V), expansion = V beta delta T, transformed power = S times (1 - low/high).',
      'Kept: series voltage inverse to capacitance, and impulse share = 1 minus the sinh ratio.',
      'Not kept: insulation levels, rises, tolerances, dissolved-gas values, creepage, loss-evaluation prices, inrush multiple, relay slope, hoop stress, radiator coefficient.'
    ],
    summary: [
      'The omission list is part of the sheet.',
      'Each omitted item depends on the edition, the manufacturer, or the enquiry.',
      'The corrected arithmetic is recomputed, and no new coefficient is added.'
    ],
    quiz: [
      { q: 'Name the items this course deliberately does not contain.', a: 'Insulation levels versus Um, temperature-rise limits, impedance and loss tolerances, dissolved-gas interpretation values, creepage by pollution class, loss-evaluation prices, a universal inrush multiple, a relay slope, hoop stress, and a radiator design from an assumed heat-transfer coefficient.' },
      { q: 'Who owns those items?', a: 'Each depends on the edition, the manufacturer, or the enquiry. The sheet does not replace that owner with a remembered number.' },
      { q: 'Why is a single inrush multiple refused?', a: 'This course does not contain a universal inrush multiple. The multiple depends on the design and the manufacturer.' },
      { q: 'What does the review still require the core line to show?', a: '4.44 times 50 times 1.65 times ' + N.area + ' = ' + N.coreCheck + ' V, rounding to 11 V per turn. A sheet that skips the check while listing omissions has only done half the review.' }
    ]
  }
];

module.exports = specs.map(render);
