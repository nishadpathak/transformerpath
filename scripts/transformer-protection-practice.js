'use strict';

module.exports = `
<section id="protection-practice" aria-labelledby="protection-practice-title">
<h2 id="protection-practice-title">Power system protection: six practical lessons</h2>
<p><strong>What does transformer protection do?</strong> It detects faults in defined zones and sends trip commands to isolate those zones. Backup protection covers failures or gaps. During normal load, external faults and energisation, protection should avoid unwanted trips while remaining able to detect genuine internal faults.</p>
<p><strong>For:</strong> graduate engineers, transformer design and test teams, and commissioning engineers new to protection. Bring basic three-phase current and single-line diagram knowledge. Allow about 75–90 minutes, including the case. No software or sign-in required.</p>
<p><strong>By the end:</strong> trace a protection zone, explain an unexpected differential signal, distinguish a trip command from evidence of interruption, and write a defensible incident handover.</p>
<p class="guide-note">Training records are fictional. This workshop does not provide relay settings, switching instructions, a live testing procedure or authorisation to energise equipment.</p>
<nav class="guide-card" aria-label="Protection practice lessons">
<ol>
<li><a href="#zones">Protection zones and selectivity</a></li>
<li><a href="#ct-vt">CTs, VTs and current compensation</a></li>
<li><a href="#differential-inrush">Transformer differential, inrush and CT saturation</a></li>
<li><a href="#backup-ref">Restricted earth fault, overcurrent and tank devices</a></li>
<li><a href="#trip-path">Trip circuits and breaker failure</a></li>
<li><a href="#event-review">Event records and fault review</a></li>
<li><a href="#protection-capstone">Capstone: the breaker that looked open</a></li>
</ol>
</nav>

<section aria-labelledby="zones">
<h3 id="zones">1. Protection zones and selectivity</h3>
<p>A current transformer (CT) marks a measuring boundary. The main transformer differential function (87T) compares the currents measured at the CTs around its zone. Its zone may include leads and bushings as well as the transformer; trace the CTs on the actual single-line diagram instead of treating the tank wall as the boundary. A nearby downstream fault can be outside 87T but inside a feeder zone. Coordinated backup protection is there for cases where the primary protection or breaker does not clear the fault.</p>
<figure class="guide-card">
<svg viewBox="0 0 640 152" width="640" height="152" style="display:block;max-width:100%;height:auto" role="img" aria-labelledby="zone-svg-title zone-svg-desc">
<title id="zone-svg-title">Fictional transformer differential zone</title>
<desc id="zone-svg-desc">From left to right: high-side breaker, high-side CT, transformer, low-side CT, low-side breaker, and feeder. The zone is between the two CTs. The feeder is outside it.</desc>
<rect x="147" y="17" width="348" height="101" rx="12" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="7 5"/>
<text x="321" y="41" text-anchor="middle" font-size="21" fill="currentColor">87T zone</text>
<path d="M24 74h592" stroke="currentColor" stroke-width="2"/>
<g fill="var(--card)" stroke="currentColor" stroke-width="2"><rect x="60" y="64" width="32" height="20"/><circle cx="147" cy="74" r="13"/><rect x="285" y="62" width="72" height="24" rx="8"/><circle cx="495" cy="74" r="13"/><rect x="552" y="64" width="32" height="20"/></g>
<g text-anchor="middle" font-size="19" fill="currentColor"><text x="76" y="146">HV breaker</text><text x="172" y="111">HV CT</text><text x="321" y="111">Transformer</text><text x="464" y="111">LV CT</text><text x="569" y="146">LV breaker</text></g>
</svg>
<figcaption>In this example both breakers sit outside the 87T measuring boundary. Other designs position the CTs differently.</figcaption>
</figure>
<p><strong>Try it:</strong> Does a fault just beyond the low-side CT belong to this 87T zone?</p>
<details class="guide-card"><summary>Check lesson 1</summary><p>No. It is outside this particular measuring zone even if it is close to the transformer. Compare the actual diagram with adjacent zones and their backup coverage.</p></details>
</section>

<section aria-labelledby="ct-vt">
<h3 id="ct-vt">2. CTs, VTs and current compensation</h3>
<p>CTs represent primary current. Voltage transformers (VTs) represent primary voltage. Relay calculations depend on those inputs being assigned, scaled and interpreted correctly. For a fictional 25 MVA, 66/11 kV three-phase transformer, rated line current is <var>I</var> = <var>S</var> ÷ (√3 × <var>V</var><sub>LL</sub>). Using MVA and kV gives kA: approximately <strong>0.219 kA</strong> at 66 kV and <strong>1.31 kA</strong> at 11 kV. Those line currents are not expected to match in amperes.</p>
<p>To compare currents across the transformer, the differential relay accounts for CT ratios, scaling, phase shift and, where applicable, zero-sequence treatment. A wrong ratio, phase mapping or polarity can create apparent imbalance even on load. A transformer tap position can also affect the expected operating mismatch. A calculation on a shared base is not a substitute for confirming the actual wiring and relay configuration.</p>
<p><strong>Try it:</strong> A report shows roughly six times more primary amperes on the 11 kV side than on the 66 kV side at the same through-load. Is that alone a fault?</p>
<details class="guide-card"><summary>Check lesson 2</summary><p>No. Six is the nominal voltage ratio in this example. Check that both currents have been referred to a common base, with the appropriate compensation, before interpreting any differential signal.</p></details>
</section>

<section aria-labelledby="differential-inrush">
<h3 id="differential-inrush">3. Differential protection, inrush and CT saturation</h3>
<p>For this one-phase arithmetic exercise only, take compensated current entering as positive and current leaving as negative. Define an illustrative operate quantity as the magnitude of the sum and restraint as half the sum of the magnitudes. Relay implementations differ; these examples do not define a trip threshold.</p>
<ul>
<li><strong>Balanced through-current:</strong> +1.00 and −0.99 per unit (pu) give 0.01 pu operate and 0.995 pu restraint.</li>
<li><strong>External fault with a distorted CT measurement:</strong> +5.00 and −3.20 pu give 1.80 pu operate and 4.10 pu restraint. An outside fault can look unbalanced when one CT fails to reproduce the primary waveform accurately.</li>
<li><strong>Infeed from two sides:</strong> +2.00 and +1.00 pu give 3.00 pu operate and 1.50 pu restraint. This is consistent with current feeding a fault in the zone, but evidence and the configured relay logic still matter.</li>
</ul>
<p>On energisation, magnetising current can enter one side without a matching outgoing current. Modern relays use methods such as harmonic supervision or waveform analysis to help distinguish inrush. Inrush can have relatively low second harmonic, and a fault can coincide with energisation. A single harmonic number is not a verdict.</p>
<p><strong>Try it:</strong> The operate quantity jumped during a downstream fault. What evidence would you ask for before calling it an internal transformer fault?</p>
<details class="guide-card"><summary>Check lesson 3</summary><p>Start with the raw phase currents on both sides, the feeder relay record, waveform distortion and the relay's element or restraint indications. Compare the CT inputs against the approved diagram. Neither high operate current nor a harmonic flag alone establishes fault location.</p></details>
</section>

<section aria-labelledby="backup-ref">
<h3 id="backup-ref">4. Restricted earth fault, overcurrent and tank devices</h3>
<p>Restricted earth fault (REF) protection compares neutral and phase-residual current relationships to detect ground faults within its defined zone, for example on a grounded-wye winding. It can improve sensitivity to faults near the neutral. It is not protection for every fault, and its boundary is not automatically the same as 87T.</p>
<p>Instantaneous overcurrent (50) and time overcurrent (51) respond to current magnitude under their configured logic. To understand selectivity, look for the downstream device's clearing time and the upstream protection's response on the same current basis. Review the network cases the study covers, not just one curve. A volts-per-hertz (24) element watches overexcitation, which is not the same phenomenon as an overcurrent fault.</p>
<p>On applicable liquid-filled transformers, a gas-operated relay, sudden-pressure relay and a mechanical pressure-relief device have distinct purposes. The drawing and alarm/trip matrix specify which contacts are wired and what they do; a pressure-relief device can vent without its indication proving which breaker tripped.</p>
<p><strong>Try it:</strong> REF operates with no 87T trip asserted. Can you dismiss the event because the differential relay did not trip?</p>
<details class="guide-card"><summary>Check lesson 4</summary><p>No. REF and 87T can differ in sensitivity and coverage. Check the winding and neutral arrangement, identified CT boundary, approved logic and event evidence before drawing a conclusion.</p></details>
</section>

<section aria-labelledby="trip-path">
<h3 id="trip-path">5. Trip circuits and breaker failure</h3>
<p>Separate the relay element picking up, the trip output asserting, the breaker changing position, and the current actually being interrupted. A conventional scheme might connect the relay output through a trip circuit to one or more breakers, possibly via a lockout relay (86). Breaker-failure logic (often 50BF) is designed to initiate the scheme's backup action when an intended breaker does not clear as expected. Its use of current and auxiliary contacts varies by design.</p>
<p>A factory test, a site test and a record from a real event answer different questions. A relay test report can show the relay issued its output under the tested conditions; it does not on its own prove continuity through every output contact, DC supply, trip coil, breaker and feedback path in the commissioned scheme.</p>
<p><strong>Try it:</strong> The relay reports “Trip asserted” but valid current persists beyond the expected clearing period. What can you say?</p>
<details class="guide-card"><summary>Check lesson 5</summary><p>The record supports an issued trip, not verified interruption. Check whether the current measurement belongs to that breaker, time-align the records, and review breaker position, the trip circuit and backup/alternate feed evidence. Do not infer a failed trip coil from that one indication.</p></details>
</section>

<section aria-labelledby="event-review">
<h3 id="event-review">6. Event records and fault review</h3>
<p>Preserve the original record, its time reference and the channel names. Use the disturbance waveform and sequence-of-events log together. A disturbance file contains sampled analogue and digital channels; a sequence-of-events log lists state changes. Verify which clock set the timestamp, whether the clocks were aligned, and whether a value is a measured signal, a relay-derived indication or a human report.</p>
<ol>
<li><strong>Observed:</strong> write the channel, state, timestamp and evidence source.</li>
<li><strong>Inferred:</strong> write the most plausible explanation and at least one credible alternative.</li>
<li><strong>Unresolved:</strong> list the missing evidence and who can review it.</li>
</ol>
<p><strong>Try it:</strong> Two devices report events 12 ms apart, but their clock offsets are unknown. Which event happened first?</p>
<details class="guide-card"><summary>Check lesson 6</summary><p>That order is not established. Compare common waveform features or reliable synchronisation records before assigning a cross-device sequence. Keep the original times visible in the meantime.</p></details>
</section>

<section class="guide-card" aria-labelledby="protection-capstone">
<h3 id="protection-capstone">Capstone: the breaker that looked open</h3>
<p>On the fictional 66/11 kV station above, a feeder relay recorded a fault and asserted a trip. Its breaker auxiliary contact indicated open in the local event sequence, but the associated phase CT channels continued to show fault current longer than the station study expected. The feeder breaker-failure output asserted. The upstream breaker then indicated open and the measured current fell to zero. Transformer 87T detected an imbalance during the disturbance but its trip output did not assert. Clocks have not been reconciled across devices.</p>
<ol>
<li>Which device is shown to have issued the initial trip?</li>
<li>What does the open contact fail to prove, and what does the later current drop support?</li>
<li>What two plausible explanations would you keep open for the discrepancy? Which original records would you request first?</li>
<li>Write a three-line handover: observation, hypothesis and next evidence. Do not prescribe a setting or authorise re-energisation.</li>
</ol>
<details><summary>Open the model handover and marking guide</summary>
<p><strong>Observed:</strong> The feeder relay records the initial trip in its own log. Its open indication is not proof of interruption; associated current persisted. The subsequent current collapse is consistent with upstream isolation of the measured path, not proof that every source was isolated.</p>
<p><strong>Hypotheses:</strong> The feeder did not interrupt as expected, or the indicated position/current mapping or cross-device timing is misleading. The 87T operate indication alone does not show a transformer fault.</p>
<p><strong>Next evidence:</strong> Retrieve original waveforms and event logs for both breakers, identify the exact current and status channels on the as-built one-line and trip matrix, and reconcile clock references with the protection engineer.</p>
<p>Score one point each for separating command from clearing, not using 87T imbalance as a fault verdict, stating two plausible explanations, and requesting mapped and time-aligned originals. Aim for four out of four.</p>
</details>
</section>

<h3>Technical references</h3>
<ul class="guide-sources">
<li><a href="https://webstore.iec.ch/en/publication/32570">IEC 60255-187-1</a>: functional and performance requirements for differential protection equipment. The standard does not prescribe settings for the fictional station.</li>
<li><a href="https://cms-cdn.selinc.com/assets/Literature/Publications/Technical%20Papers/6928_DeterminingCT_RC_20210129_Web.pdf">SEL technical paper: Determining CT Requirements for Generator and Transformer Protective Relays</a>: CT performance and external-fault security.</li>
<li><a href="https://selinc.com/api/download/138122/?lang=en">SEL technical paper: Restricted Earth Fault Protection</a>: zone boundaries and ground-fault sensitivity.</li>
<li><a href="https://www.gevernova.com/grid-solutions/smartgrid/mar07/article5.pdf">GE Vernova: Transformer Protection Principles</a>: electrical and mechanical protection coverage.</li>
</ul>
<p><strong>Continue on TP:</strong> <a href="/learn/volume-0/module-1/">Magnetic circuit basics</a> · <a href="/guides/site-tests-before-energization/">Site checks before energisation</a> · <a href="/components/protection-monitoring">Protection and monitoring device directory</a></p>
</section>
`;
