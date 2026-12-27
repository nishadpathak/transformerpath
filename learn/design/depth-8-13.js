/* Extra depth for chapters 8–13. Numbers come from course-math.js. */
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
  8: [
    q('The 1000 kVA cast-resin unit uses the same voltages as the oil example. What are the two line currents?', 'High voltage ' + N.ihvLine + ' A. Low voltage ' + N.ilvLine + ' A. I = S / (√3 V). The insulation does not appear in that equation.', 4),
    q('Why must the 3.0 A/mm² chosen for the oil winding not be copied onto the cast-resin winding?', 'The thermal path changed. Density is set by the resin or varnish, the air ducts and the temperature class. Chapter 4’s density was an oil-example choice.', 5),
    q('IEC 60085 and IEC 60076-11 do different jobs. What is each?', 'IEC 60085 designates the thermal class. IEC 60076-11 is the dry-type power-transformer part. The rise that belongs to a class is in the dry-type edition, not a number this lesson prints.', 6),
    q('Cast resin and VPI are the same process. True or false?', 'False. Cast resin encapsulates the winding in a solid resin. VPI impregnates with varnish under vacuum and pressure and then cures it.', 7),
    q('Does removing the oil remove the fire line from the specification?', 'No. It removes the liquid spill. Fire behaviour, clearances and partial discharge remain specification lines. The site rule still has to be quoted.', 8),
    q('A reviewer sees an oil temperature-rise table used for a dry-type offer. What do they do?', 'Reject the table. The rise comes from the dry-type standard’s edition, or the IEEE dry-type document the contract names.', 9)
  ].join(''),
  9: [
    q('Recompute the net core area from 11 V per turn, 50 Hz and 1.65 T.', 'A = 11 / (4.44 × 50 × 1.65) = 11 / 366.3 = ' + N.area + ' m². The check 4.44 × 50 × 1.65 × ' + N.area + ' returns ' + N.coreCheck + ' V.', 4),
    q('Why is the induced low-voltage voltage 231 V rather than ' + N.vlv + ' V?', '21 integer turns at 11 V per turn induce 231 V. The star phase voltage is 400 / √3 = ' + N.vlv + ' V. The gap is ' + N.lvDelta + ' V.', 5),
    q('Are 1.4 kW and 10.5 kW outputs of this chapter?', 'No. They are stated inputs so later chapters can add them. No-load loss comes from the steel curve, the mass and the joints.', 6),
    q('The window will not hold the copper. What is reopened first?', 'Volts per turn. It sets the core area and the turns. Impedance is not the first lever if the copper does not fit.', 7),
    q('What does this walk-through refuse to invent?', 'A leakage geometry, a short-circuit force, an impulse test voltage and a tank drawing. Each of those needs inputs this page does not have.', 8),
    q('High-voltage line current of this unit, shown from S and V.', '1 000 000 / (√3 × 11 000) = ' + N.ihvLine + ' A. The delta winding current is ' + N.ihvW + ' A.', 9)
  ].join(''),
  10: [
    q('At half rated current, unity power factor, what is the efficiency if output is 500 kW and the stated losses are 1.4 kW and 10.5 kW?', 'Load loss is 10.5 × 0.25 = 2.625 kW. Total loss is 1.4 + 2.625 = ' + N.heatHalf + ' kW. η = 500 / (500 + ' + N.heatHalf + ') = ' + N.etaHalf + '.', 4),
    q('Show percent resistance from 10.5 kW and 1000 kVA.', '%R = 10.5 / 1000 × 100 = 1.05%. That is not the impedance. Impedance also has the reactance.', 5),
    q('Regulation at 0.8 lagging uses %X = ' + N.pctX + '. What is the approximate regulation?', '1.05 × 0.8 + ' + N.pctX + ' × 0.6 = 0.840 + 4.434 = ' + N.reg + '%. The approximation is for a lagging load. It is not a nameplate tolerance.', 6),
    q('Symmetrical current on an infinite bus if z is the rounded ' + N.pctX + '%.', 'I<sub>sc</sub> ≈ ' + N.ihvLine + ' / 0.0739 = ' + N.isc + ' A on the high-voltage line. IEC 60076-5 adds factors this quotient does not include.', 7),
    q('Why is the force ratio ' + N.force + ' and not the current ratio?', 'Force follows current squared. The current ratio is about 1/0.0739. The force ratio is the square of that. It is not a hoop stress.', 8),
    q('Can a unit meet the loss guarantee and miss the impedance guarantee?', 'Yes. They are separate. %R comes from load loss. %X comes from leakage flux.', 9)
  ].join(''),
  11: [
    q('The turns give a line ratio of ' + N.lineFromTurns + '. The nameplate line ratio is 27.5. What is the difference?', '27.5 − ' + N.lineFromTurns + ' = ' + (27.5 - Number(N.lineFromTurns)).toFixed(3) + '. It is the same integer-turn compromise as the ' + N.lvDelta + ' V in Chapter 9, seen from the line terminals.', 4),
    q('Which ratio does a line-to-line measurement use?', '27.5, which is 11000/400. The winding turns ratio 1000/21 is not the line ratio on Dyn11.', 5),
    q('Where is the pass band on impedance?', 'In the edition named in the contract, or in a tighter band the contract wrote. This lesson does not print one.', 6),
    q('No-load loss and load loss are one test. True or false?', 'False. Open-circuit at rated voltage, and short-circuit at rated current, are different measurements.', 7),
    q('Routine, type and special never move between editions. True or false?', 'False. Which measurement sits in which category can move when the edition moves. The contract’s list is the list.', 8),
    q('A ratio was “corrected” by using 1000/21 as the line ratio. What is wrong?', '1000/21 is the winding ratio. On Dyn11 the line ratio divides that by √3. Using the winding ratio as the line ratio mis-states the test.', 9)
  ].join(''),
  12: [
    q('Which IEC part covers temperature rise of an oil-immersed transformer?', 'IEC 60076-2, in the edition the contract names. IEC 60076-11 is the dry-type part. Do not swap them.', 4),
    q('Which document is the general IEEE requirement for many liquid-immersed units?', 'IEEE C57.12.00. The test code that pairs with it is IEEE C57.12.90. Name the editions.', 5),
    q('Why does this chapter not print insulation levels?', 'They are tabulated against Um in a numbered edition. A copied table without that edition goes stale.', 6),
    q('Is IEEE C57.104 a pass/fail limit in this course?', 'No. It is a dissolved-gas guide. The numbers belong to the edition you open. They are not copied here.', 7),
    q('An enquiry says “comply with IEC 60076 and IEEE C57” and stops. Name two things still open.', 'The editions, and which family governs if they differ. Um is also still open, so the insulation levels are not identified.', 8),
    q('IEC 60296, IEC 60137 and IEC 60214 cover which components?', 'Mineral insulating oil, insulated bushings, and tap-changers. The edition in the order is the text.', 9)
  ].join(''),
  13: [
    q('What lag is clock 11, and what lag is clock 1?', '11 × 30° = 330°. 1 × 30° = 30°. The difference is 300°. They do not parallel.', 4),
    q('Dyn11 and Yd11 share a clock number. What is still unchecked?', 'Voltage ratio, tap position, percent impedance for load sharing, phase sequence, and whether the neutral is the one the system needs.', 5),
    q('State the IEC clock convention in one sentence.', 'The clock number times 30° is the angle by which the low-voltage line-to-neutral vector lags the high-voltage line-to-neutral vector.', 6),
    q('Why is the delta often put on the high-voltage side of a distribution unit?', 'It gives a path for third-harmonic magnetising current, and the star low-voltage winding gives a neutral for a four-wire load. That is a reason Dyn11 is common. It is not a rule that every unit is Dyn11.', 7),
    q('Two units are both Dyn11 and both 11 kV / 0.4 kV. Is the clock match enough to close the second breaker?', 'No. The ratios have to match at the taps in use, the impedances decide sharing, and the phase sequence has to be the same.', 8),
    q('Clock 0 means what lag?', '0 × 30° = 0°. The low-voltage vector is in phase with the high-voltage vector. The clock numbers run 0 to 11, and the in-phase position is number 0.', 9)
  ].join('')
};

var sections = {
  8: [
    h2('What the reviewer refuses to carry across'),
    p('The current equation does not know whether the winding is in oil or in resin. The thermal equation does. A reviewer who sees an oil current density, an oil temperature-rise table, or an oil clearance used unchanged on a cast-resin offer sends it back. The site rule for indoor fire behaviour is quoted, not assumed from the absence of a tank.'),
    h2('Worked example: the currents, written again so they cannot drift'),
    p('1 000 000 / (√3 × 11 000) = ' + N.ihvLine + ' A. 1 000 000 / (√3 × 400) = ' + N.ilvLine + ' A. Those are the line currents of the running example whether the ducts are oil or air. The conductor area is not the Chapter 4 area unless the density is stated again for this thermal path.'),
    fig('Cast resin has no oil tank; the winding still has a current', '<rect x="40" y="40" width="100" height="70" fill="none" stroke="#f5a623" stroke-width="3"/><text x="90" y="80" fill="#e8edf4" font-size="13" text-anchor="middle">Resin</text><text x="200" y="70" fill="#9fb0c4" font-size="14">I = S / (√3 V)</text><text x="200" y="96" fill="#e8edf4" font-size="13">same line current</text>', 'The picture is only the point that the rating current does not contain the word oil.'),
    h2('Chapter summary'),
    ul(['Cast resin and VPI are different dry-type processes.', 'Line current is unchanged. Current density and temperature rise are not.', 'IEC 60085 names the class. The rise is in the dry-type edition.']),
    h2('Key formulas'),
    ul(['I<sub>line</sub> = S / (√3 V<sub>line</sub>).', 'For this unit, ' + N.ihvLine + ' A at 11 kV and ' + N.ilvLine + ' A at 0.4 kV.', 'Do not copy an oil density or an oil rise table onto a dry-type unit.'])
  ].join(''),
  9: [
    h2('One sheet the later chapters are not allowed to contradict'),
    p('Chapter 9 is the place the running example is assembled. A later chapter that uses a different high-voltage current, a different core area, or a different turn count has drifted. The checks are 11 V per turn, ' + N.area + ' m² at 1.65 T, ' + N.ihvLine + ' A line, ' + N.ihvW + ' A in the delta winding, and ' + N.ilvLine + ' A on the star winding.'),
    h2('Worked example: the area check, written as a product'),
    p('4.44 × 50 = 222. 222 × 1.65 = 366.3. 366.3 × ' + N.area + ' = ' + N.coreCheck + ' V, which rounds to the 11 V we started from. If a redraw of the core changes the area, this product has to be done again before Chapter 10 uses the turns.'),
    fig('The running example is one chain of numbers', '<text x="24" y="40" fill="#e8edf4" font-size="14">11 V/turn</text><text x="24" y="68" fill="#f5a623" font-size="14">1.65 T → ' + N.area + ' m²</text><text x="24" y="96" fill="#e8edf4" font-size="14">' + N.ihvLine + ' A line, ' + N.ihvW + ' A delta</text><text x="24" y="124" fill="#9fb0c4" font-size="14">' + N.ilvLine + ' A star</text>', 'These are the teaching values. They are not a build sheet.'),
    h2('Chapter summary'),
    ul(['One fictional 1000 kVA unit runs through the design chapters.', 'Integer turns make the low-voltage induced voltage 231 V, not ' + N.vlv + ' V.', 'Losses of 1.4 kW and 10.5 kW are inputs, not a calculated core loss.']),
    h2('Key formulas'),
    ul(['E<sub>t</sub> = V<sub>winding</sub> / N for the winding whose voltage is a line or a phase voltage as the connection requires.', 'A = E<sub>t</sub> / (4.44 f B).', 'I<sub>line</sub> = S / (√3 V).'])
  ].join(''),
  10: [
    h2('Efficiency moves because the no-load term does not'),
    p('At rated current and unity power factor the output is 1000 kW and the stated losses are 11.9 kW, so η = ' + N.eta1 + '. At half current the output at unity power factor is 500 kW only if the voltage is still the rated voltage. Load loss falls to a quarter. No-load loss stays. The efficiency is then higher in this example, which is the usual shape, and it is still only as good as the stated losses.'),
    h2('Worked example: half current'),
    p('10.5 × 0.25 = 2.625 kW. 1.4 + 2.625 = ' + N.heatHalf + ' kW. 500 / (500 + ' + N.heatHalf + ') = ' + N.etaHalf + '. Compare with ' + N.eta1 + ' at full load, unity power factor. Neither figure is a guaranteed efficiency. The guarantee is the losses, tested as Chapter 11 describes.'),
    fig('Load loss falls with the square of current; no-load loss does not', '<text x="24" y="48" fill="#e8edf4" font-size="14">k = 1 → losses 11.9 kW</text><text x="24" y="80" fill="#f5a623" font-size="14">k = 0.5 → losses ' + N.heatHalf + ' kW</text><text x="24" y="112" fill="#9fb0c4" font-size="14">1.4 kW stays in both</text>', 'The 1.4 kW and 10.5 kW are the example’s inputs.'),
    '<div class="guide-card" data-lesson-calc="eta"><p><label>Fraction of rated current <output data-k>1.00</output> <input data-k-in type="range" min="20" max="100" value="100" aria-label="Current fraction"></label></p><p>At unity power factor, output = <strong data-out></strong> kW and η = <strong data-eta></strong>. Losses are 1.4 + 10.5 k².</p></div>\n<script>(function(){var root=document.querySelector("[data-lesson-calc=eta]");if(!root)return;var input=root.querySelector("[data-k-in]");function paint(){var k=Number(input.value)/100;var loss=1.4+10.5*k*k;var out=1000*k;root.querySelector("[data-k]").textContent=k.toFixed(2);root.querySelector("[data-out]").textContent=out.toFixed(1);root.querySelector("[data-eta]").textContent=(out/(out+loss)).toFixed(5);}input.addEventListener("input",paint);paint();})();</script>\n',
    h2('Chapter summary'),
    ul(['%R is load loss over rated kVA. %X is leakage reactance. They are separate.', 'The regulation approximation is %R cosφ + %X sinφ for a lagging load.', 'Short-circuit current on an infinite bus is about I/z. Force scales with the square.']),
    h2('Key formulas'),
    ul(['%R = (kW load loss / kVA) × 100 = 1.05% here.', '%X = ' + N.pctX + '% from the stated geometry, rounded.', 'η = output / (output + losses), at a stated power factor and current.'])
  ].join(''),
  11: [
    h2('A test list without an edition is a heading'),
    p('Routine, type and special are the categories IEC 60076-1 uses. Which test sits in which category is a property of the edition. A reviewer checks the contract’s list against that edition, checks that ratio and vector group are not confused with the turns ratio, and checks that no-load loss and load loss are separate lines. A tolerance printed from memory is sent back.'),
    h2('Worked example: the line ratio the meter should see'),
    p('11000/400 = 27.5. (1000/21) / √3 = ' + N.lineFromTurns + '. The difference is ' + (27.5 - Number(N.lineFromTurns)).toFixed(3) + '. Whether that is inside the contract is the edition’s band, or a tighter band the buyer wrote. This page still does not state that band.'),
    fig('Line ratio and winding ratio are not the same number on Dyn11', '<text x="24" y="50" fill="#e8edf4" font-size="15">Line ratio 27.5</text><text x="24" y="82" fill="#f5a623" font-size="15">Turns 1000/21</text><text x="24" y="114" fill="#9fb0c4" font-size="15">Divide by √3 → ' + N.lineFromTurns + '</text>', 'A line-to-line measurement is compared with 27.5.'),
    h2('Chapter summary'),
    ul(['Name the edition before calling a result a pass.', 'On Dyn11, divide the winding turns ratio by √3 to get the line ratio.', 'No-load loss, load loss and impedance are three results.']),
    h2('Key formulas'),
    ul(['Nameplate line ratio = 11000/400 = 27.5.', 'Turns line ratio = (1000/21) / √3 = ' + N.lineFromTurns + '.', 'Difference = ' + (27.5 - Number(N.lineFromTurns)).toFixed(3) + '.'])
  ].join(''),
  12: [
    h2('A map is not a photocopy of a table'),
    p('The part numbers in this chapter are the subjects those parts are known for. A reviewer uses them to see whether the enquiry named a document that actually contains the rule it thinks it cited. Temperature rise of an oil unit is not in the dry-type part. Dissolved-gas guidance is not a routine test limit. Insulation levels need an Um and an edition, which is why they are not printed here.'),
    h2('Worked example: counting what a vague sentence left open'),
    p('“Comply with IEC 60076 and IEEE C57” leaves the editions open, leaves Um open, and leaves the conflict rule open. That is three gaps before any design number is reviewed. Closing them is a list of part editions and one sentence about which family governs.'),
    fig('Each question points at a part, not at a copied limit', '<text x="20" y="40" fill="#e8edf4" font-size="14">Rise → IEC 60076-2</text><text x="20" y="68" fill="#e8edf4" font-size="14">Insulation → IEC 60076-3</text><text x="20" y="96" fill="#e8edf4" font-size="14">Short circuit → IEC 60076-5</text><text x="20" y="124" fill="#f5a623" font-size="14">Edition is the contract’s</text>', 'The titles are the subjects. The edition supplies the numbers.'),
    h2('Chapter summary'),
    ul(['Name the part and the edition.', 'Do not swap the oil temperature-rise part and the dry-type part.', 'Guides such as the dissolved-gas guide are not pass/fail tables copied into a lesson.']),
    h2('Key formulas'),
    ul(['There is no formula in this chapter that produces an insulation level or a temperature-rise limit.', 'The action is to open the named edition at the Um in the contract.', 'If two families are both cited, the contract says which one governs.'])
  ].join(''),
  13: [
    h2('A shared bus fails in degrees before it fails in percent'),
    p('A 300° displacement circulates current through the small impedance between two units as soon as the second breaker closes. The clock check is cheap and it comes first. After the clocks match, ratio, taps, impedance and phase sequence still have to match. A reviewer who only ticks “Dyn11” has not finished.'),
    h2('Worked example: clock 11 against clock 1, and clock 0'),
    p('11 × 30 = 330. 1 × 30 = 30. 330 − 30 = 300. Clock 0 is 0 × 30 = 0, the in-phase position itself. Dyn11 and Dyn1 are not in that set. Dyn11 and Yd11 are both 330° and still need the rest of the checks for a shared bus.'),
    fig('Clock 11 lags by 330 degrees; clock 1 lags by 30 degrees', '<circle cx="90" cy="78" r="40" fill="none" stroke="#9fb0c4"/><text x="90" y="74" fill="#f5a623" font-size="14" text-anchor="middle">11</text><text x="90" y="92" fill="#e8edf4" font-size="12" text-anchor="middle">330°</text><circle cx="250" cy="78" r="40" fill="none" stroke="#9fb0c4"/><text x="250" y="74" fill="#f5a623" font-size="14" text-anchor="middle">1</text><text x="250" y="92" fill="#e8edf4" font-size="12" text-anchor="middle">30°</text>', 'The difference is 300°. That is not zero, so the units do not parallel.'),
    h2('Chapter summary'),
    ul(['Clock number × 30° is the low-voltage lag.', 'Same clock is necessary and not sufficient.', 'Dyn11 and Dyn1 differ by 300° and must not be paralleled.']),
    h2('Key formulas'),
    ul(['Lag = clock × 30°.', 'Clock 11 → 330°. Clock 1 → 30°. Difference 300°.', 'Clock 0 → 0°, in phase.'])
  ].join('')
};

module.exports = { questions: questions, sections: sections };
