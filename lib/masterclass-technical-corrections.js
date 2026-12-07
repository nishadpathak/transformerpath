/* Reviewed technical corrections, December 2026.
 * The private full-course source is not committed. Keep these idempotent
 * substitutions on authoring builds as well as the committed gated payload.
 */
'use strict';
const corrections = [
  [
    "<td>Sound level</td><td>Special</td>",
    "<td>Sound level</td><td>Type when a sound guarantee is specified, for each specified cooling method (IEC 60076-1:2011 clause 11.1.3)</td>"
  ],
  [
    "conservators/dehydrators (-22-3…)",
    "liquid-to-air heat exchangers (-22-3)"
  ],
  [
    "<b>Marginal fail.</b> IEC 60076-1 allows ±7.5% relative tolerance on the principal tap: acceptable band 4.625–5.375%. At 4.60% the unit misses the lower bound by a hair. In practice the purchaser may still accept it after a system check (slightly higher fault level, shifted parallel load sharing) — but contractually it is the manufacturer's problem.</p>",
    "<b>Pass under the standard tolerance for this case.</b> For a two-winding transformer on its principal tap with guaranteed impedance below 10%, IEC 60076-1:2011 Table 1 permits ±10% relative tolerance: 4.5–5.5% for a 5% guarantee. The measured 4.6% is inside that band. A tighter contractual tolerance would need a separate check.</p>"
  ],
  [
    "Flip A to 12 $/W and Y wins: the published A/B values literally steer the design.",
    "At A = 12 $/W, X = $1.398M and Y = $1.414M, so X still wins by $16,000. The bids tie at A = 20 $/W with B fixed at 2 $/W; Y wins only above that value. The published A/B values steer the design."
  ],
  [
    "Dielectric-response methods measuring moisture in solid insulation from the tank valves",
    "Dielectric-response methods estimating moisture in solid insulation from electrical measurements at the terminals, interpreted using an insulation model and temperature"
  ],
  [
    "PDC/FDS — measures moisture in the solid insulation directly",
    "PDC/FDS — estimates moisture in the solid insulation using a dielectric-response model; temperature, oil conductivity and insulation geometry affect the estimate"
  ],
  [
    "core diameter around <b>0.85–0.95&nbsp;m</b>",
    "equivalent gross circular core diameter around <b>0.58–0.64&nbsp;m</b> for 90–110 V/turn at 50 Hz and 1.7 T, assuming net iron area is 90% of that circle (A<sub>net</sub> = E<sub>t</sub> / (4.44 f B); at 100 V/turn, A<sub>net</sub> ≈ 0.265 m² and diameter ≈ 0.612 m). Actual stepped-core dimensions depend on the chosen section geometry"
  ],
  [
    "6. Demould; PD test each coil (&lt; 10 pC at 1.1 U<tspan dy=\"3\" font-size=\"10\">m</tspan>)",
    "6. Demould; verify PD under the specified IEC 60076-11 test"
  ],
  [
    "&lt;10 pC at 1.1 U<sub>m</sub> on every coil, for life.",
    "The factory PD limit (10 pC under the applicable IEC 60076-11 test sequence) applies at specified test voltages and durations; it is not a lifetime guarantee or a universal 1.1 U<sub>m</sub> criterion."
  ],
  [
    "<tr><td>YNyn, 3-limb, no delta</td><td>≈ 3–10 × Z₁ (tank acts as a lossy delta)</td><td>Weak, temperature-dependent earth-fault current; tank heating — avoid, or add a delta tertiary</td></tr>",
    "<tr><td>YNyn, 3-limb, no delta</td><td>Depends on the zero-sequence paths and the other winding termination</td><td>With both neutrals earthed and a balancing zero-sequence current path, opposing ampere-turns allow transfer. Unbalanced zero-sequence excitation can send flux through the tank and clamps, causing heating.</td></tr>"
  ],
  [
    "<tr><td>YNyn, 5-limb or shell</td><td>≈ 10–100 × Z₁ (free return path, no opposing MMF)</td><td>Practically no earth-fault contribution without a tertiary</td></tr>",
    "<tr><td>YNyn, 5-limb or shell</td><td>Can be low with balancing zero-sequence ampere-turns; excitation impedance can be high without them</td><td>Specify both neutral connections, the external network and the other winding termination. A delta tertiary is not required for zero-sequence transfer between two suitably earthed star windings.</td></tr>"
  ],
  [
    "<details><summary>13. A YNyn0 three-limb transformer with no tertiary feeds a network. An earth fault occurs on the LV. Why is the fault current disappointingly small, and what heats up? (§13.5)</summary><p>Without a delta path, zero-sequence flux must return outside the core — through tank walls and clamps — making Z₀ ≈ 3–10 × Z₁, so the earth-fault current is weak (hard for protection to grade) while the tank steel carries flux it was never meant to and heats. Fixes: add a delta tertiary, use a 5-limb-aware design with tertiary, or choose Dyn/zigzag.</p></details>",
    "<details><summary>13. A YNyn0 three-limb transformer has no tertiary. Can the vector group alone determine its LV earth-fault current and tank heating? (§13.5)</summary><p>No. Check both neutral earthing arrangements, the external zero-sequence network and the other winding termination. When balancing zero-sequence ampere-turns can flow in the other winding, zero-sequence current can transfer through the transformer. Without that balancing path, zero-sequence excitation flux returns outside a three-limb core and may heat the tank and clamps. Calculate or measure the impedance for the actual connections.</p></details>"
  ]
];
module.exports = function correctMasterclassHtml(html) {
  for (const [before, after] of corrections) html = html.split(before).join(after);
  return html;
};
