/* Extra depth for chapters 2–7. Numbers are course-math.js fields.
 * No clause numbers, limits, prices, or statistics. */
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
  return '<figure style="margin:16px 0"><svg viewBox="0 0 360 168" width="100%" role="img" aria-label="' + title + '" style="display:block;max-width:100%;height:auto;background:#0d1b2e;border:1px solid #1e3a5c;border-radius:12px">' + svg + '</svg><figcaption style="margin-top:8px;color:var(--muted);font-size:.9rem">' + caption + '</figcaption></figure>\n';
}
function sheet(items) {
  return h2('Key formulas') + ul(items);
}
function summary(items) {
  return h2('Chapter summary') + ul(items);
}

var questions = {
  2: [
    q('A plate reads 20/25 MVA ONAN/ONAF. How many megavolt-amperes do the fans add, and what fraction of the ONAN rating is that?', '25 − 20 = 5 MVA. 5/20 = 0.25, so 25% of the ONAN rating. That ratio belongs to this plate, not to the letters ONAN/ONAF.', 4),
    q('In OFAF, which letter says the oil is forced?', 'The second letter, F. The fourth letter, also F, says the air is forced. O is the oil and A is the air.', 5),
    q('A nameplate says 300/500 MVA for the bottom and top cooling stages. What fraction of the top rating is the bottom stage?', '300/500 = 0.60, or 60%. The split is whatever the plate prints. It is not a required ratio.', 6),
    q('Why can two units with the same kilovolt-amperes still be different designs?', 'Duty, core form, cooling class, vector group, impedance and tap range are separate lines. Matching one number does not match the others.', 7),
    q('Core-type and shell-type use the same induced-voltage equation. What is different?', 'Where the steel sits relative to the windings, and therefore the leakage path, the bracing and the tank. Chapter 1’s equation does not choose the form.', 8),
    q('A reviewer sees “per IEC 60076 / IEEE C57” and no edition. What do they send back?', 'The edition, and which family governs if the two differ. Without that, temperature rise, insulation level and the test list are not chosen.', 9)
  ].join(''),
  3: [
    q('At 11 V per turn and 50 Hz, what net area does 1.55 T need, and what does 1.70 T need?', 'A = 11 / (4.44 × 50 × B). At 1.55 T, A = ' + N.area155 + ' m². At 1.70 T, A = ' + N.area170 + ' m². Lower density needs more steel.', 4),
    q('Why does lowering B increase the core area?', 'Flux per turn is fixed by volts, frequency and turns. Φ = E<sub>t</sub> / (4.44 f). Area is Φ / B, so a lower B spreads the same flux over more steel.', 5),
    q('Net area is ' + N.area + ' m² and the datasheet stacking factor is 0.97. What is the gross area?', N.area + ' / 0.97 = ' + N.gross + ' m². If the datasheet says 0.96, recompute. 0.97 is only this example’s assumption.', 6),
    q('Is 1.65 T the saturation of grain-oriented silicon steel?', 'No. Saturation of that steel is near 2 T, and the grade datasheet gives the value. 1.65 T is inside this course’s teaching band of 1.55–1.70 T.', 7),
    q('The low-voltage winding has 21 turns at 11 V per turn. What voltage does it induce, and what is the phase voltage of a 400 V star winding?', '21 × 11 = 231 V. The star phase voltage is 400 / √3 = ' + N.vlv + ' V. The difference is ' + N.lvDelta + ' V, from using an integer turn count.', 8),
    q('A reviewer asks for the specific loss in watts per kilogram. Where does that number live?', 'On the steel grade’s datasheet, at the flux density and frequency used. This chapter does not print a watts-per-kilogram figure.', 9)
  ].join(''),
  4: [
    q('The low-voltage current is ' + N.ilvLine + ' A. What conductor area does 2.5 A/mm² need, compared with 3.0 A/mm²?', 'At 2.5 A/mm² the area is ' + N.ilvLine + ' / 2.5 = ' + N.lvAt25 + ' mm². At 3.0 A/mm² it is ' + N.areaLv + ' mm². The lower density uses more copper.', 4),
    q('Show the high-voltage winding current from the line current.', 'The winding is delta, so I<sub>winding</sub> = I<sub>line</sub> / √3 = ' + N.ihvLine + ' / √3 = ' + N.ihvW + ' A. The same result is 1 000 000 / (3 × 11 000).', 5),
    q('Copper per limb is ' + N.copper + ' mm² and the exercise window is 0.08 m². What fraction is copper?', N.copper + ' mm² is ' + N.copperM2 + ' m². Divided by 0.08 m² that is ' + N.fill + '%. That is not a fill-factor limit.', 6),
    q('Why does a helical winding transpose strands?', 'So each strand changes places in the leakage field and circulating current between strands is limited. Transposition does not change the line current.', 7),
    q('The copper does not fit. Which Chapter 3 number moves first?', 'Volts per turn. It sets both the core area and the number of turns, and therefore how much copper the window must hold.', 8),
    q('Who chose 3.0 A/mm² and 2.8 A/mm²?', 'This example. They are not IEC or IEEE limits. A different density changes area and load loss.', 9)
  ].join(''),
  5: [
    q('50 kV across 20 mm is 2.5 kV/mm. What is 100 kV across 40 mm?', '100 / 40 = 2.5 kV/mm. The average is the same. Neither pair is a clearance or an allowable stress. Both are stated teaching numbers.', 4),
    q('Which insulation sees the impulse share at the line end?', 'The turn insulation of the line-end turns. A large major gap does not answer that. Chapter 23 is the surge distribution.', 5),
    q('Name the material specifications this chapter uses for paper and pressboard.', 'IEC 60554 for cellulosic papers and IEC 60641 for pressboard. The edition in the order is the one to cite.', 6),
    q('Why is a long plain oil gap often broken into shorter ducts?', 'A long oil gap breaks down more readily than the same distance broken by barriers into shorter ducts. The structure is proved by the dielectric tests, not by an average stress.', 7),
    q('Where are the test voltages for a given Um?', 'In the edition of IEC 60076-3, or in the IEEE insulation tables the contract names. This chapter does not copy the table.', 8),
    q('Dry cellulose and oil-impregnated cellulose are the same dielectric. True or false?', 'False. Moisture changes both strength and life. The moisture limit is in the contract and the oil specification, not in this lesson.', 9)
  ].join(''),
  6: [
    q('No-load loss is 1.4 kW and load loss is 10.5 kW at rated current. What heat leaves at 0.8 of rated current?', 'Load loss scales with current squared: 10.5 × 0.64 = 6.72 kW. Add the no-load loss: 1.4 + 6.72 = 8.12 kW. The no-load term does not fall with the load.', 4),
    q('Using P = h A ΔT with h = 10 W/(m²·K) and ΔT = 40 K, what area rejects 11 900 W?', 'A = 11900 / (10 × 40) = 29.75 m². The 10 W/(m²·K) and the 40 K are assumptions of the example. A radiator is ordered from the maker’s curve.', 5),
    q('What does ONAF add that ONAN does not?', 'Fans. The oil flow in the name ONAF is still natural. OFAF is the class in which the oil is pumped as well.', 6),
    q('At half current, what is the load loss in this example?', '10.5 × (0.5)² = 10.5 × 0.25 = 2.625 kW. Total heat is 1.4 + 2.625 = 4.025 kW.', 7),
    q('Where is the hot-spot ageing rate?', 'In the edition of the loading guide, IEC 60076-7 or IEEE C57.91. This lesson does not copy the rate.', 8),
    q('Why is 29.75 m² not a radiator order?', 'It uses an assumed coefficient and an assumed temperature difference. The maker’s tested dissipation replaces both.', 9)
  ].join(''),
  7: [
    q('800 L of oil, β = 0.0007 /K, and a 50 K rise. What volume must the conservator accept for that swing?', '800 × 0.0007 × 50 = 28.0 L. The 40 K example in the chapter was 22.4 L. Change the rise and the volume changes in proportion.', 4),
    q('The oil specification gives β = 0.0008 /K instead of 0.0007. What is the expansion over 40 K for 800 L?', '800 × 0.0008 × 40 = 25.6 L. Use the coefficient of the oil that is filled, not the textbook figure, once the specification is in hand.', 5),
    q('A Buchholz alarm and a differential trip are the same signal. True or false?', 'False. Buchholz responds to gas or an oil surge in the pipe to the conservator. Differential protection compares currents. Chapter 17 is the current comparison.', 6),
    q('The breather gel has changed colour. What do you know about the oil?', 'The breather charge has taken up moisture. You do not yet know the moisture in the oil. That takes a sample and the limit in the specification.', 7),
    q('A sealed tank has no conservator. What design question replaces the 22.4 L?', 'The pressure that the same expansion produces in the sealed volume. That is a mechanical design, not a missing level glass.', 8),
    q('Why is the tap-changer oil often kept out of the main tank?', 'So a switching fault in the diverter is not read as a fault in the main-winding oil. The volumes are separate on many on-load designs. Chapter 22 is the tap-changer.', 9)
  ].join('')
};

function coreShell() {
  return fig(
    'Core-type limbs inside the windings, and a shell-type core outside them',
    '<rect x="28" y="36" width="18" height="96" fill="#8aa0b8"/><rect x="118" y="36" width="18" height="96" fill="#8aa0b8"/><rect x="46" y="36" width="72" height="22" fill="none" stroke="#f5a623" stroke-width="3"/><rect x="46" y="110" width="72" height="22" fill="none" stroke="#f5a623" stroke-width="3"/><text x="70" y="28" fill="#e8edf4" font-size="13" text-anchor="middle">Core-type</text><text x="82" y="158" fill="#9fb0c4" font-size="11" text-anchor="middle">steel limbs, winding around</text><rect x="210" y="28" width="120" height="112" fill="#8aa0b8"/><rect x="236" y="54" width="68" height="60" fill="#0d1b2e"/><rect x="248" y="66" width="44" height="36" fill="none" stroke="#f5a623" stroke-width="3"/><text x="270" y="22" fill="#e8edf4" font-size="13" text-anchor="middle">Shell-type</text>',
    'Both forms use the same induced-voltage equation. The drawing only shows where the steel sits relative to the winding. It is not a dimensioned core.'
  );
}
function limb() {
  return fig(
    'Net steel inside a gross stack',
    '<rect x="70" y="28" width="90" height="112" fill="none" stroke="#9fb0c4" stroke-width="2"/><rect x="82" y="40" width="66" height="88" fill="#8aa0b8"/><text x="200" y="70" fill="#e8edf4" font-size="14">Gross stack</text><text x="200" y="96" fill="#f5a623" font-size="14">Net steel</text><text x="200" y="124" fill="#9fb0c4" font-size="12">Net = gross × factor</text>',
    'The volts-per-turn formula uses the net area. The stacking factor that turns net into gross is on the steel datasheet. This picture has no millimetre scale.'
  );
}
function windowSvg() {
  return fig(
    'Low-voltage winding on the core, high-voltage winding outside it',
    '<rect x="40" y="36" width="36" height="96" fill="#8aa0b8"/><rect x="84" y="48" width="28" height="72" fill="none" stroke="#7dcea0" stroke-width="6"/><rect x="122" y="40" width="34" height="88" fill="none" stroke="#f5a623" stroke-width="6"/><text x="190" y="70" fill="#8aa0b8" font-size="14">Core</text><text x="190" y="96" fill="#7dcea0" font-size="14">LV</text><text x="190" y="122" fill="#f5a623" font-size="14">HV</text>',
    'One limb of a core-type arrangement. The gap between LV and HV is major insulation and the leakage path. No radial build is claimed as a standard clearance.'
  );
}
function insulationSvg() {
  return fig(
    'Turn insulation, a layer, and the major gap',
    '<circle cx="70" cy="84" r="10" fill="none" stroke="#f5a623" stroke-width="3"/><circle cx="98" cy="84" r="10" fill="none" stroke="#f5a623" stroke-width="3"/><text x="84" y="40" fill="#e8edf4" font-size="13" text-anchor="middle">Turns</text><rect x="150" y="56" width="70" height="56" fill="none" stroke="#7dcea0" stroke-width="3"/><text x="185" y="40" fill="#e8edf4" font-size="13" text-anchor="middle">Layer</text><rect x="250" y="40" width="80" height="88" fill="none" stroke="#9fb0c4" stroke-width="3"/><text x="290" y="28" fill="#e8edf4" font-size="13" text-anchor="middle">Major</text>',
    'Three different duties. Turn insulation sees volts per turn and the line-end impulse. The major gap sees the test voltage between windings. Average stress is not a clearance.'
  );
}
function thermalSvg() {
  return fig(
    'Heat leaves from the core and windings into the oil and then the air',
    '<rect x="40" y="40" width="120" height="88" fill="none" stroke="#f5a623" stroke-width="2"/><text x="100" y="88" fill="#e8edf4" font-size="13" text-anchor="middle">Losses</text><path d="M170 84 H230" stroke="#9fb0c4" stroke-width="2"/><text x="188" y="74" fill="#9fb0c4" font-size="12">oil</text><rect x="240" y="36" width="80" height="96" fill="none" stroke="#7dcea0" stroke-width="2"/><text x="280" y="90" fill="#e8edf4" font-size="13" text-anchor="middle">Air</text>',
    'At steady state the heat leaving equals the losses inside. No-load loss is always there when the unit is excited. Load loss follows the square of the current. The drawing has no temperature scale.'
  );
}
function tankSvg() {
  return fig(
    'Main tank, pipe, Buchholz relay and conservator',
    '<rect x="36" y="56" width="120" height="80" fill="none" stroke="#e8edf4" stroke-width="2"/><text x="96" y="100" fill="#e8edf4" font-size="13" text-anchor="middle">Tank</text><path d="M156 78 H210" stroke="#9fb0c4" stroke-width="3"/><circle cx="230" cy="78" r="10" fill="none" stroke="#f5a623" stroke-width="2"/><text x="230" y="64" fill="#f5a623" font-size="11" text-anchor="middle">Buchholz</text><rect x="260" y="36" width="70" height="36" fill="none" stroke="#7dcea0" stroke-width="2"/><text x="295" y="58" fill="#7dcea0" font-size="12" text-anchor="middle">Conservator</text>',
    'The conservator takes the change in oil volume. Buchholz sits in the pipe on units that have that pipe. It is not the differential relay.'
  );
}

var sections = {
  2: [
    h2('What a reviewer checks first'),
    p('A design review starts from the enquiry, not from a core drawing. The reviewer looks for a duty, a cooling class with a power on each stage, a vector group, an impedance, a tap range, and the edition of IEC 60076 or IEEE C57 that will judge the tests. A missing edition is sent back before anyone argues about steel.'),
    p('Common mistakes are treating the two numbers of an ONAN/ONAF plate as a tolerance, copying a distribution cooling class onto a generator step-up unit because the kilovolt-amperes looked familiar, and writing “meet both IEC and IEEE” without saying which document wins when they differ.'),
    h2('Worked example: the fan stage is not a tolerance'),
    p('On the 20/25 MVA plate, 25 − 20 = 5 MVA and 5/20 = 0.25. If a second plate says 300/500 MVA, the same reading is 300/500 = 0.60. Both quotients are arithmetic on the plate in front of you. Neither is the step the standard requires.'),
    coreShell(),
    summary([
      'Duty, core form and cooling class are three specification lines.',
      'ONAN/ONAF names two continuous ratings. The fans belong to the second.',
      'The edition of IEC 60076 or IEEE C57 has to be named before a review can use a table.'
    ]),
    sheet([
      'Stage difference: P<sub>2</sub> − P<sub>1</sub>, in the same unit as the plate.',
      'Fraction: (P<sub>2</sub> − P<sub>1</sub>) / P<sub>1</sub>. For 25 and 20, that is 0.25.',
      'Cooling letters, in the order used for ONAN and OFAF: internal medium, its circulation, external medium, its circulation.'
    ])
  ].join(''),
  3: [
    h2('Where the 4.44 comes back'),
    p('Chapter 1 showed that a sinusoidal flux gives E = 4.44 f N Φ, with Φ the peak flux. For one turn, E<sub>t</sub> = 4.44 f B A, so A = E<sub>t</sub> / (4.44 f B). Frequency and volts per turn fix the flux. Flux density is the choice that turns that flux into an area. Raising B shrinks the core and pushes the steel closer to saturation, which raises magnetising current and no-load loss. Lowering B does the opposite and costs steel and tank size.'),
    p('A reviewer checks that the area in the equation is net steel, that the stacking factor came from the datasheet rather than from this course, and that the design flux is inside the band the specification allows. This course’s 1.55–1.70 T band is a teaching choice. A contract can demand something else.'),
    h2('Worked example: the same 11 V per turn at two densities'),
    p('A = 11 / (4.44 × 50 × B) = 11 / (222 × B). At 1.55 T, 222 × 1.55 = 344.1 and A = 11 / 344.1 = ' + N.area155 + ' m². At 1.70 T, 222 × 1.70 = 377.4 and A = 11 / 377.4 = ' + N.area170 + ' m². The 1.65 T area from the first example is ' + N.area + ' m², between them. Specific loss in watts per kilogram is still the datasheet curve, not a number derived here.'),
    limb(),
    '<div class="guide-card" data-lesson-calc="area"><p><label>Peak flux density <output data-b>1.65</output> T <input data-b-in type="range" min="155" max="170" value="165" aria-label="Peak flux density"></label></p><p>A = 11 / (4.44 × 50 × B) = <strong data-a></strong> m² of net steel, at 11 V per turn and 50 Hz.</p></div>\n<script>(function(){var root=document.querySelector("[data-lesson-calc=area]");if(!root)return;var input=root.querySelector("[data-b-in]");function paint(){var B=Number(input.value)/100;root.querySelector("[data-b]").textContent=B.toFixed(2);root.querySelector("[data-a]").textContent=(11/(4.44*50*B)).toFixed(5);}input.addEventListener("input",paint);paint();})();</script>\n',
    summary([
      'Volts per turn and frequency set the flux. Density sets the area.',
      'Net area is the steel. Gross area is net divided by the stacking factor.',
      'Saturation near 2 T is a property of the grade. The teaching band is not a standard limit.'
    ]),
    sheet([
      'E<sub>t</sub> = 4.44 f B A, sinusoidal peak flux density.',
      'A = E<sub>t</sub> / (4.44 f B).',
      'Gross area = net area / stacking factor.'
    ])
  ].join(''),
  4: [
    h2('Why density is a trade'),
    p('Conductor area is winding current divided by the current density you choose. A higher density uses less copper and a smaller window, and it raises the I²R part of the load loss and the temperature the cooling must remove. A lower density does the reverse. Nothing in IEC 60076 assigns the density. The fit in the window and the loss guarantee decide it together.'),
    p('A reviewer checks line current against winding current for the connection, checks that the density was stated rather than implied, and checks that the window still holds ducts and major insulation after the copper is drawn. A helical winding’s transposition is part of that drawing. It is not optional decoration on a heavy-current winding.'),
    h2('Worked example: the same low-voltage current at 2.5 A/mm²'),
    p(N.ilvLine + ' / 2.5 = ' + N.lvAt25 + ' mm². The Chapter 4 choice of 3.0 A/mm² gave ' + N.areaLv + ' mm². The difference is more copper, not a different current. The high-voltage winding current stays ' + N.ihvW + ' A because the delta connection has not changed.'),
    windowSvg(),
    '<div class="guide-card" data-lesson-calc="density"><p><label>Low-voltage current density <output data-j>3.0</output> A/mm² <input data-j-in type="range" min="20" max="35" value="30" aria-label="Current density"></label></p><p>Area = ' + N.ilvLine + ' / J = <strong data-area></strong> mm². The current is the star winding current of the 1000 kVA example.</p></div>\n<script>(function(){var root=document.querySelector("[data-lesson-calc=density]");if(!root)return;var input=root.querySelector("[data-j-in]");function paint(){var J=Number(input.value)/10;root.querySelector("[data-j]").textContent=J.toFixed(1);root.querySelector("[data-area]").textContent=(' + N.ilvLine + '/J).toFixed(3);}input.addEventListener("input",paint);paint();})();</script>\n',
    summary([
      'Line current is S / (√3 V). Delta winding current divides by √3 again.',
      'Area = winding current / chosen density.',
      'The window check includes ducts and insulation. A copper percentage is not a limit.'
    ]),
    sheet([
      'I<sub>line</sub> = S / (√3 V<sub>line</sub>).',
      'Delta winding current = I<sub>line</sub> / √3.',
      'Conductor area = I<sub>winding</sub> / J.'
    ])
  ].join(''),
  5: [
    h2('Three stresses, three drawings'),
    p('Turn insulation is sized for the volts per turn in service and for the fraction of an impulse that the line-end turns take before the surge has distributed. Layer or disc insulation separates groups of turns and has to survive the voltage across that group. Major insulation separates windings from each other and from the core. A review that signs only the major gap has not looked at the line end.'),
    p('Average stress, voltage divided by distance, is a way to compare two stated gaps. It is not the stress at a corner, and it is not an allowable value. Barriers exist because a long oil gap is weaker than the same distance split into shorter ducts. The proof is the dielectric test list in the edition named for the Um, not a kilovolt-per-millimetre copied from a previous job.'),
    h2('Worked example: the same average, a different gap'),
    p('50 kV / 20 mm = 2.5 kV/mm. 100 kV / 40 mm = 2.5 kV/mm. The quotients match. The designs do not. One gap is twice as long and is asked to hold twice the voltage. Which one is acceptable is the test the contract names, plus the barriers and the oil quality. This page still does not own a clearance table.'),
    insulationSvg(),
    summary([
      'Turn, layer and major insulation answer different voltages.',
      'Paper and pressboard are cited by IEC 60554 and IEC 60641. The edition is the order’s.',
      'Average stress is arithmetic. It does not authorise a gap.'
    ]),
    sheet([
      'Average stress = voltage / distance, in consistent units.',
      '50 kV / 20 mm = 2.5 kV/mm, a teaching quotient only.',
      '100 kV / 40 mm = 2.5 kV/mm, the same quotient, not the same design.'
    ])
  ].join(''),
  6: [
    h2('The square on the load'),
    p('No-load loss is present whenever the core is excited at rated voltage and frequency. Load loss at a fraction k of rated current is the rated-current load loss times k², if the stray loss is being treated as scaling the same way for this estimate. A cooling stage has to remove the sum at the current that belongs to that stage. Scaling that 11.9 kW in proportion to current matches the true heat at full load and again at k = 1.4/10.5 = 0.133, because those are the two roots of 11.9k = 1.4 + 10.5k². Between those two currents the proportional figure is larger than the true heat, so it overstates the cooling duty. It understates the duty only below k = 0.133, where the constant no-load term dominates.'),
    p('A reviewer asks which cooling stage owns which power, whether the fans are required for the higher power, and whether the temperature rises were taken from the edition of IEC 60076-2 or the IEEE rule in the contract. The hot-spot allowance and the ageing rate stay in the loading guide. They are not reproduced here.'),
    h2('Worked example: 0.8 of rated current'),
    p('10.5 × 0.8² = 10.5 × 0.64 = 6.72 kW of load loss. Add 1.4 kW of no-load loss: 8.12 kW. At rated current the sum is 11.9 kW, which the first example turned into 29.75 m² only after assuming 10 W/(m²·K) and 40 K. Those two assumptions are not a radiator catalogue.'),
    thermalSvg(),
    '<div class="guide-card" data-lesson-calc="heat"><p><label>Fraction of rated current <output data-k>1.00</output> <input data-k-in type="range" min="0" max="100" value="100" aria-label="Fraction of rated current"></label></p><p>Heat = 1.4 + 10.5 × k² = <strong data-p></strong> kW. The 1.4 kW and 10.5 kW are the example’s stated losses.</p></div>\n<script>(function(){var root=document.querySelector("[data-lesson-calc=heat]");if(!root)return;var input=root.querySelector("[data-k-in]");function paint(){var k=Number(input.value)/100;root.querySelector("[data-k]").textContent=k.toFixed(2);root.querySelector("[data-p]").textContent=(1.4+10.5*k*k).toFixed(2);}input.addEventListener("input",paint);paint();})();</script>\n',
    summary([
      'Heat at a load is no-load loss plus load loss times the square of the current fraction.',
      'ONAN, ONAF and OFAF name how the oil and the air move. Each stage has its own power.',
      'A surface calculated from an assumed coefficient is a units check, not an order.'
    ]),
    sheet([
      'P = P<sub>0</sub> + P<sub>k</sub> k², with k the fraction of rated current.',
      'At k = 0.8 and these stated losses, P = 8.12 kW.',
      'A = P / (h ΔT) only after h and ΔT are stated.'
    ])
  ].join(''),
  7: [
    h2('Expansion is linear in the rise you state'),
    p('ΔV = V β ΔT. V is the oil volume you are tracking, β is the volumetric expansion coefficient of that oil, and ΔT is the temperature swing you are designing for. The coefficient often used in textbooks for mineral oil is about 7×10⁻⁴ per kelvin. The oil specification replaces it. A conservator sized for one swing is not automatically sized for a larger swing or for a different liquid.'),
    p('A reviewer traces the pipe from the cover to the conservator and asks whether a Buchholz relay is in it, whether the breather or the bag is the air barrier, and whether the tap-changer compartment shares oil with the main tank. Pressure relief is a pressure device. It does not measure gas. Chapter 17 does not replace it, and it does not replace Chapter 17.'),
    h2('Worked example: a larger rise, and a different coefficient'),
    p('800 × 0.0007 × 50 = 28.0 L. The 40 K case was 22.4 L. If β is 0.0008 per kelvin instead, 800 × 0.0008 × 40 = 25.6 L. Both products use the stated 800 L. Neither is a standard conservator size.'),
    tankSvg(),
    '<div class="guide-card" data-lesson-calc="expand"><p><label>Temperature rise <output data-t>40</output> K <input data-t-in type="range" min="10" max="60" value="40" aria-label="Temperature rise"></label></p><p>ΔV = 800 × 0.0007 × ΔT = <strong data-v></strong> L. Replace 0.0007 when the oil specification gives another coefficient.</p></div>\n<script>(function(){var root=document.querySelector("[data-lesson-calc=expand]");if(!root)return;var input=root.querySelector("[data-t-in]");function paint(){var t=Number(input.value);root.querySelector("[data-t]").textContent=String(t);root.querySelector("[data-v]").textContent=(800*0.0007*t).toFixed(1);}input.addEventListener("input",paint);paint();})();</script>\n',
    summary([
      'The conservator takes expansion. The tank stays full.',
      'Buchholz, the breather and pressure relief answer different events.',
      'ΔV = V β ΔT. β comes from the oil you fill, once that specification is named.'
    ]),
    sheet([
      'ΔV = V β ΔT.',
      '800 × 0.0007 × 40 = 22.4 L.',
      '800 × 0.0007 × 50 = 28.0 L. 800 × 0.0008 × 40 = 25.6 L.'
    ])
  ].join('')
};

module.exports = { questions: questions, sections: sections };
