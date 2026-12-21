/* Extra depth for chapters 14–19. Numbers come from course-math.js. */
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
  14: [
    q('Normal peak density is 1.65 T. With a close at voltage zero and residual of 0.7 of peak, what density would a linear core be asked for?', '2 + 0.7 = 2.7 times normal peak. 2.7 × 1.65 = ' + N.linearB + ' T. The steel saturates near 2 T, so that density does not appear in the iron.', 4),
    q('Why is a close near voltage zero the severe case?', 'Flux is the integral of voltage. Starting at a voltage zero, one half-cycle of one polarity drives about twice the normal flux change before the voltage reverses.', 5),
    q('Does the core reach ' + N.linearB + ' T?', 'No. That is the linear extrapolation. The excess flux is in air. The current needs the saturated inductance and the source impedance.', 6),
    q('What may a differential relay use so inrush does not trip it?', 'The second harmonic, as a restraint, plus a setting the study supports. This page does not give the setting.', 7),
    q('Is there a universal multiple of the ' + N.ihvLine + ' A rated current for the first peak?', 'No. The multiple depends on residual flux, closing angle, source impedance and winding resistance.', 8),
    q('A reviewer asks for the inrush setting from this lesson. What do you hand them?', 'The study of this unit on this bus.  ' + N.linearB + ' T is only the linear target that shows why the core saturates.', 9)
  ].join(''),
  15: [
    q('A 500 MVA, 400/220 kV autotransformer. What power do the windings transform?', '220/400 = 0.55. 1 − 0.55 = 0.45. 500 × 0.45 = 225 MVA. The through rating stays 500 MVA.', 4),
    q('What is the 400 kV line current at 500 MVA through?', N.i400 + ' A. 500×10⁶ / (√3 × 400×10³). That is the terminal current. It is not the transformed-power current.', 5),
    q('Why must Chapter 25’s two-winding currents not be added to the 225 MVA?', 'They are a different reading of the same voltages. One is an autotransformer. The other is two windings. Adding them double-counts the unit.', 6),
    q('What is a furnace transformer sized for, beyond a low secondary voltage?', 'A very high secondary current, a wide tap range, and bracing for repeated mechanical duty.', 7),
    q('What extra duty does a converter transformer see?', 'Harmonics, and a possible DC component in the current, which is a flux problem an ordinary power specification does not ask about.', 8),
    q('An earthing transformer is sized for continuous throughput. True or false?', 'False, unless the contract also asks it to carry load. It is sized for a short-time neutral current.', 9)
  ].join(''),
  16: [
    q('The site ratio test on the running example reads line to line. What number is the reference?', '27.5, from 11000/400. The turns ratio 1000/21 is not the line ratio.', 4),
    q('800 L, β = 0.0007 /K, 40 K. What swing must the conservator level be able to show?', '22.4 L. That is the Chapter 7 product, used here as a site check against the maker’s level marks.', 5),
    q('Where does a relative ageing rate come from?', 'The loading-guide edition, IEC 60076-7 or IEEE C57.91. This lesson does not print the rate.', 6),
    q('The conservator cannot cover 22.4 L. Which inputs do you reopen?', 'The fill volume, the expansion coefficient of the oil that was filled, and the temperature swing. The product is V × β × ΔT.', 7),
    q('A vacuum hold time is missing from this page. Where does it belong?', 'In the procedure for that unit. This page does not invent one.', 8),
    q('Installation proves the unit that arrived is the unit that was tested. Name two checks.', 'Ratio and vector group, compared with the factory record, and a trip test of Buchholz, pressure relief and the electrical relays. The pass value is the record or the edition.', 9)
  ].join(''),
  17: [
    q('High-voltage line current ' + N.ihvLine + ' A on a 100/5 current transformer. What is the secondary?', N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.', 4),
    q('Low-voltage line current ' + N.ilvLine + ' A on a 2000/5 current transformer. What is the secondary?', N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A. The relay compensates. The two secondaries are not left unmatched.', 5),
    q('Which device sees a slow accumulation of gas?', 'The Buchholz relay, as an alarm. Differential protection sees a current difference, not gas.', 6),
    q('Does inrush require the differential to be switched off?', 'No. The restraint uses the second harmonic, or a setting the study supports.', 7),
    q('Restricted earth fault and a biased differential see the same faults equally. True or false?', 'False. Restricted earth fault is there for earth faults near the neutral that a biased differential may be too coarse to see.', 8),
    q('Where does the bias slope come from?', 'The study, set above the spill that remains after ratio and vector-group compensation. This page does not give a slope.', 9)
  ].join(''),
  18: [
    q('Weights are 6 and 2. Offer A is 1.4 kW and 10.5 kW. What is the capitalised loss?', '1.4 × 6 + 10.5 × 2 = 8.4 + 21 = 29.4 units. The price is not in the sum.', 4),
    q('Offer B is 1.7 kW and 9.0 kW. By how many units does it beat A on these weights?', 'B is 1.7 × 6 + 9 × 2 = 10.2 + 18 = 28.2. 29.4 − 28.2 = 1.2 units.', 5),
    q('Why can the no-load weight be higher than the load weight?', 'No-load loss runs whenever the unit is energised. Load loss follows the current squared. The enquiry still has to state the weights. The physics does not print them.', 6),
    q('The enquiry did not state weights. What can you still rank?', 'The guaranteed kilowatts and the price, separately. Inventing weights after the bids are open is a different enquiry.', 7),
    q('What makes two loss guarantees comparable?', 'The same measurement: rated voltage and frequency for no-load, rated current and a stated reference temperature for load loss.', 8),
    q('Factory acceptance and site acceptance are defined where?', 'In the contract’s list of what is witnessed. This lesson does not add a private checklist.', 9)
  ].join(''),
  19: [
    q('Net area at 11 V per turn, 50 Hz and 1.65 T.', '11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².', 4),
    q('Offer B beats offer A by how many capitalisation units on weights 6 and 2?', '1.2 units. A is 29.4 and B is 28.2.', 5),
    q('Autotransformer transformed power at 500 MVA, 400/220 kV.', '225 MVA. 500 × (1 − 220/400) = 225.', 6),
    q('Percent resistance of 10.5 kW on 1000 kVA.', '1.05%. Load-loss kilowatts over rated kilovolt-amperes, times 100.', 7),
    q('Clock 11 lag.', '330°. 11 × 30°.', 8),
    q('Name one table this course will not print.', 'Insulation levels, temperature-rise limits, impedance tolerances, dissolved-gas values, creepage, or a capitalisation price. Each depends on an edition, a datasheet, or the enquiry.', 9)
  ].join('')
};

var sections = {
  14: [
    h2('The linear target is a warning, not a waveform'),
    p('A study of inrush needs residual flux, the closing angle, and the source impedance. This lesson only shows why a linear reading of the flux is impossible. 2.7 × 1.65 T = ' + N.linearB + ' T. Grain-oriented steel saturates near 2 T. The difference is flux in air and a large current whose peak this page does not calculate.'),
    h2('Worked example: 2.7 times the Chapter 3 peak'),
    p('Normal peak is 1.65 T on ' + N.area + ' m². A voltage-zero close with no residual aims at about twice that flux. Residual of 0.7 of peak, stated only for this illustration, makes the linear target 2.7 times, which is ' + N.linearB + ' T. Hand the relay engineer the study, not this product.'),
    fig('A linear flux target far above saturation', '<text x="24" y="50" fill="#e8edf4" font-size="16">1.65 T normal peak</text><text x="24" y="82" fill="#f5a623" font-size="16">× 2.7 → ' + N.linearB + ' T</text><text x="24" y="114" fill="#9fb0c4" font-size="14">Steel saturates near 2 T</text>', 'The ' + N.linearB + ' T figure is the extrapolation. It is not a flux density the core reaches.'),
    h2('Chapter summary'),
    ul(['Inrush is residual flux plus the point on the voltage wave.', 'The linear target shows saturation. It is not the current.', 'Protection uses a study, not a fixed multiple of rated current.']),
    h2('Key formulas'),
    ul(['Linear target with this residual assumption: (2 + 0.7) × 1.65 T = ' + N.linearB + ' T.', 'The 0.7 is stated for the illustration. It is not a measured residual.', 'There is no inrush-current formula on this page.'])
  ].join(''),
  15: [
    h2('Through power and winding power'),
    p('The terminals of a step-down autotransformer carry the through power. The series and common windings transform S × (1 − V<sub>L</sub> / V<sub>H</sub>) when both voltages are the rated line voltages of a common star. Using the through power to buy copper overbuilds the windings. Using the transformed power as the system rating understates the current at the terminals.'),
    h2('Worked example: 225 MVA beside the terminal current'),
    p('500 × (1 − 220/400) = 225 MVA transformed. The 400 kV line current at 500 MVA through is ' + N.i400 + ' A. Write both, with their names. Chapter 25’s two-winding currents are a different machine. Do not add them.'),
    fig('Through power and transformed power', '<text x="24" y="48" fill="#e8edf4" font-size="16">Through 500 MVA</text><text x="24" y="80" fill="#f5a623" font-size="16">Transformed 225 MVA</text><text x="24" y="112" fill="#9fb0c4" font-size="14">400 kV current ' + N.i400 + ' A</text>', '225 MVA sizes the windings of this autotransformer example. ' + N.i400 + ' A is the high-voltage terminal current.'),
    h2('Chapter summary'),
    ul(['Transformed power is through power times (1 − low voltage / high voltage).', 'Furnace, converter and earthing units add a duty the ordinary specification does not have.', 'The induced-voltage equation still holds.']),
    h2('Key formulas'),
    ul(['S<sub>transformed</sub> = S<sub>through</sub> × (1 − V<sub>L</sub> / V<sub>H</sub>).', '500 × 0.45 = 225 MVA.', 'I<sub>line</sub> = S<sub>through</sub> / (√3 V<sub>line</sub>).'])
  ].join(''),
  16: [
    h2('Site checks compare the unit with its own record'),
    p('A commissioning limit invented on site is not a standard. Ratio, vector group, and the trip tests are compared with the factory record and with the edition already named. The 22.4 L expansion is the same product as Chapter 7. On site it is a level-glass check, not a new coefficient.'),
    h2('Worked example: 22.4 litres on the level glass'),
    p('800 × 0.0007 × 40 = 22.4 L. If the hot mark cannot show that swing, one of the three inputs is not the tank in front of you: volume, coefficient, or rise. The line-ratio reference beside that check is still 27.5.'),
    fig('Commissioning compares two records', '<text x="24" y="48" fill="#e8edf4" font-size="15">Line ratio 27.5</text><text x="24" y="80" fill="#f5a623" font-size="15">Oil swing 22.4 L</text><text x="24" y="112" fill="#9fb0c4" font-size="14">Both come from earlier chapters</text>', 'Neither number is a new site limit. One is the nameplate ratio. The other is the expansion example.'),
    h2('Chapter summary'),
    ul(['Pass values come from the factory record or the named edition.', 'Ageing rate stays in the loading guide.', 'ΔV = V β ΔT is the conservator check, with β from the oil that was filled.']),
    h2('Key formulas'),
    ul(['Line ratio reference = 27.5.', 'ΔV = 800 × 0.0007 × 40 = 22.4 L for the stated inputs.', 'No ageing-rate formula is printed here.'])
  ].join(''),
  17: [
    h2('Compensation first, slope second'),
    p('The two secondary currents in the example differ because the current-transformer ratios were chosen for the example, not because the transformer is faulty. Ratio compensation and the Dyn11 shift remove that difference. What remains is spill from ratio error, tap position and magnetising current. The slope sits above that spill. A page that prints a slope without the study is inventing a setting.'),
    h2('Worked example: the two secondaries'),
    p(N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A. ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A. Those are the currents before compensation. They are not a restraint setting.'),
    fig('Two current-transformer secondaries before compensation', '<text x="24" y="50" fill="#e8edf4" font-size="15">HV 100/5 → ' + N.ctHv + ' A</text><text x="24" y="86" fill="#f5a623" font-size="15">LV 2000/5 → ' + N.ctLv + ' A</text><text x="24" y="120" fill="#9fb0c4" font-size="14">Compensation removes the difference</text>', 'The ratios 100/5 and 2000/5 are example choices, not a recommended pair.'),
    h2('Chapter summary'),
    ul(['Differential, restricted earth fault, overcurrent, Buchholz and pressure relief see different signals.', 'Inrush restraint is not an instruction to switch the relay off.', 'The slope is a study output.']),
    h2('Key formulas'),
    ul(['Secondary = primary × (secondary rating / primary rating).', N.ihvLine + ' A on 100/5 → ' + N.ctHv + ' A.', N.ilvLine + ' A on 2000/5 → ' + N.ctLv + ' A.'])
  ].join(''),
  18: [
    h2('Weights are the buyer’s, and they are not a price'),
    p('A capitalisation weight turns a kilowatt into a score so two offers can be ranked. This course uses units the enquiry declares. It does not use a dollar rate, because a made-up price would be a fake. If the enquiry is silent, rank the kilowatts and the price separately.'),
    h2('Worked example: 1.2 units, with the price still missing'),
    p('A: 1.4 × 6 + 10.5 × 2 = 29.4. B: 1.7 × 6 + 9.0 × 2 = 28.2. B is lower by 1.2 units on loss alone. The buyer adds the price in the same units. This page still has no price to add.'),
    fig('Loss score before price', '<text x="24" y="50" fill="#e8edf4" font-size="16">A 29.4 units</text><text x="24" y="86" fill="#f5a623" font-size="16">B 28.2 units</text><text x="24" y="120" fill="#9fb0c4" font-size="14">Difference 1.2, price not included</text>', 'The weights 6 and 2 are the example enquiry. They are not a market price.'),
    h2('Chapter summary'),
    ul(['Comparable offers use the same loss measurements.', 'Capitalisation weights come from the enquiry.', 'Factory and site acceptance witness the contract’s list.']),
    h2('Key formulas'),
    ul(['Score = (no-load kW × no-load weight) + (load kW × load weight).', 'A = 29.4. B = 28.2. Difference = 1.2.', 'Price is added by the buyer. It is not in this score.'])
  ].join(''),
  19: [
    h2('The self-test is a consistency check'),
    p('These questions use only numbers already fixed. If a later edit moves the core area and the glossary still prints ' + N.area + ' m², the course has split. The tables that are absent — insulation levels, rises, tolerances, dissolved gas, creepage, prices — stay absent on purpose.'),
    h2('Worked example: three results on one line'),
    p('Area ' + N.area + ' m². Capitalisation gap 1.2 units. Autotransformer transformed power 225 MVA. Each one is recomputed in the chapter that introduced it. This page only collects them.'),
    fig('Three results the course must keep consistent', '<text x="24" y="48" fill="#e8edf4" font-size="15">Area ' + N.area + ' m²</text><text x="24" y="80" fill="#f5a623" font-size="15">Offers differ by 1.2 units</text><text x="24" y="112" fill="#9fb0c4" font-size="15">Autotransformer 225 MVA</text>', 'A change to any input has to change the chapter that owns it, then this line.'),
    h2('Chapter summary'),
    ul(['The glossary uses the course’s own definitions.', 'The self-test is arithmetic from earlier chapters.', 'Edition-dependent tables stay out.']),
    h2('Key formulas'),
    ul(['A = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².', '29.4 − 28.2 = 1.2 capitalisation units.', '500 × (1 − 220/400) = 225 MVA.'])
  ].join('')
};

module.exports = { questions: questions, sections: sections };
