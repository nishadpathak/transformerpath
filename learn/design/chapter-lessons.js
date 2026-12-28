/* Lesson bodies for design chapters 2–26. Numbers come from course-math.js.
 * Standards are named as families. Clause numbers, test limits, prices and
 * statistics are not invented here. */
'use strict';

var N = require('./course-math').N;

function p(t) { return '<p>' + t + '</p>\n'; }
function h2(t) { return '<h2>' + t + '</h2>\n'; }
function ul(items) {
  return '<ul>\n' + items.map(function (item) { return '<li>' + item + '</li>\n'; }).join('') + '</ul>\n';
}
function objectives(items) { return h2('What you will learn') + ul(items); }
function quiz(items) {
  return h2('Quick quiz: check your understanding') +
    p('Try each question before opening the answer. No sign-in or score is required.') +
    '<ol id="design-chapter-quiz">\n' +
    items.map(function (item, i) {
      return '<li><p>' + item.q + '</p><details class="guide-card"><summary>Show answer to question ' + (i + 1) + '</summary><p>' + item.a + '</p></details></li>\n';
    }).join('') + '</ol>\n';
}
function tools(links) {
  return h2('Use with this lesson') + ul(links.map(function (link) {
    return '<a href="' + link[0] + '">' + link[1] + '</a>';
  }));
}
function note(t) { return '<p class="guide-note">' + t + '</p>\n'; }

var SHARED = 'This is a teaching example. It is not a rating, a test result, or a limit from IEC 60076 or IEEE C57. Where a number depends on the edition or the manufacturer, the lesson says so.';

var chapters = [
  {
    n: 2,
    h1: 'Chapter 2 — Classification and specification',
    description: 'How a specification separates power and distribution duty, core and shell form, cooling class, vector group, impedance and taps under IEC 60076 or IEEE C57.',
    body: [
      objectives([
        'Separate duty, construction and cooling class as three different specification lines.',
        'Read a four-letter cooling code and a two-stage rating such as ONAN/ONAF.',
        'List the nameplate items a design cannot start without, and which document has to name the edition.'
      ]),
      h2('Duty, form and cooling are not one choice'),
      p('A transformer specification starts by saying what the unit is for, how the core and windings are arranged, and how the heat leaves. Those are different sentences. “Power” and “distribution” are duties. A distribution unit supplies a utilisation voltage. A power unit ties transmission or sub-transmission circuits, or steps a generator up to the line. There is no single kilovolt-ampere number in IEC 60076 or IEEE C57 that draws that line for every country. The contract names the duty and the standard.'),
      p('Core-type construction puts the windings around the limbs. Shell-type construction puts the core around the windings. Both transfer power by the same induced-voltage equation from Chapter 1. They differ in the path of the leakage flux, in the bracing, and in how the tank is built. The enquiry has to say which form it wants, or it has to accept the form the maker proposes and then check the impedance and the forces that follow.'),
      h2('What the cooling letters mean'),
      p('A cooling class such as ONAN is four letters. In the code used for ONAN, ONAF, OFAF and ODAF, the first letter is the internal medium (O for oil), the second is how that medium moves (N natural, F forced, D directed), the third is the external medium (A for air), and the fourth is how the external medium moves. The full letter list, including letters for other fluids, is the list in the edition of IEC 60076-2 named in the contract. This lesson does not copy that table.'),
      p('Two ratings printed together, such as ONAN/ONAF, are two cooling stages. Each stage has its own continuous power. The fans are part of the second rating. They are not a free increase on the first.'),
      h2('The lines the enquiry still has to write'),
      p('Vector group, percent impedance, tap range and the insulation levels are specification lines of their own. Later chapters take each one. A sentence that says only “according to IEC 60076” or only “according to IEEE C57” has not yet chosen an edition, a temperature-rise rule, or a test list. IEEE C57.12.00 is the general requirement used for many liquid-immersed transformers in IEEE practice. IEC 60076-1 is the general requirement in IEC practice. Name the edition the factory will be judged against.'),
      h2('Worked example: two cooling stages'),
      note(SHARED),
      p('A teaching nameplate says 20/25 MVA, ONAN/ONAF. Read the slash as two ratings, not as a range the operator may pick at random.'),
      ul([
        'ONAN rating: 20 MVA. That is the continuous power with natural oil and air circulation.',
        'ONAF rating: 25 MVA. That is the continuous power with the fans in service.',
        'Difference: 25 − 20 = 5 MVA, which is 5/20 = 0.25, or 25% of the ONAN rating.'
      ]),
      p('The 25% is arithmetic on this nameplate. It is not a required fan step. Another contract can print a different pair. The losses, the radiators and the fan duty have to be designed for the stage they belong to. Chapter 6 takes the heat. The cooling class itself is only the name of the stage.'),
      quiz([
        { q: 'Does a standard kilovolt-ampere value, by itself, decide power versus distribution?', a: 'No. The split is a duty. The contract names it. Neither IEC 60076 nor IEEE C57 gives one kilovolt-ampere line that applies in every practice.' },
        { q: 'On a 20/25 MVA ONAN/ONAF plate, what does 25 MVA require that 20 MVA does not?', a: 'The fans in service. 25 − 20 = 5 MVA. The second number is a second cooling stage, not a tolerance on the first.' },
        { q: 'An enquiry says “meet IEC 60076” and stops. What has it not chosen?', a: 'The edition, and therefore the temperature-rise rule, the insulation levels and the test list that edition prints. Name the edition.' }
      ]),
      tools([['/explorer.html', '3D model — core, windings and tank'], ['/standards.html', 'Standards map'], ['/learn.html#design-chapter-2', 'Chapter card on the curriculum']])
    ].join('')
  },
  {
    n: 3,
    h1: 'Chapter 3 — Core design and CRGO',
    description: 'Core area from the induced-voltage equation, a stated design flux in the course band, stacking factor, and why saturation is read from the steel datasheet.',
    body: [
      objectives([
        'Compute net core area from volts per turn, frequency and a chosen peak flux density.',
        'Separate net iron area from gross core area by a stacking factor taken from the datasheet.',
        'State why this course’s 1.55–1.70 T band is a teaching choice, not a standard limit.'
      ]),
      h2('Flux, turns and area'),
      p('Chapter 1 derived E = 4.44 f N Φ for sinusoidal flux, with Φ the peak flux in webers. For one turn, the volts per turn are E<sub>t</sub> = 4.44 f B A, where B is peak flux density in teslas and A is the effective net core area in square metres. Rearrange for the area the steel must provide:'),
      p('A = E<sub>t</sub> / (4.44 f B).'),
      p('Grain-oriented 3% silicon steel is the usual core material for power and distribution transformers. It is anisotropic: the rolling direction carries flux more easily than the cross direction. Joints and stacking are arranged so the flux stays near the rolling direction. The saturation density is a property of the grade. Datasheets place it near 2 T. The figure on the grade you buy is the one to use. This course does not treat 2 T as a design flux. Its teaching examples use 1.55–1.70 T, which leaves margin before saturation. That band is a choice of this course, not a limit printed as universal by IEC 60076 or IEEE C57.'),
      h2('Stacking factor'),
      p('Net area is the steel that carries flux. Gross area is the stacked core, including the insulation on the laminations. Net = gross × stacking factor. The stacking factor is on the steel datasheet. An example below assumes 0.97 only so the arithmetic has a number. Change it when the datasheet changes, and the gross core changes with it.'),
      p('No-load loss follows the grade, the flux density, the joints and the frequency. Specific loss in watts per kilogram is a datasheet curve, not a constant this lesson can print. Iron mass is density × net volume. Density of the grade is also a datasheet value. Chapter 10 uses a stated no-load loss as an input. It does not pretend to have calculated it from a curve that is not in front of you.'),
      h2('Worked example: area for 11 V per turn'),
      note(SHARED + ' The running example is a fictional 1000 kVA, 11 kV / 0.4 kV, 50 Hz, Dyn11 unit. High-voltage turns are chosen as 1000, so the high-voltage volts per turn are 11000 / 1000 = 11 V exactly.'),
      ul([
        'Chosen peak flux density: 1.65 T, inside the course band.',
        'A = 11 / (4.44 × 50 × 1.65) = 11 / 366.3 = ' + N.area + ' m².',
        'Check: 4.44 × 50 × 1.65 × ' + N.area + ' = ' + N.coreCheck + ' V per turn, which rounds to the 11 V we started from.',
        'If the stacking factor on the datasheet is 0.97, gross area = ' + N.area + ' / 0.97 = ' + N.gross + ' m².'
      ]),
      p('Low-voltage phase voltage on this star winding is 400 / √3 = ' + N.vlv + ' V. At 11 V per turn that would be ' + N.vlv + ' / 11 = 20.99 turns. The example uses 21 low-voltage turns, which induces 21 × 11 = 231 V, ' + N.lvDelta + ' V above ' + N.vlv + ' V. Chapter 9 keeps that difference in view. It is a turns choice, not a tolerance from the standard.'),
      quiz([
        { q: 'Which area goes into E<sub>t</sub> = 4.44 f B A?', a: 'The net steel area, in square metres, with B the peak flux density in teslas. Gross area is net divided by the stacking factor.' },
        { q: 'Is 1.65 T a limit in IEC 60076?', a: 'No. It is inside the 1.55–1.70 T band this course uses for teaching. The grade datasheet gives saturation, near 2 T for grain-oriented silicon steel, and the specific-loss curve.' },
        { q: 'The stacking factor on a new datasheet is 0.96 instead of 0.97. What changes?', a: 'Gross area. Net area is still set by volts per turn, frequency and B. Gross = net / 0.96, which is larger than ' + N.gross + ' m².' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/coretopology.html', 'Core topology model'], ['/learn/volume-0/module-1/', 'Free module: magnetic circuit basics'], ['/explorer.html', '3D model']])
    ].join('')
  },
  {
    n: 4,
    h1: 'Chapter 4 — Windings and current density',
    description: 'Line and winding current for a Dyn11 unit, conductor area from a chosen current density, and a window check that does not invent a fill-factor limit.',
    body: [
      objectives([
        'Convert a three-phase kilovolt-ampere rating into line current and winding current for delta and star.',
        'Size a conductor from a current density you have stated, not from a universal limit.',
        'Check copper area against a stated window without calling the fill a standard.'
      ]),
      h2('Line current and winding current'),
      p('Rated current follows the rated power. For a three-phase unit, line current is I<sub>line</sub> = S / (√3 × V<sub>line</sub>), with S in volt-amperes and V<sub>line</sub> in volts. The winding current is the line current only when the winding is in star. In delta, the winding current is the line current divided by √3, because two winding currents meet at each terminal.'),
      p('Conductor area is I<sub>winding</sub> / J, with J the current density in amperes per square millimetre if the area is in square millimetres. J is a design choice. It trades copper mass and load loss against the space in the window. No single value is “the” density in IEC 60076. This example states the densities it uses.'),
      h2('Layer, disc and helical'),
      p('A layer winding stacks turns along the limb, with layer insulation between layers. A disc winding stacks turns into discs, with spacers that leave an oil duct. A helical winding uses many strands in parallel, transposed along the helix so each strand changes places in the leakage field. The choice follows the current, the voltage and the impulse duty. Chapter 23 is the impulse side. The strand transposition is there to limit circulating current between strands. It does not change the line current.'),
      h2('Worked example: the 1000 kVA currents'),
      note(SHARED + ' Same fictional unit as Chapter 3: 1000 kVA, 11 kV / 0.4 kV, Dyn11, 50 Hz. High voltage is delta. Low voltage is star.'),
      ul([
        'High-voltage line current: 1000000 / (√3 × 11000) = ' + N.ihvLine + ' A. √3 is taken as ' + N.sqrt3 + '.',
        'High-voltage winding current, delta: 1000000 / (3 × 11000) = ' + N.ihvW + ' A.',
        'Low-voltage line current, and the star winding current: 1000000 / (√3 × 400) = ' + N.ilvLine + ' A.',
        'Chosen densities, stated for this example only: 3.0 A/mm² on the low-voltage winding and 2.8 A/mm² on the high-voltage winding.',
        'Low-voltage conductor area: ' + N.ilvLine + ' / 3.0 = ' + N.areaLv + ' mm².',
        'High-voltage conductor area: ' + N.ihvW + ' / 2.8 = ' + N.areaHv + ' mm².',
        'Copper section per limb, before insulation and ducts: 21 × ' + N.areaLv + ' + 1000 × ' + N.areaHv + ' = ' + N.copper + ' mm² = ' + N.copperM2 + ' m².'
      ]),
      p('Suppose the core drawing for this exercise has a window of 0.08 m². Copper then occupies ' + N.copperM2 + ' / 0.08 = ' + N.fill + '% of that window. The rest is insulation, ducts and clearance. ' + N.fill + '% is not a fill-factor limit. It is the quotient of two numbers this example chose. A real window is fixed when the core circle and the winding build are drawn. If the copper, the ducts and the major insulation do not fit, the volts per turn or the densities have to move, and Chapter 3’s area moves with the volts per turn.'),
      quiz([
        { q: 'Why is the high-voltage winding current ' + N.ihvW + ' A and not ' + N.ihvLine + ' A?', a: 'The high-voltage winding is delta. Winding current is line current divided by √3, which is the same as S / (3 × V). The low-voltage star winding carries the full line current.' },
        { q: 'Who sets 3.0 A/mm²?', a: 'This example does. It is not an IEC or IEEE limit. A different density changes the conductor area and the load loss.' },
        { q: 'The copper does not fit the window. Which Chapter 3 result has to be reopened?', a: 'Volts per turn. Area of the core is E<sub>t</sub> / (4.44 f B). Changing turns changes E<sub>t</sub> and the core area, and it changes how much copper the window must hold.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/coilassembly.html', 'Coil assembly model'], ['/explorer.html', '3D model']])
    ].join('')
  },
  {
    n: 5,
    h1: 'Chapter 5 — The insulation system',
    description: 'Turn, layer and major insulation, the roles of oil, paper and pressboard, and an average-stress calculation that is not a clearance rule. Use the named edition.',
    body: [
      objectives([
        'Distinguish turn insulation, layer or disc insulation, and major insulation.',
        'State what oil, cellulose paper and pressboard each do, and which specification names the material.',
        'Compute an average stress from a stated voltage and a stated gap without treating it as an allowable stress.'
      ]),
      h2('Three distances, three duties'),
      p('Turn insulation separates adjacent turns. It sees the volts per turn in normal service and a much larger share of a steep impulse at the line end, which is Chapter 23. Layer insulation, or the duct and spacer between discs, separates groups of turns. Major insulation separates windings from each other and from the core and the tank. A design that sizes only the major gap and ignores the line-end turns has not finished the insulation.'),
      p('In an oil-immersed unit the oil is both the coolant and a dielectric. Cellulosic paper, specified in the IEC 60554 family, covers conductors. Pressboard, specified in the IEC 60641 family, forms cylinders, spacers and barriers. The oil impregnates the cellulose. Dry cellulose and wet cellulose are not the same dielectric. Moisture is a life and a strength question. The limit for moisture in a new unit or in service is the limit in the contract and the oil specification, not a number this lesson adds.'),
      h2('Clearance is an output of a test level'),
      p('External clearances and the internal design have to withstand the test voltages that belong to the highest voltage for equipment, Um. Those voltages are tabulated in the edition of IEC 60076-3, or in the IEEE insulation tables the contract names. They are not reprinted here, because a table without its edition is how a wrong limit gets copied. Creepage along a surface depends on pollution at the site as well as on voltage. Chapter 21 returns to creepage for bushings.'),
      h2('Worked example: average stress is voltage over distance'),
      note(SHARED + ' The 50 kV and the 20 mm are chosen so the division is visible. They are not a test voltage and not a clearance from a standard.'),
      p('Average stress in a uniform gap is voltage divided by distance. Take 50 kV across 20 mm:'),
      p('50 kV / 20 mm = 2.5 kV/mm.'),
      p('That quotient is the average. It is not the stress at the corner of a winding, and it is not an allowable value. Barriers and oil ducts are used because a long plain oil gap breaks down more easily than a gap broken into shorter ducts. The allowable structure is demonstrated by the dielectric tests, not by dividing a voltage by a distance and calling the result safe. If the contract’s applied test is a different voltage, redo the division with that voltage. Do not keep 2.5.'),
      quiz([
        { q: 'Which insulation sees the impulse concentration at the line end?', a: 'The turn insulation of the line-end turns. Major clearance does not answer that duty. Chapter 23 is the distribution of the surge.' },
        { q: 'Does 2.5 kV/mm from the example authorise a 20 mm gap?', a: 'No. 50 / 20 = 2.5 is arithmetic on two stated numbers. The test voltage comes from the standard edition for the Um in the contract, and the structure is proved by test.' },
        { q: 'Which documents specify the paper and the pressboard as materials?', a: 'The IEC 60554 family for cellulosic papers and the IEC 60641 family for pressboard. The edition in the purchase order is the one to cite.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/explorer.html', '3D model'], ['/learn/volume-7/module-1/', 'Free module: insulation and materials']])
    ].join('')
  },
  {
    n: 6,
    h1: 'Chapter 6 — Thermal and cooling design',
    description: 'A heat balance from stated losses, what ONAN, ONAF and OFAF change, and why hot-spot rise is read from the loading-guide edition. No fan step is invented.',
    body: [
      objectives([
        'Add no-load and load loss into the heat the cooling must remove at a stated load.',
        'Say what changes between ONAN, ONAF and OFAF without inventing a fan step.',
        'Compute a cooling surface only after stating the heat-transfer coefficient you assumed.'
      ]),
      h2('Losses become heat'),
      p('At a steady load the heat leaving the transformer equals the losses inside it. No-load loss is there whenever the unit is excited. Load loss grows with the square of the current. Chapter 10 separates the two losses and computes efficiency. This chapter only needs their sum at the load you are cooling.'),
      p('ONAN moves oil by thermosiphon and air by natural convection. ONAF keeps natural oil flow and forces the air with fans. OFAF forces both. ODAF directs the oil through the windings with pumps. Each stage on the nameplate is a continuous rating. The temperature rises that belong to a rating — top oil, average winding, and the hot-spot allowance — are in the edition of IEC 60076-2 or in the IEEE rules the contract names. This lesson does not print those rises as if they were independent of the edition.'),
      p('The hot spot is hotter than the top oil. The loading guide (IEC 60076-7 for mineral-oil-immersed units in IEC practice, IEEE C57.91 in IEEE practice) relates hot-spot temperature to insulation life. The rate is in that guide’s edition. Copying a life equation from memory is how a wrong exponent gets into a study.'),
      h2('Worked example: surface from a stated coefficient'),
      note(SHARED + ' No-load loss is stated as 1.4 kW and load loss as 10.5 kW for this fictional 1000 kVA unit. They are inputs, not a calculated core loss and not a guarantee. The coefficient 10 W/(m²·K) is assumed so the units can be shown. A radiator maker’s test replaces it.'),
      ul([
        'Heat at rated current: 1.4 + 10.5 = 11.9 kW = 11900 W.',
        'Take a design temperature difference of 40 K between the oil surface and the ambient air used in this example. 40 K is not claimed as a standard rise.',
        'If P = h A ΔT, then A = P / (h ΔT) = 11900 / (10 × 40) = 29.75 m².'
      ]),
      p('29.75 m² is the area that would reject 11900 W at 40 K if the whole surface really transferred 10 W per square metre per kelvin. A bank of radiators is rated by the maker’s curve, at a stated oil and air rise. Use that curve for a design. Use 29.75 m² only to see that area, heat and temperature difference are tied by a coefficient you must state. At half current, load loss falls to 10.5 × (0.5)² = 2.625 kW, and the heat is 1.4 + 2.625 = 4.025 kW. The no-load term does not fall with the load.'),
      quiz([
        { q: 'At no load, what heat is the cooling still removing in this example?', a: 'The 1.4 kW no-load loss. Load loss is zero only when the current is zero. The unit is still warm if it is excited.' },
        { q: 'What does ONAF add that ONAN does not have?', a: 'Forced air, the fans. The oil circulation in the name ONAF is still natural. OFAF is the class in which the oil is pumped as well.' },
        { q: 'Why is 29.75 m² not a radiator order?', a: 'It uses an assumed 10 W/(m²·K) and an assumed 40 K. The radiator is ordered from the maker’s tested dissipation at the rises in the contract.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/explorer.html', '3D model'], ['/learn/volume-8/module-1/', 'Free module: components, including cooling']])
    ].join('')
  },
  {
    n: 7,
    h1: 'Chapter 7 — Tank, oil and accessories',
    description: 'What the tank, conservator, breather, Buchholz relay and pressure relief each do, plus an oil-expansion sum from a stated volume and a stated coefficient.',
    body: [
      objectives([
        'Assign a job to the tank, the conservator, the breather, the Buchholz relay and the pressure-relief device.',
        'Compute oil expansion from volume, a stated expansion coefficient and a temperature rise.',
        'Keep accessory alarms distinct from the electrical protection in Chapter 17.'
      ]),
      h2('The hardware around the active part'),
      p('The tank holds the oil and supports the bushings, the radiators and the cover. It is also a structural part under vacuum drying and under the pressure of a fault. The conservator takes the change in oil volume as the temperature changes, so the main tank stays full. A rubber bag or diaphragm in the conservator keeps the oil away from air. A breather dries the air that must enter when there is no bag, or when the bag’s outside breathes. Silica gel colour is an indicator that the breather charge is spent. It is not a measurement of moisture in the oil.'),
      p('A Buchholz relay sits in the pipe between the tank and the conservator on units that have that pipe. Slow gas from a developing fault collects and gives an alarm. A surge of oil trips. A pressure-relief device opens when pressure in the tank rises quickly. These are mechanical protections. Chapter 17 is the relays on the current transformers. Both are needed. One does not replace the other.'),
      p('The tap-changer and the bushings are large enough subjects for Chapters 21 and 22. On this page they are interfaces: the tank has to carry their flanges, and the oil volumes of an on-load tap-changer compartment are often separate from the main tank so that a switching fault does not have to be read with the main-tank oil.'),
      h2('Worked example: expansion of a stated oil volume'),
      note(SHARED + ' Mineral-oil volumetric expansion is often taken in textbooks as about 7×10⁻⁴ per kelvin. The oil specification is the source for the oil you buy. 800 litres and 40 K are stated for the arithmetic.'),
      ul([
        'ΔV = V × β × ΔT.',
        'ΔV = 800 L × 0.0007 /K × 40 K = 22.4 L.'
      ]),
      p('The conservator has to accept at least 22.4 L for this swing, plus whatever margin the designer adds for level indication and for a higher swing than 40 K. This lesson does not set that margin. A sealed tank without a conservator has to be designed for the pressure that the same expansion produces. That is a different mechanical design, not a missing accessory.'),
      quiz([
        { q: 'What does the conservator do that the main tank does not?', a: 'It takes the change in oil volume with temperature so the main tank stays full. In this example a 40 K rise on 800 L at 0.0007/K is 22.4 L.' },
        { q: 'A Buchholz alarm and a differential trip are the same event. True or false?', a: 'False. Buchholz responds to gas or oil surge in the pipe to the conservator. Differential protection compares currents. Chapter 17 is the current comparison. Both can be on the same unit.' },
        { q: 'The breather gel has changed colour. What do you know?', a: 'The breather charge has taken up moisture. You do not yet know the moisture in the oil. That takes a sample and the limit in the specification.' }
      ]),
      tools([['/explorer.html', '3D model'], ['/learn/volume-8/module-1/', 'Free module: bushings, taps and cooling']])
    ].join('')
  },
  {
    n: 8,
    h1: 'Chapter 8 — Dry-type and cast resin',
    description: 'Where cast-resin and VPI dry-type units differ from oil-immersed ones, which standard covers them, and which ratings stay numerically the same.',
    body: [
      objectives([
        'Separate cast-resin and vacuum-pressure-impregnated dry-type construction.',
        'Keep thermal class (IEC 60085) distinct from the temperature-rise table in the dry-type standard.',
        'Show that the current calculation does not depend on oil.'
      ]),
      h2('What changes when the oil is gone'),
      p('A dry-type transformer cools to air and insulates without a tank of oil. Cast resin encapsulates the windings in a filled epoxy. Vacuum-pressure impregnation (VPI) impregnates a wound coil with varnish under vacuum and pressure and then cures it. Both avoid a liquid spill. Both still have a fire behaviour, a temperature class, clearances, and a partial-discharge duty. Removing the oil does not remove those lines from the specification.'),
      p('IEC 60076-11 covers dry-type power transformers in the IEC series. Thermal classes — the temperature the insulation system is identified by — are designated in IEC 60085. The allowable temperature rise for a given class on a dry-type transformer is in the dry-type standard’s edition, not in a single number this lesson can honestly print for every class. IEEE practice has its own dry-type documents in the C57 series. Name the one in the contract.'),
      p('Indoor installation is a common reason to choose dry type. It is not an automatic reason. A site rule may still require a fire behaviour, a enclosure degree, or a clearance that a catalogue unit does not have. The enquiry has to quote the site rule.'),
      h2('Worked example: the currents do not change'),
      note(SHARED),
      p('Take the same fictional rating as Chapter 4, built as cast resin instead of oil: 1000 kVA, 11 kV / 0.4 kV, Dyn11. Line current does not contain oil, paper or resin.'),
      ul([
        'High-voltage line current remains 1000000 / (√3 × 11000) = ' + N.ihvLine + ' A.',
        'Low-voltage line current remains 1000000 / (√3 × 400) = ' + N.ilvLine + ' A.'
      ]),
      p('What does change is the thermal path. There is no oil expansion and no conservator. Heat crosses the resin or the varnish and the air ducts. The current density you can live with is set by that path and by the temperature class, not by the 3.0 A/mm² chosen for the oil example in Chapter 4. Do not copy the oil densities across. Do not copy an oil temperature-rise table across either.'),
      quiz([
        { q: 'Name cast resin and VPI in one sentence each.', a: 'Cast resin encapsulates the winding in a solid resin. VPI impregnates the winding with varnish under vacuum and pressure. Both are dry-type constructions. They are not the same process.' },
        { q: 'Does the 1000 kVA line current change because the unit is cast resin?', a: 'No. I = S / (√3 V) is still ' + N.ihvLine + ' A at 11 kV and ' + N.ilvLine + ' A at 0.4 kV. The cooling and the insulation change. The rating equation does not.' },
        { q: 'Where is the temperature rise for a thermal class on a dry-type unit?', a: 'In the edition of the dry-type standard named in the contract, such as IEC 60076-11 in IEC practice. IEC 60085 designates the class. It is not a licence to invent the rise.' }
      ]),
      tools([['/explorer.html', '3D model — cast-resin and dry VPI views'], ['/learn/volume-12/module-1/', 'Free module: special transformers']])
    ].join('')
  },
  {
    n: 9,
    h1: 'Chapter 9 — A 1000 kVA worked design',
    description: 'One fictional 1000 kVA design assembled from the turns, flux, currents and copper of earlier chapters, with the losses still stated as inputs.',
    body: [
      objectives([
        'Assemble specification, turns, core area, currents and copper for one unit.',
        'Keep the low-voltage turns compromise visible in volts.',
        'Stop where impedance needs geometry that this page has not drawn.'
      ]),
      h2('Worked example: the specification this walk-through uses'),
      note(SHARED),
      p('One fictional unit runs through Chapters 3, 4, 6, 9 and 10 so the numbers stay the same. It is not a design you can order.'),
      ul([
        'Rating: 1000 kVA, three-phase, 50 Hz.',
        'Voltages: 11 kV / 0.4 kV. Connection: Dyn11. High voltage is delta. Low voltage is star.',
        'Chosen high-voltage turns: 1000. Volts per turn: 11000 / 1000 = 11 V.',
        'Chosen peak flux density: 1.65 T.',
        'Stated losses, used again in Chapters 6 and 10: no-load 1.4 kW, load 10.5 kW. These are inputs.'
      ]),
      h2('Core, turns and current, in one place'),
      ul([
        'Net core area: 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m². The check 4.44 × 50 × 1.65 × ' + N.area + ' gives ' + N.coreCheck + ' V, rounding to 11 V.',
        'Low-voltage phase voltage: 400 / √3 = ' + N.vlv + ' V. With 21 turns the induced voltage is 231 V, which is ' + N.lvDelta + ' V higher. The turns ratio of the windings is 1000 / 21. The line-voltage ratio is not that number, because of the delta-star connection. Chapter 11 does that division.',
        'Currents: high-voltage line ' + N.ihvLine + ' A, high-voltage winding ' + N.ihvW + ' A, low-voltage ' + N.ilvLine + ' A.',
        'At the stated densities 3.0 and 2.8 A/mm², conductor areas are ' + N.areaLv + ' mm² and ' + N.areaHv + ' mm². Copper per limb is ' + N.copper + ' mm².'
      ]),
      p('Heat at rated current is 1.4 + 10.5 = 11.9 kW, which Chapter 6 sent to a cooling surface only after assuming a coefficient. Nothing in that step has become a guarantee.'),
      h2('What this walk-through refuses to invent'),
      p('Percent impedance needs the leakage geometry: mean diameter, winding heights and radial builds. Chapter 10 computes one leakage reactance from dimensions that are stated there. This page does not pretend those dimensions fell out of the kilovolt-amperes. Short-circuit force, impulse grading and a tank drawing are later chapters, and each one says which inputs it still does not have.'),
      p('A designer’s next drawing is the core circle that provides ' + N.area + ' m² of net steel, the 1000-turn and 21-turn windings, and a window that can hold ' + N.copper + ' mm² of copper plus the ducts and the major insulation. If that window fails, the volts per turn change, and every line on this page that contains 11 V has to be recomputed.'),
      quiz([
        { q: 'Why is the low-voltage induced voltage 231 V and not ' + N.vlv + ' V?', a: 'Because 21 turns at 11 V per turn is 231 V. The star phase voltage is ' + N.vlv + ' V. The difference, ' + N.lvDelta + ' V, is the cost of using an integer turn count.' },
        { q: 'Are 1.4 kW and 10.5 kW calculated in this chapter?', a: 'No. They are stated inputs so later chapters can add them. A real no-load loss comes from the steel curve, the mass and the joints.' },
        { q: 'The window will not fit. What do you reopen first?', a: 'Volts per turn, which sets both the core area and the number of turns. Impedance is not the first lever if the copper does not fit.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/explorer.html', '3D model'], ['/learn/design/chapter-3/', 'Chapter 3 — core area'], ['/learn/design/chapter-4/', 'Chapter 4 — currents']])
    ].join('')
  },
  {
    n: 10,
    h1: 'Chapter 10 — Losses and percent impedance',
    description: 'Efficiency and voltage regulation from stated losses and a leakage-reactance estimate, plus short-circuit current as rated current over per-unit impedance.',
    body: [
      objectives([
        'Separate percent resistance from percent reactance.',
        'Compute efficiency at a stated power factor from stated losses.',
        'Estimate symmetrical short-circuit current as I / z, and the force ratio as 1/z².'
      ]),
      h2('Two losses and an impedance'),
      p('No-load loss is measured at rated voltage and frequency with the secondary open. Load loss is measured at rated current with one winding shorted, and it is corrected to a reference temperature because resistance changes with temperature. Percent resistance on the rated kilovolt-ampere base is %R = (load loss in kW / rated kVA) × 100. Impedance is not a loss. Percent reactance comes from the leakage flux between the windings.'),
      p('A textbook estimate of leakage inductance for a concentric pair, referred to the winding whose turns and current you insert, is L = μ₀ N² π D<sub>m</sub> a / h. Here D<sub>m</sub> is the mean diameter of the leakage path, h is the equivalent winding height, and a = a<sub>g</sub> + (b₁ + b₂) / 3 is the radial gap plus one third of the two radial builds. Then X = 2πfL and %X = (I X / V) × 100, using the current and voltage of that winding. This estimate leaves out the Rogowski factor and the tank. A design office applies those corrections. The contract’s impedance guarantee is what the test must meet, with the tolerance in the named edition. This page does not print a universal tolerance.'),
      h2('Worked example: reactance, efficiency, regulation'),
      note(SHARED + ' Dimensions are chosen for the arithmetic: D<sub>m</sub> = 0.45 m, h = 0.70 m, oil gap a<sub>g</sub> = 0.012 m, radial builds 0.025 m and 0.040 m. Losses remain 1.4 kW and 10.5 kW.'),
      ul([
        'a = 0.012 + (0.025 + 0.040) / 3 = ' + N.aGap + ' m.',
        'With N = 1000 and μ₀ = 4π×10⁻⁷, L = ' + N.L + ' H and X = 2π × 50 × L = ' + N.Xohm + ' Ω, referred to the high-voltage winding.',
        '%X = (' + N.ihvW + ' × ' + N.Xohm + ' / 11000) × 100 = ' + N.pctX + '%, after rounding the full expression to two decimal places.',
        '%R = 10.5 / 1000 × 100 = 1.05%.',
        'Approximate regulation at 0.8 power factor lagging: %R cosφ + %X sinφ = 1.05 × 0.8 + ' + N.pctX + ' × 0.6 = 0.840 + 4.434 = ' + N.reg + '%. This approximation is for a lagging load and a modest impedance. It is not a nameplate tolerance.',
        'Efficiency at full load, unity power factor: output 1000 kW, losses 11.9 kW, η = 1000 / 1011.9 = ' + N.eta1 + ', or ' + (Number(N.eta1) * 100).toFixed(3) + '%.',
        'At 0.8 power factor the output is 800 kW and the losses are still 11.9 kW at rated current, so η = 800 / 811.9 = ' + N.eta08 + ', or ' + (Number(N.eta08) * 100).toFixed(3) + '%.'
      ]),
      h2('Short-circuit current scales as 1/z'),
      p('On an infinite bus, the symmetrical short-circuit current is about the rated current divided by the per-unit impedance. Using the rounded ' + N.pctX + '% as if it were the impedance magnitude (resistance is small beside it, but it is not zero):'),
      ul([
        'I<sub>sc</sub> ≈ ' + N.ihvLine + ' / 0.0739 = ' + N.isc + ' A on the high-voltage line.',
        'Electromagnetic force scales with current squared, so the force relative to rated current scales as 1 / z² = ' + N.force + '.'
      ]),
      p('The withstand calculation in IEC 60076-5 adds factors for asymmetry, for the mechanical period, and for the winding construction. Those factors belong to the edition. ' + N.force + ' is only the square of the current ratio from this rounded impedance. The free module on short-circuit strength walks through radial and axial force in words. This number is not a hoop stress.'),
      quiz([
        { q: 'Is percent impedance a loss?', a: 'No. %R comes from load loss. %X comes from leakage flux. A unit can meet one guarantee and miss the other.' },
        { q: 'Show the unity-power-factor efficiency arithmetic.', a: '1000 / (1000 + 1.4 + 10.5) = 1000 / 1011.9 = ' + N.eta1 + '.' },
        { q: 'Why is the force ratio so much larger than the current ratio?', a: 'Force follows current squared. Current is about 1/0.0739 times rated. The force ratio is the square of that, ' + N.force + ', on this rounded impedance. It is not yet a mechanical stress.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/learn/volume-9/module-1/', 'Free module: no-load and load loss'], ['/learn/volume-10/module-1/', 'Free module: short-circuit strength']])
    ].join('')
  },
  {
    n: 11,
    h1: 'Chapter 11 — Factory tests and checks',
    description: 'Routine, type and special tests as categories, and a ratio check that keeps line ratio and winding-turns ratio apart on a Dyn11 unit. Tolerances stay put.',
    body: [
      objectives([
        'Name the usual factory tests without turning them into pass limits.',
        'Compute the line-voltage ratio and the turns ratio for the same Dyn11 unit and explain the difference.',
        'Say where a tolerance lives: the edition, or a tighter line in the contract.'
      ]),
      h2('Categories, not a private list of limits'),
      p('IEC 60076-1 sorts tests into routine tests, done on every unit, type tests, done on a unit of the type, and special tests, done when the contract asks. Which measurement sits in which category can move when the edition moves. The list below is the set a designer expects to meet in some category. It is not a claim that every one is routine in every edition.'),
      ul([
        'Voltage ratio and the check of the vector group.',
        'Winding resistance, which is temperature-sensitive and is corrected to the reference temperature the standard names.',
        'No-load loss and current, at rated voltage and frequency.',
        'Load loss and short-circuit impedance, at rated current.',
        'Dielectric tests: the applied and induced tests, and, when specified, lightning impulse. The voltages belong to Um in IEC 60076-3 or the IEEE tables, for the edition in the contract.',
        'Temperature-rise test, when it is required, against the rises in the cooling standard’s edition.'
      ]),
      p('A tolerance is a band around a guarantee. The band in the standard’s edition applies unless the contract writes a tighter one. This lesson does not print a percent and call it the tolerance. Oil tests are a different sheet. The site’s note on standard transformer oil tests says what each oil test is. It does not replace the oil specification.'),
      h2('Worked example: two ratios that are not the same'),
      note(SHARED),
      ul([
        'Nameplate line ratio: 11000 / 400 = 27.5.',
        'Winding turns ratio: 1000 / 21 = 47.619.',
        'On Dyn11 the low-voltage line voltage is √3 times the phase voltage, and the high-voltage line voltage is the winding voltage. The line ratio implied by the turns is (1000 / 21) / √3 = ' + N.lineFromTurns + '.',
        'Difference from 27.5: 27.5 − ' + N.lineFromTurns + ' = ' + (27.5 - Number(N.lineFromTurns)).toFixed(3) + ', which is the same turns compromise as the ' + N.lvDelta + ' V in Chapter 9, seen from the line terminals.'
      ]),
      p('A ratio meter on the line terminals is compared with 27.5, not with 47.619. Whether the difference is inside the contract is a question for the named edition and for any tighter limit the buyer wrote. Report the measured ratio. Do not “correct” it by swapping line and phase.'),
      quiz([
        { q: 'Which ratio should a line-to-line measurement match?', a: '27.5, the nameplate line ratio. 1000/21 is the winding turns ratio. Dividing that by √3 gives ' + N.lineFromTurns + ', close to 27.5 because the turn count is an integer.' },
        { q: 'Where do you read the pass band on impedance?', a: 'In the edition named in the contract, or in a tighter band the contract wrote. This lesson deliberately has no percent tolerance on it.' },
        { q: 'No-load loss and load loss are one test. True or false?', a: 'False. Open-circuit at rated voltage, and short-circuit at rated current, are different measurements. Chapter 10 keeps them apart because they are guaranteed apart.' }
      ]),
      tools([['/knowledge/standard-transformer-oil-tests.html', 'Standard transformer oil tests'], ['/test-report.html', 'Test-report drafting tool'], ['/learn/volume-3/module-1/', 'Free module: transformer testing']])
    ].join('')
  },
  {
    n: 12,
    h1: 'Chapter 12 — Standards you design to',
    description: 'Which IEC 60076 and IEEE C57 parts cover general rules, temperature, insulation, short circuit, loading and dry type, without copying their tables.',
    body: [
      objectives([
        'Point each design question at the standard family that answers it.',
        'Keep a part number attached to a subject, and the edition attached to the contract.',
        'Recognise a specification that names a family and still has not chosen a rule.'
      ]),
      h2('A map, not a table of limits'),
      p('Standards change by amendment. A part number is safe to teach only where the subject of that part has been stable. The numbers below are the subjects those parts are known for. The edition in the contract is the text. If a part has been revised or withdrawn, the contract has to name what replaced it. This lesson does not guess a replacement.'),
      ul([
        'IEC 60076-1 — general requirements for power transformers in IEC practice.',
        'IEC 60076-2 — temperature rise for liquid-immersed transformers.',
        'IEC 60076-3 — insulation levels, dielectric tests and external clearances.',
        'IEC 60076-5 — ability to withstand short circuit.',
        'IEC 60076-7 — loading guide for mineral-oil-immersed power transformers.',
        'IEC 60076-10 — determination of sound levels.',
        'IEC 60076-11 — dry-type transformers.',
        'IEEE C57.12.00 — general requirements for liquid-immersed distribution, power and regulating transformers.',
        'IEEE C57.12.90 — test code for liquid-immersed transformers.',
        'IEEE C57.91 — loading guide used in IEEE practice.',
        'IEC 60137 — insulated bushings. IEC 60214 — tap-changers. IEC 60296 — mineral insulating oil. IEC 60554 — cellulosic papers. IEC 60641 — pressboard. IEC 60085 — thermal class designation.'
      ]),
      p('IEEE dissolved-gas guidance for mineral oil is published as a guide in the C57 series (C57.104). It is a guide. The interpretation numbers change with the edition. They are not copied here. A number taken from the wrong edition is worse than no number.'),
      h2('Worked example: a sentence that has not chosen a rule'),
      note(SHARED),
      p('An enquiry says: “The transformer shall comply with IEC 60076 and IEEE C57.” Count what is still open.'),
      ul([
        'No edition, so the temperature-rise table is not identified.',
        'No Um, so the insulation levels in IEC 60076-3 are not identified.',
        'No statement of which family’s tolerance wins if the two families differ.',
        'No test list beyond the name of the family.'
      ]),
      p('The repair is a list: the edition of IEC 60076-1, -2, -3 and -5 that applies, or the IEEE C57.12.00 and C57.12.90 editions, the Um, and a sentence that says which document governs if they conflict. Chapter 18 is where that list becomes a tender. The standards map on this site is an index of the documents. It is not a substitute for the document.'),
      quiz([
        { q: 'Which part is the temperature-rise document for an oil-immersed unit in IEC practice?', a: 'IEC 60076-2, in the edition the contract names. IEC 60076-11 is the dry-type part. Do not swap them.' },
        { q: 'Why does this lesson not print insulation levels?', a: 'They are tabulated against Um in a numbered edition. A copied table without that edition is how a wrong test voltage gets into a design.' },
        { q: 'Is IEEE C57.104 a pass/fail test in this course?', a: 'No. It is a dissolved-gas guide. The numbers in it belong to the edition you open. This course does not reprint them.' }
      ]),
      tools([['/standards.html', 'Standards map'], ['/learn/volume-16/module-1/', 'Free module: standards and quality']])
    ].join('')
  },
  {
    n: 13,
    h1: 'Chapter 13 — Vector groups and clocks',
    description: 'Clock numbers as 30 degree steps of low-voltage lag, why Dyn11 and Dyn1 do not parallel, and what else paralleling still requires. Other checks remain.',
    body: [
      objectives([
        'Convert a clock number to a lag angle.',
        'Decide whether two clock numbers can be paralleled on displacement alone.',
        'List the other conditions displacement does not settle.'
      ]),
      h2('The clock is a lag'),
      p('The letters say how the windings are connected. D is delta, Y or y is star, n means the neutral is brought out, z is zigzag. The digit is the clock. In the IEC convention used with IEC 60076-1, the clock number times 30° is the angle by which the low-voltage line-to-neutral vector lags the high-voltage line-to-neutral vector. Clock 0 is zero lag — the in-phase position, at the top of the clock face. The clock numbers run 0 to 11; there is no clock 12. Clock 1 is 30° lag. Clock 11 is 11 × 30° = 330° lag, which is the same position as a 30° lead if you reverse the sentence. Say lag, and the arithmetic stays in one direction.'),
      p('Dyn11 is a common distribution group: delta high voltage, star low voltage, neutral out, 330° lag. The delta gives a path for third-harmonic magnetising current. The star gives a neutral for four-wire loads. Those are reasons it is common. They are not a rule that every unit is Dyn11.'),
      h2('Worked example: two clocks that do not match'),
      note(SHARED),
      ul([
        'Dyn11 lag: 11 × 30° = 330°.',
        'Dyn1 lag: 1 × 30° = 30°.',
        'Difference: 330° − 30° = 300°. That is not zero, and it is not a multiple of 360°.'
      ]),
      p('They do not parallel. Connecting them ties voltages that are 300° apart through a small impedance and circulates a large current. Same clock number is necessary. It is not sufficient. The line-voltage ratios have to match closely enough for the taps you will use, the percent impedances decide load sharing, and the phase sequence has to be the same. A Yd11 and a Dyn11 share the clock number 11 and still need the voltages and the neutrals checked before anyone closes the second breaker.'),
      quiz([
        { q: 'What lag is clock 11?', a: '11 × 30° = 330°. That is the angle by which the low-voltage vector lags the high-voltage vector in the IEC clock convention.' },
        { q: 'Can Dyn11 and Dyn1 share a bus?', a: 'Not in parallel. The lags differ by 300°. The voltages do not coincide.' },
        { q: 'Both units are Dyn11. What is still unchecked?', a: 'Voltage ratio, tap positions, percent impedance for load sharing, and phase sequence. The clock match is only the displacement.' }
      ]),
      tools([['/explorer.html', '3D model'], ['/learn/volume-1/module-1/', 'Free module: distribution design, first module']])
    ].join('')
  },
  {
    n: 14,
    h1: 'Chapter 14 — Magnetising inrush current',
    description: 'Why energising near voltage zero with residual flux drives the core into saturation, shown with the Chapter 3 flux, without a universal inrush multiple.',
    body: [
      objectives([
        'Explain inrush from residual flux and the point on the voltage wave.',
        'Show, with the running example’s flux, why a linear core would be asked for an impossible density.',
        'State what a protection study still has to supply before anyone sets a relay.'
      ]),
      h2('The flux does not start from zero'),
      p('Switching a transformer applies a voltage, and the flux is the integral of that voltage. If you close near a voltage zero, the flux change over the next half-cycle is about twice the normal peak, because the voltage stays one polarity for a full half-cycle starting from zero instead of from the crest. Residual flux from the last switch-off adds to that. The core cannot carry the sum at the normal permeability. It saturates. The extra flux travels in air, the magnetising inductance collapses, and the current rises until resistance and the source impedance limit it.'),
      p('The first peaks are offset and they decay with the time constant of the saturated circuit. They contain a second-harmonic component that current-differential relays use as a restraint. The multiple of rated current is not a constant. It depends on residual flux, the closing angle, the source impedance and the winding resistance. A figure quoted as “typical” without those conditions is not a setting.'),
      h2('Worked example: the density a linear core would be asked for'),
      note(SHARED + ' Residual flux is assumed at 0.7 of normal peak for this illustration only. The steel will not remain linear.'),
      ul([
        'Normal peak flux density in Chapter 3 is 1.65 T, so normal peak flux on ' + N.area + ' m² is 1.65 × ' + N.area + ' = ' + (1.65 * Number(N.area)).toFixed(5) + ' Wb.',
        'A close at voltage zero, with no residual, aims at about twice that flux. With residual of 0.7 times normal peak, the linear target is 2 + 0.7 = 2.7 times normal peak.',
        '2.7 × 1.65 T = 4.455 T.'
      ]),
      p('Grain-oriented steel saturates near 2 T. 4.455 T will not appear in the steel. The difference is flux in air and a large current. The example stops there on purpose. The current needs the saturated inductance and the source impedance, which are a study of this unit on this bus. Take the study’s waveform to set the relay. Do not take 4.455, or any fixed multiple of the ' + N.ihvLine + ' A rated current, as the setting.'),
      quiz([
        { q: 'Why is voltage zero the severe closing angle?', a: 'The flux is the integral of voltage. Starting at a voltage zero, one half-cycle of one polarity drives about twice the normal flux change before the voltage reverses.' },
        { q: 'Does the core reach 4.455 T?', a: 'No. That is the linear extrapolation. Saturation is near 2 T for this steel. The excess flux is in air, and the current is set by that air path and the source.' },
        { q: 'What may a differential relay use so inrush does not trip it?', a: 'The second harmonic, as a restraint, plus a time or a setting the study supports. The harmonic is a property of the offset wave. The setting is not a number from this page.' }
      ]),
      tools([['/explorer.html', '3D model'], ['/learn/volume-11/module-1/', 'Free module: protection and the network']])
    ].join('')
  },
  {
    n: 15,
    h1: 'Chapter 15 — Autotransformers and specials',
    description: 'Transformed power of an autotransformer from the co-ratio, and what changes in the specification for furnace, converter and earthing units. Keep both powers.',
    body: [
      objectives([
        'Compute the transformed power of a step-down autotransformer from the voltage ratio.',
        'Say what a furnace, a converter and an earthing transformer add to an ordinary two-winding specification.',
        'Keep the through-power and the winding power apart.'
      ]),
      h2('The autotransformer co-ratio'),
      p('In a step-down autotransformer the series and common windings share a terminal. The power that passes through is larger than the power the windings transform. For a common star connection the transformed power is S × (1 − V<sub>L</sub> / V<sub>H</sub>), with the voltages the rated line voltages. The windings, the tap-changer duty and much of the frame are sized from the transformed power. The terminals and the system still see the through power. Using the through power to size the copper overbuilds the unit. Using it to state the rating to the system is correct. Both numbers belong on the calculation sheet, with their names.'),
      h2('What special duty changes'),
      p('A furnace transformer has a low secondary voltage and a very high secondary current, a wide tap range, and bracing for repeated mechanical duty. A converter transformer feeds a rectifier or an inverter. It sees harmonics, and a DC component in the current is a flux problem the ordinary power specification does not ask about. An earthing transformer, zigzag or star-delta, is sized for a short-time neutral current, not for continuous throughput. A traction or rectifier unit adds a duty cycle. In every case the ordinary induced-voltage equation still holds. The specification adds the duty the ordinary unit does not have. Chapter 8’s dry-type choice is independent of this list. A special unit can be oil-immersed or dry.'),
      h2('Worked example: 400/220 kV, 500 MVA through'),
      note(SHARED + ' This is the same voltage pair as Chapter 25, treated here as an autotransformer. Chapter 25’s worked currents are for a two-winding reading of the same voltages. Do not add the two readings together.'),
      ul([
        'Voltage ratio: 220 / 400 = 0.55.',
        'Transformed fraction: 1 − 0.55 = 0.45.',
        'Transformed power: 500 × 0.45 = 225 MVA.'
      ]),
      p('The series winding is sized around 225 MVA, not 500 MVA. The high-voltage line current is still the through current, 500 MVA at 400 kV, which Chapter 25 computes as ' + N.i400 + ' A. The winding current and the terminal current are not the same question. Write both.'),
      quiz([
        { q: 'A 500 MVA, 400/220 kV autotransformer transforms how many megavolt-amperes?', a: '225 MVA. 220/400 = 0.55 and 500 × (1 − 0.55) = 225. The system rating remains 500 MVA through.' },
        { q: 'Why is a furnace transformer not “a distribution unit with a low voltage”?', a: 'The secondary current, the tap range and the repeated mechanical duty are part of the specification. The voltage equation is the same. The duty is not.' },
        { q: 'What is an earthing transformer sized for?', a: 'A short-time neutral current. It is not sized as a continuous throughput transformer unless the contract also asks it to carry load.' }
      ]),
      tools([['/coretopology.html', 'Core topology model'], ['/explorer.html', '3D model'], ['/learn/volume-12/module-1/', 'Free module: special transformers']])
    ].join('')
  },
  {
    n: 16,
    h1: 'Chapter 16 — Installation and service life',
    description: 'Commissioning checks that use the contract’s limits, and how oil expansion and temperature enter service life without a life-percent formula.',
    body: [
      objectives([
        'List commissioning checks that compare the unit with its nameplate and its protection.',
        'Reuse the oil-expansion result as a site quantity.',
        'Say where a life-consumption number has to come from, and why this page does not print one.'
      ]),
      h2('Commissioning compares the unit with the contract'),
      p('Installation fixes the unit, fills or tops up the oil, and proves the unit that arrived is the unit that was tested. Ratio, vector group, winding resistance, bushing capacitance where a test tap exists, cooler rotation, and a trip test of Buchholz, pressure relief and the electrical relays are checks of that kind. The pass value is the factory record or the standard edition, not a new limit written on site. A ratio measured on the line terminals of the Chapter 9 unit is judged against 27.5, as Chapter 11 calculated.'),
      p('Oil handling is part of installation. A tank opened on site has to be dried and filled to the procedure the maker and the contract describe. This page does not invent a vacuum hold time or a residual moisture. Those are in the procedure for that unit.'),
      h2('Life is temperature, moisture and oxygen'),
      p('Cellulose ages faster when it is hot, wet, or oxidised. The loading guide relates hot-spot temperature to a relative ageing rate. The rate equation is in the edition of IEC 60076-7 or IEEE C57.91. Copying an exponent from memory is not using the guide. Moisture and oxygen are controlled by the sealing, the breather or the bag, and by oil maintenance. Chapter 20 is the maintenance side.'),
      h2('Worked example: the 22.4 litres arrive on site'),
      note(SHARED),
      p('Chapter 7 computed the expansion of 800 L of oil over 40 K at 0.0007 per kelvin as 22.4 L. On site that volume is the swing the conservator level must be able to show between the cold fill and that temperature. If the cold level is marked and the hot level would need more than the conservator can hold, the fill volume is wrong or the conservator is wrong. The check is a subtraction of levels against the maker’s plate. It is not a new expansion coefficient. If the oil specification gives a different β, replace 0.0007 and recompute V × β × 40.'),
      quiz([
        { q: 'A site ratio test reads line to line. Which number is the reference for the running example?', a: '27.5. That is 11000/400. The turns ratio 1000/21 is not the line ratio. Chapter 11 shows the √3 that sits between them.' },
        { q: 'Where does a relative ageing rate come from?', a: 'The loading-guide edition named in the contract, IEC 60076-7 or IEEE C57.91. This lesson does not print the rate.' },
        { q: 'The conservator cannot cover 22.4 L. What are the two documents to reopen?', a: 'The fill level the maker specified, and the expansion coefficient of the oil that was actually filled. The arithmetic is V × β × ΔT. One of those three inputs does not match the tank.' }
      ]),
      tools([['/learn/volume-13/module-1/', 'Free module: installation and site work'], ['/explorer.html', '3D model']])
    ].join('')
  },
  {
    n: 17,
    h1: 'Chapter 17 — Protection of the transformer',
    description: 'What differential, restricted earth fault, overcurrent, Buchholz and pressure relief each see, with a current-transformer mismatch from the running example.',
    body: [
      objectives([
        'Match each protection to the fault it is there to see.',
        'Compute current-transformer secondary currents and the mismatch before compensation.',
        'Keep relay settings as an output of a study.'
      ]),
      h2('Five protections, five different signals'),
      p('Differential protection compares current into the transformer with current out, after the ratio and the vector group are compensated. An internal fault unbalances it. Magnetising inrush also unbalances it, which is why Chapter 14’s second harmonic is a restraint and not a nuisance. Restricted earth-fault protection looks at the neutral and the phase residual of one winding. It sees earth faults near the neutral that a biased differential may be too coarse to see. Overcurrent sees a sustained high current and is graded with the relays downstream. Buchholz and pressure relief, from Chapter 7, see gas and pressure. They do not see a fault that produces no gas, and the electrical relays do not see a slow oil problem that produces no current difference.'),
      p('The current transformers have to reproduce the primary current, including under fault, up to the multiple the study asks. A ratio that is only a little above rated current will saturate on the first half-cycle of a fault and the differential will be wrong. The accuracy class and the knee point are in the current-transformer specification. They are not chosen in this paragraph.'),
      h2('Worked example: two secondary currents that do not match'),
      note(SHARED + ' Current-transformer ratios are chosen for the example: 100/5 on the high-voltage line and 2000/5 on the low-voltage line. They are not a recommended pair.'),
      ul([
        'High-voltage line current ' + N.ihvLine + ' A on a 100/5 transformer: secondary = ' + N.ihvLine + ' × 5 / 100 = ' + N.ctHv + ' A.',
        'Low-voltage line current ' + N.ilvLine + ' A on a 2000/5 transformer: secondary = ' + N.ilvLine + ' × 5 / 2000 = ' + N.ctLv + ' A.'
      ]),
      p('The relay sees ' + N.ctHv + ' A and ' + N.ctLv + ' A for the same throughput. The ratio compensation has to remove that difference, and it has to remove the 330° of Dyn11. A modern relay does both in settings. An older scheme does the phase shift by connecting the current transformers in delta on the star side. After compensation, what remains is spill current from ratio error, tap position and magnetising current. The bias slope is set above that spill, using the study. This page does not give a slope.'),
      quiz([
        { q: 'Why do the two secondary currents differ in the example?', a: 'Because ' + N.ihvLine + ' A through 100/5 is ' + N.ctHv + ' A, and ' + N.ilvLine + ' A through 2000/5 is ' + N.ctLv + ' A. The relay compensates. The currents are not left like that.' },
        { q: 'Which device sees a slow accumulation of gas?', a: 'The Buchholz relay, as an alarm. Differential protection does not see gas. It sees a current difference.' },
        { q: 'Does Chapter 14’s inrush require the differential to be switched off?', a: 'No. The restraint uses the second harmonic, or a setting the study supports. Switching the relay off for every energisation is not the design.' }
      ]),
      tools([['/learn/volume-11/module-1/', 'Free module: protection and the network'], ['/explorer.html', '3D model']])
    ].join('')
  },
  {
    n: 18,
    h1: 'Chapter 18 — Tenders and loss evaluation',
    description: 'How a tender states guarantees, and how to rank two loss offers with weights the enquiry itself declared, without inventing a price. Price is absent.',
    body: [
      objectives([
        'List the guarantees a transformer tender has to make comparable.',
        'Capitalise no-load and load loss with weights taken from the enquiry.',
        'Keep factory acceptance and site acceptance as events the contract defines.'
      ]),
      h2('Comparable offers'),
      p('A tender can be scored only on lines every bidder filled in the same way. Rated power and cooling stages, voltages, vector group, taps, impedance, no-load loss, load loss, the test list, and the penalties for missing a guarantee are those lines. A loss without a statement of the measurement (Chapter 11) is not comparable. An impedance without a base is not comparable. Factory acceptance and site acceptance are the names of the inspections the contract schedules. What they witness is the list in the contract, not a private checklist this lesson adds.'),
      h2('Worked example: weights, not prices'),
      note(SHARED + ' The enquiry in this example declares 6 evaluation units per kilowatt of no-load loss and 2 units per kilowatt of load loss. Those weights are the buyer’s. They are not a market price and not a recommendation.'),
      ul([
        'Offer A: 1.4 kW no-load, 10.5 kW load. Capitalised loss = 1.4 × 6 + 10.5 × 2 = 8.4 + 21 = 29.4 units.',
        'Offer B: 1.7 kW no-load, 9.0 kW load. Capitalised loss = 1.7 × 6 + 9.0 × 2 = 10.2 + 18 = 28.2 units.',
        'Difference: 29.4 − 28.2 = 1.2 units, in B’s favour on losses alone.'
      ]),
      p('The purchase price is added by the buyer in the same units. This page has no price to add. If the enquiry had not stated the weights, the two offers could still be ranked on the kilowatts and on price separately. Inventing the weights after the bids are open is a different enquiry. The no-load weight is higher in this example because no-load loss is there whenever the unit is excited. That is a reason a buyer might choose unequal weights. It is not a formula for the weights.'),
      quiz([
        { q: 'By how many units does B beat A on the stated weights?', a: '1.2 units. A is 29.4 and B is 28.2. The price is not in the sum.' },
        { q: 'Why can the weights differ between no-load and load loss?', a: 'Because the hours are different. No-load runs whenever the unit is energised. Load loss follows the current squared. The enquiry has to say the weights. The physics does not print them.' },
        { q: 'What makes two loss guarantees comparable?', a: 'The same measurement conditions: rated voltage and frequency for no-load, rated current and a stated reference temperature for load loss. Chapter 11 is that measurement.' }
      ]),
      tools([['/learn/volume-9/module-1/', 'Free module: losses and capitalisation'], ['/tools/bid-evaluator/', 'Bid evaluator'], ['/learn/volume-20/module-1/', 'Free module: procurement']])
    ].join('')
  },
  {
    n: 19,
    h1: 'Chapter 19 — Glossary and self-test',
    description: 'Definitions used in this course, and a three-question self-test whose answers are the arithmetic of earlier chapters. Every figure is already fixed.',
    body: [
      objectives([
        'Use the course’s words for flux, cooling class, clock number and percent impedance in one sense each.',
        'Answer three numerical questions from earlier chapters without new data.',
        'Notice which questions this course has refused to answer with a number.'
      ]),
      h2('Terms, in the sense this course uses them'),
      ul([
        '<b>Volts per turn.</b> Induced RMS volts in one turn for sinusoidal flux, 4.44 f B A, with B the peak density.',
        '<b>Net core area.</b> Steel area that carries that flux. Gross area is net divided by the stacking factor.',
        '<b>Cooling class.</b> Four letters naming the internal medium, its circulation, the external medium and its circulation. Two ratings are two stages.',
        '<b>Clock number.</b> Low-voltage lag behind the high voltage, in steps of 30°.',
        '<b>Percent resistance.</b> Load loss in kilowatts divided by rated kilovolt-amperes, times 100.',
        '<b>Percent reactance.</b> Leakage reactance voltage as a percent of rated voltage. Not a loss.',
        '<b>Routine, type, special.</b> Categories of test in the general standard. The edition decides which measurement is in which category.',
        '<b>Transformed power.</b> For an autotransformer, through power times (1 − low voltage / high voltage).'
      ]),
      h2('What this course will not put a number on'),
      p('Insulation levels for a given Um, temperature-rise limits, impedance tolerances, inrush as a multiple of rated current, relay slopes, moisture limits, and capitalisation prices. Each one is real and each one is in an edition, a datasheet, or a buyer’s enquiry. Chapter 26 lists them again so a reader in a hurry does not turn this glossary into a fake data book.'),
      h2('Worked example: the self-test is the example'),
      note(SHARED),
      p('The three questions use only numbers already fixed. The answers are the check that the course is one design, not twenty-six unrelated pages.'),
      quiz([
        { q: 'The running 1000 kVA unit has 1000 high-voltage turns and B = 1.65 T at 50 Hz. What net area does Chapter 3 get?', a: 'A = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m². The 11 V is 11000/1000.' },
        { q: 'Offer A is 1.4 kW and 10.5 kW. Offer B is 1.7 kW and 9.0 kW. Weights are 6 and 2. Which loss total is lower, and by how much?', a: 'B, by 1.2 units. 1.4×6 + 10.5×2 = 29.4. 1.7×6 + 9×2 = 28.2.' },
        { q: 'A 500 MVA, 400/220 kV autotransformer. What power do the windings transform?', a: '225 MVA. 500 × (1 − 220/400) = 225. The through rating stays 500 MVA.' }
      ]),
      tools([['/learn.html#design-curriculum', 'All 26 chapter cards'], ['/calculator.html', 'Design calculator']])
    ].join('')
  },
  {
    n: 20,
    h1: 'Chapter 20 — Service, oil and spares',
    description: 'Warranty as a contract period, a water-mass calculation from a stated oil sample, and what a spares list has to name. The sample is not a pass limit.',
    body: [
      objectives([
        'Separate a warranty period from a design life.',
        'Convert a stated moisture result in milligrams per kilogram into grams of water.',
        'Say what a dissolved-gas tool can and cannot decide.'
      ]),
      h2('Service is a set of named actions'),
      p('A warranty is a period and a list of duties in the contract. It is not the thermal life from the loading guide, and it is not a promise that cellulose lasts that many years. Spares are the parts the contract says will be held: a bushing of a stated type and creep, a fan of a stated duty, gaskets of a stated compound, a tap-changer mechanism if the unit has one. A spares list that says “one set of spares” has not named a part. Oil treatment, reclamation and a retrofit of a cooler or a bushing are separate work orders, each with the maker’s procedure.'),
      h2('Worked example: grams of water in a stated sample'),
      note(SHARED + ' Density is taken as 0.87 kg per litre for this mineral-oil example. The oil specification has the density of the oil in the tank. 20 mg/kg is a laboratory result used as an input. It is not a pass limit.'),
      ul([
        'Mass of 800 L: 800 × 0.87 = 696 kg.',
        'Water: 696 kg × 20 mg/kg = 13920 mg = 13.92 g.'
      ]),
      p('13.92 g is the water implied by that result in that volume. Whether 20 mg/kg is acceptable is the oil specification and the contract. Drying the oil is justified by comparing the result with that limit, not by the size of 13.92 on its own. A dissolved-gas tool can arrange the gases a laboratory has already measured. It does not create a limit, and it does not say a unit has failed. IEEE C57.104, for mineral oil, is a guide whose tables belong to the edition you open.'),
      quiz([
        { q: 'How many grams of water does the example contain?', a: '13.92 g. 800 × 0.87 = 696 kg, times 20 mg/kg, is 13920 mg, which is 13.92 g.' },
        { q: 'Does 13.92 g mean the oil has failed?', a: 'No. 20 mg/kg was an input. The limit is in the specification. The arithmetic only turns the result into a mass.' },
        { q: 'A warranty of a stated number of years equals the loading-guide life. True or false?', a: 'False. Warranty is a contract. Thermal life is a calculation in the loading-guide edition, at a stated hot-spot temperature.' }
      ]),
      tools([['/tools/dga/', 'DGA interpreter'], ['/learn/volume-15/module-1/', 'Free module: maintenance and repair']])
    ].join('')
  },
  {
    n: 21,
    h1: 'Chapter 21 — Bushings and grading',
    description: 'OIP, RIP and RIS construction, a series-capacitor grading example, and why creepage is chosen for the site rather than from a universal millimetre-per-kilovolt.',
    body: [
      objectives([
        'Distinguish oil-impregnated paper, resin-impregnated paper and resin-impregnated synthetics.',
        'Show that the smallest capacitance in a series string takes the largest voltage.',
        'State what a test tap is for, without quoting a dissipation-factor limit.'
      ]),
      h2('Three constructions'),
      p('A condenser bushing inserts conducting foils in the insulation so the voltage shares across many partial capacitances instead of crowding at the flange. Oil-impregnated paper (OIP) uses paper and oil. Resin-impregnated paper (RIP) and resin-impregnated synthetics (RIS) use a solid resin and do not depend on a porcelain full of oil in the same way. The current rating, the Um, the creep and the cantilever load are still a specification. IEC 60137 is the bushing standard in IEC practice. The IEEE bushing documents are in the C57 series. Name the edition. A bushing failure is a serious fire risk because the bushing is on the cover, above the oil. This lesson does not rank causes of fire, and it does not quote a survey.'),
      p('The test tap brings a foil out so capacitance and dissipation factor can be measured. The acceptable change from the factory value is in the bushing standard’s edition or the maker’s instruction. It is not a single percent this page can print for every construction.'),
      h2('Creepage is a site choice'),
      p('Creepage distance is chosen for the pollution at the site and for the voltage. A universal millimetre-per-kilovolt would ignore the pollution class. The class is in the selection standard the contract names. Measure the creepage the drawing claims. Do not replace the class with a round number from memory.'),
      h2('Worked example: five layers, one of them half the capacitance'),
      note(SHARED + ' Capacitances are relative. Applied voltage is 110 kV only so the shares sum in a round way. It is not a test voltage.'),
      p('Five layers in series. Four have relative capacitance 1. One has relative capacitance 0.5. Charge is the same in a series string, and voltage on a layer is charge over capacitance, so the small capacitance takes the most voltage.'),
      ul([
        'Sum of reciprocals: 1 + 1 + 1 + 1 + 1/0.5 = 6. Equivalent relative capacitance = 1/6.',
        'At 110 kV, each unit-capacitance layer has (110 / 6) = 18.33 kV.',
        'The half-capacitance layer has (110 / 6) / 0.5 = 36.67 kV.',
        'Check: 4 × 18.33 + 36.67 = 73.32 + 36.67 = 109.99 kV, which rounds to the 110 kV applied.'
      ]),
      p('Grading is the job of choosing the foil lengths so the capacitances, and therefore the voltages, are what the designer intended. A foil shorter than the drawing has less area and less capacitance, so it takes more than its share of the voltage. A dielectric thinner than the drawing has higher capacitance, so that layer takes a smaller share of the series voltage. The 3D bushing model shows the foils. It does not replace the capacitance calculation.'),
      quiz([
        { q: 'Which layer takes 36.67 kV, and why?', a: 'The one with relative capacitance 0.5. Series charge is common. Voltage is inversely proportional to capacitance. (110/6)/0.5 = 36.67 kV.' },
        { q: 'What is a test tap for?', a: 'Measuring capacitance and dissipation factor of the bushing. The limit on the result is in the bushing standard’s edition or the maker’s instruction.' },
        { q: 'Why is there no millimetre-per-kilovolt in this lesson?', a: 'Creepage depends on the pollution class at the site and on the selection standard. A single factor would hide that choice.' }
      ]),
      tools([['/bushing.html', '3D condenser bushing'], ['/books/volume-8/', 'Volume 8 overview']])
    ].join('')
  },
  {
    n: 22,
    h1: 'Chapter 22 — On-load tap-changers',
    description: 'OLTC and DETC duty, a 17-position tap range from a stated step, and the circulating current in a stated transition resistor. Bridging time is not invented.',
    body: [
      objectives([
        'Separate an on-load tap-changer from an off-circuit tap-changer.',
        'Count positions from a stated range and a stated step.',
        'Compute circulating current as step voltage over transition resistance.'
      ]),
      h2('What moves, and what must not open the load'),
      p('A de-energised tap-changer (DETC, also called off-circuit) is operated only with the transformer isolated. An on-load tap-changer (OLTC) changes taps while the unit carries current. It does that by a selector, which chooses the next tap without breaking current, and a diverter, which transfers the current. During the transfer a transition impedance — a resistor, or in the older reactor-type a reactor — bridges two taps so the load current is not interrupted and the taps are not shorted through a plain copper link. Oil interruption and vacuum interruption are two ways to break the arc in the diverter. The duty, including the number of operations, is the maker’s rating for that model. An automatic voltage regulator tells the mechanism when to step. It does not change the step voltage.'),
      p('The oil in an OLTC compartment is switched in, so its dissolved gas is read against the guidance for tap-changer oil, not blindly against the main-tank mineral-oil guide. Mixing the two diagnoses is a common way to condemn a healthy winding or to miss a diverter problem.'),
      h2('Worked example: ±10% in 1.25% steps'),
      note(SHARED + ' The range, the step and the 5 Ω resistor are choices for this example, on the 11 kV winding of the running unit.'),
      ul([
        'Steps each side of the principal tap: 10 / 1.25 = 8.',
        'Positions: 8 above, 8 below, and the principal tap, 8 + 8 + 1 = 17.',
        'Voltage at +10%: 11000 × 1.10 = 12100 V. At −10%: 11000 × 0.90 = 9900 V.',
        'Step voltage: 0.0125 × 11000 = 137.5 V.',
        'Circulating current if the transition resistor is 5 Ω: 137.5 / 5 = 27.5 A.'
      ]),
      p('27.5 A is the same order as the high-voltage winding current of ' + N.ihvW + ' A. That is a coincidence of the numbers chosen here. It is useful because it shows the resistor current is a real current the diverter must carry for the milliseconds the mechanism takes. The energy is that current, the resistor, and the time the maker’s mechanism actually bridges. Do not invent the time. The 3D OLTC model shows the selector and the diverter. The resistor value is still a calculation.'),
      quiz([
        { q: 'How many positions does ±10% in 1.25% steps give?', a: '17. Eight steps each side is 10/1.25, plus the principal tap.' },
        { q: 'What current circulates through 5 Ω at 137.5 V?', a: '27.5 A. The energy also needs the bridging time from the mechanism. This page does not have that time.' },
        { q: 'Can main-tank gas guidance be used unchanged on the OLTC compartment?', a: 'No. The diverter generates gas in normal switching. The interpretation has to be the one for that tap-changer design.' }
      ]),
      tools([['/oltc.html', '3D on-load tap-changer'], ['/tools/dga/', 'DGA interpreter']])
    ].join('')
  },
  {
    n: 23,
    h1: 'Chapter 23 — Impulse voltage distribution',
    description: 'Initial capacitive distribution versus final inductive distribution, the alpha constant, and a numerical line-end share for a stated alpha. U stays unnamed.',
    body: [
      objectives([
        'Contrast the initial and the final distribution of a steep surge.',
        'Compute the voltage left at 10% of the winding for a stated alpha.',
        'Show how raising series capacitance reduces alpha.'
      ]),
      h2('The winding is a string of capacitors at the first instant'),
      p('A lightning impulse rises so quickly that the winding’s inductance does not yet carry the current. The first distribution is set by the series capacitance from turn to turn, C<sub>s</sub>, and the capacitance from the winding to ground, C<sub>g</sub>. Their ratio is written as α = √(C<sub>g</sub> / C<sub>s</sub>). A large α means the line-end turns hold a large share of the surge. After the transient dies, a grounded-neutral winding settles to a linear, inductive distribution: each fraction of the turns holds that fraction of the voltage. The oscillation between those two distributions is what the line-end insulation has to survive.'),
      p('For a uniform winding with a grounded neutral, the usual teaching expression for the initial voltage, with x the fraction of the winding measured from the line end, is u(x) = U × sinh(α(1 − x)) / sinh(α). It is a lumped-capacitance model. A real winding is not perfectly uniform, and a design office computes the transient. The model is here because it makes the line-end concentration visible without inventing a basic insulation level.'),
      h2('Worked example: α = 10, then a lower α'),
      note(SHARED + ' α = 10 is stated. U is left as U. The test voltage that belongs to Um is in the edition of IEC 60076-3 and is not printed here.'),
      ul([
        'At 10% of the winding from the line, x = 0.1, so u/U = sinh(9) / sinh(10) = ' + N.u10 + '.',
        'The first 10% of the turns therefore holds 1 − ' + N.u10 + ' = ' + N.hold10 + ' of the surge, initially. On the final distribution those turns hold 0.10 of U.',
        'Interleaving, a static ring or a shield raises series capacitance. If C<sub>s</sub> doubles, α falls by √2, from 10 to ' + N.alpha2 + '.',
        'The same point then sits at u/U = ' + N.u10b + ', so the first 10% holds ' + N.hold10b + ' of U instead of ' + N.hold10 + '.'
      ]),
      p('The drop from ' + N.hold10 + ' to ' + N.hold10b + ' is why interleaving is used on high-voltage disc windings. It does not cancel the impulse. It moves the initial distribution closer to the final one. The insulation of the line-end turns is still designed for the test, and the test voltage is still the one in the standard’s table for the Um in the contract.'),
      quiz([
        { q: 'At α = 10, what fraction of U remains at x = 0.1?', a: 'sinh(9)/sinh(10) = ' + N.u10 + '. The first tenth of the winding holds ' + N.hold10 + ' of the surge at that first instant.' },
        { q: 'What does doubling C<sub>s</sub> do to α?', a: 'Divides α by √2. 10 / √2 = ' + N.alpha2 + '. The line-end share falls from ' + N.hold10 + ' to ' + N.hold10b + ' in this model.' },
        { q: 'Does the formula set the impulse test voltage?', a: 'No. It distributes a voltage U that the standard assigns to Um. This lesson does not choose U.' }
      ]),
      tools([['/explorer.html', '3D model'], ['/learn/volume-7/module-1/', 'Free module: insulation and materials']])
    ].join('')
  },
  {
    n: 24,
    h1: 'Chapter 24 — Fire and oil containment',
    description: 'Fire behaviour and spill containment as two specification lines, with a bund volume equal to a stated oil volume under a stated site rule. Rain is extra.',
    body: [
      objectives([
        'Keep fire point and spill containment as separate requirements.',
        'Size a bund only for the rule the site actually wrote.',
        'Refuse to carry a mineral-oil thermal design onto another liquid without saying so.'
      ]),
      h2('Two lines on the specification'),
      p('The fire point of the liquid changes how a fire can start and how it behaves. Mineral oil, natural ester, synthetic ester and silicone liquid are different products with different specifications. IEC 60296 specifies mineral insulating oils. Ester liquids have their own specifications. Choosing a higher fire point does not, by itself, contain a spill, and it does not let you keep a temperature-rise design that was calculated for a different liquid. Containment — a bund, a tank, an oil-water separator — answers the question of where the liquid goes if it leaves the transformer. Write both lines.'),
      p('Nitrogen injection, water deluge and pressure relief are different actions. Pressure relief limits tank pressure. A deluge is a fire-protection system designed for the site. Nitrogen injection is a system that tries to starve a fire and to limit oxygen. Each one is sized by its supplier against the site rule. This lesson names them so they are not confused with each other. It does not size a nozzle or a nitrogen cylinder.'),
      h2('Worked example: the bund holds the oil the site rule names'),
      note(SHARED + ' The site rule in the example is: the bund must hold the full oil volume. That is this example’s rule, not a claim about every fire code. 800 L is the same stated volume as Chapter 7.'),
      ul([
        '800 L = 0.800 m³.',
        'Under this example’s rule the bund’s oil capacity is 0.800 m³.',
        'Rain, firefighting water and freeboard are extra if the site rule says they are. This arithmetic stops at the oil.'
      ]),
      p('A high fire point does not shrink the 0.800 m³. The liquid still leaves the tank if the tank is opened by a fault. If the liquid changes from mineral oil to an ester, reopen the thermal design and the material compatibility, and keep the bund calculation. Chapter 7’s expansion of 22.4 L is a temperature swing of the same 800 L. It is not the bund volume. The bund is for a spill. The conservator is for expansion.'),
      quiz([
        { q: 'The bund in the example must hold how many cubic metres of oil?', a: '0.800 m³, because the stated rule is the full 800 L and 800 L is 0.800 m³. Rain is not in that figure.' },
        { q: 'Does a higher fire point remove the bund?', a: 'No. Fire behaviour and containment are separate lines. A liquid that is harder to ignite can still spill.' },
        { q: 'Is 22.4 L the bund volume?', a: 'No. 22.4 L is thermal expansion of 800 L over 40 K at 0.0007 per kelvin. The bund example is the whole 800 L, under a site rule that asks for the full volume.' }
      ]),
      tools([['/learn/volume-21/module-1/', 'Free module: fire, oil, noise and life'], ['/explorer.html', '3D model']])
    ].join('')
  },
  {
    n: 25,
    h1: 'Chapter 25 — A 500 MVA worked design',
    description: 'Line currents, volts per turn and a five-limb core area for a fictional 400/220 kV, 500 MVA unit, plus heat at three stated cooling stages. Two-winding current.',
    body: [
      objectives([
        'Compute high-voltage and low-voltage line currents at 500 MVA.',
        'Turn a chosen turn count into volts per turn and a core area at 1.7 T.',
        'Scale load loss with the square of current across three stated cooling stages.'
      ]),
      h2('Read the rating before choosing an autotransformer'),
      p('Chapter 15 treated 400/220 kV and 500 MVA as an autotransformer and found 225 MVA transformed. This chapter treats a two-winding reading of the same nameplate voltages so the terminal currents are visible, and it says so. Do not add 225 MVA to these currents. The 3D 500 MVA model is a picture of a large power unit. The arithmetic below is the teaching sheet, not a claim that the model has these exact turns.'),
      h2('Worked example: currents, a turn count, three cooling stages'),
      note(SHARED + ' Connection assumed for the currents: star high voltage, delta low voltage. Turn count 1155 on the high-voltage phase is a choice. No-load loss 150 kW and load loss 800 kW at 500 MVA are stated targets, not a guarantee. Cooling stages 300/400/500 MVA ONAN/ONAF/ODAF are this example’s nameplate, not a required split.'),
      ul([
        'High-voltage line current: 500×10⁶ / (√3 × 400×10³) = ' + N.i400 + ' A. The star winding current is the same.',
        'Low-voltage line current: 500×10⁶ / (√3 × 220×10³) = ' + N.i220 + ' A. Delta winding current: 500×10⁶ / (3 × 220×10³) = ' + N.ilvW500 + ' A.',
        'High-voltage phase voltage: 400 kV / √3. At 1155 turns, volts per turn = ' + N.et500 + ' V.',
        'At 1.7 T, which is the top of this course’s teaching band, net area of a wound limb = ' + N.et500 + ' / (4.44 × 50 × 1.7) = ' + N.a500 + ' m².',
        'A five-limb core is used when the return flux must close outside the three wound limbs, often so the yoke can be shorter. In this example each return limb is given half the wound-limb area, ' + N.a500half + ' m², so that a return flux of half the phase flux sits at the same 1.7 T. The half is a design choice. A balanced three-phase flux sums to zero. The return limbs are there for the zero-sequence and the height, and the drawing decides the split.',
        'Load loss scales with current squared. At 300/500 = 0.6 of rated current, load loss = 800 × 0.36 = 288 kW, plus 150 kW no-load, 438 kW.',
        'At 400/500 = 0.8, load loss = 800 × 0.64 = 512 kW, total 662 kW.',
        'At 500 MVA, total heat = 150 + 800 = 950 kW. Each cooling stage has to remove its own total, not 60% or 80% of 950 kW, because the no-load term does not scale.'
      ]),
      p('Percent impedance is still (I X / V) × 100 from the leakage geometry, as in Chapter 10. This page does not invent a mean diameter for a 500 MVA core. Impulse grading uses the same α model as Chapter 23. The voltage U is the impulse test level the edition assigns to the Um in the contract. It is not chosen here.'),
      quiz([
        { q: 'What is the 400 kV line current at 500 MVA?', a: N.i400 + ' A. 500×10⁶ / (√3 × 400×10³). The low-voltage line current is ' + N.i220 + ' A.' },
        { q: 'Why is the heat at 300 MVA not 0.6 × 950 kW?', a: 'Because only the load loss scales with current squared. 800 × 0.36 + 150 = 438 kW, not 570 kW.' },
        { q: 'Is 225 MVA the winding power of this chapter’s unit?', a: 'Only if it is the autotransformer of Chapter 15. This chapter’s currents are the two-winding terminal currents. Do not add the two interpretations.' }
      ]),
      tools([['/power500.html', '500 MVA 3D model'], ['/calculator.html', 'Design calculator'], ['/learn/design/chapter-15/', 'Chapter 15 — the autotransformer reading']])
    ].join('')
  },
  {
    n: 26,
    h1: 'Chapter 26 — Formulas and data guide',
    description: 'The formulas this course actually used, with units, and a list of standard tables that stay in the named edition instead of being copied here.',
    body: [
      objectives([
        'Recompute one earlier result from the formula sheet and match it.',
        'Read the cooling letters without a numeric limit attached.',
        'Know which tables this appendix refuses to print, and why.'
      ]),
      h2('Formulas the chapters used'),
      ul([
        'Induced volts per turn, sinusoidal flux: E<sub>t</sub> = 4.44 f B A, with f in hertz, B peak in teslas, A net area in square metres, E<sub>t</sub> in volts. Chapter 3: 4.44 × 50 × 1.65 × ' + N.area + ' = ' + N.coreCheck + ' V.',
        'Three-phase line current: I = S / (√3 V), S in volt-amperes, V line volts. Delta winding current = I / √3.',
        'Conductor area = winding current / chosen current density.',
        'Oil expansion: ΔV = V β ΔT. Chapter 7: 800 × 0.0007 × 40 = 22.4 L.',
        'Percent resistance: %R = (load loss kW / rated kVA) × 100.',
        'Approximate regulation, lagging: %R cosφ + %X sinφ.',
        'Efficiency: output / (output + losses), at a stated power factor and load.',
        'Symmetrical short-circuit current, infinite bus: I / z, with z the per-unit impedance.',
        'Autotransformer transformed power: S (1 − V<sub>L</sub> / V<sub>H</sub>).',
        'Initial impulse distribution, grounded neutral: u(x) = U sinh(α(1−x)) / sinh(α), α = √(C<sub>g</sub> / C<sub>s</sub>).',
        'Series capacitors: the smallest capacitance takes the largest voltage.'
      ]),
      h2('Cooling letters, without a rating attached'),
      p('In ONAN, ONAF, OFAF and ODAF the letters used in this course are: O oil, A air, N natural, F forced, D directed. The first pair is the internal medium and how it moves. The second pair is the external medium and how it moves. Other fluids use other first letters. The edition of IEC 60076-2 is the list. A number after the class, such as 20/25 MVA, is that nameplate’s stages, not a property of the letters.'),
      h2('Tables this appendix does not contain'),
      p('These are real tables. They depend on the edition, the Um, or the buyer. Printing them here would freeze the wrong revision.'),
      ul([
        'Insulation levels and dielectric test voltages against Um (IEC 60076-3, or the IEEE insulation tables).',
        'Temperature-rise limits for windings and oil (IEC 60076-2, IEC 60076-11, or the IEEE rules).',
        'Impedance tolerances and loss tolerances (the general standard’s edition, or a tighter contract).',
        'Dissolved-gas interpretation values (the guide’s edition, for the liquid and the compartment you are reading).',
        'Creepage distances by pollution class.',
        'Capitalisation prices. Chapter 18 uses units the enquiry declared, never a price.'
      ]),
      h2('Worked example: one check against Chapter 3'),
      note(SHARED),
      p('From the sheet: E<sub>t</sub> = 4.44 × 50 × 1.65 × ' + N.area + '. 4.44 × 50 = 222. 222 × 1.65 = 366.3. 366.3 × ' + N.area + ' = ' + N.coreCheck + ' V, which is the 11 V per turn of the 1000-turn, 11 kV winding within rounding. If a later edit of the course changes the area and this line no longer returns 11, the area and Chapter 3 have drifted apart. The design calculator is a first-pass tool for the same equations. The contract’s edition still outranks both.'),
      quiz([
        { q: 'Which formula turns 11 V per turn back into core area?', a: 'A = E<sub>t</sub> / (4.44 f B) = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².' },
        { q: 'Why are insulation levels absent from this appendix?', a: 'They are tabulated against Um in a numbered edition. A table copied here would go stale and would hide which edition it came from.' },
        { q: 'What does the letter D in ODAF refer to?', a: 'Directed oil flow, in the four-letter code used for that class. It is not a temperature rise and not a power.' }
      ]),
      tools([['/calculator.html', 'Design calculator'], ['/standards.html', 'Standards map'], ['/learn.html#design-curriculum', 'Curriculum']])
    ].join('')
  }
];

[require('./depth-2-7'), require('./depth-8-13'), require('./depth-14-19'), require('./depth-20-26')].forEach(function (depth) {
  chapters.forEach(function (ch) {
    if (!depth.sections[ch.n]) return;
    ch.body = ch.body.replace('</ol>\n', depth.questions[ch.n] + '</ol>\n');
    ch.body += depth.sections[ch.n];
  });
});

module.exports = { chapters: chapters, note: SHARED };
