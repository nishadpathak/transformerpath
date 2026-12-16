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
 * Ch.23 VFTO + arrester placement — the three thinnest measured chapters.
 * Added 2026-12-16: quiz/exercise sections with answers for Ch.2–6
 * (classification, core, windings, insulation, cooling) so the first
 * paid chapters a learner reaches each end with a self-check. */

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
  classification: `
<h3>2.6 Quiz &amp; exercises — answers included</h3>
<p>Try each question before opening its answer. Numbers marked stipulated are exercise inputs, not standard or guaranteed values.</p>
<details><summary>Q1. A buyer asks for &ldquo;a standard 1,000 kVA transformer&rdquo;. Name four specification lines you still need before design can start.</summary><p>Any four of: rated voltages and tap range/step, vector group and neutral earthing, u<sub>k</sub> with tolerance, P<sub>0</sub>/P<sub>k</sub> guarantees, cooling class and rating per stage, insulation level per winding, ambient/altitude and temperature-rise basis, sound limit, and the test list. &ldquo;Standard&rdquo; transfers each missing decision to the lowest bidder.</p></details>
<details><summary>Q2. Decode ONAF, and state what happens to the rating when the fans stop.</summary><p>Oil Natural circulation inside, Air Forced (fans) outside. The fan-stage rating is only valid with fans running; with fans stopped the unit falls back to its ONAN rating, so the specification should state the permitted load with one fan group out of service.</p></details>
<details><summary>Q3. Why does u<sub>k</sub> appear in both the switchgear schedule and the transformer schedule?</summary><p>It sets the fault current the switchgear must interrupt (approximately rated current divided by u<sub>k</sub> in per-unit, before source impedance and motor contribution) and, through the same current, the mechanical forces the windings must withstand. One number, three disciplines: regulation, fault duty, forces.</p></details>
<details><summary>Q4. Two equal-rated units, u<sub>k</sub> 6 % and 5 %, are paralleled. Which reaches full load first, and why can the pair not deliver twice one rating?</summary><p>The 5 % unit: load divides in inverse proportion to impedance, so the lower-impedance unit takes the larger share (in the chapter example, about 982 kVA against 818 kVA of a stipulated 1,800 kVA). It hits its limit while its partner still has spare capacity.</p></details>
<details><summary>Q5. A network habitually runs 5 % above nominal HV voltage. What tap-range question do you ask before accepting ±2 × 2.5 %?</summary><p>Whether the unit will live at the end of its tap range with no regulating margin left, and what flux density results at the extreme tap and highest system voltage. Tap range must cover the network as it operates, not as it is named.</p></details>
<ol>
<li><p><b>Exercise 1.</b> Stipulated: 630 kVA, 11/0.4 kV, Dyn11. Find HV and LV line currents.</p><details><summary>Answer</summary><p>HV I = 630/(√3 × 11) ≈ <b>33.1 A</b>; LV I = 630/(√3 × 0.4) ≈ <b>909 A</b>.</p></details></li>
<li><p><b>Exercise 2.</b> Stipulated: the same unit has u<sub>k</sub> = 4 %. Estimate LV fault current with an infinite HV source, ignoring motor contribution.</p><details><summary>Answer</summary><p>Approximately 909/0.04 ≈ <b>22.7 kA</b>. A real study adds source impedance (which reduces it) and motor contribution (which raises it).</p></details></li>
</ol>
`,

  core: `
<h3>3.6 Quiz &amp; exercises — answers included</h3>
<p>Try each question before opening its answer. Numbers marked stipulated are exercise inputs, not standard or guaranteed values.</p>
<details><summary>Q1. Why is the core laminated and insulated sheet by sheet instead of solid?</summary><p>Eddy currents induced in the steel would circulate through the whole core section. Thin insulated laminations break that path into narrow loops; eddy loss grows with the square of the conducting thickness, so lamination is the main defence, assisted by silicon raising the steel resistivity.</p></details>
<details><summary>Q2. What is the stacking factor, and where does it enter the arithmetic?</summary><p>Net iron area divided by gross stacked area. The EMF equation needs net area; gross limb dimensions come from dividing the required net area by the stacking factor actually achieved. Using gross area in the flux calculation understates B.</p></details>
<details><summary>Q3. Volts per turn are fixed by choosing whole LV turns. What two quantities can the designer then trade against each other?</summary><p>Flux density B and net core area A, through A = E<sub>t</sub>/(4.44·f·B). Lower B means a bigger, quieter, lower-loss core; higher B means less steel but more loss, noise and magnetising current, and less overflux margin.</p></details>
<details><summary>Q4. Supply voltage rises 10 % at constant frequency. What happens to B, and which tap makes it worse?</summary><p>B rises 10 % in proportion to V/f. The lowest tap (fewest turns in circuit) makes it worse again, because B is inversely proportional to turns. Worst case is high voltage on the lowest tap — check that combination explicitly.</p></details>
<details><summary>Q5. Why is the core earthed at exactly one point?</summary><p>To fix its potential without creating a closed loop through core and tank. A second earth lets circulating current flow in that loop and can create a local hot spot. Single-point earthing with a test link makes the check routine.</p></details>
<ol>
<li><p><b>Exercise 1.</b> Stipulated: E<sub>t</sub> = 10 V/turn, f = 50 Hz, B = 1.60 T. Find the net core area.</p><details><summary>Answer</summary><p>A = 10/(4.44 × 50 × 1.60) ≈ 0.0282 m² ≈ <b>282 cm²</b> net. Gross area is larger by 1/(stacking factor).</p></details></li>
<li><p><b>Exercise 2.</b> Stipulated: design B = 1.60 T at principal tap. The unit is put on a −5 % tap and the supply then runs 5 % high. Estimate B.</p><details><summary>Answer</summary><p>B ≈ 1.60/0.95 × 1.05 ≈ <b>1.77 T</b>. Compare with the supplier magnetisation curve and the buyer overexcitation requirement before accepting the combination.</p></details></li>
</ol>
`,

  windings: `
<h3>4.6 Quiz &amp; exercises — answers included</h3>
<p>Try each question before opening its answer. Numbers marked stipulated are exercise inputs, not standard or guaranteed values.</p>
<details><summary>Q1. Name the three simultaneous demands every winding design must satisfy.</summary><p>Dielectric (rated and impulse voltage), thermal (I²R heating under load, removed by the cooling ducts), and mechanical (electromagnetic forces during through-faults, proportional to current squared). Conductor, winding type, insulation grading and ducts are chosen to satisfy all three at minimum cost.</p></details>
<details><summary>Q2. Why is foil attractive for a high-current LV winding?</summary><p>Each turn is a full-height sheet, so current distribution along the height is inherently balanced, there is no axial unbalance to drive large axial forces, and short-circuit strength is excellent. Terminal connections are welded or brazed bars rather than many parallel strip joints.</p></details>
<details><summary>Q3. What does continuously transposed conductor (CTC) buy in a large winding, and what does epoxy bonding add?</summary><p>Transposing many enamelled strands continuously equalises strand impedances, cutting circulating-current and eddy losses and improving space factor. Epoxy bonding makes the cable act as one rigid conductor, improving mechanical withstand under short-circuit forces.</p></details>
<details><summary>Q4. A helical LV winding uses many parallel strips. Why must they be transposed?</summary><p>Strips at different radial positions link different leakage flux, so without transposition their impedances differ and current divides unevenly — some strips overheat while the total current looks correct. Transposition makes each strip occupy every position in turn.</p></details>
<details><summary>Q5. Through-fault current doubles. What happens to winding forces, approximately?</summary><p>Forces scale with current squared, so they roughly quadruple. That is why a small reduction in u<sub>k</sub> is a large mechanical change, and why clamping and conductor support are designed for the fault case, not the load case.</p></details>
<ol>
<li><p><b>Exercise 1.</b> Stipulated: LV line current 1,443 A, chosen current density 2.6 A/mm². What conductor area is required, before insulation and duct allowances?</p><details><summary>Answer</summary><p>A = 1,443/2.6 ≈ <b>555 mm²</b>, realised as parallel strips or foil. The window check then adds insulation, ducts and clearances.</p></details></li>
<li><p><b>Exercise 2.</b> Stipulated: u<sub>k</sub> is reduced from 6 % to 5 % at the same rating. By what factor do fault current and winding forces rise, approximately?</p><details><summary>Answer</summary><p>Fault current × (6/5) = <b>1.20</b>; forces × 1.20² = <b>1.44</b>. A one-point impedance change is a 44 % mechanical change.</p></details></li>
</ol>
`,

  insulation: `
<h3>5.6 Quiz &amp; exercises — answers included</h3>
<p>Try each question before opening its answer. Numbers marked stipulated are exercise inputs, not standard or guaranteed values.</p>
<details><summary>Q1. Why is the oil–cellulose system described as a composite rather than two independent insulations?</summary><p>Paper and pressboard subdivide the oil into thin ducts, and subdivided oil gaps withstand far higher stress than one large gap; the oil in turn impregnates the cellulose, displacing gas and raising its strength, while also cooling it. Each material makes the other perform — and moisture or ageing in either degrades both.</p></details>
<details><summary>Q2. What is the difference between clearance and creepage, and why are both specified?</summary><p>Clearance is the shortest distance through air (or oil) between electrodes; creepage is the shortest path along an insulating surface. A design can pass clearance and still fail by surface tracking in pollution or moisture, so bushings and terminals are specified on both.</p></details>
<details><summary>Q3. Why does thermally upgraded paper matter to the rating, not just to life?</summary><p>It permits a higher average winding temperature rise for the same insulation life, so the same active part can carry a higher rating — or the same rating with more margin. The temperature-rise class in the specification and the paper in the winding must match.</p></details>
<details><summary>Q4. What does drying and impregnation remove, and why does it decide dielectric strength?</summary><p>Moisture and gas from the cellulose. Water lowers breakdown strength and accelerates paper ageing; gas voids are where partial discharge starts. Vacuum drying followed by oil impregnation replaces both with oil before the unit is sealed.</p></details>
<details><summary>Q5. A nameplate insulation level is quoted for the HV winding. Why is that not the whole dielectric story?</summary><p>Internal stress distribution under impulse is non-uniform — line-end turns can see a disproportionate share — so winding type, shielding and grading decide whether the level is actually withstood. The level is a test to pass, not a property the nameplate confers.</p></details>
<ol>
<li><p><b>Exercise 1.</b> Stipulated exercise: a major oil gap is divided by pressboard barriers into four thin ducts. Explain in two sentences why withstand improves even though total distance is unchanged.</p><details><summary>Answer</summary><p>Breakdown of a large oil gap is governed by the weakest streamer path and by particles bridging the gap; thin subdivided ducts interrupt streamer growth and particle bridging at each barrier. The composite therefore withstands higher average stress than the same total distance of plain oil.</p></details></li>
<li><p><b>Exercise 2.</b> Design judgement: a buyer proposes deleting the temperature-rise test to save cost on a first-of-type design. Give two reasons to refuse or price the risk.</p><details><summary>Answer</summary><p>The test proves the cooling design (ducts, radiators, oil flow) that calculation only estimates, and it anchors the hot-spot margin that insulation life depends on. Without it, a thermal shortfall is discovered in service as accelerated ageing — the most expensive test laboratory available.</p></details></li>
</ol>
`,

  cooling: `
<h3>6.6 Quiz &amp; exercises — answers included</h3>
<p>Try each question before opening its answer. Numbers marked stipulated are exercise inputs, not standard or guaranteed values.</p>
<details><summary>Q1. In ONAN operation, what actually moves the oil, and what stops it working?</summary><p>Thermosiphon action: oil heated in the winding ducts becomes less dense and rises to the radiators, cools, and sinks back. It fails when ducts are blocked, radiators are fouled or valved off, oil level is low, or viscosity at low temperature throttles the flow — the rating assumes the whole path is open.</p></details>
<details><summary>Q2. Fans raise the rating from the ONAN to the ONAF stage. Why must losses be recomputed for the fan stage?</summary><p>Load loss scales with current squared. A stipulated 1.25 per-unit fan rating means about 1.56 times the ONAN load loss to reject, not 25 % more. Each cooling stage is checked at its own loss and its own temperature rise.</p></details>
<details><summary>Q3. What is the hot-spot, and why is it specified separately from average winding rise?</summary><p>The hottest point in the winding, usually near the top where oil is warmest and ducts may be restricted. Insulation ageing is governed by the hottest paper, not the average, so a design can meet average rise and still age fast at the hot-spot.</p></details>
<details><summary>Q4. Name two site conditions that silently eat cooling capacity.</summary><p>Any two of: high ambient temperature, altitude (thinner air), solar gain on tank and radiators, dust or debris fouling radiator fins, restricted airflow in a pit or enclosure, and fans or pumps out of service. Each must be in the specification basis or it comes out of the margin.</p></details>
<details><summary>Q5. Why is overloading a thermal decision rather than a current decision?</summary><p>Current only matters through the losses it creates and the temperature those losses produce over time, against the starting temperature and ambient. The same overload is benign from cold on a winter night and destructive from full load on a hot afternoon — loading guides therefore work in temperature and time, not amperes alone.</p></details>
<ol>
<li><p><b>Exercise 1.</b> Stipulated: P<sub>0</sub> = 1.8 kW, P<sub>k</sub> = 16 kW at rated current. Fans raise loading to 1.25 per-unit. What total loss must the cooling reject?</p><details><summary>Answer</summary><p>Load loss = 16 × 1.25² = 25.0 kW; total ≈ 25.0 + 1.8 = <b>26.8 kW</b>.</p></details></li>
<li><p><b>Exercise 2.</b> Stipulated: same losses. At half load, what total loss must ONAN cooling reject, and why is it not half of full-load loss?</p><details><summary>Answer</summary><p>Load loss falls with current squared: 16/4 = 4.0 kW, plus constant P<sub>0</sub> 1.8 kW, total <b>5.8 kW</b>. No-load loss does not scale with load, so total loss never halves when load halves.</p></details></li>
</ol>
`,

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
