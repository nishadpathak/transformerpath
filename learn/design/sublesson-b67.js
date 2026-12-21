/* Sub-lessons for chapters 6 and 7. */
'use strict';

var N = require('./course-math').N;
var render = require('./sublesson-render').render;
function L(text, color) { return { text: text, color: color || '#e8edf4' }; }

var specs = [
  {
    n: 6, slug: 'decisions', short: 'Cooling-stage decisions',
    description: 'How a designer attaches heat to a cooling stage, and why scaling the full-load total with current mis-states the duty of the 1000 kVA example.',
    learn: [
      'Add no-load loss to load loss times the square of current.',
      'See where a proportional scaling of the full-load total overstates the heat.',
      'Keep each cooling stage tied to its own continuous power.'
    ],
    derivation: [
      'No-load loss is present whenever the core is excited at rated voltage and frequency. Load loss at a fraction k of rated current is the rated-current load loss times k², if stray loss is being treated as scaling the same way for this estimate. For the stated inputs 1.4 kW and 10.5 kW, heat is 1.4 + 10.5 k². At full load that is 11.9 kW. At k = 0.8 it is ' + N.heat08 + ' kW. At k = 0.5 it is ' + N.heatHalf + ' kW.',
      'Scaling the 11.9 kW in proportion to current matches the true heat at full load and again at k = 1.4/10.5 = 0.133, because those are the two roots of 11.9k = 1.4 + 10.5k². Between those two currents the proportional figure is larger than the true heat, so it overstates the cooling duty. It understates the duty only below k = 0.133, where the constant no-load term dominates.'
    ],
    svg: {
      label: 'Heat of the stated losses versus current',
      lines: [L('k = 1 → 11.9 kW'), L('k = 0.8 → ' + N.heat08 + ' kW', '#f5a623'), L('k = 0.5 → ' + N.heatHalf + ' kW', '#9fb0c4')],
      caption: '1.4 kW and 10.5 kW are stated inputs. They are not a thermal-test result.'
    },
    tradeoff: [
      'A second cooling stage, such as fans on an ONAN/ONAF plate, raises the continuous power the tank can hold and spends auxiliary power and a maintenance item. Sizing the radiators for the proportional figure instead of 1.4 + 10.5k² overbuilds them through most of the load range of this example and still misses the shape of the curve. The trade-off is a simple “percent of full-load heat” rule against a sum that keeps no-load loss constant.'
    ],
    decision: [
      'Quote heat as 1.4 + 10.5 k² for this unit, name k, and attach the cooling stage to the power that stage is allowed to carry. Do not size a stage for 11.9k unless the comparison with the squared sum is also on the sheet. The 1.4 kW remains a stated input, not a core-curve result.'
    ],
    mistakes: [
      'Letting no-load loss fall with current.',
      'Saying proportional scaling under-cools the unit at ordinary partial load. For these two losses it overstates the heat between k = 0.133 and full load.',
      'Giving the fans credit at the ONAN rating.'
    ],
    checks: [
      'No-load and load losses are labelled as inputs.',
      'The k² is on the load loss only.',
      'The proportional comparison states both roots.',
      'Each cooling stage has its own power.'
    ],
    examples: [
      {
        title: 'three currents on the stated losses',
        paras: ['1.4 kW no-load and 10.5 kW load loss at rated current are inputs.'],
        lines: [
          'k = 1: 1.4 + 10.5 = 11.9 kW.',
          'k = 0.8: 1.4 + 10.5 × 0.64 = ' + N.heat08 + ' kW.',
          'k = 0.5: 1.4 + 10.5 × 0.25 = ' + N.heatHalf + ' kW.'
        ]
      },
      {
        title: 'where 11.9k crosses the true heat',
        paras: ['Set 11.9k equal to 1.4 + 10.5k². One root is k = 1. The other is k = 1.4/10.5.'],
        lines: [
          '1.4 / 10.5 = 0.133, to three decimals.',
          'At k = 0.5 the proportional figure is 11.9 × 0.5 = 5.95 kW, above ' + N.heatHalf + ' kW.',
          'Below k = 0.133 the proportional figure falls under the true heat.'
        ]
      }
    ],
    formulas: [
      'Heat ≈ P_nl + P_ll k² for this estimate.',
      '1.4 + 10.5 k². At k = 0.8, ' + N.heat08 + ' kW.',
      '11.9k equals that sum at k = 1 and at k = 1.4/10.5.'
    ],
    summary: [
      'No-load loss stays on at rated voltage.',
      'Proportional scaling overstates heat between the two roots.',
      'A cooling stage belongs to one continuous power.'
    ],
    quiz: [
      { q: 'Heat at k = 0.8 for these inputs?', a: N.heat08 + ' kW.' },
      { q: 'Where does 11.9k match 1.4 + 10.5k²?', a: 'At k = 1 and at k = 1.4/10.5 = 0.133.' },
      { q: 'Between those roots, does the proportional figure overstate or understate?', a: 'It overstates. 11.9 × 0.5 = 5.95 kW against ' + N.heatHalf + ' kW at half current.' },
      { q: 'Is 1.4 kW a result of the core-area formula?', a: 'No. It is a stated input.' }
    ]
  },
  {
    n: 6, slug: 'practice', short: 'Heat arithmetic',
    description: 'Practice the squared loss sum, the half-load efficiency that uses it, and a single-exponential rise with a time constant labelled as assumed.',
    learn: [
      'Recompute heat at three currents from the same two losses.',
      'Put that heat into a half-load efficiency with output and losses in the same unit.',
      'Read 1 − e^(−1) as the fraction of ultimate rise at one assumed time constant.'
    ],
    derivation: [
      'Efficiency is output divided by output plus losses, with every term in kilowatts. At half rated current the output of the 1000 kVA unit at unity power factor is 500 kW. The losses are 1.4 + 10.5 × 0.25 = ' + N.heatHalf + ' kW. Efficiency is 500 / (500 + ' + N.heatHalf + ') = ' + N.etaHalf + '. This is not a guaranteed efficiency. The losses are inputs.',
      'A single thermal time constant is the textbook shape θ/θ_u = 1 − e^(−t/τ). At t = τ the fraction is 1 − e^(−1) = ' + N.exp1 + '. The ultimate rise θ_u and the time constant τ come from the heat run or the maker. This page does not assign a number of minutes to τ. The ' + N.exp1 + ' figure is only the fraction at one time constant, whatever that duration is.'
    ],
    svg: {
      label: 'Approach to a steady temperature rise',
      lines: [L('Shape: 1 − e^(−t/τ)'), L('At t = τ, fraction ' + N.exp1, '#f5a623'), L('τ is not a universal time', '#9fb0c4')],
      caption: 'The fraction ' + N.exp1 + ' is 1 − e^(−1). The minutes in τ are an input from the unit, not from this page.'
    },
    tradeoff: [
      'A short time constant reaches the steady rise sooner, which means the same watts are flowing into a smaller thermal capacity. That can be a compact tank or a tank with less oil, and it gives the relays less time on an overload. A long time constant does the opposite. Choosing τ to make a loading story look comfortable is not a design. τ is measured or taken from the thermal model of the actual mass.'
    ],
    decision: [
      'Publish the three heats and the half-load efficiency with the losses named as inputs. If a rise curve is drawn, label τ as unknown unless a heat run supplied it, and use ' + N.exp1 + ' only as the fraction at t = τ. Do not print a top-oil limit. That limit is the edition and the cooling class.'
    ],
    mistakes: [
      'Using 11.9 × 0.5 as the half-load heat. The squared sum is ' + N.heatHalf + ' kW.',
      'Quoting ' + N.etaHalf + ' as a guaranteed efficiency.',
      'Stating a time constant in minutes that no test supplied.'
    ],
    checks: [
      'Output and losses share a unit.',
      'k² is applied only to the 10.5 kW.',
      'The exponential fraction is ' + N.exp1 + ' at one time constant.',
      'No temperature-rise limit is printed.'
    ],
    examples: [
      {
        title: 'half-load efficiency from the stated losses',
        paras: ['Unity power factor is an assumption of this efficiency line. The rating is 1000 kVA, so half current at unity power factor is 500 kW out.'],
        lines: [
          'Losses = ' + N.heatHalf + ' kW.',
          'Efficiency = 500 / (500 + ' + N.heatHalf + ') = ' + N.etaHalf + '.',
          'Full-load unity efficiency with 11.9 kW of loss is ' + N.eta1 + ', output 1000 over 1011.9.'
        ]
      },
      {
        title: 'one time constant on a textbook curve',
        paras: ['No duration is assigned to τ.'],
        lines: [
          'θ/θ_u = 1 − e^(−t/τ).',
          'At t = τ the exponent is −1 and the fraction is ' + N.exp1 + '.',
          'θ_u is the steady rise for the load in question. It is not chosen on this page.'
        ]
      }
    ],
    formulas: [
      'P(k) = 1.4 + 10.5 k² kilowatts, inputs as stated.',
      'η = P_out / (P_out + losses). Half-load unity: ' + N.etaHalf + '.',
      'At t = τ, θ/θ_u = ' + N.exp1 + '.'
    ],
    summary: [
      'Half-load heat is ' + N.heatHalf + ' kW, not 5.95 kW.',
      'Half-load efficiency is ' + N.etaHalf + ' on these inputs.',
      'The exponential fraction is not a time in minutes.'
    ],
    quiz: [
      { q: 'What is the half-load heat?', a: N.heatHalf + ' kW.' },
      { q: 'What is the half-load unity efficiency?', a: N.etaHalf + ', from 500 / (500 + ' + N.heatHalf + ').' },
      { q: 'What fraction of the ultimate rise is reached at t = τ?', a: N.exp1 + ', which is 1 − e^(−1).' },
      { q: 'Why is τ not given in minutes?', a: 'The minutes belong to the thermal capacity of the unit. This page only shows the shape.' }
    ]
  },
  {
    n: 6, slug: 'review', short: 'Cooling review',
    description: 'Review a cooling note for a proportional heat that overstates partial load, a time constant with invented minutes, and a rise limit copied from memory.',
    learn: [
      'Recompute 1.4 + 10.5k² at the current the note used.',
      'Reject a rise limit that the edition did not supply.',
      'Keep the 20/25 MVA fan story from migrating onto the 1000 kVA losses.'
    ],
    derivation: [
      'The review identity is small: no-load stays, load loss scales with k², and the proportional line 11.9k is a comparison, not the heat. A note that sizes radiators for 80 percent of 11.9 kW because the current is 0.8 is using 9.52 kW against the squared sum ' + N.heat08 + ' kW. The note is high, not low. The earlier mistake of saying this “under-cools at light load” has the ordinary partial-load range backwards.',
      'A top-oil or hot-spot limit in kelvin is the cooling standard’s edition and the cooling class. Seeing a round rise on a sheet without that citation is the same class of error as inventing an insulation level. Send it back.'
    ],
    svg: {
      label: 'Proportional heat against the squared sum',
      lines: [L('At k = 0.8, sum ' + N.heat08 + ' kW'), L('11.9 × 0.8 = 9.52 kW', '#f5a623'), L('Proportional figure is higher', '#9fb0c4')],
      caption: 'For these stated losses the proportional figure is the larger one at k = 0.8.'
    },
    tradeoff: [
      'Accepting a slightly high radiator estimate wastes surface and money and does not create a safety case, because the no-load term still has to be checked at very low current where the proportional figure goes the other way. The review does not need a new radiator design. It needs the sheet to show 1.4 + 10.5k² at the current it claims to have designed for.'
    ],
    decision: [
      'Pass the cooling note if the heat at the stated k matches 1.4 + 10.5k², the losses are labelled as inputs, and no rise limit or time in minutes has been added. Fail it if 11.9k was used as the heat between the roots, or if a fan stage was given the ONAN power.'
    ],
    mistakes: [
      'Using 9.52 kW as the heat at k = 0.8.',
      'Describing that error as under-cooling.',
      'Printing a temperature rise in kelvin with no edition.'
    ],
    checks: [
      'The k used in the note is written down.',
      'The squared sum is beside any proportional comparison.',
      'τ, if shown, has no invented duration.',
      'The cooling stage matches the power it serves.'
    ],
    examples: [
      {
        title: 'the k = 0.8 comparison a reviewer repeats',
        paras: ['Both figures use the same stated full-load total. Only one is the heat.'],
        lines: [
          'Squared sum: ' + N.heat08 + ' kW.',
          'Proportional: 11.9 × 0.8 = 9.52 kW.',
          '9.52 is higher than ' + N.heat08 + '. The proportional figure overstates this duty.'
        ]
      },
      {
        title: 'a rise number that cannot be signed',
        paras: ['The exponential shape may be drawn. A limit may not be invented.'],
        lines: [
          'At one assumed time constant the fraction of ultimate rise is ' + N.exp1 + '.',
          'The ultimate rise itself is not on this page.',
          'A kelvin limit needs the edition and the cooling class.'
        ]
      }
    ],
    formulas: [
      'P(0.8) = ' + N.heat08 + ' kW.',
      '11.9 × 0.8 = 9.52 kW, which is not P(0.8).',
      '1 − e^(−1) = ' + N.exp1 + '.'
    ],
    summary: [
      'At ordinary partial load the proportional heat is high, not low.',
      'Half-load heat remains ' + N.heatHalf + ' kW.',
      'Rise limits are not invented here.'
    ],
    quiz: [
      { q: 'Which is the heat at k = 0.8, 9.52 kW or ' + N.heat08 + ' kW?', a: N.heat08 + ' kW. 9.52 kW is 11.9 × 0.8.' },
      { q: 'Does that mean the proportional figure under-cools the unit?', a: 'No. It overstates the heat at k = 0.8 for these losses.' },
      { q: 'What is ' + N.exp1 + '?', a: 'The fraction of ultimate rise at t = τ. It is not a number of minutes.' },
      { q: 'Where does a temperature-rise limit come from?', a: 'The edition of the cooling standard and the cooling class, not this lesson.' }
    ]
  },
  {
    n: 7, slug: 'decisions', short: 'Tank decisions',
    description: 'How a designer treats oil volume, an assumed expansion coefficient, and conservator volume as separate decisions from the cooling surface.',
    learn: [
      'Expand an oil volume with a coefficient that is labelled assumed.',
      'Keep the expansion volume from being used as a radiator design.',
      'Separate oil mass, used for moisture later, from oil volume.'
    ],
    derivation: [
      'A volume of oil grows by about β × ΔT × V when β is the volumetric expansion coefficient and ΔT is the temperature rise of that oil. For a stated 800 litres and a stated β of 0.0007 per kelvin, a 40 K rise is 800 × 0.0007 × 40 = ' + N.oilExpand + ' litres. A 50 K rise on the same inputs is ' + N.expand50 + ' litres. Neither kelvin rise is a standard limit. Both are teaching temperature changes.',
      'β itself depends on the oil. Replacing 0.0007 with 0.0008 at 40 K changes the expansion from ' + N.oilExpand + ' litres to ' + N.expandBeta + ' litres. The tank or the conservator has to hold the expansion of the oil that was actually filled, at the temperature swing the duty produces. Radiator surface is a different question. It removes heat. It does not set β.'
    ],
    svg: {
      label: 'Expansion of a stated 800 litre fill',
      lines: [L('β 0.0007, 40 K → ' + N.oilExpand + ' L'), L('β 0.0007, 50 K → ' + N.expand50 + ' L', '#f5a623'), L('β 0.0008, 40 K → ' + N.expandBeta + ' L', '#9fb0c4')],
      caption: '800 litres and both coefficients are assumed inputs. The rises are teaching changes, not limits.'
    },
    tradeoff: [
      'A conservator sized for a large swing gives room for a hot day and a cold start, and it adds oil, a pipe and a maintenance point. A tank with no conservator has to absorb the same expansion in a gas space or a corrugated wall. Those are construction choices. Under-sizing the free volume relative to β V ΔT overflows. Over-sizing costs oil. The coefficient has to be the oil’s, not a round number kept because the example used it.'
    ],
    decision: [
      'State the fill, the coefficient and the temperature swing as inputs, then publish the litres. For the teaching fill use 800 litres, β = 0.0007 /K and 40 K to get ' + N.oilExpand + ' litres, and show the two neighbouring cases so a reviewer sees the sensitivity. Do not design radiator area from these litres.'
    ],
    mistakes: [
      'Treating ' + N.oilExpand + ' litres as a required conservator from a standard.',
      'Using the expansion volume as a cooling-surface calculation.',
      'Keeping β = 0.0007 after the oil data sheet names a different coefficient.'
    ],
    checks: [
      'Fill, β and ΔT are each labelled.',
      'The product is in litres when the fill is in litres.',
      'A second β or a second ΔT is shown if the first is called sensitive.',
      'Radiator area is not derived from the expansion.'
    ],
    examples: [
      {
        title: 'three expansions of 800 litres',
        paras: ['All three coefficients and rises are stated inputs.'],
        lines: [
          '800 × 0.0007 × 40 = ' + N.oilExpand + ' litres.',
          '800 × 0.0007 × 50 = ' + N.expand50 + ' litres.',
          '800 × 0.0008 × 40 = ' + N.expandBeta + ' litres.'
        ]
      },
      {
        title: 'mass is not the expansion',
        paras: ['An assumed density of 0.87 kg/litre turns the same 800 litres into a mass used later for moisture. Density is an input.'],
        lines: [
          '800 × 0.87 = 696 kg.',
          'Expansion was ' + N.oilExpand + ' litres, not 696 of anything.',
          'Moisture arithmetic uses the kilograms. Expansion uses the litres and β.'
        ]
      }
    ],
    formulas: [
      'ΔV = β × ΔT × V, with β and ΔT stated.',
      '800 × 0.0007 × 40 = ' + N.oilExpand + ' litres.',
      'Mass = volume × density. 800 × 0.87 = 696 kg at the assumed density.'
    ],
    summary: [
      'Expansion of this fill at the stated 40 K case is ' + N.oilExpand + ' litres.',
      'β is an oil property, assumed here.',
      'Radiators are not sized from ΔV.'
    ],
    quiz: [
      { q: 'What is 800 × 0.0007 × 40?', a: N.oilExpand + ' litres.' },
      { q: 'What changes if β is 0.0008 instead?', a: 'The 40 K expansion becomes ' + N.expandBeta + ' litres.' },
      { q: 'Why is 696 kg not the expansion?', a: '696 kg is 800 litres times an assumed density of 0.87. Expansion is a volume change.' },
      { q: 'Does this litre figure size a radiator?', a: 'No. Radiator surface is a heat question. Expansion is a volume question.' }
    ]
  },
  {
    n: 7, slug: 'practice', short: 'Oil-volume arithmetic',
    description: 'Practice oil expansion, oil mass and the water mass that belongs to a stated moisture, keeping kilograms and grams distinct.',
    learn: [
      'Recompute the three expansions from the same 800 litre fill.',
      'Turn volume into mass with a stated density.',
      'Turn a milligram-per-kilogram moisture into grams without dropping a factor of 1000.'
    ],
    derivation: [
      'Moisture content in milligrams per kilogram times oil mass in kilograms, divided by 1 000 000, is kilograms of water. Multiply by 1000 for grams. For 696 kg at a stated 20 mg/kg, water is 696 × 20 / 1 000 000 = 0.01392 kg = ' + N.waterG + ' g. The 20 mg/kg is an assumed report for the example, not an acceptance limit for oil in service.',
      'The same 696 kg does not appear in the expansion product. Mixing the two is a unit error: expansion is litres, moisture is a mass fraction of the oil mass. A conservator sized to ' + N.waterG + ' g would be absurd, and a moisture report of ' + N.oilExpand + ' litres would be equally absurd. The review is mostly “which quantity is this?”'
    ],
    svg: {
      label: 'Litres of expansion and grams of water',
      lines: [L('Expansion ' + N.oilExpand + ' L'), L('Oil mass 696 kg', '#f5a623'), L('Water ' + N.waterG + ' g at 20 mg/kg', '#9fb0c4')],
      caption: '20 mg/kg is a stated moisture for the example, not a pass limit. Water is ' + N.waterG + ' g, which is 0.01392 kg.'
    },
    tradeoff: [
      'Quoting moisture in grams makes a small number visible. Quoting it in percent of oil makes it look negligible and hides the same 0.01392 kg. The trade-off is readability against a unit that still has to match the laboratory report. Keep the milligram-per-kilogram figure, the kilograms of oil, and the grams of water on one line so the 1 000 000 is visible.'
    ],
    decision: [
      'On the tank sheet, sign ' + N.oilExpand + ' litres only for the stated β and ΔT, sign 696 kg only for the stated density, and sign ' + N.waterG + ' g only for the stated 20 mg/kg. Change any input and cross out the result. Do not carry 13.92 forward when the sample says something else.'
    ],
    mistakes: [
      'Calling 696 × 20 / 1 000 000 a result in grams. That quotient is 0.01392 kg.',
      'Using ' + N.oilExpand + ' as a moisture.',
      'Treating 20 mg/kg as a limit from a standard.'
    ],
    checks: [
      'β, ΔT and V are the expansion inputs.',
      'Density is stated before a mass appears.',
      'Water in kilograms is shown before the gram figure.',
      '20 mg/kg is labelled assumed.'
    ],
    examples: [
      {
        title: 'expansion and mass from one fill',
        paras: ['800 litres is the teaching fill. Density 0.87 kg/litre is assumed.'],
        lines: [
          'Expansion at β = 0.0007 and 40 K: ' + N.oilExpand + ' litres.',
          'Mass: 800 × 0.87 = 696 kg.',
          'A 50 K swing on the same β is ' + N.expand50 + ' litres, not a new mass.'
        ]
      },
      {
        title: 'grams of water from 20 mg/kg',
        paras: ['The moisture is stated. It is not a diagnosis.'],
        lines: [
          '696 × 20 / 1 000 000 = 0.01392 kg.',
          '0.01392 kg × 1000 = ' + N.waterG + ' g.',
          'If the report is not 20 mg/kg, ' + N.waterG + ' g is no longer the water.'
        ]
      }
    ],
    formulas: [
      'ΔV = β ΔT V = ' + N.oilExpand + ' litres in the 40 K case.',
      'Mass = 800 × 0.87 = 696 kg.',
      'Water kilograms = mass × (mg/kg) / 1 000 000 = 0.01392 kg = ' + N.waterG + ' g.'
    ],
    summary: [
      'Expansion and moisture are different quantities.',
      'The quotient before ×1000 is kilograms.',
      '20 mg/kg is assumed.'
    ],
    quiz: [
      { q: 'What is 696 × 20 / 1 000 000?', a: '0.01392 kg, which is ' + N.waterG + ' g.' },
      { q: 'What is the 40 K expansion?', a: N.oilExpand + ' litres.' },
      { q: 'Why not call 0.01392 a gram figure?', a: 'The division by 1 000 000 converts mg/kg times kilograms into kilograms. Grams need another factor of 1000.' },
      { q: 'Is 20 mg/kg a pass limit?', a: 'No. It is the moisture stated for this example.' }
    ]
  },
  {
    n: 7, slug: 'review', short: 'Tank review',
    description: 'Review a tank note for a swapped expansion and moisture, an unlabelled expansion coefficient, and a radiator sized from oil growth.',
    learn: [
      'Recompute litres and grams from the stated inputs.',
      'Reject a radiator area that cites the expansion litres.',
      'Keep the coefficient and the density labelled as assumed.'
    ],
    derivation: [
      'The tank page owns ΔV = β ΔT V and the mass used later for a moisture fraction. It does not own heat-transfer area. A note that divides the ' + N.heat08 + ' kW of Chapter 6 by an assumed heat-transfer coefficient to “get” a radiator has imported a coefficient this course refuses to invent. Send that note away. The expansion check is only the product of the three stated inputs.',
      'Unit checks are the rest of the review. Litres in, litres out for expansion. Kilograms of water before grams. A sheet that prints ' + N.waterG + ' g next to the formula that still lacks the ×1000 has the right destination and the wrong line. Make the line show 0.01392 kg first.'
    ],
    svg: {
      label: 'What the tank review signs',
      lines: [L('Sign: ' + N.oilExpand + ' L expansion'), L('Sign: ' + N.waterG + ' g water', '#f5a623'), L('Do not sign a radiator', '#9fb0c4')],
      caption: 'Both signed figures hang on assumed inputs. Neither is a radiator area.'
    },
    tradeoff: [
      'A reviewer who deletes every assumed coefficient leaves the conservator with no size at all. A reviewer who freezes 0.0007 as “the” oil coefficient will be wrong for the next oil. The line is to keep the number and the word “assumed” together, and to require the oil data when the tank is no longer a teaching sheet.'
    ],
    decision: [
      'Sign ' + N.oilExpand + ' litres, 696 kg and ' + N.waterG + ' g for the stated inputs only. Do not sign a radiator. Do not let β = 0.0007 or density 0.87 travel into a specification without the word assumed. If the moisture report changes, strike ' + N.waterG + ' g.'
    ],
    mistakes: [
      'Designing cooling surface from ' + N.oilExpand + ' litres.',
      'Printing ' + N.waterG + ' g as the direct result of dividing by 1 000 000.',
      'Dropping the word assumed from β and from the density.'
    ],
    checks: [
      'ΔV recomputes to ' + N.oilExpand + ' litres.',
      'Water shows 0.01392 kg and ' + N.waterG + ' g.',
      'No heat-transfer coefficient appears.',
      'Inputs that are not from a data sheet are labelled assumed.'
    ],
    examples: [
      {
        title: 'the product the reviewer redoes',
        paras: ['One line is enough to accept or return the expansion.'],
        lines: [
          '800 × 0.0007 × 40 = ' + N.oilExpand + '.',
          '800 × 0.0008 × 40 = ' + N.expandBeta + '.',
          'The sheet must say which coefficient it used.'
        ]
      },
      {
        title: 'the gram line',
        paras: ['Both units stay on the page.'],
        lines: [
          '696 × 20 / 1 000 000 = 0.01392 kg.',
          '0.01392 × 1000 = ' + N.waterG + ' g.',
          'A sheet that skips the kilogram line is returned.'
        ]
      }
    ],
    formulas: [
      'ΔV = ' + N.oilExpand + ' litres for the stated 40 K case.',
      'Water = 0.01392 kg = ' + N.waterG + ' g at 20 mg/kg.',
      'No radiator formula is closed on this page.'
    ],
    summary: [
      'Sign expansion and water only with their inputs.',
      'The kilogram line comes before the gram line.',
      'Cooling surface is a different chapter.'
    ],
    quiz: [
      { q: 'What does the reviewer recompute for expansion?', a: '800 × 0.0007 × 40 = ' + N.oilExpand + ' litres, if those are the stated inputs.' },
      { q: 'What is the water in kilograms?', a: '0.01392 kg, equal to ' + N.waterG + ' g.' },
      { q: 'Why is a radiator absent?', a: 'Expansion does not determine heat-transfer area, and this course does not invent a heat-transfer coefficient.' },
      { q: 'When must ' + N.waterG + ' g be struck?', a: 'When the moisture is not the stated 20 mg/kg, or the oil mass is not 696 kg.' }
    ]
  }
];

module.exports = specs.map(render);
