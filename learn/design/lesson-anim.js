/* Lightweight chapter animations. Qualitative motion unless a data attribute
 * names a course formula. No library. The static SVG is the reduced-motion frame. */
'use strict';

var ANIM_CSS = '<style>.tp-anim-ui{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.tp-anim-ui button,.tp-anim-ui label{min-height:44px;display:inline-flex;align-items:center;gap:6px}.tp-anim-ui button{background:#f5a623;color:#0d1b2e;font-weight:800;border:0;border-radius:10px;padding:8px 14px}.tp-anim-ui input[type=range]{width:7.5rem;max-width:36vw}.tp-anim svg{display:block;max-width:100%;height:auto;background:#0d1b2e;border:1px solid #1e3a5c;border-radius:12px}</style>';

function ui(extra, phase) {
  var pos = String(Math.round(Number(phase == null || phase === '' ? 0.25 : phase) * 100));
  return '<div class="tp-anim-ui"><button type="button" data-anim="play">Play</button><button type="button" data-anim="pause">Pause</button><label>Speed <input data-anim="speed" type="range" min="50" max="200" value="100" aria-label="Animation speed"></label><label>' + (extra || 'Position') + ' <input data-anim="scrub" type="range" min="0" max="100" value="' + pos + '" aria-label="Animation position"></label></div>';
}

function frame(id, label, caption, inner, extras, phase) {
  return ANIM_CSS + '<figure class="tp-anim" data-tp-anim="' + id + '" data-static-phase="' + (phase || '0.25') + '"' + (extras || '') + '>' +
    '<svg viewBox="0 0 360 200" role="img" aria-label="' + label + '">' + inner + '</svg>' +
    '<figcaption style="margin-top:8px;color:var(--muted);font-size:.9rem">' + caption + '</figcaption>' +
    ui(null, phase) + '</figure>';
}

function inductionCurve(fn) {
  var points = [];
  for (var i = 0; i <= 100; i++) {
    var angle = i * Math.PI / 50;
    points.push((36 + 2.88 * i).toFixed(1) + ',' + (94 - 49 * fn(angle)).toFixed(1));
  }
  return points.join(' ');
}

var BLOCKS = {
  1: frame(
    'induction-cycle',
    'One cycle of linked flux and induced voltage, each divided by its own peak magnitude.',
    'Move Position through one cycle. At peak flux the induced voltage is zero. When flux crosses zero its slope is steepest and the voltage magnitude is greatest. The voltage polarity follows e = −N dΦ/dt.',
    '<text x="18" y="23" fill="#f5a623" font-size="14">Flux (solid)</text><text x="165" y="23" fill="#7eb6ff" font-size="14">Voltage (dashed)</text>' +
    '<path d="M36 45 V143 M36 94 H324" fill="none" stroke="#8698ab"/>' +
    '<polyline points="' + inductionCurve(Math.sin) + '" fill="none" stroke="#f5a623" stroke-width="3"/>' +
    '<polyline points="' + inductionCurve(function (a) { return -Math.cos(a); }) + '" fill="none" stroke="#7eb6ff" stroke-width="3" stroke-dasharray="6 4"/>' +
    '<g data-cycle-cursor transform="translate(108 0)"><path d="M0 40 V147" stroke="white" opacity=".6"/><circle data-cycle-flux cy="45" r="5" fill="#f5a623"/><rect data-cycle-voltage x="-4" y="90" width="8" height="8" fill="#7eb6ff"/></g>' +
    '<text x="30" y="165" fill="#c6d1dd" font-size="13">0°</text><text x="165" y="165" fill="#c6d1dd" font-size="13">180°</text><text x="300" y="165" fill="#c6d1dd" font-size="13">360°</text>' +
    '<text data-cycle-reading x="18" y="190" fill="#e8edf4" font-size="14">90° · Flux +100% · Voltage 0%</text>'
  ),
  2: frame(
    'spec-stages',
    'Two cooling stages on one teaching plate. Fans belong to the second rating.',
    'The 20/25 MVA plate is a teaching example, not a rule for the 1000 kVA unit. The first rating is natural cooling. The second rating exists only while the fans of that stage run.',
    '<text data-stage="onan" x="24" y="48" fill="#e8edf4" font-size="16">ONAN 20 MVA</text><text data-stage="onaf" x="24" y="84" fill="#9fb0c4" font-size="16">ONAF 25 MVA</text><g data-fans="1"><circle cx="250" cy="78" r="18" fill="none" stroke="#f5a623" stroke-width="3"/><path data-fan="blade" d="M250 78 L250 62" stroke="#f5a623" stroke-width="3"/></g><text x="24" y="140" fill="#9fb0c4" font-size="14">Fans are the second stage, not a tolerance.</text>'
  ),
  3: frame(
    'core-flux',
    'Sinusoidal flux in a three-limb core, with eddy loops in one lamination.',
    'Centre-limb flux returns through the yokes and the two outer limbs. The eddy loops follow the change of flux, not the flux itself. The loop is qualitative. The teaching peak for this course is 1.65 T, which is a choice, not a point read from a grade curve.',
    '<rect x="40" y="36" width="28" height="120" fill="#1e3a5c"/><rect x="166" y="36" width="28" height="120" fill="#1e3a5c"/><rect x="292" y="36" width="28" height="120" fill="#1e3a5c"/><rect x="40" y="36" width="280" height="18" fill="#1e3a5c"/><rect x="40" y="138" width="280" height="18" fill="#1e3a5c"/><path data-flux="centre" d="M180 150 L180 46" stroke="#f5a623" stroke-width="4"/><path data-flux="left" d="M54 46 L54 150" stroke="#7eb6ff" stroke-width="3"/><path data-flux="right" d="M306 46 L306 150" stroke="#7eb6ff" stroke-width="3"/><circle data-eddy="a" cx="70" cy="170" r="6" fill="none" stroke="#f5a623" stroke-width="2"/><text x="84" y="174" fill="#9fb0c4" font-size="12">Eddy loop in one lamination</text>'
  ),
  4: frame(
    'ampere-turn',
    'Currents in the high-voltage and low-voltage windings, and leakage flux in the duct.',
    'The winding currents oppose, so their ampere-turns balance in the core and the leakage flux is mainly in the duct between them. No ampere-turn number is calculated in this picture.',
    '<rect x="70" y="30" width="36" height="140" fill="#16324f"/><rect x="150" y="30" width="22" height="140" fill="#0d1b2e" stroke="#f5a623"/><rect x="190" y="30" width="36" height="140" fill="#16324f"/><circle data-dot="lv" cx="88" cy="100" r="5" fill="#7eb6ff"/><circle data-dot="hv" cx="208" cy="100" r="5" fill="#f5a623"/><path data-leak="1" d="M150 70 C170 70 170 90 190 90" fill="none" stroke="#e8edf4" stroke-width="2"/><text x="240" y="80" fill="#9fb0c4" font-size="13">Leakage in the duct</text><text x="70" y="188" fill="#7eb6ff" font-size="13">LV</text><text x="190" y="188" fill="#f5a623" font-size="13">HV</text>'
  ),
  5: frame(
    'impulse-front',
    'A steep front entering a winding. Initial voltage crowds the line end. The later distribution is flatter.',
    'Qualitative only. No test voltage and no alpha. The numbered initial distribution is in the impulse chapter. Here the line end is at the top.',
    '<text x="20" y="24" fill="#9fb0c4" font-size="13">Line end</text>' +
      [0, 1, 2, 3, 4, 5].map(function (i) {
        return '<rect data-disc="' + i + '" x="40" y="' + (36 + i * 24) + '" height="14" width="40" fill="#f5a623"/>';
      }).join('')
  ),
  6: frame(
    'thermosiphon',
    'Oil rising along the winding and falling in the radiator, and the textbook rise toward a steady value.',
    'Natural circulation is thermosiphon. Fans or pumps are further stages, not a change to the shape of the curve. The horizontal axis is time constants, not minutes. At one time constant the fraction of the ultimate rise is the course value, about 0.632. The ultimate rise itself is not chosen here.',
    '<rect x="30" y="40" width="40" height="110" fill="#16324f"/><rect x="150" y="40" width="16" height="110" fill="#1e3a5c"/><path data-oil="up" d="M50 140 L50 50" stroke="#f5a623" stroke-width="3"/><path data-oil="down" d="M158 50 L158 140" stroke="#7eb6ff" stroke-width="3"/><circle data-fan="1" cx="200" cy="70" r="10" fill="none" stroke="#9fb0c4" stroke-width="2"/><text data-mode="1" x="220" y="74" fill="#e8edf4" font-size="14">ONAN</text><polyline points="30,180 120,150 210,130 300,124" fill="none" stroke="#9fb0c4" stroke-width="2"/><circle data-rise="dot" cx="30" cy="180" r="5" fill="#f5a623"/>',
    ' data-exp1="0.632"'
  ),
  7: frame(
    'oil-expand',
    'Oil level in a conservator as the oil temperature rises. The volume change uses the stated coefficient.',
    'Fill 800 L and coefficient 0.0007 per kelvin are assumed inputs. The picture shows ΔV = 800 × 0.0007 × ΔT. It is not a temperature-rise limit and it does not size a radiator.',
    '<rect x="40" y="40" width="200" height="90" fill="#16324f"/><rect data-level="1" x="44" y="90" width="192" height="36" fill="#1d4e89"/><text data-litres="1" x="40" y="160" fill="#e8edf4" font-size="16">22.4 L at 40 K</text><text x="40" y="186" fill="#9fb0c4" font-size="13">Coefficient 0.0007 /K is assumed</text>',
    ' data-litres="800" data-beta="0.0007"',
    '0.6'
  ),
  8: frame(
    'dry-air',
    'Air rising through ducts in a dry-type winding. There is no oil loop.',
    'Dry-type heat leaves in air through the ducts. This is not the oil thermosiphon of the cooling chapter. No temperature class is chosen here. The contract names the insulation system.',
    '<rect x="70" y="28" width="24" height="130" fill="#16324f"/><rect x="130" y="28" width="24" height="130" fill="#16324f"/><rect x="190" y="28" width="24" height="130" fill="#16324f"/><path data-air="1" d="M82 150 L82 40" stroke="#7eb6ff" stroke-width="3"/><path data-air="2" d="M142 150 L142 40" stroke="#7eb6ff" stroke-width="3"/><path data-air="3" d="M202 150 L202 40" stroke="#7eb6ff" stroke-width="3"/><text x="230" y="90" fill="#e8edf4" font-size="15">Air rises</text><text x="230" y="116" fill="#9fb0c4" font-size="13">No oil</text>'
  ),
  9: frame(
    'shared-flux',
    'Both windings of the teaching unit at 11 volts per turn on one flux.',
    '11 000 V across 1000 turns and 231 V across 21 turns are both 11 V per turn. They share one flux. 231 V is the turn choice, not the nominal phase voltage.',
    '<text x="24" y="56" fill="#e8edf4" font-size="16">HV 11000 / 1000 = 11 V</text><text x="24" y="96" fill="#e8edf4" font-size="16">LV 231 / 21 = 11 V</text><path data-flux="shared" d="M24 140 L300 140" stroke="#f5a623" stroke-width="8"/><text x="24" y="176" fill="#9fb0c4" font-size="13">One flux, both windings</text>'
  ),
  10: frame(
    'efficiency',
    'Efficiency of the 1000 kVA example as load changes, from the stated losses.',
    'No-load loss stays 1.4 kW. Load loss is 10.5 k² kW. Both are stated inputs. The dot is unity-power-factor efficiency. It is not a guaranteed efficiency. The highest point of this curve is near the load where the two loss terms are equal, not automatically at full load.',
    '<polyline data-eta="curve" fill="none" stroke="#9fb0c4" stroke-width="2" points=""/><circle data-eta="dot" cx="40" cy="120" r="5" fill="#f5a623"/><text data-eta="label" x="24" y="28" fill="#e8edf4" font-size="15">k = 1.00</text><text x="24" y="188" fill="#9fb0c4" font-size="13">Horizontal axis: fraction of rated current</text>'
  ),
  11: frame(
    'ratio-pair',
    'Nameplate line ratio beside the turns check for the Dyn11 teaching unit.',
    '11 kV / 0.4 kV is 27.5. The turns check is 27.493. They differ because the connection is delta-star and the induced voltage is 231 V. Neither number is a pass band.',
    '<text x="24" y="64" fill="#e8edf4" font-size="16">Line ratio 27.5</text><text x="24" y="108" fill="#f5a623" font-size="16">Turns check 27.493</text><text data-gap="1" x="24" y="156" fill="#9fb0c4" font-size="14">Not the same number</text>'
  ),
  12: frame(
    'edition-choice',
    'Two standard families side by side, with the edition still unnamed.',
    'IEC 60076 and IEEE C57 are families. Naming both does not choose which document wins. The edition stays blank until the contract names it. No clause number is shown.',
    '<text data-doc="iec" x="24" y="64" fill="#e8edf4" font-size="18">IEC 60076</text><text data-doc="ieee" x="190" y="64" fill="#e8edf4" font-size="18">IEEE C57</text><text x="24" y="120" fill="#f5a623" font-size="16">Edition: not named</text><text data-conflict="1" x="24" y="164" fill="#9fb0c4" font-size="14" opacity="0">No winner chosen</text>'
  ),
  13: frame(
    'dyn11',
    'Rotating phasors for Dyn11. The low-voltage vector sits on the 11 mark.',
    'Twelve is the high-voltage reference. Dyn11 puts the low-voltage vector on the 11 mark, 30 degrees from 12 the short way. That is not the one-step lag of Dyn1, which sits on the 1 mark. The lag convention reaches the same 11 mark in eleven steps, 330 degrees.',
    '<circle cx="180" cy="108" r="62" fill="none" stroke="#1e3a5c" stroke-width="2"/><text x="168" y="38" fill="#9fb0c4" font-size="13">12</text><text x="108" y="58" fill="#9fb0c4" font-size="13">11</text><text x="232" y="58" fill="#9fb0c4" font-size="13">1</text><line data-phasor="hv" x1="180" y1="108" x2="180" y2="52" stroke="#e8edf4" stroke-width="3"/><line data-phasor="lv" x1="180" y1="108" x2="150" y2="62" stroke="#f5a623" stroke-width="3"/><text x="24" y="190" fill="#9fb0c4" font-size="13">Orange is the low-voltage vector</text>',
    '',
    '0'
  ),
  14: frame(
    'inrush',
    'A flux demand that the steel cannot follow, and current peaks that decay. No ampere value is calculated.',
    'With this illustration’s residual, the linear target is 4.455 T. Grain-oriented steel saturates near 2 T, so the core does not reach 4.455 T. The peaks get smaller over successive cycles. Their ampere value needs the saturated inductance and the source, which this picture does not calculate.',
    '<line x1="40" y1="36" x2="320" y2="36" stroke="#9fb0c4" stroke-dasharray="4 4"/><text x="44" y="30" fill="#9fb0c4" font-size="12">Linear target 4.455 T</text><line x1="40" y1="78" x2="320" y2="78" stroke="#f5a623"/><text x="44" y="72" fill="#f5a623" font-size="12">Saturation neighbourhood, near 2 T</text><rect data-spike="0" x="50" y="90" width="28" height="60" fill="#7eb6ff"/><rect data-spike="1" x="110" y="110" width="28" height="40" fill="#7eb6ff"/><rect data-spike="2" x="170" y="124" width="28" height="26" fill="#7eb6ff"/><rect data-spike="3" x="230" y="134" width="28" height="16" fill="#7eb6ff"/><text x="40" y="186" fill="#9fb0c4" font-size="13">Peaks decay. Amperes are not calculated.</text>'
  ),
  15: frame(
    'auto-power',
    'Terminal throughput and transformed power on the 500 MVA autotransformer teaching sheet.',
    'The terminal rating is 500 MVA. The power transformed through the magnetic circuit is 500 × (400 − 220) / 400 = 225 MVA. The terminal currents are not added to make that figure.',
    '<path data-flow="through" d="M30 90 L330 90" stroke="#e8edf4" stroke-width="4"/><path data-flow="mag" d="M150 90 L150 40 L230 40 L230 90" fill="none" stroke="#f5a623" stroke-width="3"/><text x="30" y="130" fill="#e8edf4" font-size="15">500 MVA at the terminals</text><text x="30" y="160" fill="#f5a623" font-size="15">225 MVA transformed</text>'
  ),
  16: frame(
    'aging',
    'Heat and moisture together raise aging stress. No life in years is calculated.',
    'Both heat and moisture are site and duty inputs. The picture only shows that stress rises when both are present. It does not print a life, a moisture limit, or a transport figure.',
    '<rect data-heat="1" x="40" y="70" width="24" height="40" fill="#f5a623"/><text x="74" y="96" fill="#e8edf4" font-size="14">Heat</text><rect data-moist="1" x="160" y="70" width="24" height="40" fill="#7eb6ff"/><text x="194" y="96" fill="#e8edf4" font-size="14">Moisture</text><text x="40" y="132" fill="#e8edf4" font-size="14">Aging stress, no years</text><rect data-stress="1" x="40" y="140" width="40" height="16" fill="#f5a623"/>'
  ),
  17: frame(
    'buchholz',
    'A gas bubble rising from the tank toward the gas relay.',
    'Gas in the oil rises into the relay. That is the Buchholz signal. The picture does not set a slope, a pickup, or a gas limit.',
    '<rect x="40" y="90" width="180" height="70" fill="#16324f"/><rect x="150" y="30" width="16" height="70" fill="#1e3a5c"/><circle data-bubble="1" cx="158" cy="140" r="7" fill="#e8edf4"/><text x="180" y="50" fill="#9fb0c4" font-size="14">Relay</text><text x="40" y="184" fill="#9fb0c4" font-size="13">No slope and no gas limit</text>'
  ),
  18: frame(
    'loss-rate',
    'Loss evaluation with separate no-load and load weights.',
    'This example enquiry uses 6 units per kilowatt of no-load loss and 2 units per kilowatt of load loss. Those weights are the buyer’s, not a market price. 1.4 × 6 + 10.5 × 2 = 29.4 units. A different enquiry can name different weights.',
    '<text data-weight="nl" x="24" y="64" fill="#e8edf4" font-size="16">1.4 kW × 6 no-load units</text><text data-weight="ll" x="24" y="108" fill="#9fb0c4" font-size="16">10.5 kW × 2 load units</text><text x="24" y="158" fill="#f5a623" font-size="16">29.4 units, not a price</text>'
  ),
  19: frame(
    'term-link',
    'Three course terms, each tied to the quantity already defined.',
    'Flux is the core quantity. Dyn11 is the 11-mark group, not Dyn1. No-load loss on the teaching unit is the stated 1.4 kW, not a curve result. The highlight moves. It does not add a new number.',
    '<text data-term="flux" x="24" y="56" fill="#e8edf4" font-size="16">Flux: core, webers</text><text data-term="group" x="24" y="100" fill="#9fb0c4" font-size="16">Dyn11: the 11 mark</text><text data-term="loss" x="24" y="144" fill="#9fb0c4" font-size="16">No-load: stated 1.4 kW</text>'
  ),
  20: frame(
    'water-mass',
    'Oil-sample water as kilograms first, then grams.',
    '696 kg of oil at a stated 20 mg/kg holds 696 × 20 / 1 000 000 = 0.01392 kg of water. That is 13.92 g. The quotient of the million is kilograms. 20 mg/kg is an assumed sample, not a pass limit.',
    '<text data-unit="kg" x="24" y="70" fill="#f5a623" font-size="16">0.01392 kg of water</text><text data-unit="g" x="24" y="114" fill="#9fb0c4" font-size="16">13.92 g</text><text x="24" y="164" fill="#9fb0c4" font-size="13">20 mg/kg is an assumed sample</text>'
  ),
  21: frame(
    'grading',
    'Series layers in a condenser bushing. The smaller capacitance takes more voltage.',
    'Five layers, four of relative capacitance 1 and one of 0.5, at a teaching 110 kV. Each unit layer has 18.33 kV. The half-capacitance layer has 36.67 kV. A shorter foil takes more voltage. A thinner dielectric takes less.',
    '<rect data-layer="u" x="40" y="70" width="70" height="18" fill="#7eb6ff"/><text x="120" y="84" fill="#e8edf4" font-size="14">18.33 kV, C = 1</text><rect data-layer="h" x="40" y="110" width="140" height="18" fill="#f5a623"/><text x="190" y="124" fill="#e8edf4" font-size="14">36.67 kV, C = 0.5</text><text x="24" y="170" fill="#9fb0c4" font-size="13">110 kV is a teaching total, not a test level</text>'
  ),
  22: frame(
    'oltc',
    'On-load tap change through the transition resistor. No bridging time is shown.',
    'The selector prepares the next tap. The diverter then carries the current through the example 5 ohm resistor. Step voltage 137.5 V gives a circulating current of 13.75 A while the taps are bridged, because the bridge puts two 5 ohm transition resistors in series across the step. The 5 ohm value is an example choice. The bridging time belongs to the mechanism.',
    '<text data-step="1" x="24" y="56" fill="#f5a623" font-size="16">1. On the first tap</text><text data-step="2" x="24" y="100" fill="#9fb0c4" font-size="16">2. Through two 5 ohm resistors in series, 13.75 A circulating</text><text data-step="3" x="24" y="144" fill="#9fb0c4" font-size="16">3. On the next tap</text><text x="24" y="184" fill="#9fb0c4" font-size="13">Bridging time is not shown</text>'
  ),
  23: frame(
    'alpha-share',
    'Line-end share of a surge, before and after series capacitance doubles.',
    'At alpha 10 the sinh ratio at x = 0.1 is the voltage still remaining, 0.368. The first 10 percent of the turns holds 1 minus that remainder, 0.632. After series capacitance doubles the share is 0.507. The sinh ratio is not the share.',
    '<text data-share="a" x="24" y="70" fill="#f5a623" font-size="16">First 10% holds 0.632</text><text data-share="b" x="24" y="114" fill="#9fb0c4" font-size="16">After doubling, holds 0.507</text><text x="24" y="164" fill="#9fb0c4" font-size="13">Remainder is 0.368, then 0.493</text>'
  ),
  24: frame(
    'bund',
    'Oil leaving the tank toward a sump, with a fire wall beside the unit.',
    'The wall separates the unit from the yard. Spilled oil is led to a sump. The picture does not rank causes of fire and it does not give a probability.',
    '<rect x="40" y="40" width="80" height="70" fill="#16324f"/><rect x="150" y="30" width="12" height="110" fill="#9fb0c4"/><path data-spill="1" d="M80 110 L80 160 L200 160" fill="none" stroke="#f5a623" stroke-width="3"/><text x="220" y="70" fill="#e8edf4" font-size="14">Wall</text><text x="180" y="184" fill="#9fb0c4" font-size="13">Sump</text>'
  ),
  25: frame(
    'two-currents',
    'The two line currents of the 500 MVA teaching unit, kept apart.',
    '400 kV carries 721.69 A and 220 kV carries 1312.16 A on this sheet. They are terminal currents of one power unit. They are not added, and they are not the 1000 kVA distribution currents.',
    '<text data-i="hv" x="24" y="70" fill="#e8edf4" font-size="16">400 kV: 721.69 A</text><text data-i="lv" x="24" y="114" fill="#f5a623" font-size="16">220 kV: 1312.16 A</text><text x="24" y="164" fill="#9fb0c4" font-size="14">Do not add these currents</text>'
  ),
  26: frame(
    'omitted',
    'Lines this course leaves blank because they depend on the edition or the enquiry.',
    'Temperature-rise limits, insulation levels, impedance tolerances and prices stay blank. Each one is real, and each one is named by an edition, a manufacturer or an enquiry. This picture does not invent them.',
    '<text x="24" y="52" fill="#9fb0c4" font-size="15">Rise limit: blank</text><text x="24" y="88" fill="#9fb0c4" font-size="15">Insulation level: blank</text><text x="24" y="124" fill="#9fb0c4" font-size="15">Tolerance: blank</text><text data-blank="page" x="24" y="164" fill="#f5a623" font-size="15">Not invented here</text>'
  )
};

function block(n, heading) {
  var html = BLOCKS[n];
  if (!html) return '';
  return '<h2>' + (heading || 'Animation') + '</h2>\n' + html + '\n<script src="/learn/design/lesson-anim.js" defer></script>\n';
}

function mountAll() {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var figures = document.querySelectorAll('figure.tp-anim');
  Array.prototype.forEach.call(figures, function (fig) { mount(fig, reduced); });
}

function mount(fig, reduced) {
  var kind = fig.getAttribute('data-tp-anim');
  var phase = Number(fig.getAttribute('data-static-phase')) || 0;
  var playing = false;
  var speed = 1;
  var visible = false;
  var raf = 0;
  var last = 0;
  var scrub = fig.querySelector('[data-anim="scrub"]');
  var play = fig.querySelector('[data-anim="play"]');
  var pause = fig.querySelector('[data-anim="pause"]');
  var speedInput = fig.querySelector('[data-anim="speed"]');
  if (reduced) fig.setAttribute('data-reduced', '1');
  fig.setAttribute('data-running', '0');
  function apply(t, holdEnd) {
    if (kind === 'oil-expand') phase = Math.max(0, Math.min(1, t));
    else phase = phaseOf(t, holdEnd);
    fig.setAttribute('data-phase', phase.toFixed(3));
    paint(fig, kind, phase);
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round(phase * 100));
  }
  function tick(now) {
    if (!playing || !visible) { raf = 0; fig.setAttribute('data-running', '0'); return; }
    fig.setAttribute('data-running', '1');
    var dt = last ? (now - last) / 1000 : 0;
    last = now;
    var next = phase + dt * 0.15 * speed;
    if (kind === 'oil-expand') {
      next = phase + dt * 0.08 * speed;
      if (next > 1) next = 0;
    }
    apply(next);
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (raf || !playing || !visible) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    playing = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    fig.setAttribute('data-running', '0');
    if (play) play.setAttribute('aria-pressed', 'false');
  }
  if (play) play.addEventListener('click', function () {
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    start();
  });
  if (pause) pause.addEventListener('click', stop);
  if (speedInput) speedInput.addEventListener('input', function () { speed = Number(speedInput.value) / 100; });
  if (scrub) scrub.addEventListener('input', function () {
    stop();
    apply(Number(scrub.value) / 100, true);
  });
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      visible = entries.some(function (entry) { return entry.isIntersecting; });
      if (visible && playing) start();
      if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; fig.setAttribute('data-running', '0'); }
    }, { rootMargin: '40px' });
    observer.observe(fig);
  } else {
    visible = true;
  }
  apply(phase);
}

function paint(fig, kind, phase) {
  var s = Math.sin(phase * Math.PI * 2);
  var c = Math.cos(phase * Math.PI * 2);
  if (kind === 'induction-cycle') {
    fig.querySelector('[data-cycle-cursor]').setAttribute('transform', 'translate(' + (36 + 288 * phase) + ' 0)');
    fig.querySelector('[data-cycle-flux]').setAttribute('cy', 94 - 49 * s);
    fig.querySelector('[data-cycle-voltage]').setAttribute('y', 90 + 49 * c);
    var label = Math.round(360 * phase) + '° · Flux ' + Math.round(s * 100) + '% · Voltage ' + Math.round(-c * 100) + '%';
    fig.querySelector('[data-cycle-reading]').textContent = label;
    fig.querySelector('[data-anim="scrub"]').setAttribute('aria-valuetext', label);
  }
  if (kind === 'spec-stages') {
    var fans = phase >= 0.5;
    var onan = fig.querySelector('[data-stage="onan"]');
    var onaf = fig.querySelector('[data-stage="onaf"]');
    var fan = fig.querySelector('[data-fans="1"]');
    if (onan) onan.setAttribute('fill', fans ? '#9fb0c4' : '#f5a623');
    if (onaf) onaf.setAttribute('fill', fans ? '#f5a623' : '#9fb0c4');
    if (fan) fan.setAttribute('opacity', fans ? '1' : '0.25');
    var blade = fig.querySelector('[data-fan="blade"]');
    if (blade && fans) blade.setAttribute('transform', 'rotate(' + (phase * 720) + ' 250 78)');
  }
  if (kind === 'core-flux') {
    setPath(fig, 'centre', s);
    setPath(fig, 'left', -s / 2);
    setPath(fig, 'right', -s / 2);
    var eddy = fig.querySelector('[data-eddy="a"]');
    if (eddy) {
      eddy.setAttribute('stroke', c >= 0 ? '#f5a623' : '#7eb6ff');
      eddy.setAttribute('opacity', String(0.3 + 0.7 * Math.abs(c)));
    }
  }
  if (kind === 'ampere-turn') {
    var lv = fig.querySelector('[data-dot="lv"]');
    var hv = fig.querySelector('[data-dot="hv"]');
    var y = 50 + (0.5 + 0.5 * s) * 100;
    if (lv) lv.setAttribute('cy', String(y));
    if (hv) hv.setAttribute('cy', String(170 - (y - 50)));
    var leak = fig.querySelector('[data-leak="1"]');
    if (leak) leak.setAttribute('opacity', String(0.2 + 0.8 * Math.abs(s)));
  }
  if (kind === 'impulse-front') {
    for (var i = 0; i < 6; i++) {
      var disc = fig.querySelector('[data-disc="' + i + '"]');
      if (!disc) continue;
      var initial = Math.exp(-2.2 * i);
      var finalShare = 1;
      var mix = (1 - phase) * initial + phase * finalShare * 0.35;
      var width = 36 + mix * 180;
      disc.setAttribute('width', String(Math.max(24, Math.min(260, width))));
    }
  }
  if (kind === 'thermosiphon') {
    var up = fig.querySelector('[data-oil="up"]');
    var down = fig.querySelector('[data-oil="down"]');
    var shift = Math.round(phase * 40);
    if (up) up.setAttribute('stroke-dasharray', '8 6');
    if (up) up.setAttribute('stroke-dashoffset', String(-shift));
    if (down) down.setAttribute('stroke-dasharray', '8 6');
    if (down) down.setAttribute('stroke-dashoffset', String(-shift));
    var mode = fig.querySelector('[data-mode="1"]');
    var fanMark = fig.querySelector('[data-fan="1"]');
    var name = phase < 0.34 ? 'ONAN' : (phase < 0.67 ? 'ONAF' : 'OFAF');
    if (mode) mode.textContent = name;
    if (fanMark) fanMark.setAttribute('opacity', name === 'ONAN' ? '0.25' : '1');
    var dot = fig.querySelector('[data-rise="dot"]');
    if (dot) {
      var x = 30 + phase * 270;
      var yRise = 180 - (1 - Math.exp(-3 * phase)) * 56;
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(yRise));
    }
  }
  if (kind === 'oil-expand') {
    var litres = Number(fig.getAttribute('data-litres')) || 800;
    var beta = Number(fig.getAttribute('data-beta')) || 0.0007;
    var rise = 10 + phase * 50;
    var dV = litres * beta * rise;
    var level = fig.querySelector('[data-level="1"]');
    var label = fig.querySelector('[data-litres="1"]');
    var h = 16 + phase * 50;
    if (level) {
      level.setAttribute('y', String(126 - h));
      level.setAttribute('height', String(h));
    }
    if (label) label.textContent = dV.toFixed(1) + ' L at ' + rise.toFixed(0) + ' K';
  }
  if (kind === 'dry-air') {
    var shiftAir = Math.round(phase * 40);
    ['1', '2', '3'].forEach(function (id) {
      var air = fig.querySelector('[data-air="' + id + '"]');
      if (!air) return;
      air.setAttribute('stroke-dasharray', '8 6');
      air.setAttribute('stroke-dashoffset', String(-shiftAir));
    });
  }
  if (kind === 'shared-flux') {
    var shared = fig.querySelector('[data-flux="shared"]');
    if (shared) shared.setAttribute('opacity', String(0.35 + 0.65 * Math.abs(s)));
  }
  if (kind === 'efficiency') {
    var point = etaPoint(phase);
    var pos = etaPos(point.k, point.eta);
    var curveNode = fig.querySelector('[data-eta="curve"]');
    if (curveNode) curveNode.setAttribute('points', curve.join(' '));
    var dot = fig.querySelector('[data-eta="dot"]');
    var labelEta = fig.querySelector('[data-eta="label"]');
    if (dot) {
      dot.setAttribute('cx', String(pos.x));
      dot.setAttribute('cy', String(pos.y));
    }
    if (labelEta) labelEta.textContent = 'k = ' + point.k.toFixed(2) + '  η = ' + point.eta.toFixed(5);
  }
  if (kind === 'ratio-pair') {
    var gap = fig.querySelector('[data-gap="1"]');
    if (gap) gap.setAttribute('opacity', String(0.35 + 0.65 * phase));
  }
  if (kind === 'edition-choice') {
    var both = phase >= 0.5;
    var iec = fig.querySelector('[data-doc="iec"]');
    var ieee = fig.querySelector('[data-doc="ieee"]');
    var conflict = fig.querySelector('[data-conflict="1"]');
    if (iec) iec.setAttribute('fill', both || phase < 0.5 ? '#f5a623' : '#e8edf4');
    if (ieee) ieee.setAttribute('fill', both ? '#f5a623' : '#9fb0c4');
    if (conflict) conflict.setAttribute('opacity', both ? '1' : '0');
  }
  if (kind === 'dyn11') {
    var ang = phase * Math.PI * 2;
    var lag = Math.PI / 6;
    setPhasor(fig, 'hv', ang, 56);
    setPhasor(fig, 'lv', ang - lag, 48);
  }
  if (kind === 'inrush') {
    var shown = Math.min(3, Math.floor(phase * 4));
    for (var i = 0; i < 4; i++) {
      var bar = fig.querySelector('[data-spike="' + i + '"]');
      if (!bar) continue;
      bar.setAttribute('opacity', i <= shown ? '1' : '0.2');
    }
  }
  if (kind === 'auto-power') {
    var shiftP = Math.round(phase * 36);
    var through = fig.querySelector('[data-flow="through"]');
    var mag = fig.querySelector('[data-flow="mag"]');
    if (through) {
      through.setAttribute('stroke-dasharray', '8 6');
      through.setAttribute('stroke-dashoffset', String(-shiftP));
    }
    if (mag) {
      mag.setAttribute('stroke-dasharray', '6 5');
      mag.setAttribute('stroke-dashoffset', String(-shiftP));
    }
  }
  if (kind === 'aging') {
    var heat = fig.querySelector('[data-heat="1"]');
    var moist = fig.querySelector('[data-moist="1"]');
    var stress = fig.querySelector('[data-stress="1"]');
    var heatH = 40 + phase * 36;
    var moistH = 40 + phase * 36;
    if (heat) heat.setAttribute('height', String(heatH));
    if (heat) heat.setAttribute('y', String(110 - heatH));
    if (moist) moist.setAttribute('height', String(moistH));
    if (moist) moist.setAttribute('y', String(110 - moistH));
    if (stress) stress.setAttribute('width', String(40 + phase * 180));
  }
  if (kind === 'buchholz') {
    var bubble = fig.querySelector('[data-bubble="1"]');
    if (bubble) bubble.setAttribute('cy', String(140 - phase * 100));
  }
  if (kind === 'loss-rate') {
    var nl = fig.querySelector('[data-weight="nl"]');
    var ll = fig.querySelector('[data-weight="ll"]');
    if (nl) nl.setAttribute('fill', phase < 0.5 ? '#f5a623' : '#e8edf4');
    if (ll) ll.setAttribute('fill', phase < 0.5 ? '#9fb0c4' : '#f5a623');
  }
  if (kind === 'term-link') {
    var which = phase < 0.34 ? 'flux' : (phase < 0.67 ? 'group' : 'loss');
    ['flux', 'group', 'loss'].forEach(function (name) {
      var node = fig.querySelector('[data-term="' + name + '"]');
      if (node) node.setAttribute('fill', name === which ? '#f5a623' : '#9fb0c4');
    });
  }
  if (kind === 'water-mass') {
    var kg = fig.querySelector('[data-unit="kg"]');
    var grams = fig.querySelector('[data-unit="g"]');
    if (kg) kg.setAttribute('fill', phase < 0.5 ? '#f5a623' : '#e8edf4');
    if (grams) grams.setAttribute('fill', phase < 0.5 ? '#9fb0c4' : '#f5a623');
  }
  if (kind === 'grading') {
    var unit = fig.querySelector('[data-layer="u"]');
    var half = fig.querySelector('[data-layer="h"]');
    if (unit) unit.setAttribute('width', String(40 + phase * 30));
    if (half) half.setAttribute('width', String(80 + phase * 60));
  }
  if (kind === 'oltc') {
    var stepN = phase < 0.34 ? '1' : (phase < 0.67 ? '2' : '3');
    ['1', '2', '3'].forEach(function (id) {
      var node = fig.querySelector('[data-step="' + id + '"]');
      if (node) node.setAttribute('fill', id === stepN ? '#f5a623' : '#9fb0c4');
    });
  }
  if (kind === 'alpha-share') {
    var first = fig.querySelector('[data-share="a"]');
    var second = fig.querySelector('[data-share="b"]');
    if (first) first.setAttribute('fill', phase < 0.5 ? '#f5a623' : '#9fb0c4');
    if (second) second.setAttribute('fill', phase < 0.5 ? '#9fb0c4' : '#f5a623');
  }
  if (kind === 'bund') {
    var spill = fig.querySelector('[data-spill="1"]');
    if (spill) {
      spill.setAttribute('stroke-dasharray', '8 6');
      spill.setAttribute('stroke-dashoffset', String(-Math.round(phase * 40)));
    }
  }
  if (kind === 'two-currents') {
    var ih = fig.querySelector('[data-i="hv"]');
    var il = fig.querySelector('[data-i="lv"]');
    if (ih) ih.setAttribute('fill', phase < 0.5 ? '#f5a623' : '#e8edf4');
    if (il) il.setAttribute('fill', phase < 0.5 ? '#9fb0c4' : '#f5a623');
  }
  if (kind === 'omitted') {
    var mark = fig.querySelector('[data-blank="page"]');
    if (mark) mark.setAttribute('opacity', String(0.4 + 0.6 * Math.abs(s)));
  }
}

function setPath(fig, name, signed) {
  var node = fig.querySelector('[data-flux="' + name + '"]');
  if (!node) return;
  node.setAttribute('opacity', String(0.25 + 0.75 * Math.abs(signed)));
  node.setAttribute('stroke', signed >= 0 ? '#f5a623' : '#7eb6ff');
}

function efficiencyAt(k) {
  var out = 1000 * k;
  var loss = 1.4 + 10.5 * k * k;
  return out / (out + loss);
}

function etaPoint(phase) {
  var k = 0.2 + 0.8 * phase;
  return { k: k, eta: efficiencyAt(k) };
}

function etaPos(k, eta) {
  return {
    x: 40 + ((k - 0.2) / 0.8) * 280,
    y: 160 - ((eta - 0.985) / 0.01) * 110
  };
}

function setPhasor(fig, name, angle, length) {
  var node = fig.querySelector('[data-phasor="' + name + '"]');
  if (!node) return;
  node.setAttribute('x2', String(180 + length * Math.sin(angle)));
  node.setAttribute('y2', String(108 - length * Math.cos(angle)));
}

function phaseOf(t, holdEnd) {
  if (holdEnd && t >= 1) return 1;
  var p = t - Math.floor(t);
  return p < 0 ? p + 1 : p;
}

var curve = [];
for (var step = 0; step <= 16; step++) {
  var kk = 0.2 + 0.8 * (step / 16);
  var pos = etaPos(kk, efficiencyAt(kk));
  curve.push(pos.x.toFixed(1) + ',' + pos.y.toFixed(1));
}
var api = { block: block, BLOCKS: BLOCKS, phaseOf: phaseOf, efficiencyAt: efficiencyAt, etaPoint: etaPoint };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else mountAll();
}
