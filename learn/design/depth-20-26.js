/* Extra depth for chapters 20–26. Numbers come from course-math.js. */
'use strict';

var N = require('./course-math').N;

function p(t) { return '<p>' + t + '</p>\n'; }
function h2(t) { return '<h2>' + t + '</h2>\n'; }
function ul(items) {
  return '<ul>\n' + items.map(function (item) { return '<li>' + item + '</li>\n'; }).join('') + '</ul>\n';
}
function q(question, answer, n) {
  return '<li><p>' + question + '</p><details class="guide-card"><summary>Show answer to question ' + n + '</summary><p>' + answer + '</p></details></li>\n';
}
function fig(title, svg, caption) {
  return '<figure style="margin:16px 0"><svg viewBox="0 0 360 150" width="100%" role="img" aria-label="' + title + '" style="display:block;max-width:100%;height:auto;background:#0d1b2e;border:1px solid #1e3a5c;border-radius:12px">' + svg + '</svg><figcaption style="margin-top:8px;color:var(--muted);font-size:.9rem">' + caption + '</figcaption></figure>\n';
}

var questions = {
  20: [
    q('800 L at 0.87 kg/L and 20 mg/kg moisture. How many grams of water is that?', '800 × 0.87 = 696 kg. 696 × 20 mg/kg = 13920 mg = 13.92 g. The 20 mg/kg is an input, not a pass limit.', 4),
    q('Does 13.92 g mean the oil has failed?', 'No. Whether 20 mg/kg is acceptable is the oil specification and the contract.', 5),
    q('A warranty period equals the loading-guide life. True or false?', 'False. Warranty is a contract. Thermal life is a calculation in the loading-guide edition at a stated hot-spot temperature.', 6),
    q('A spares list says “one set of spares”. What is missing?', 'The parts. A bushing of a stated type, a fan of a stated duty, a gasket compound. The list has to name them.', 7),
    q('Can a dissolved-gas tool decide that a unit has failed?', 'No. It arranges gases a laboratory has already measured. The interpretation limits are in the guide’s edition.', 8),
    q('Why is 0.87 kg/L stated rather than used as a universal density?', 'Mineral-oil density varies. The oil specification has the density of the oil in the tank.', 9)
  ].join(''),
  21: [
    q('Five series layers, four of relative capacitance 1 and one of 0.5, at 110 kV. What voltage is on the small layer?', '(110 / 6) / 0.5 = 36.67 kV. Each unit-capacitance layer has 110/6 = 18.33 kV. 4 × 18.33 + 36.67 = 109.99 kV, which rounds to 110 kV.', 4),
    q('Why does the smaller capacitance take more voltage?', 'Series charge is the same. Voltage is charge over capacitance, so the small capacitance takes the larger share.', 5),
    q('What is a test tap for?', 'Measuring capacitance and dissipation factor. The limit is in the bushing standard’s edition or the maker’s instruction.', 6),
    q('Why is there no millimetre-per-kilovolt for creepage?', 'Creepage depends on the pollution class at the site and on the selection standard. A single factor would hide that choice.', 7),
    q('OIP, RIP and RIS are the same insulation. True or false?', 'False. OIP is oil-impregnated paper. RIP is resin-impregnated paper. RIS is resin-impregnated synthetics.', 8),
    q('The 110 kV in the example is a test voltage from IEC 60076-3. True or false?', 'False. It was chosen so the shares sum in a round way. It is not a test level.', 9)
  ].join(''),
  22: [
    q('±10% in 1.25% steps. How many positions?', '10 / 1.25 = 8 steps each side, plus the principal tap: 17 positions.', 4),
    q('Step voltage on the 11 kV winding, and the current in a 5 Ω transition resistor.', '0.0125 × 11000 = 137.5 V. 137.5 / 5 = 27.5 A. The bridging time, which sets the energy, is the mechanism’s. This page does not invent it.', 5),
    q('What does a de-energised tap-changer require that an on-load changer does not?', 'The transformer isolated. An on-load changer transfers current while the unit carries load, through a selector and a diverter.', 6),
    q('Can main-tank gas guidance be used unchanged on the diverter compartment?', 'No. The diverter generates gas in normal switching. The interpretation has to be the one for that tap-changer design.', 7),
    q('Voltage at +10% and at −10% of 11 kV.', '12100 V and 9900 V. 11000 × 1.10 and 11000 × 0.90.', 8),
    q('27.5 A happened to be near the high-voltage winding current. Is that a design rule?', 'No. It is a coincidence of the 5 Ω and the 137.5 V chosen for the example.', 9)
  ].join(''),
  23: [
    q('At α = 10, what fraction of U remains at 10% of the winding from the line?', 'sinh(9) / sinh(10) = ' + N.u10 + '. The first 10% of the turns therefore holds ' + N.hold10 + ' of the surge at that first instant.', 4),
    q('Doubling series capacitance does what to α?', 'Divides α by √2. 10 / √2 = ' + N.alpha2 + '. The line-end share falls from ' + N.hold10 + ' to ' + N.hold10b + ' in this model.', 5),
    q('Does the formula set the impulse test voltage?', 'No. It distributes a voltage U that the edition assigns to Um. This lesson does not choose U.', 6),
    q('What is α?', '√(C<sub>g</sub> / C<sub>s</sub>), ground capacitance over series capacitance. A large α concentrates the first instant of the surge at the line end.', 7),
    q('Final distribution of a grounded-neutral winding is what shape?', 'Linear. Each fraction of the turns holds that fraction of the voltage after the transient dies.', 8),
    q('Interleaving cancels the impulse. True or false?', 'False. It moves the initial distribution closer to the final one by raising series capacitance. The line-end turns are still designed for the test.', 9)
  ].join(''),
  24: [
    q('The example site rule says the bund holds the full 800 L. How many cubic metres is that?', '0.800 m³. Rain, firefighting water and freeboard are extra only if the site rule says they are.', 4),
    q('Is 22.4 L the bund volume?', 'No. 22.4 L is thermal expansion of 800 L over 40 K at 0.0007 per kelvin. The bund example is the whole 800 L under a stated site rule.', 5),
    q('A higher fire point removes the bund. True or false?', 'False. Fire behaviour and containment are separate lines. A liquid that is harder to ignite can still spill.', 6),
    q('Name the IEC specification this chapter uses for mineral insulating oil.', 'IEC 60296. Ester liquids have their own specifications. Do not carry a mineral-oil thermal design onto an ester without saying so.', 7),
    q('Pressure relief, deluge and nitrogen injection are one system. True or false?', 'False. Pressure relief limits tank pressure. A deluge is a fire-protection system. Nitrogen injection tries to limit oxygen. Each is sized by its supplier against the site rule.', 8),
    q('Why does this page not size a nozzle or a nitrogen cylinder?', 'Those sizes belong to the supplier and the site rule. Naming the systems is not sizing them.', 9)
  ].join(''),
  25: [
    q('500 MVA at 400 kV. What is the line current?', N.i400 + ' A. 500×10⁶ / (√3 × 400×10³). The low-voltage line current is ' + N.i220 + ' A.', 4),
    q('Why is the heat at 300 MVA not 0.6 × 950 kW?', 'Only the load loss scales with current squared. 800 × 0.36 + 150 = 438 kW, not 570 kW.', 5),
    q('Volts per turn with 1155 high-voltage turns.', 'Phase voltage is 400 kV / √3. Divided by 1155 turns that is ' + N.et500 + ' V.', 6),
    q('Net area of a wound limb at 1.7 T.', N.et500 + ' / (4.44 × 50 × 1.7) = ' + N.a500 + ' m². Half of that, ' + N.a500half + ' m², is this example’s return-limb choice, not a required split.', 7),
    q('Is 225 MVA the winding power of this chapter’s unit?', 'Only if it is the autotransformer of Chapter 15. This chapter’s currents are the two-winding terminal currents.', 8),
    q('150 kW and 800 kW are a published guarantee. True or false?', 'False. They are stated targets for the arithmetic. The cooling stages 300/400/500 MVA are this example’s nameplate, not a required split.', 9)
  ].join(''),
  26: [
    q('Which formula turns 11 V per turn back into core area?', 'A = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².', 4),
    q('Why are insulation levels absent?', 'They are tabulated against Um in a numbered edition. A table copied here would hide which edition it came from.', 5),
    q('What does the letter D in ODAF refer to?', 'Directed oil flow. It is not a temperature rise and not a power.', 6),
    q('Show the oil-expansion line for 800 L, 0.0007 /K and 40 K.', '800 × 0.0007 × 40 = 22.4 L.', 7),
    q('Show the autotransformer line for 500 MVA and 400/220 kV.', '500 × (1 − 220/400) = 225 MVA transformed. Through power stays 500 MVA.', 8),
    q('The design calculator outranks the contract. True or false?', 'False. The calculator is a first-pass tool for the same equations. The contract’s edition outranks both the calculator and this sheet.', 9)
  ].join('')
};

var sections = {
  20: [
    h2('A mass is not a verdict'),
    p('13.92 g is the water implied by 20 mg/kg in 800 L at 0.87 kg/L. A reviewer who treats 13.92 g, or 20 mg/kg, as a fail has skipped the specification. The same discipline applies to a dissolved-gas list: the tool arranges numbers the laboratory measured. The guide’s edition decides what they mean.'),
    h2('Worked example: 696 kilograms, then 13.92 grams'),
    p('800 × 0.87 = 696 kg. 696 × 20 / 1 000 000 kg = 0.01392 kg = 13.92 g. Change the density or the reported moisture and the grams change. Do not keep 13.92 if the inputs change.'),
    fig('Moisture as a mass', '<text x="24" y="48" fill="#e8edf4" font-size="16">800 L × 0.87 = 696 kg</text><text x="24" y="84" fill="#f5a623" font-size="16">× 20 mg/kg = 13.92 g</text><text x="24" y="118" fill="#9fb0c4" font-size="14">Not a pass or a fail</text>', '20 mg/kg and 0.87 kg/L are inputs. The limit is the oil specification.'),
    h2('Chapter summary'),
    ul(['Warranty is a contract. It is not the loading-guide life.', 'A spares list names parts.', 'Water mass and dissolved gas do not decide a failure by themselves.']),
    h2('Key formulas'),
    ul(['Mass = volume × density.', 'Water in kilograms = oil mass in kilograms × (mg/kg) / 1 000 000.', '696 × 20 / 1 000 000 = 0.01392 kg = 13.92 g.'])
  ].join(''),
  21: [
    h2('Grading is choosing the capacitances'),
    p('In a series string the charge is common, so voltage shares inversely with capacitance. A shorter foil has less area and therefore less capacitance, so it takes more than its share of the voltage. A thinner dielectric raises that layer’s capacitance, so the thinner layer takes less of the series voltage, not more. The 3D bushing shows the foils. It does not replace this division. Creepage is still a site and pollution choice. This page still does not rank causes of fire.'),
    h2('Worked example: the half-capacitance layer'),
    p('Reciprocals: 1+1+1+1+2 = 6. At 110 kV, a unit layer has 18.33 kV and the half-capacitance layer has 36.67 kV. 4 × 18.33 + 36.67 = 109.99 kV. The 0.01 kV is rounding of 18.33 and 36.67, not a measurement error.'),
    fig('Series layers: the small capacitance takes more voltage', '<text x="24" y="48" fill="#e8edf4" font-size="15">Four layers 18.33 kV</text><text x="24" y="84" fill="#f5a623" font-size="15">One layer 36.67 kV</text><text x="24" y="118" fill="#9fb0c4" font-size="14">Sum rounds to 110 kV</text>', 'Relative capacitances 1, 1, 1, 1 and 0.5. The 110 kV is a teaching total, not a test level.'),
    h2('Chapter summary'),
    ul(['OIP, RIP and RIS are different constructions.', 'The smallest series capacitance takes the largest voltage.', 'Creepage follows the pollution class. There is no universal millimetre per kilovolt here.']),
    h2('Key formulas'),
    ul(['Series: voltage share is inverse to capacitance.', '110/6 = 18.33 kV on a unit layer.', '(110/6)/0.5 = 36.67 kV on the half-capacitance layer.'])
  ].join(''),
  22: [
    h2('The resistor current is real for the bridging time'),
    p('27.5 A through 5 Ω at 137.5 V is the circulating current while two taps are bridged. The energy is that current, the resistance, and the time the mechanism actually bridges. A reviewer asks for the mechanism time from the maker. A lesson that invents the milliseconds has left textbook arithmetic and started fiction.'),
    h2('Worked example: 17 positions and 27.5 amperes'),
    p('10/1.25 = 8 steps each side. 8+8+1 = 17 positions. 11000 × 0.0125 = 137.5 V. 137.5/5 = 27.5 A. +10% is 12100 V and −10% is 9900 V.'),
    fig('Tap range around the principal tap', '<text x="24" y="48" fill="#e8edf4" font-size="15">8 steps above, 8 below</text><text x="24" y="84" fill="#f5a623" font-size="15">17 positions</text><text x="24" y="118" fill="#9fb0c4" font-size="14">137.5 V / 5 Ω = 27.5 A</text>', 'The range, the step and the 5 Ω resistor are choices for this example.'),
    h2('Chapter summary'),
    ul(['DETC moves only when the unit is isolated. OLTC moves on load.', 'Positions = steps above + steps below + the principal tap.', 'Diverter gas is not read with the main-tank guide.']),
    h2('Key formulas'),
    ul(['Steps each side = range percent / step percent.', 'Step voltage = step fraction × winding voltage.', 'Circulating current = step voltage / transition resistance.'])
  ].join(''),
  23: [
    h2('The first instant is capacitive'),
    p('α = √(C<sub>g</sub> / C<sub>s</sub>). For a grounded neutral, the teaching distribution is u/U = sinh(α(1−x)) / sinh(α), with x measured from the line end. It is a lumped model of a uniform winding. A real winding is computed by the design office. The model is here because it makes the line-end share visible without inventing a test voltage.'),
    h2('Worked example: α = 10, then α / √2'),
    p('sinh(9)/sinh(10) = ' + N.u10 + ', so the first tenth holds ' + N.hold10 + '. After series capacitance doubles, α = ' + N.alpha2 + ' and the same tenth holds ' + N.hold10b + '. The drop is why interleaving is used. It does not choose U.'),
    fig('Line-end share before and after series capacitance doubles', '<text x="24" y="48" fill="#e8edf4" font-size="15">α = 10 → first 10% holds ' + N.hold10 + '</text><text x="24" y="88" fill="#f5a623" font-size="15">α = ' + N.alpha2 + ' → holds ' + N.hold10b + '</text><text x="24" y="122" fill="#9fb0c4" font-size="14">U itself is not chosen here</text>', 'The labels are the share held by the first 10% of the turns: 1 minus sinh(α(1−x))/sinh(α) at x = 0.1. The sinh ratio itself is the voltage still remaining there, ' + N.u10 + ' and ' + N.u10b + '.'),
    h2('Chapter summary'),
    ul(['Initial distribution is capacitive. Final distribution of a grounded neutral is linear.', 'Large α concentrates voltage on the line-end turns.', 'Interleaving lowers α. It does not cancel the impulse.']),
    h2('Key formulas'),
    ul(['α = √(C<sub>g</sub> / C<sub>s</sub>).', 'u/U = sinh(α(1−x)) / sinh(α).', 'At α = 10 and x = 0.1, the remainder is ' + N.u10 + '.'])
  ].join(''),
  24: [
    h2('Two lines, and a third that is not the bund'),
    p('Fire point and spill containment answer different questions. Expansion answers a third: where the oil goes when it gets hot but stays in the tank. 22.4 L is that third question. 0.800 m³ is the spill question under this example’s site rule. A reviewer who uses one number for the other has mixed a conservator with a bund.'),
    h2('Worked example: 800 litres is 0.800 cubic metres'),
    p('800 L = 0.800 m³. If the site rule adds rain, the bund is larger by whatever that rule says. This arithmetic stops at the oil. A higher fire point does not shrink 0.800 m³.'),
    fig('Spill volume is not the expansion volume', '<text x="24" y="48" fill="#e8edf4" font-size="16">Bund example 0.800 m³</text><text x="24" y="86" fill="#f5a623" font-size="16">Expansion example 22.4 L</text><text x="24" y="120" fill="#9fb0c4" font-size="14">Different duties</text>', 'The site rule in the bund example is “hold the full oil volume”. It is not claimed as every fire code.'),
    h2('Chapter summary'),
    ul(['Fire behaviour and containment are separate specification lines.', 'The bund example holds 0.800 m³ because the stated rule says the full 800 L.', 'Do not copy a mineral-oil thermal design onto another liquid.']),
    h2('Key formulas'),
    ul(['800 L = 0.800 m³.', 'Expansion stays ΔV = V β ΔT = 22.4 L for the other example.', 'No nozzle or cylinder size is calculated here.'])
  ].join(''),
  25: [
    h2('Three cooling stages do not share heat in proportion to power'),
    p('At 0.6 of rated current, load loss is 0.36 of the full-load load loss. No-load loss stays. So 300 MVA on this example’s plate is not 60% of the 950 kW full-load heat. A reviewer who scales total heat with MVA has forgotten the constant term. The 150 kW and 800 kW are stated targets. The 300/400/500 MVA split is this nameplate, not a standard.'),
    h2('Worked example: 438, 662 and 950 kilowatts'),
    p('800 × 0.36 + 150 = 438 kW at 300 MVA. 800 × 0.64 + 150 = 662 kW at 400 MVA. 800 + 150 = 950 kW at 500 MVA. The line current at 400 kV is ' + N.i400 + ' A. Volts per turn at 1155 turns is ' + N.et500 + ' V. Limb area at 1.7 T is ' + N.a500 + ' m².'),
    fig('Heat at three stated cooling stages', '<text x="24" y="44" fill="#e8edf4" font-size="15">300 MVA → 438 kW</text><text x="24" y="78" fill="#f5a623" font-size="15">400 MVA → 662 kW</text><text x="24" y="112" fill="#9fb0c4" font-size="15">500 MVA → 950 kW</text>', 'No-load loss is 150 kW in every line. Only the 800 kW load loss scales with current squared.'),
    h2('Chapter summary'),
    ul(['Terminal currents use S / (√3 V).', 'A five-limb return area of half the wound limb is this example’s choice.', 'Do not add Chapter 15’s 225 MVA to these currents.']),
    h2('Key formulas'),
    ul(['I<sub>400</sub> = ' + N.i400 + ' A. I<sub>220</sub> = ' + N.i220 + ' A.', 'E<sub>t</sub> = ' + N.et500 + ' V. A = ' + N.a500 + ' m² at 1.7 T.', 'Heat = 150 + 800 × (MVA/500)² kilowatts, for these stated losses.'])
  ].join(''),
  26: [
    h2('The sheet is a consistency check'),
    p('Every formula on this page was used in an earlier chapter with the units written beside it. A reviewer who finds a new number here that the owning chapter does not have has found a drift. The tables that depend on an edition stay in that edition. The calculator is a first-pass tool for the same equations. It does not outrank the contract.'),
    h2('Worked example: 11 volts, one more time'),
    p('4.44 × 50 = 222. 222 × 1.65 = 366.3. 366.3 × ' + N.area + ' = ' + N.coreCheck + ' V, which rounds to 11. That is the high-voltage volts per turn of the 1000-turn winding. If this product stops equalling 11, Chapter 3 and this sheet have parted.'),
    fig('One check the appendix must keep', '<text x="24" y="50" fill="#e8edf4" font-size="16">4.44 × 50 × 1.65</text><text x="24" y="86" fill="#f5a623" font-size="16">× ' + N.area + ' m²</text><text x="24" y="120" fill="#9fb0c4" font-size="16">= ' + N.coreCheck + ' V</text>', 'The result rounds to the 11 V per turn the 1000 kVA example started from.'),
    h2('Chapter summary'),
    ul(['The formulas are the ones the course actually used.', 'Cooling letters are names, not ratings.', 'Insulation levels, rises, tolerances, dissolved-gas values, creepage and prices stay out.']),
    h2('Key formulas'),
    ul(['E<sub>t</sub> = 4.44 f B A.', 'I = S / (√3 V). ΔV = V β ΔT.', 'η = output / (output + losses). Lag = clock × 30°.'])
  ].join('')
};

module.exports = { questions: questions, sections: sections };
