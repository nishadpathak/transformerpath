'use strict';
/* TP Learn weekly supplements — original TransformerPath content appended to
 * paid Masterclass chapters at serve time (functions/masterclass-content.js).
 * Kept separate from the auto-generated masterclass-chapters.js payload so
 * regeneration from the private course source never overwrites them.
 * Method: public standards TOPICS only (IEC/IEEE/CIGRE designations as
 * read-further pointers). No standards text is reproduced; all explanations,
 * worked numbers and self-check items are original and labelled illustrative.
 * No PDH/CEU or faculty claims. Added 2026-12-12 (weekly Learn improvement):
 * Ch.24 ester retrofill + containment sizing, Ch.14 GIC/DC bias in depth,
 * Ch.23 VFTO + arrester placement — the three thinnest measured chapters. */

const SUPPLEMENTS = {
  fireenv: `
<h3>24.5 Ester fluids and retrofill — what actually changes</h3>
<p>Section 24.2 introduced K-class fluids (fire point at or above about 300&nbsp;°C).
The engineering question is rarely &ldquo;is ester better?&rdquo; but &ldquo;what
else changes when the liquid changes?&rdquo; Three properties drive the answer.
<b>Viscosity</b> is higher than mineral oil, especially when cold, so radiator
flow and cold-start loading need checking rather than assuming the nameplate
cooling class survives unchanged. <b>Moisture behaviour</b> differs: esters hold
far more dissolved water before reaching saturation, so a moisture reading in
parts per million that would alarm in mineral oil can be unremarkable in ester —
judge by relative saturation, not by a mineral-oil ppm table.
<b>Compatibility</b> matters on retrofill: residual mineral oil left in paper and
radiators dilutes the fire point, and some gasket and paint materials need
confirmation from the manufacturer before the swap.</p>
<p><b>Worked check (illustrative).</b> A 20&nbsp;MVA unit holds 12,000&nbsp;L.
Draining recovers 11,200&nbsp;L; about 800&nbsp;L (roughly 7&nbsp;%) stays in
the paper, core and radiators. If the project target is a residual mineral-oil
fraction below 5&nbsp;% to preserve the intended fire performance, one drain-and-fill
is not enough — a flushing fill, circulation and second drain, or a longer hot-oil
circulation, must be priced into the outage. The lesson generalises: retrofill
is a process specification, not a liquid purchase.</p>
<p><b>Failure modes to design against:</b> specifying ester for fire reasons but
keeping mineral-oil moisture alarm limits (false alarms or missed ageing);
assuming ONAN/ONAF ratings transfer without a temperature-rise check at the
site&rsquo;s minimum ambient; and forgetting that dissolved-gas interpretation
baselines shift with the liquid, so pre-retrofill DGA history needs re-baselining
rather than direct trending across the change.</p>
<div class="keypoint"><b>RFQ lines:</b> state the liquid by designation (for example
IEC 62770 natural ester or IEC 61099 synthetic ester as read-further pointers),
the maximum residual mineral-oil fraction after retrofill, the guaranteed
temperature rise <i>with that liquid</i> at minimum site ambient, gasket/paint
compatibility confirmation, and the moisture criterion expressed as relative
saturation. Ask which fire-code credit (separation distance, deluge omission)
the authority having jurisdiction actually grants — do not assume it.</div>
<h3>24.6 Containment sizing — a worked volume</h3>
<p><b>Worked check (illustrative).</b> Take the 95,000&nbsp;L unit from the
chapter opening. Containment for 100&nbsp;% of oil volume is 95&nbsp;m&sup3;.
Add firewater: a deluge flowing at, say, 10&nbsp;L/s/m&sup2; over a
60&nbsp;m&sup2; footprint for 30&nbsp;minutes delivers about
1,080&nbsp;m&sup3; — an order of magnitude more than the oil. That is why real
designs drain to a remote holding tank through a fire-quenching stone layer
instead of trying to bund everything under the transformer, and why the drain
rate, stone depth and separator capacity belong in the same calculation as the
bund volume. Rainwater allowance and freeboard come on top where the pit is
open to the sky.</p>
<p><b>Self-check.</b> (1) Why can a &ldquo;high&rdquo; moisture ppm be acceptable
in ester yet alarming in mineral oil? <i>Because saturation limits differ;
relative saturation is the comparable quantity.</i> (2) A retrofill leaves
7&nbsp;% residual mineral oil against a 5&nbsp;% target — what are two remedies?
<i>A flushing fill with circulation and re-drain, or extended hot-oil circulation
before final fill.</i> (3) Which volume usually dominates containment design,
oil or firewater? <i>Firewater, by roughly an order of magnitude in the example
above.</i> Read further: IEC 60296 / 61099 / 62770 (insulating liquids),
CIGRE A2/D1.71&ndash;72 (modern liquids and retrofill), CIGRE A2.77 (passive
protection against internal arcing).</p>`,

  inrush: `
<h3>14.6 GIC and DC bias in depth — half-cycle saturation</h3>
<p>Section 14.4 named the mechanism; this section sizes it. A geomagnetically
induced current is quasi-DC: it changes over minutes, so during any one power
cycle it is effectively a constant offset added to the magnetising current.
That offset shifts the flux excursion so the core saturates on one half-cycle
only — <b>half-cycle saturation</b>. The symptoms follow directly: a peaked,
harmonic-rich current drawn once per cycle, a jump in reactive-power demand,
audible noise, and stray flux heating structural steel and tank walls that were
never designed as a flux path.</p>
<p><b>Worked check (illustrative).</b> Suppose a 400&nbsp;kV winding sees
30&nbsp;A of neutral GIC, shared roughly equally by three phases: about
10&nbsp;A DC per phase. Compare that with a typical magnetising current of
0.2&ndash;2&nbsp;% of rated current from §14.1 — on a 1,000&nbsp;MVA unit
(rated current about 1,440&nbsp;A at 400&nbsp;kV) the magnetising current is
only a few amperes to a few tens of amperes. A 10&nbsp;A DC bias is therefore
the same order as the entire normal magnetising demand, which is why
&ldquo;only a few amperes of DC&rdquo; is not a reassurance. The check to run is
always bias amperes versus magnetising amperes, never bias versus load current.</p>
<p><b>Failure modes and interactions:</b> harmonic injection can upset
capacitor-bank and filter tuning and can desensitise or misoperate protection
that assumes a clean waveform; reactive-power swings during a geomagnetic storm
arrive simultaneously across a whole region, so the voltage problem is systemic,
not local to one substation; and repeated stray-flux heating ages gaskets and
paint near hot spots long before anything trips. Core construction matters, as
§14.4 noted: three-limb cores force zero-sequence DC flux through a
high-reluctance path, while five-limb and shell forms offer it an iron return.</p>
<div class="keypoint"><b>RFQ / study lines:</b> ask for the DC-bias withstand the
design assumes (amperes per phase, and for how long), whether a neutral
blocking or resistive device is offered and what it does to earth-fault
protection grading, and whether neutral-current monitoring is included so a
storm event is recorded rather than argued about afterwards. In planning
studies, model the reactive-power demand under bias — do not treat GIC as a
transformer-only problem.</div>
<p><b>Self-check.</b> (1) Why is 10&nbsp;A of DC bias serious on a unit rated
1,440&nbsp;A? <i>Because it rivals the whole magnetising current, which sets
the flux operating point.</i> (2) Which core forms are more GIC-susceptible and
why? <i>Five-limb and shell, because DC flux gets an iron return path.</i>
(3) Name two system-level effects beyond the transformer itself.
<i>Regional reactive-power/voltage swings and harmonic interaction with
capacitor banks, filters and protection.</i> Read further: IEC 60076-8
(application guide topics including inrush and ferroresonance); CIGRE A2
working-group subjects on GIC and DC bias.</p>`,

  stresscontrol: `
<h3>23.4 Very fast transients and where the arrester sits</h3>
<p>The lightning impulse of §23.1 rises in about a microsecond. Switching
operations in gas-insulated substations can produce <b>very fast transient
overvoltages (VFTO)</b> with fronts in the nanosecond range — far steeper.
At those speeds the winding&rsquo;s capacitive ladder dominates even more
completely, and resonances between the incoming wave and winding sections can
amplify stress at internal points that a standard impulse test envelope may
not bound in the same way. The practical defences are the ones this chapter
already built: raise series capacitance (interleaving, shields), control the
line-end field (static rings), and — outside the tank — limit what arrives.</p>
<p><b>Worked check (illustrative).</b> Surge steepness, not just crest, sets
the stress. A wave rising at 500&nbsp;kV/&micro;s that travels an extra
30&nbsp;m of busbar or cable between arrester and transformer terminal takes
about 0.1&nbsp;&micro;s for the round trip at roughly 300&nbsp;m/&micro;s, so
the terminal can overshoot the arrester&rsquo;s protective level by about
500&nbsp;&times;&nbsp;0.1&nbsp;=&nbsp;50&nbsp;kV before the arrester&rsquo;s
clamping wave returns. That separation effect is why arresters belong as
close to the protected terminal as the layout allows, with short, straight
earth leads — lead inductance adds its own voltage at these rates of rise.</p>
<p><b>Failure modes:</b> an arrester installed electrically far from the
transformer (long leads, remote bay) giving paper protection only; chopped
waves from nearby flashovers stressing inter-turn insulation beyond the
full-wave case (§23.3); and VFTO resonance exciting a winding section whose
natural frequency coincides with the incoming oscillation. None of these is
visible in a nameplate BIL figure — they are layout and design-review
questions.</p>
<div class="keypoint"><b>RFQ / design-review lines:</b> state the arrester
protective level and the maximum separation distance and earth-lead length
assumed in the insulation-coordination study; ask whether VFTO was considered
for GIS-connected units and which winding measures (interleaving, shielding)
bound internal resonance; require full <i>and</i> chopped-wave impulse
evidence with transfer-function records, per §23.3.</div>
<p><b>Self-check.</b> (1) Why does arrester distance matter even when the
arrester rating is correct? <i>Travel time lets the terminal voltage overshoot
by steepness &times; round-trip time.</i> (2) What makes VFTO harder on a
winding than a lightning impulse? <i>Nanosecond fronts make distribution
purely capacitive and can excite internal resonances.</i> (3) Which test is
most severe for inter-turn stress? <i>The chopped-wave impulse.</i>
Read further: IEC 60076-3 and 60076-4 (insulation levels and impulse-test
guidance), CIGRE A2.63 (impulse testing), CIGRE A2/C4/D1.77 (design for very
fast transient overvoltages).</p>`,
};

/* Append a chapter's supplement inside its <section> when one exists.
 * Unknown chapters and chapters without supplements pass through unchanged. */
function withSupplement(id, html) {
  const extra = SUPPLEMENTS[id];
  if (!extra || typeof html !== 'string') return html;
  const marker = '<div class="mc-go-deeper">';
  if (html.includes(marker)) return html.replace(marker, extra + '\n' + marker);
  if (html.includes('</section>')) return html.replace('</section>', extra + '\n</section>');
  return html + extra;
}

module.exports = { SUPPLEMENTS, withSupplement };
