#!/usr/bin/env node
/* build-knowledge.js — TransformerPath Knowledge Hub: query-intent technical Q&A.
 *
 * Fills the "knowledge/search-answer" layer the site was missing: Google sees an
 * entity continuously publishing useful answers, not just database/tool pages.
 * Each article is neutral, source-referenced and non-promotional (the strategy
 * from the TARIL audit: copy the SEO discipline, not the manufacturer voice).
 *
 * Article architecture (stronger than a marketing blog):
 *   - question title, published/updated, editorial attribution
 *   - reading time / technical level / topic tags
 *   - quick answer  -> engineering explanation -> equations -> refs
 *   - worked example, related calculator/model/book, related manufacturers/components
 *   - contextual CTA (RFQ / components), FAQ + JSON-LD
 *
 * Run: node build-knowledge.js  (part of the Netlify build command).
 */
'use strict';
const fs = require('fs');
const tpAff = require('./lib/travelpayouts');
const { scoreHtml } = require('./build-knowledge-depth.js');
const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const ASSETS = (() => {
  try {
    const cfg = JSON.parse(fs.readFileSync('data/config.json', 'utf8'));
    return { css: (cfg.assets && cfg.assets.css) || 5, js: (cfg.assets && cfg.assets.js) || 2 };
  } catch (e) {
    return { css: 5, js: 2 };
  }
})();
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function slugify(s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); }

const KSOURCES = JSON.parse(fs.readFileSync('data/knowledge-sources.json', 'utf8')).articles || {};
const MANUF = JSON.parse(fs.readFileSync('data/manufacturers.json', 'utf8'));
const COMPONENTS = {
  'transformer-bushings': 'Transformer bushings & terminations', 'on-load-tap-changers': 'On-load tap changers',
  'transformer-cooling': 'Transformer cooling systems', 'insulation-materials': 'Insulation materials',
  'conductors-and-core': 'Conductors & core steel', 'oil-fluids-preservation': 'Oil, fluids & preservation',
  'protection-monitoring': 'Protection, monitoring & diagnostics', 'tank-and-mechanical': 'Tank & mechanical',
};
const SEM = {
  ONAN: 'Oil-immersed, natural cooling, natural air', ONAF: 'Oil-immersed, natural cooling, forced air',
  OFAF: 'Oil-immersed, forced oil, forced air', 'OFAF/ODAF': 'Oil-immersed, forced oil, forced air',
};

// ── Article content. Each article is a best-answer to a real search query. ──
const ARTICLES = [
  {
    slug: 'onan-vs-onaf-vs-ofaf', topic: 'Applications', level: 'Intermediate', minutes: 7,
    title: 'ONAN vs ONAF vs OFAF: What Is the Difference?',
    question: 'What does ONAN, ONAF and OFAF mean in transformer cooling?',
    quick: 'The codes describe how a transformer is cooled. IEC 60076-2 uses a four-letter code: the first two letters describe the internal cooling medium and how it circulates, the last two the external medium and how it circulates. ONAN = natural oil, natural air; ONAF = natural oil, forced air; OFAF = forced oil, forced air. Moving from purely natural cooling (ONAN) to fan-assisted (ONAF) or pump-assisted (OFAF) raises the rated output for the same package.',
    sections: [
      ['What do the letters mean?', 'IEC 60076-2 identifies the cooling method by four letters: (1) the internal cooling medium (O = mineral oil or liquid with fire point ≤ 300 °C, K or L for higher-fire-point liquids); (2) its circulation (N = natural, F = forced, D = forced and directed through the windings); (3) the external cooling medium (A = air, W = water); (4) its circulation (N = natural, F = forced). So ONAN reads "oil-natural / air-natural", ONAF "oil-natural / air-forced", and OFAF "oil-forced / air-forced".'],
      ['How each cooling regime works', 'In ONAN the oil circulates by natural convection and heat leaves through the tank and radiator by natural convection and radiation. ONAF adds banks of cooling fans that blow air across the radiators, roughly increasing airside heat transfer by a factor of 1.5 to 2. OFAF adds an oil pump (and often directed oil flow through the windings) so that both the oil circulation and the airside are forced.'],
      ['Effect on rating', 'The same physical unit is often nameplated at different ratings per cooling stage, e.g. 40 MVA ONAN and 60 MVA ONAF. The cooling stage is chosen by how the transformer is expected to be loaded and whether the auxiliaries (fans/pumps) can lose supply.'],
      ['Considerations and trade-offs', 'ONAN is simple, quiet and fails passive (still works without auxiliaries) but is the biggest, heaviest option. ONAF/OFAF are smaller and lighter for a given rating but consume auxiliary power and reduce some of the overload margin if the fans/pump are lost. OFAF also lets you support higher and more uniform winding temperature for very large transformers that cannot be cooled practically by natural oil flow.'],
    ],
    refs: ['IEC 60076-2: Power transformers — Temperature rise', 'IEC 60076-1: General requirements and cooling-code definitions'],
    comps: ['transformer-cooling'], types: ['PT', 'DT'],
    eq: 'P = h·A·ΔT = ΔT / R_th, with R_th = 1/(h·A) (heat rejected scales with the heat-transfer coefficient h and area A; fans and pumps raise h)',
  },
  {
    slug: 'power-vs-distribution', topic: 'Design', level: 'Beginner', minutes: 6,
    title: 'Power vs Distribution Transformers: What Is the Difference?',
    question: 'What is the difference between a power transformer and a distribution transformer?',
    quick: 'It is primarily a difference of rating and network role, not a hard standard. Power (transmission) transformers are large, high-voltage units (typically above ~10 MVA) that connect networks and step voltage between transmission voltage classes. Distribution transformers are smaller (typically tens of kVA to a few MVA; IEEE terminology treats distribution transformers as 500 kVA and below) and step the voltage down for end-use, optimised for efficiency at low load and for being scattered close to consumers.',
    sections: [
      ['By rating and role', 'Power transformers sit at generating stations and grid substations, handling bulk power at high voltage (e.g. 110, 220, 400 kV) with high short-circuit strength and impedance control. Distribution transformers step down to utilization or distribution voltages (e.g. 11/0.4 kV, 33/11 kV) and are sized for a small number of customers.'],
      ['Typical physical differences', 'Distribution transformers are usually smaller, oil- or dry-type, pole- or pad-mounted, with simple tap ranges and lower losses at light load. Power transformers often have on-load tap changers, larger insulation margins, specialised cooling (see ONAN vs ONAF), and higher impedance so that fault currents are limited.'],
      ['Efficiency and loading', 'Distribution transformers are selected to operate efficiently across a broad load profile with a strong light-load (no-load) loss focus. Power transformers are optimised for continuous high loading and overall system economics, and are usually only lightly overloaded within designed limits.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00 (general requirements)'],
    comps: ['conductors-and-core', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oil-dga-hydrogen', topic: 'Diagnostics', level: 'Intermediate', minutes: 8,
    title: 'Why Is Hydrogen High in Transformer Oil DGA?',
    question: 'What causes high hydrogen in transformer oil dissolved-gas analysis?',
    quick: 'Hydrogen (H2) is produced whenever the oil or solid insulation is stressed thermally or electrically. A rise confined mostly to hydrogen — sometimes with methane and ethane — is the classic signature of partial discharge (corona) or low-energy sparking. Hydrogen plus acetylene points to higher-energy arcing, while hydrogen plus carbon oxides or methane points to cellulose overheating.',
    sections: [
      ['What DGA measures', 'Dissolved-gas analysis samples the oil and measures the gases dissolved in it: hydrogen (H2), methane (CH4), ethane (C2H6), ethylene (C2H4), acetylene (C2H2), carbon monoxide (CO), carbon dioxide (CO2), oxygen (O2) and nitrogen (N2). IEEE C57.104 total dissolved combustible gas is H2 + CH4 + C2H6 + C2H4 + C2H2 + CO. The pattern and the rate of change diagnose the fault, not a single gas in isolation.'],
      ['Why hydrogen appears', 'Hydrogen is released by low-energy discharges: partial discharge in voids, bubbles or on sharp edges, and by cracking of oil molecules under modest thermal stress. It is the gas that rises earliest and fastest in PD situations, which is why a "hydrogen-dominant" trend is a red flag.'],
      ['Interpreting the ratios', 'Use ratio and graphical methods (e.g. IEC 60599 ratios, Duval triangles, Rogers/Doernenburg) once gas levels are above typical values — ratios on very low concentrations are not meaningful: acetylene/hydrogen and methane/hydrogen distinguish thermal from electrical faults; ethylene/ethane separates low- and high-temperature thermal faults; carbon monoxide and carbon dioxide indicate paper involvement.'],
      ['What to do', 'Repeat the sample to confirm the trend (gases get worse, not better), consider online monitoring for rate tracking, inspect the tap changer if acetylene is present, and look for the PD source (loose connection, partial-discharge site, moisture or contamination). Do not open the sealed unit without de-energising and a plan.'],
    ],
    refs: ['IEC 60599:2022 (mineral-oil-filled equipment — DGA interpretation)', 'IEEE C57.104 (DGA guide)'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
    work: 'A sample reads H2 600 ppm, CH4 40 ppm, C2H6 15 ppm, C2H4 2 ppm, C2H2 < 1 ppm. Hydrogen dominates with no acetylene. CH4/H2 = 40/600 ≈ 0.07, which is below 0.1 and, with C2H4/C2H6 ≈ 0.13 (< 0.2), matches the partial-discharge pattern in the IEC 60599 ratio table rather than arcing. Confirm with a repeat sample and the trend.',
  },
  {
    slug: 'transformer-impedance', topic: 'Design', level: 'Intermediate', minutes: 7,
    title: 'How Is Transformer Impedance Calculated and Why Does It Matter?',
    question: 'How is transformer impedance calculated and why does it matter?',
    quick: 'Transformer impedance (more precisely the per-unit impedance voltage) is the voltage that has to be applied to one winding of a transformer to circulate rated current through the other winding when the other is short-circuited, expressed as a percentage of rated voltage. It is measured in a short-circuit test, largely set by the leakage reactance of the windings, and it governs short-circuit current, voltage regulation and parallel operation.',
    sections: [
      ['The short-circuit test', 'With one winding shorted, apply a fraction of rated voltage to the other winding until rated current flows. The applied voltage as a percentage of rated voltage is the % impedance (also called the impedance voltage, often written Z%).'],
      ['Why impedance matters', 'It sets the maximum short-circuit current (Isc = Irated × 100 / Z%), limits the fault duty the network and the transformer must withstand, influences voltage regulation (drop across the winding at load), and governs how transformers can be paralleled (they should have similar %Z so load shares correctly).'],
      ['Typical values', 'Distribution transformers are commonly 4–6 % impedance; larger power transformers 8–18 % or more. Designers raise impedance, at some cost in regulation and size, to reduce fault current.'],
    ],
    refs: ['IEC 60076-5 (ability to withstand short circuit)', 'IEC 60076-1'],
    comps: ['conductors-and-core'], types: ['PT', 'DT'],
    eq: 'Z% = (Vsc / Vrated) × 100, and Isc = Irated × 100 / Z%',
    calc: 'calculator.html', model: 'design.html',
    work: 'A 1 MVA, 11/0.4 kV transformer with Z% = 6 %: rated LV current = 1,000 kVA / (√3 × 0.4 kV) ≈ 1,443 A. With an infinite (zero-impedance) source, Isc ≈ 1,443 A × 100/6 ≈ 24.1 kA, i.e. about 16.7 × rated current (1,667 %). A real network impedance lowers this figure.',
  },
  {
    slug: 'short-circuit-test-failure', topic: 'Testing', level: 'Advanced', minutes: 9,
    title: 'Why Does a Transformer Fail a Short-Circuit Test?',
    question: 'Why does a transformer fail a short-circuit test?',
    quick: 'A transformer passes a short-circuit test if it withstands the applied fault currents without unacceptable deformation, displacement or leakage paths. Failures come from mechanical deformation of windings (radial/buckling or axial collapse), broken or displaced leads and terminals, or insulation damage that leads to a subsequent power-frequency withstand failure — all from the enormous internal electromagnetic forces that scale with current squared.',
    sections: [
      ['What the test establishes', 'The short-circuit withstand test is a special test, run by agreement (IEC 60076-5). It proves the transformer can survive a specified number of short-circuit events at kA of through-current without sustaining damage that would cause a later failure. Pass = no visible deformation, no insulation breakdown, no significant impedance change, and acceptable subsequent tests.'],
      ['Where the forces act', 'The winding currents create radial forces (tension on the outer winding, compression on the inner winding) and axial forces from the radial leakage flux at the winding ends, larger where ampere-turns do not balance. These try to stretch, squash or telescope the windings and push them longitudinally.'],
      ['Typical failure mechanisms', 'Compressive buckling of the inner winding, radial stretch or ovalising of the outer winding, axial collapse or vertical displacement, tilting of conductors, damage to clamping and end rings, and broken or loose leads terminations. Insulation can also be displaced, creating a weak point that only reveals itself during the follow-up voltage test.'],
      ['Why it matters for design', 'The design must size conductor section, axial and radial support (spacers), clamping forces and end structures to hold the winding below its yield/limit. Reinforcement must not create new thermal hotspots. Design margins and mechanical adequacy are the whole point.'],
    ],
    refs: ['IEC 60076-5', 'IEEE C57.12.90'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
    eq: 'Electromagnetic force F ∝ I² (fault current squared)',
  },
  {
    slug: 'ctc-conductor', topic: 'Manufacturing', level: 'Intermediate', minutes: 6,
    title: 'What Is a Continuously Transposed Conductor (CTC)?',
    question: 'What is a CTC (continuously transposed) transformer conductor?',
    quick: 'A continuously transposed conductor is a bundle of several rectangular enamel-covered strands (typically from about five to several tens of strands) that are continuously transposed — each strand continuously swaps position — so every strand experiences the same leakage field and the same average impedance. This prevents circulating currents between strands and so cuts the associated losses and keeps current sharing even in large windings.',
    sections: [
      ['Why transposition matters', 'In a large transformer winding, strands at different radial positions see different leakage flux, which drives circulating currents between strands and high stray (eddy) losses. Transposing the strands so each occupies every radial position equally cancels the net induced EMF difference and evens the current.'],
      ['Construction', 'Strands are individually enamelled for interstrand insulation; the transposed bundle is then usually wrapped in paper (or netting tape), and arranged and transposed at regular intervals. Strand counts and sizes are chosen to match the winding current and to control the strand-level eddy loss.'],
      ['When it is used', 'CTC is standard for large power-transformer and reactor windings where current is high and stray loss would otherwise dominate. It is often specified in offshore and generator-step-up transformers where losses and hotspots carry a heavy penalty.'],
    ],
    refs: ['IEC 60317 (enamelled winding wires)', 'IEC 60076-1 (general design context)'],
    comps: ['conductors-and-core', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'ddp-insulation', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Is Diamond Dotted Paper (DDP)?',
    question: 'What is diamond dotted paper (DDP) insulation?',
    quick: 'Diamond dotted paper is a thin electrical insulating paper coated with a thermosetting resin (usually an epoxy type) applied in a diamond pattern and partially cured. When the winding is heated, the resins bond the layers together, adding strength and holding shape — it is used mainly for interlayer/interturn insulation and as a bonding sheet in transformer coils.',
    sections: [
      ['What DDP is', 'It is a kraft paper that has been treated with a resin applied as a dotted or diamond pattern and then B-staged (partially cured). Making the dots rather than a full coat leaves the paper permeable to the impregnation oil and lets it conform during winding.'],
      ['Its function', 'The resin bonds adjacent conductors and insulation on curing, giving a solid, vibration-resistant winding that holds its geometry and improves short-circuit robustness. It also adds some dielectric margin between turns/layers.'],
      ['Compared with pressboard', 'DDP is a thin, self-adhesive sheet used inside the coil; pressboard is a thicker, denser structural board for barriers and supports. They are complementary rather than substitutes.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'pressboard-vs-transformerboard', topic: 'Insulation', level: 'Beginner', minutes: 4,
    title: 'Pressboard vs Transformerboard: What Is the Difference?',
    question: 'What is the difference between pressboard and transformerboard?',
    quick: 'They are closely related. "Pressboard" is the standard term: IEC 60641 specifies pressboard for electrical purposes made of 100 % sulphate wood pulp (or a mix with cotton), in calendered and precompressed types. "Transformerboard" is a manufacturer trade name for pressboard made for oil-filled transformers, not a separate standard category. Both are used for barriers, supports, spacers and other structural insulation.',
    sections: [
      ['Manufacture', 'Both start from pure kraft pulp. Pressboard is compressed and calendered to raise density, strength and oil resistance, giving a uniform, high-density board with good dielectric and mechanical properties.'],
      ['Grades', 'Board is offered in several grades differing in density and finish, chosen for whether it is used as a lead barrier, a spacer, a winding support or a major insulation structure.'],
      ['Selection', 'Density and thickness are selected for the dielectric stress and mechanical duty, and the board must be compatible with the insulating fluid (mineral oil or ester) and free of contaminants and conductive particles.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-radiator-design', topic: 'Design', level: 'Intermediate', minutes: 7,
    title: 'How Are Transformer Radiators Designed?',
    question: 'How are transformer radiators designed?',
    quick: 'Transformer radiators (fin cooling banks) are sized so they can reject the transformer total losses at the rated temperature rise, by providing enough heat-transfer area and a free flow of cooling air. The design balances thermal (losses to be rejected), drag/pressure (oil must flow through the bank), and mechanical/space constraints — and the cooling code (ONAN vs ONAF) sets whether fans are needed to boost the airside.',
    sections: [
      ['The thermal duty', 'The radiator must reject the sum of no-load and load losses (total loss) at the design oil temperature rise. More loss or a lower allowed temperature rise means more area. Radiator banks are rated in kW at a defined oil-to-air temperature difference.'],
      ['Sizing for oil flow', 'For the oil to move by natural convection (ONAN) the radiator must be dimensioned so the thermosiphon flow is maintained — tube/fin spacing, height and inlet/outlet taps matter. Adding fans (ONAF) raises the airside coefficient so less total area is needed for the same heat rejected.'],
      ['Auxiliaries and control', 'Fans and (for OFAF) pumps are sized, sequenced and often controlled by winding or oil temperature to match the load, with loss-of-auxiliaries handling and default positions for safe operation. Radiator/pipework is designed to avoid gas pockets and to give even distribution.'],
    ],
    refs: ['IEC 60076-2 (temperature rise)', 'IEEE C57.12.00'],
    comps: ['transformer-cooling', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-bushing-types', topic: 'Components', level: 'Intermediate', minutes: 8,
    title: 'Transformer Bushings: Types and Selection',
    question: 'What types of transformer bushings are there and how are they selected?',
    quick: 'A bushing carries the high-voltage conductor through the grounded transformer tank/cover while insulating it from the earth and grading the electric field. The main families are solid (with a solid insulation core), oil-impregnated-paper (OIP), resin-impregnated-paper (RIP) and resin-impregnated-synthetic (RIS). Selection depends on voltage class, current, environmental duty, partial-discharge/creepage requirements and whether the bushing is oil-to-air, oil-to-oil or oil-to-SF6.',
    sections: [
      ['By construction', 'Solid bushings are simple, cheap, for low/medium voltage. OIP bushings use a paper core vacuum-dried and oil-impregnated; they are robust and traditional but require oil. RIP bushings use resin-impregnated paper with no free oil and are a common choice for GIS and sealed units. RIS bushings use a resin-impregnated synthetic (polymer-fabric) core with no paper, so they are less sensitive to moisture during storage. Cast-resin bushings, by contrast, use a moulded epoxy body and are common at MV.'],
      ['Selection factors', 'Rated voltage, lightning/impulse withstand, rated current, creepage and pollution class, installation orientation, contamination, altitude derating, and PD limits. The bushing must also be compatible with the fluid or gas above and below it.'],
      ['Testing and condition', 'Bushings are tested for power-factor/dissipation factor, capacitance, PD and withstand. Monitoring tap measurements let operators track the bushing condition (capacitance and tan-delta drift are early signs of moisture or contamination).'],
    ],
    refs: ['IEC 60137 (bushings)', 'IEEE C57.19.00 / C57.19.01'],
    comps: ['transformer-bushings', 'oil-fluids-preservation'], types: ['PT', 'DT', 'DRY'],
    work: 'Select a bushing whose highest voltage (Um) and lightning-impulse withstand are at least those of the winding it serves, then confirm creepage distance for the site contamination class (e.g. 25 mm/kV of Um on the legacy scale for heavy pollution, or the unified specific creepage distance of IEC TS 60815-1) against the relevant standard.',
  },
  {
    slug: 'buchholz-relay', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Is a Buchholz Relay and What Does It Protect?',
    question: 'What is a Buchholz relay and how does it protect a transformer?',
    quick: 'A Buchholz relay is a gas-actuated protection device fitted in the pipe between the transformer conservator and tank. It collects gas released by an internal fault and trips the unit on a major fault, or gives an alarm on a slow accumulation (e.g. minor overheating). The gas collected can be analysed to diagnose the fault. It is fitted on oil-filled units above a certain size.',
    sections: [
      ['How it works', 'The relay is a chamber with float switches (or a baffle/reed) that sense oil level and gas accumulation. An internal fault generates gas that rises into the relay; a large fault creates a surge of oil that trips a second element.'],
      ['What it senses', 'Gas collection indicates a slow fault (e.g. a hot spot, partial discharge or cellulose overheating); an oil surge indicates a more energetic arcing fault. The amount and type of gas, and the pressure, guide the diagnosis.'],
      ['Buchholz gas analysis', 'Collecting the gas and testing it (combustible, CO2, colour) helps identify the fault — for example a combustible, odourless gas typically points to a thermal or dielectric event.'],
      ['Alarm vs trip', 'Slow gas accumulation operates the alarm contact and flags a developing fault; a major gas or surge trips the breaker to disconnect the transformer, protecting it.'],
      ['Diagnosis', 'The collected gas is analysed (combustible, CO2, etc.) and the DGA used to identify whether it is a thermal, partial-discharge or arcing fault.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'shunt-reactor', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'What Is a Shunt Reactor and Why Is It Used?',
    question: 'What is a shunt reactor and what does it do?',
    quick: 'A shunt reactor is an inductive device connected phase-to-ground (shunt) to absorb reactive power and reduce the system voltage, counteracting the excess capacitive effect of lightly loaded transmission lines and underground cables. It helps keep the voltage within limits, especially on long EHV/UHV lines.',
    sections: [
      ['The problem it solves', 'Long high-voltage lines and cables generate reactive power (capacitance). When lightly loaded, this raises the voltage above acceptable limits; a shunt reactor absorbs that reactive power to hold the voltage down.'],
      ['Types', 'Shunt reactors can be fixed (switched at a substation) or variable (with a tap or thyristor control). They are common at EHV/UHV substations and large cable connections.'],
      ['Why it matters', 'Without the reactor, excessive voltage can overload insulation, cause ferroresonance or trip the line. The reactor also supports system stability and reactive-power balance.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'on-load-tap-changers'], types: ['PT'],
    work: 'A lightly loaded 400 kV line may over-volt by several per cent; installing a shunt reactor (typically rated in MVAr at the system voltage) absorbs the excess reactive power and restores the voltage to target.',
  },
  {
    slug: 'autotransformer', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'What Is an Autotransformer and How Is It Different?',
    question: 'What is an autotransformer and how does it differ from an isolation transformer?',
    quick: 'An autotransformer has a single winding used for both the primary and secondary, so part of the winding is common to both sides and energy is transferred partly by conduction and partly by induction. It is smaller, cheaper and lower-loss than a two-winding transformer of the same rating, but provides no voltage isolation between the primary and secondary.',
    sections: [
      ['How it is built', 'The one winding is tapped: the source connects across the full winding and the load to a tap, so the ratio is set by the tap position. There is no separate LV winding.'],
      ['Advantages', 'For a modest ratio change (e.g. 11 kV to 6.6 kV, or a 10% voltage adjustment), the autotransformer uses far less copper and core material, is lighter and has lower losses.'],
      ['Limitations', 'There is no galvanic isolation, the short-circuit current can be much higher, and the winding must be insulated for the highest voltage. Two-winding transformers are used where isolation and low fault currents are needed.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00', 'IEEE C57.12.10'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT'],
    calc: 'autotransformer-sizing.html',
    calcLabel: 'Equivalent rating',
    model: 'autotransformer.html',
    work: 'A 100 MVA, 132/66 kV three-phase autotransformer has co-ratio 0.5, so the equivalent self rating is 50 MVA. LV line current is 874.8 A and the series and common winding currents are each 437.4 A. The sizing page computes this from throughput and the two line voltages.',
  },
  {
    slug: 'power-factor-test', topic: 'Testing', level: 'Intermediate', minutes: 6, updated: '2026-12-08',
    title: 'What Is a Power Factor (tan-delta) Test?',
    question: 'What is a transformer power factor / dissipation factor test?',
    quick: 'An AC insulation test measures dielectric loss and capacitance. The loss angle δ is 90° minus the voltage-to-current phase angle φ. Power factor is cos φ; dissipation factor is tan δ.',
    sections: [
      ['What it measures', 'In ideal capacitive insulation, the current leads the applied voltage by 90°. Real insulation has a small in-phase loss current, so the loss angle δ = 90° − φ. Power factor (PF) = cos φ = sin δ; dissipation factor (DF) = tan δ, or the in-phase current divided by the capacitive current. PF and DF are close numerically only at small loss angles. Record which quantity was measured.'],
      ['Windings and bushings', 'A qualified test team can measure capacitance and PF or DF for winding-to-earth and interwinding insulation as appropriate. Treat bushing measurements separately: C1 assesses the main insulation of a condenser bushing, while C2, where supported, assesses the insulation associated with the tap. Use the identified bushing’s OEM limits and the site-approved test procedure; a winding test voltage does not specify a bushing-tap voltage.'],
      ['Interpreting results', 'Compare capacitance and the same loss quantity with the unit or bushing baseline under comparable conditions. Record the insulation path, voltage, frequency, temperature and any correction method. Changes can warrant investigating moisture, contamination or deterioration, but a single result does not establish the cause or approve the equipment for service.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'partial-discharge', topic: 'Diagnostics', level: 'Advanced', minutes: 7,
    title: 'What Is Partial Discharge (PD) in a Transformer?',
    question: 'What is partial discharge and why does it matter?',
    quick: 'Partial discharge (PD) is a localised electrical discharge that partially bridges the insulation between two conductors and is confined to a small volume. It does not instantly fail the unit, but it erodes the insulation over time and is a strong early indicator of an incipient fault — detected by PD measurement and often by hydrogen in the oil.',
    sections: [
      ['Where it occurs', 'PD happens at sites of stress concentration: in voids or gas bubbles in the insulation, at sharp edges, on contaminated surfaces, or at a delamination. The discharge repetitively erodes the insulation.'],
      ['How it is detected', 'PD can be measured electrically (apparent charge per IEC 60270:2025). IEC 60076-3 accepts oil-immersed windings at ≤ 250 pC at 1.58 Ur/√3, with no rise greater than 50 pC, and ≤ 100 pC at 1.2 Ur/√3. Acoustic sensors and dissolved-gas analysis (hydrogen, with methane) are the in-service counterparts.'],
      ['Why it matters', 'Persistent PD degrades the insulation to the point of a flashover or failure, so early detection with PD and DGA monitoring lets you plan intervention rather than suffer an unplanned outage.'],
    ],
    refs: ['IEC 60270:2025 (PD measurement)', 'IEC 60599:2022 (DGA interpretation)', 'IEC 60076-3'],
    comps: ['protection-monitoring', 'insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-failures', topic: 'Failures', level: 'Intermediate', minutes: 8,
    title: 'What Are the Common Causes of Transformer Failure?',
    question: 'What causes transformers to fail?',
    quick: 'The most common transformer failure causes are insulation and winding faults (thermal overheating, moisture ingress, aging), tap-changer and lead winding failures, and external events such as lightning surges, short-circuit forces, overloading, contamination and oil degradation. Many failures are slow and detectable in advance through monitoring.',
    sections: [
      ['Insulation and winding', 'Thermal aging and overheating break down the cellulose; moisture lowers the dielectric strength; winding deformation or inter-turn faults arise from short-circuit forces. These show up as DGA gases (ethylene, carbon oxides, hydrogen, acetylene).'],
      ['Tap-changer and leads', 'OLTC contact, diverter and mechanism faults are a significant share of failures (CIGRE TB 642), often seen as acetylene in the oil. Loose or broken leads and terminations also fail under load and vibration.'],
      ['Environmental and operational', 'Lightning and switching surges damage the insulation; overloading and loss of cooling overheat the unit; contamination and oil degradation (sludge, moisture, acidity) accelerate aging.'],
      ['Prevention', 'Routine DGA, oil and insulation tests (power factor, PD, moisture), thermography, and monitoring of temperature, cooling and tap-changer condition catch most failures before they escalate.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'insulation-class', topic: 'Insulation', level: 'Beginner', minutes: 5,
    title: 'What Are Transformer Insulation Classes (A, E, B, F, H)?',
    question: 'What do transformer insulation classes A, B, F and H mean?',
    quick: 'Insulation class is the maximum temperature at which the insulation system can be operated continuously without premature aging. Class A is 105 °C, E 120 °C, B 130 °C, F 155 °C and H 180 °C . The class defines the allowable hottest-spot temperature, not the ambient, and is set by the materials and the design, including the cooling class.',
    sections: [
      ['What the numbers mean', 'The class gives the maximum permissible hottest-spot temperature for a given insulation material set. Operating at or below it supports a long design life; exceeding it roughly doubles the ageing rate for each extra 6 °C (IEC 60076-7, non-upgraded paper).'],
      ['Transformer use', 'Liquid-immersed transformers are not normally rated by an IEC 60085 class: IEC 60076-2 sets their temperature-rise limits, and IEC 60076-7 uses a hot-spot reference of 98 °C for normal kraft paper and 110 °C for thermally upgraded paper. Dry-type and cast-resin transformers use higher classes (B, F, H) with materials like epoxy, aramid or polyester.'],
      ['Relation to cooling and loading', 'The insulation class interacts with the cooling design and the loading rules: a unit can be overloaded only for a limited time before the hottest-spot temperature exceeds the class limit.'],
    ],
    refs: ['IEC 60076-2 (temperature rise)', 'IEC 60085 (insulation thermal evaluation)'],
    comps: ['insulation-materials', 'transformer-cooling'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'gsu-transformers', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'What Is a Generator Step-Up (GSU) Transformer?',
    question: 'What is a generator step-up (GSU) transformer used for?',
    quick: 'A generator step-up (GSU) transformer raises the generator terminal voltage (e.g. 11–22 kV) to the transmission voltage (e.g. 132–400 kV) for efficient grid export. It is a large, high-reliability, often liquid-filled power transformer rated for the full generator output and designed for continuous and sometimes fluctuating load.',
    sections: [
      ['Its role', 'Generators produce at a relatively low voltage; to transmit power at high voltage and low current, the GSU steps the voltage up. It is the biggest and most critical transformer at a power station.'],
      ['Design considerations', 'GSUs are rated for the generator MVA and voltage class, handle a wide load range, and are often fitted with de-energised tap-changers, with the generator excitation regulating the voltage; on-load tap-changers are used in some grids. They may feed a unit or station transformer for auxiliary power.'],
      ['Why it matters', 'Because a GSU is at the heart of generation, its reliability and condition monitoring (DGA, temperature, tap-changer) are critical to plant availability.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'on-load-tap-changers', 'protection-monitoring'], types: ['PT'],
  },
  {
    slug: 'phase-shifting-transformer', topic: 'Grid', level: 'Advanced', minutes: 7,
    title: 'What Is a Phase-Shifting Transformer (PST)?',
    question: 'What is a phase-shifting transformer (PST) and what does it do?',
    quick: 'A phase-shifting transformer (PST), also called a quadrature booster, is a series unit that controls power flow by injecting a phase-shifted voltage. It changes the phase angle across the line, thereby redirecting real-power flow from overloaded lines to under-loaded parallel paths in a meshed network.',
    sections: [
      ['What it controls', 'In an AC network, real power flows largely according to the phase-angle difference between two points. The PST adds a controllable phase shift, letting the operator adjust how much power flows on a given line.'],
      ['Construction', 'A PST uses a series winding (in the line) and an excitation winding (fed from the bus), with an on-load tap-changer controlling the injected voltage and hence the phase angle.'],
      ['Why it matters', 'PSTs relieve congestion, balance loaded and lightly loaded parallel lines, increase transfer capacity and prevent overloads — increasingly important in interconnected networks and markets.'],
    ],
    refs: ['IEEE C57.135 (PST guide)', 'IEC 60076-1'],
    comps: ['on-load-tap-changers', 'conductors-and-core'], types: ['PT'],
  },
  {
    slug: 'type-vs-routine-test', topic: 'Testing', level: 'Beginner', minutes: 5,
    title: 'Type, Routine and Special Tests? What Is the Difference?',
    question: 'What is the difference between type, routine and special transformer tests?',
    quick: 'Routine tests are run on every unit (ratio, resistance, no-load and load loss, impedance, applied and induced voltage withstand, oil test). Above 72.5 kV, capacitance and tan δ, insulation resistance and DGA are also routine (IEC 60076-1:2011 cl. 11.1.2.2). Lightning impulse is a type test and is also routine for Um > 72.5 kV (IEC 60076-3:2013). Type tests proved on a design are the temperature-rise test and, below that voltage, the impulse test. Special tests are run by agreement (short-circuit withstand, sound level, zero-sequence, harmonics, and DGA below 72.5 kV).',
    sections: [
      ['Routine tests', 'Performed on each manufactured unit to confirm it meets the specification and is free of defects: turns ratio, winding resistance, no-load and load loss, applied-voltage and induced-voltage tests, and oil tests. For Um above 72.5 kV, IEC 60076-1:2011 clause 11.1.2.2 also makes capacitance and tan δ, insulation resistance and dissolved-gas analysis routine tests. Lightning impulse is routine for Um > 72.5 kV (IEC 60076-3:2013).'],
      ['Type tests', 'Proved on a representative design: the temperature-rise test, and lightning impulse when Um ≤ 72.5 kV. Short-circuit withstand is not a type test.'],
      ['Special tests', 'Run only by agreement with the customer: short-circuit withstand (IEC 60076-5), sound level, zero-sequence impedance, harmonic and stray-loss tests, and frequency-response analysis. Dissolved-gas analysis is special below 72.5 kV and routine above that voltage.'],
    ],
    refs: ['IEC 60076-1:2011 (cl. 11.1.2.2)', 'IEEE C57.12.90-2026'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-rating-kva', topic: 'Standards', level: 'Beginner', minutes: 4,
    title: 'What Do kVA and kV Ratings Mean on a Transformer?',
    question: 'What do kVA, kV and MVA ratings on a transformer mean?',
    quick: 'kVA/MVA is the apparent-power rating the transformer can deliver continuously at the specified temperature rise; kV is the system voltage class (e.g. 11 kV, 400 kV). Together the voltage ratio (e.g. 11/0.4 kV) and the kVA rating define the transformer — the capacity is apparent power, not real power, because a transformer also supplies reactive power.',
    sections: [
      ['kVA / MVA', 'The apparent power rating. It is the product of voltage and current; a transformer is rated in kVA/MVA (not kW) because it delivers both real and reactive power. Exceeding the kVA rating overheats the unit.'],
      ['kV and voltage ratio', 'kV gives the voltage class of each winding; the ratio (e.g. 132/11 kV) is the no-load turns ratio. The insulation class and the bushing/connection ratings follow the kV.'],
      ['Putting it together', 'A transformer is identified by its MVA and its voltage ratio (e.g. 25 MVA, 132/11 kV). The impedance (%Z) and no-load/load losses complete the specification.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'conservator-breather', topic: 'Components', level: 'Beginner', minutes: 4,
    title: 'What Is a Conservator and Dehydrating Breather?',
    question: 'What does a conservator and dehydrating breather do?',
    quick: 'The conservator is a tank above the main oil tank that absorbs the oil volume change as the transformer heats and cools, keeping the windings fully immersed and providing a head of oil. The dehydrating breather is a sealed container of silica-gel-like desiccant that lets air in and out as the oil breathes, while removing moisture before it enters the oil.',
    sections: [
      ['The conservator', 'It stores the thermal expansion of the oil so the main tank stays full and the pressure stays near atmospheric, with a sight glass to check the oil level.'],
      ['The breather', 'As the oil expands and contracts, air is drawn in and expelled. The breather passes this air through a desiccant that absorbs moisture, so the oil stays dry and its dielectric strength is preserved.'],
      ['Why it matters', 'Moisture is the enemy of insulation, so keeping the breathed air dry is essential. A saturated desiccant (indicator turns colour) or a failed seal lets moisture in and accelerates aging.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'how-to-buy-transformer', topic: 'Procurement', level: 'Intermediate', minutes: 8,
    title: 'How to Buy a Power Transformer: A Checklist',
    question: 'How do you buy a power transformer?',
    quick: 'Buying a power transformer starts with a clear specification, not a price. You need the rating (MVA), voltage ratio and class, impedance, connection and vector group, cooling class, temperature rise, losses, standards (IEC/IEEE), and the environment. Then qualify manufacturers against that spec, compare total cost of ownership (losses, lead time, spares), and require routine and type-test documentation.',
    sections: [
      ['Start with the specification', 'Define MVA, primary and secondary kV, tapping range and step, %Z, vector group, frequency, cooling (ONAN/ONAF/OFAF), temperature rise, impedance and losses, and any special duty (e.g. converter, reactor, furnace).'],
      ['Design and standards', 'Choose the governing standard (IEC 60076 or IEEE C57) and add the site-specific requirements: altitude derating, ambient temperature, contamination, noise, and any local grid code.'],
      ['Quality and acceptances', 'Request the type-test certificates, routine-test report, and the QA/QC plan. Decide the acceptance tests you want witnessed and the criteria for pass/fail against the specification.'],
      ['Total cost of ownership', 'Compare not only price but losses (no-load and load, capitalised over the life), lead time, spares, warranty, and the suppliers delivery record. A slightly cheaper unit with higher losses can cost more over 30 years.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-rfq-specification', topic: 'Procurement', level: 'Intermediate', minutes: 6,
    title: 'What to Include in a Transformer RFQ / Specification',
    question: 'What information should be in a transformer RFQ?',
    quick: 'A transformer RFQ must give the supplier enough to quote correctly: the MVA/kVA rating, both voltage levels and tappings, frequency, impedance, vector group, cooling, insulation class, temperature rise, losses, standards, duty, and the installation environment (indoor/outdoor, altitude, ambient, contamination). Missing data leads to mismatched quotes and delays.',
    sections: [
      ['The electrical data', 'Rated power, HV and LV voltage, tapping range and step, off-circuit or on-load tap-changer, frequency, %Z and tolerance, vector group, and the specified no-load and load losses.'],
      ['Design and duty', 'Cooling class and auxiliary rating, temperature rise, insulation class, BIL/impulse level, and any special duty such as converter, furnace, traction, or reactor service.'],
      ['Environment and installation', 'Indoor or outdoor, altitude, ambient temperature range, humidity, contamination level, seismic, noise limit, and the site layout and transport constraints.'],
      ['Commercial and quality', 'Governing standard, required routine/type tests, delivery date, warranty, spares, site or FAT requirements, and the documents you want with the offer.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['on-load-tap-changers', 'transformer-bushings'], types: ['PT', 'DT'],
    calc: 'calculator.html',
  },
  {
    slug: 'transformer-commissioning', topic: 'Field Service', level: 'Intermediate', minutes: 7,
    title: 'What Happens During Transformer Commissioning?',
    question: 'What is involved in commissioning a transformer?',
    quick: 'Transformer commissioning verifies the unit is fit and safe to energise: pre-commissioning checks (installation, tightness, oil level/quality, insulation tests and DGA), ratio and vector-group confirmation, protection and trip checks, auxiliary/cooling tests, then a controlled energisation (magnetisation inrush) and a period of observation and measurement before handover.',
    sections: [
      ['Before energisation', 'Confirm the installation is complete and clean, all connections tight, the oil level and quality (BDV, moisture, DGA baseline) are good, the tank and conservator are correct, and the protection, tap-changer and cooling are set and tested.'],
      ['Pre-commissioning tests', 'Runs insulation resistance and power-factor, turns ratio and vector group, winding resistance, and checks the OLTC operation and the protection relays and trip circuits.'],
      ['Energisation', 'The unit is energised, normally under observation for magnetisation inrush, with no-load measurements and a check that the tap-changer, cooling and monitoring work.'],
      ['Handover', 'After a stabilisation and observation period with DGA and temperature trending, the unit is handed over with the commissioning test report, settings and documentation.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90 (test procedures)'],
    comps: ['protection-monitoring', 'oil-fluids-preservation', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'oil-filling-degassing', topic: 'Field Service', level: 'Intermediate', minutes: 6,
    title: 'How Is a Transformer Filled and Degassed?',
    question: 'How is a transformer oil-filled and degassed?',
    quick: 'The tank is vacuum-dried, then filled with degassed, dry oil under vacuum to remove moisture, air and dissolved gases that would reduce the dielectric strength. A vacuum degassing plant heats and degasses the oil before it enters the tank, and the assembly is filled slowly to avoid trapping air. The final step is to verify the oil quality and top up.',
    sections: [
      ['Why degas?', 'Air, moisture and dissolved gases in the oil lower the dielectric strength and accelerate aging. Removing them before the oil is in service is critical.'],
      ['The process', 'The oil is heated and passed through a vacuum-degassing plant that removes water and gases, then fed into the vacuum-dried tank. Filling is done slowly and from a low point to displace air without trapping pockets.'],
      ['Verification', 'After filling, sample the oil for breakdown voltage, moisture, and dissolved gas, and check the level and any leaks. The tank is often kept under a slight vacuum or nitrogen until sealed.'],
    ],
    refs: ['IEC 60296 (transformer oil)', 'IEC 60076-1'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-failure-investigation', topic: 'Field Service', level: 'Advanced', minutes: 8,
    title: 'How Is a Transformer Failure Investigated?',
    question: 'How is a transformer failure investigated?',
    quick: 'A failure investigation combines records and evidence: the protection and alarm history, DGA trend and gas composition, oil quality, insulation test results, visual and bore-scope inspection of the windings and core, and any external damage or event. The goal is to identify the root cause (electrical, thermal, mechanical or environmental) and its origin so the replacement or repair and any design/life changes are correct.',
    sections: [
      ['Gather the data', 'Collect the protection events, currents and voltages, the DGA trend and gas ratios, oil tests (BDV, moisture, acidity), temperature records, and any site history such as overloads, lightning or pollution.'],
      ['Inspect and test', 'Perform insulation resistance and power-factor, turns ratio, winding resistance, and a visual or bore-scope inspection of the windings, core, tap-changer and leads. Look for deformation, track marks, burns and displaced conductors.'],
      ['Correlate and diagnose', 'Match the electrical evidence (e.g. acetylene for arcing) to the physical findings (e.g. a shorted turn) and to the likely event, so the root cause and the responsible sub-component are identified.'],
      ['Recommend', 'State the cause, recommend the repair or replacement and the corrective actions (e.g. protection settings, cooling, oil treatment), and any design changes for future units.'],
    ],
    refs: ['IEC 60599 (DGA)', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'iec-60076-overview', topic: 'Standards', level: 'Beginner', minutes: 5,
    title: 'What Is IEC 60076?',
    question: 'What does IEC 60076 cover?',
    quick: 'IEC 60076 is the main international standard series for power transformers. Part 1 covers general requirements and ratings, Part 2 temperature rise, Part 5 the ability to withstand short circuit, Part 7 the loading guide, and other parts cover reactors (Part 6), the application guide (Part 8), sound levels (Part 10) and dry-type transformers (Part 11). Tap-changers and bushings have their own standards (IEC 60214-1 and IEC 60137). It is the default technical framework for transformer design, testing and specification worldwide.',
    sections: [
      ['The core parts', 'Part 1 general and ratings, Part 2 temperature rise, Part 3 insulation levels and dielectric tests, Part 5 short-circuit withstand, and Part 7 the loading guide.'],
      ['Related standards', 'For specific equipment there are separate documents: IEC 60137 (bushings), IEC 60214 (tap-changers), IEC 60296 (oil), and IEC 60599 (DGA interpretation).'],
      ['Why it matters', 'IEC 60076 defines the ratings, tests and performance a transformer must meet, so specifying it ensures a common, internationally recognised baseline for design, acceptance and comparison.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60076-2', 'IEC 60076-5', 'IEC 60076-7'],
    comps: ['transformer-bushings', 'on-load-tap-changers'], types: ['PT', 'DT'],
  },
  {
    slug: 'bil-impulse-level', topic: 'Standards', level: 'Intermediate', minutes: 5,
    title: 'What Is BIL (Basic Insulation Level)?',
    question: 'What is BIL / basic impulse level?',
    quick: 'BIL (basic insulation level) is the crest value of the standard lightning impulse voltage (a 1.2/50 microsecond wave) the transformer insulation is designed to withstand — a key measure of its insulation strength. In IEC it is often called the rated lightning impulse withstand level (LI); in IEEE C57.12.00 the BIL (kV crest) is selected from tables against the nominal system voltage.',
    sections: [
      ['What it is', 'BIL is the peak impulse voltage the insulation must survive. It sets the insulation margin above the normal operating and switching voltage, protecting against lightning and switching surges.'],
      ['How it is tested', 'A standard 1.2/50 us lightning impulse is applied, and the insulation must withstand it without breakdown. The full-wave lightning-impulse test is a type test, and a routine test for Um > 72.5 kV (IEC 60076-3:2013).'],
      ['Why it matters', 'A higher BIL means a larger insulation margin and heavier, more costly insulation. The BIL is chosen for the system voltage and the required protection coordination with surge arresters.'],
    ],
    refs: ['IEC 60076-3 (insulation levels)', 'IEEE C57.12.00'],
    comps: ['insulation-materials', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-losses-efficiency', topic: 'Design', level: 'Intermediate', minutes: 6,
    title: 'What Are Transformer No-Load and Load Losses?',
    question: 'What are transformer no-load and load losses?',
    quick: 'No-load (iron) losses are the losses in the core from magnetisation, present whenever the transformer is energised, dominated by hysteresis and eddy current loss. Load (copper) losses are the winding I2R and stray losses that rise with the load current, Auxiliary (fan/pump) losses are reported separately under IEC 60076-1 and added to total losses. Efficiency is the output over the input, so it varies with load.',
    sections: [
      ['No-load losses', 'These come from the alternating flux in the core (hysteresis) and the eddy currents in the laminations. They depend on the core material (e.g. CRGO, amorphous), the flux density and the core construction, and are essentially constant at rated voltage.'],
      ['Load losses', 'The winding conductor I2R loss plus stray loss in the tank, leads and core, which scale with the square of the current. Auxiliary losses from fans and oil pumps are reported separately (IEC 60076-1) and add to the total when the cooling runs.'],
      ['Efficiency and economics', 'Efficiency is output divided by input. It peaks where load loss equals no-load loss, at a load fraction of √(P₀/Pk): about 30–45% for distribution transformers and nearer 40–60% for power transformers, not at full load (IEC 60076-20 peak efficiency index). It falls at light load because the no-load losses dominate. Buyers capitalise losses over the transformer life to compare suppliers — lower losses often justify a higher price.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60076-20 (efficiency/eco-design context)'],
    comps: ['conductors-and-core', 'transformer-cooling'], types: ['PT', 'DT'],
    calc: 'calculator.html',
  },
  {
    slug: 'transformer-oil-tests', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'What Transformer Oil Tests Are Performed?',
    question: 'What oil tests are done on a transformer?',
    quick: 'Routine oil tests cover breakdown voltage (dielectric strength), moisture (water content), acidity (neutralisation value), dissolved-gas analysis (DGA), and often interfacial tension, power factor and the presence of PCBs. Together they detect moisture, aging, contamination and the thermal/electrical faults that DGA flags.',
    sections: [
      ['Condition tests', 'Breakdown voltage (BDV) tests the dielectric strength; moisture and acidity indicate the degree of insulation aging and the risk to dielectric strength; interfacial tension and power factor gauge the oil condition.'],
      ['Fault diagnostics', 'Dissolved-gas analysis (DGA) measures the gases produced by thermal and electrical stress and is the key tool for detecting a developing fault.'],
      ['When and why', 'Oil is sampled at commissioning and periodically afterwards, and more often if a fault is suspected or the unit is critical. The results are compared to limits and to previous results to track the trend.'],
    ],
    refs: ['IEC 60296 (oil)', 'IEC 60599 (DGA)', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'standard-transformer-oil-tests', topic: 'Diagnostics', level: 'Intermediate', minutes: 8,
    title: 'Standard Transformer Oil Tests',
    question: 'What do the standard transformer oil tests show?',
    quick: 'A routine insulating-oil set measures dissolved gases, breakdown voltage, moisture, acidity, interfacial tension, furans and the physical checks: flash point, density, viscosity, colour, sludge and pour point. Gases point to electrical or thermal stress, a low breakdown voltage points to moisture or particles, and the physical tests show whether the fluid still matches its grade. A dissolved-gas sample is typically a 50 cc syringe. The other tests typically use a 1–1.5 L bottle. A routine set is often reported in 2–3 days.',
    sections: [
      ['Sampling and turnaround', 'A dissolved-gas sample is typically drawn into a 50 cc glass syringe so the oil stays sealed from air. Breakdown voltage, moisture, acidity and the physical checks are typically taken in a 1–1.5 L bottle. Laboratories often report a routine set in 2–3 days. That interval is typical practice. A particular laboratory\'s quoted time is the one on its own offer.'],
      ['Dissolved-gas analysis (ASTM D3612)', 'ASTM D3612 measures the gases dissolved in the oil by gas chromatography: commonly hydrogen, methane, ethane, ethylene, acetylene, carbon monoxide and carbon dioxide, and often oxygen and nitrogen. Heat and electrical discharge generate those gases in the oil and the paper. In general, hydrogen is associated with partial discharge and low-temperature faults, methane and ethane with lower-temperature overheating, ethylene with hotter thermal faults, acetylene with arcing, and the carbon oxides with the cellulose insulation. One sample is read against the same transformer\'s earlier samples. IEC 60599 and IEEE C57.104 set out how to classify the pattern. ASTM D3612 is the measurement method.'],
      ['Breakdown voltage (IEC 60156)', 'IEC 60156 raises the voltage across a small oil-filled gap until the oil breaks down. The result is the dielectric strength of that sample. A low breakdown voltage is read as moisture, particles or other contamination in the oil. A high breakdown voltage means the sample withstood a higher voltage in the test cell. The number describes the oil sample. The transformer\'s rated insulation level is a separate rating.'],
      ['Moisture (IEC 60814)', 'IEC 60814 measures water in the oil by coulometric Karl Fischer titration, usually in mg/kg. Water lowers the breakdown voltage, and it moves between the oil and the paper as the temperature changes. The same concentration corresponds to wetter paper when the oil is cooler, because water leaves the oil and enters the cellulose. A rising trend, read at a known oil temperature, is the signal that the insulation is taking on moisture.'],
      ['Acid number (IEC 62021)', 'IEC 62021 measures the neutralization number, the acidity of the oil, commonly in mg KOH/g. Acids form as the oil oxidizes. A rising acid number means oxidation is progressing. At higher acidity the oil is more likely to form sludge, and the acids can attack the solid insulation. The result is compared with the supervision guidance for the fluid in service, IEC 60422 for mineral oil, and with that transformer\'s own history.'],
      ['Interfacial tension (ASTM D971)', 'ASTM D971 measures the interfacial tension of the oil against water by the ring method, in mN/m. Clean, lightly oxidized oil holds a high interfacial tension. As polar oxidation products and contaminants build up, the tension falls. A falling value is read with acidity and colour as a sign that the oil is aging.'],
      ['Furans (ASTM D5837)', 'ASTM D5837 measures furanic compounds in the oil, including 2-furaldehyde, which the cellulose releases as it degrades. Rising furans indicate that the paper is aging, or that a local hot spot is damaging it. The result complements dissolved-gas analysis: the gases describe stress in the oil and at a fault, and the furans describe the solid insulation. A furan result is a condition indicator. Any estimate of remaining paper life uses a chosen calculation and the history of that insulation.'],
      ['Flash point', 'Flash point is the lowest temperature at which vapour from the oil ignites under the test conditions. Laboratories commonly use a closed-cup method (ASTM D93 or ISO 2719) or an open-cup method (ASTM D92). A result in line with the fluid specification means the oil has kept its volatility. A result below that specification is read as contamination by a more volatile liquid, such as a fuel or a solvent, or as severe degradation.'],
      ['Density', 'Density, and relative density, identify the fluid and convert a volume to a mass. It is commonly measured with a digital density meter (ASTM D4052 or ISO 12185) or a hydrometer (ASTM D1298 or ISO 3675). The result is compared with the specification of the oil that was filled. A shift from that specification is read as a mixture with a different fluid.'],
      ['Viscosity', 'Kinematic viscosity, commonly reported at 40°C by ASTM D445 or ISO 3104, is how readily the oil flows. Cooling depends on that flow. The result is compared with the grade of the fluid in the tank. A viscosity above that grade slows circulation and the removal of heat.'],
      ['Colour', 'Colour is reported on the ASTM colour scale, ASTM D1500, also published as ISO 2049. New mineral oil is light. Darkening accompanies oxidation, contamination and material dissolved from the insulation. Colour supports the other results. Dielectric condition is read from breakdown voltage, moisture and the dissolved-gas tests.'],
      ['Sludge', 'Sludge is insoluble material thrown out as the oil oxidizes. Oxidation-stability tests such as IEC 61125 report sludge as a share of the sample, and a used oil may be inspected for sediment. Visible sludge, or a rising sludge result, means oxidation has produced solids. Those solids can settle in ducts and on windings and restrict cooling.'],
      ['Pour point', 'Pour point, ASTM D97 or ISO 3016, is the lowest temperature at which the oil still flows under the test conditions. Cold-weather circulation depends on a pour point below the lowest oil temperature the transformer will see. Oil that reaches its pour point in service can stop flowing, and it then stops carrying heat away from the windings.'],
      ['Reading the set together', 'Dissolved gas and furans describe faults and paper aging. Breakdown voltage and moisture describe dielectric condition. Acidity, interfacial tension, colour and sludge describe oxidation. Flash point, density, viscosity and pour point describe whether the fluid is still the grade that was filled. Action limits sit in the supervision guide for that fluid and in the trend for that transformer.'],
    ],
    refs: ['IEC 60422', 'ASTM D3612', 'IEC 60156', 'IEC 60814', 'IEC 62021'],
    comps: ['oil-fluids-preservation', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-manufacturing-process', topic: 'Manufacturing', level: 'Intermediate', minutes: 8,
    title: 'How Is a Transformer Manufactured?',
    question: 'How is a power transformer manufactured?',
    quick: 'Transformer manufacture is a sequence of controlled processes: core building and laminating, winding (round or CTC), insulation and assembly, drying and vacuum impregnation, tanking, oil filling under vacuum, and a full test programme (ratio, resistance, losses, impedance, insulation and withstand). Quality control is critical at every step.',
    sections: [
      ['Core and windings', 'The core is built from grain-oriented steel laminations, cut and stacked to form the magnetic circuit. Windings are wound with copper or aluminium, often using CTC for large units, with insulation (kraft paper, DDP) between turns and layers.'],
      ['Assembly and drying', 'Core, windings and insulation are assembled and clamped; the unit is then dried under vacuum to remove moisture, critical for the insulation strength.'],
      ['Tanking and oil', 'The active part is placed in the tank, bushings, tap-changer and fittings are installed, and the unit is filled under vacuum with degassed, dry oil.'],
      ['Testing', 'Routine tests (ratio, resistance, no-load and load loss, impedance, insulation, withstand) are run on every unit; type and special tests validate the design.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'insulation-materials', 'tank-and-mechanical', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'dry-type-vs-oil-filled', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'Dry-Type vs Oil-Filled Transformers: Which to Choose?',
    question: 'Dry-type vs oil-filled transformer — which is better?',
    quick: 'Oil-filled transformers are cooled and insulated by mineral oil or ester, are higher-rated and more efficient but need a fire-capture/containment and oil management. Dry-type transformers use air, cast resin or aramid insulation with no oil, making them fire-safe, low-maintenance and ideal for indoor, underground and fire-sensitive locations, but generally for lower ratings and larger sizes.',
    sections: [
      ['Oil-filled', 'Good for large power and distribution ratings, high efficiency and long life, but require oil quality management, fire containment and occasionally a breather/conservator.'],
      ['Dry-type', 'No oil, so fire-safe, low maintenance, no leak or environmental risk, — but at larger footprint and generally lower maximum rating, with higher-class insulation (B/F/H).'],
      ['Choosing', 'Pick oil-filled where rating, efficiency and installed cost dominate and the fire risk is managed; choose dry-type or ester for indoor, underground, tunnel, data-centre or fire-safety-critical applications.'],
    ],
    refs: ['IEC 60076-11 (dry-type)', 'IEC 60076-1'],
    comps: ['transformer-cooling', 'insulation-materials'], types: ['DRY', 'DT'],
  },
  {
    slug: 'transformer-overloading', topic: 'Applications', level: 'Intermediate', minutes: 6,
    title: 'Can You Overload a Transformer? (Loading Guide)',
    question: 'How much can a transformer be overloaded?',
    quick: 'A transformer can be safely loaded above its nameplate rating only within defined thermal limits and for limited periods, because the winding hottest-spot temperature is the binding constraint. The loading guide (IEC 60076-7) gives allowed overloads for normal and emergency conditions based on the initial load, ambient temperature, transformer size category and type of duty. For non-thermally upgraded paper, each 6 K over the 98 °C reference hot-spot roughly doubles the ageing rate (IEC 60076-7). IEC 60076-7:2018 sets maximum hot-spot and top-oil temperatures for normal cyclic, long-time emergency and short-time emergency loading; take the values for your case from the current edition of the standard.',
    sections: [
      ['The binding limit', 'The winding hottest-spot temperature limits the load. Exceeding the design temperature rise accelerates insulation aging and risks moisture release or a failure.'],
      ['Normal vs emergency loading', 'IEC 60076-7:2018 gives separate current and temperature limits for normal cyclic loading, long-time emergency loading and short-time emergency loading, by transformer size category; the higher categories allow higher hot-spot temperatures for shorter times. Use the values in the current edition rather than a summary. The allowed current also depends on the initial load, the ambient temperature and the cooling.'],
      ['Practical rule', 'Do not overload without checking the loading guide, the design, the oil/winding temperature and whether the fans/pumps are running. Trending the hottest-spot temperature is the safe way to decide.'],
    ],
    refs: ['IEC 60076-7:2018 (loading guide)', 'IEEE C57.91-2025 (loading guide)'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'oltc-operation', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'How Does an On-Load Tap-Changer (OLTC) Work?',
    question: 'How does an on-load tap changer work?',
    quick: 'An on-load tap-changer (OLTC) changes the transformer ratio without interrupting load by using a diverter switch (or vacuum interrupter) and a transition impedance to bridge between tap positions while current flows. A motor drive and control select the position, and a selector moves the connection between the winding tappings. OLTCs are essential for holding the secondary voltage within limits under varying load.',
    sections: [
      ['The principle', 'To change taps under load, the current must never be interrupted and adjacent tap contacts must never be shorted by a circulating current; a transition resistor (or reactor) and a diverter bridge the gap.'],
      ['Construction', 'The OLTC has a tap selector, a diverter switch (oil or vacuum) and a motor-drive mechanism; the diverter switch sits in its own oil compartment, while the tap selector is usually in the main-tank oil. The control selects the position and stops at the correct tap.'],
      ['Maintenance', 'OLTC contact wear and oil condition are a significant cause of transformer faults (tap-changers were about a quarter of major failures in substation transformers in CIGRE TB 642), so oil testing (acetylene) and periodic contact/maintenance are essential.'],
    ],
    refs: ['IEC 60214 (tap-changers)', 'IEC 60076-1'],
    comps: ['on-load-tap-changers', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'why-transformer-lead-times', topic: 'Procurement', level: 'Intermediate', minutes: 6,
    title: 'Why Are Transformer Lead Times So Long?',
    question: 'Why do transformers have such long lead times?',
    quick: 'Transformer lead times have extended because demand from grid hardening, renewables, data centres and the energy transition outpaces OEM capacity, and because key materials — grain-oriented electrical steel, large copper, pressboard/insulation and bushings — are themselves in short supply. Large power transformers have long lead times, often more than a year; check a dated source for current figures.',
    sections: [
      ['Supply and demand', 'Load growth from data centres, electric vehicles and renewabless, plus ageing-grid replacement, has pushed order books out. Lead times for large units have lengthened in recent years (see the dated sources listed below).'],
      ['Material bottlenecks', 'Grain-oriented electrical steel (CRGO), high-grade copper, pressboard, aramid and bushings are constrained, so even with factory capacity the material chain limits output.'],
      ['What buyers can do', 'Order early, lock capacity, be flexible on specification, consider multiple sources and regional assembly, and explore refurbishment/replacement or surplus to bridge the gap.'],
    ],
    refs: ['IEC 60076-1 (design context)', 'Industry lead-time reporting'],
    comps: ['conductors-and-core', 'insulation-materials', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'duval-triangle', topic: 'Diagnostics', level: 'Advanced', minutes: 6,
    title: 'How Is a Duval Triangle Used to Diagnose a Transformer?',
    question: 'How does the Duval triangle diagnose a transformer fault?',
    quick: 'The Duval triangle (Triangle 1) plots the three hydrocarbon fault gases — methane (CH4), ethylene (C2H4) and acetylene (C2H2) — as percentages on a triangular map, and the area the point falls in indicates the fault type: partial discharge, thermal faults of rising temperature, or electrical (arcing) faults. It is a simple, widely used diagnostic tool alongside certain gas ratios.',
    sections: [
      ['The method', 'Take the relative percentages of CH4, C2H4 and C2H2 from the DGA (normalising these three to 100%), then plot on the Duval triangle. The region identifies the fault category.'],
      ['What the zones mean', 'Low-energy zones point to partial discharge; mid zones to thermal faults (hot spots, overheating, cellulose); high-acetylene zones to electrical arcing. For thermal faults, the zones T1 (< 300 °C), T2 (300–700 °C) and T3 (> 700 °C) indicate the temperature band.'],
      ['Using it with other tools', 'The triangle is a fast classification, but it should be combined with the gas ratios (IEC 60599 ratios, Rogers, Doernenburg, and the Duval Pentagon), the rate of change, and oil/insulation tests to build a complete picture.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'fra-test', topic: 'Testing', level: 'Advanced', minutes: 6,
    title: 'What Is a Frequency Response Analysis (FRA) Test?',
    question: 'What is a frequency response analysis (FRA) test on a transformer?',
    quick: 'Sweep frequency response analysis (SFRA) measures the transformer winding impedance (or transfer function) over a wide frequency band and compares the response to a baseline or to factory data. Changes in the response indicate deformation, displacement or core movement from short-circuit or transport forces. It is a sensitive diagnostic for mechanical integrity.',
    sections: [
      ['What it measures', 'The test applies a swept voltage and records the response of the winding network, which depends on the capacitance and inductance — hence the geometry — of the windings. A healthy unit has a characteristic, repeatable response.'],
      ['Why it is used', 'It detects winding deformation (axial/radial), displaced conductors, core and clamping problems and loose connections, which are hard to see with conventional tests.'],
      ['Interpreting', 'Compare the trace against the reference (factory or previous). Deviations, typically at specific resonant frequencies, localise the change and help decide whether the deviation is significant.'],
    ],
    refs: ['IEEE C57.149 (FRA guide)', 'IEC 60076-1'],
    comps: ['protection-monitoring', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'concentric-vs-disc-windings', topic: 'Design', level: 'Intermediate', minutes: 6,
    title: 'Layer vs Disc Transformer Windings: What Is the Difference?',
    question: 'What is the difference between layer and disc windings?',
    quick: 'In a core-type transformer all windings are concentric cylinders on the limb; they differ in how the turns are arranged. A layer winding has the turns wound axially along the cylinder in one or more layers; a disc winding has the turns wound as a series of horizontal discs (or coils) connected in series. Layer windings are simple and robust for smaller units and give high impulse strength; disc windings are common for larger HV units where the axial current distribution and impulse response must be controlled.',
    sections: [
      ['Layer winding', 'The winding is wound as continuous layers along the core. It is mechanically simple, forgiving, and often used for LV windings and moderately sized HV windings, with good impulse strength when correctly designed.'],
      ['Disc winding', 'The winding is a series of disc-shaped coils stacked axially. It allows a controlled radial distribution of inter-turn voltage and is well-suited to large HV and very high-voltage units, though it needs careful clamping against axial forces.'],
      ['Choosing', 'The choice depends on the voltage rating, impulse requirement, short-circuit duty and the design philosophy; both are proven, and the manufacturer optimises for the specific transformer.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'wound-core-vs-stacked', topic: 'Manufacturing', level: 'Beginner', minutes: 5,
    title: 'Wound Core vs Stacked (Laminated) Transformer Core?',
    question: 'What is the difference between a wound core and a stacked core?',
    quick: 'A stacked core is built from flat, pre-cut laminations assembled to form the limb and yoke; a wound core is made by winding a continuous strip of grain-oriented steel into a closed loop and cutting/forming it. Wound cores give better flux alignment and lower loss but are mainly used for smaller distribution transformers, while stacked cores are used for larger units.',
    sections: [
      ['Stacked core', 'Pre-cut laminations (E and I shapes, or mitred pieces) are stacked and clamped. It is flexible in shape and size, and used for a wide range including large power transformers.'],
      ['Wound core', 'A long strip of steel is wound into a loop and then cut and reassembled, giving excellent grain alignment and low loss and magnetising current. It suits smaller, mass-produced distribution transformers and some special designs.'],
      ['Trade-offs', 'Wound cores are efficient and low-loss but harder to make in very large sizes; stacked cores scale up and are easier to transport and assemble for EHV power transformers.'],
    ],
    refs: ['IEC 60404 (magnetic steel)', 'IEC 60076-1'],
    comps: ['conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'iec-vs-ieee', topic: 'Standards', level: 'Beginner', minutes: 5,
    title: 'IEC vs IEEE Transformer Standards: What Is the Difference?',
    question: 'What is the difference between IEC and IEEE transformer standards?',
    quick: 'IEC (International Electrotechnical Commission, e.g. IEC 60076) is the international standard widely used in Europe, Asia, Africa and much of the world. IEEE (e.g. IEEE C57) is the North American standard, with its own ratings, 60 Hz basis and test and design conventions. They overlap substantially but differ in temperature rise, impedance bases, loading and terminology, so choose one and specify it',
    sections: [
      ['Coverage', 'IEC 60076 is the global power-transformer series; IEEE C57 is the North American equivalent. Both cover ratings, design and testing but with different defaults.'],
      ['Key differences', 'IEEE uses 60 Hz as the base, defines temperature rise at 65 C (and 55/65 C options), with its own BIL and test levels; IEC uses 50 Hz commonly and its own temperature-rise limits (IEC 60076-2). Vector groups, impedance tolerances and cooling codes also differ.'],
      ['What to do', 'Specify the standard explicitly (e.g. IEC 60076-1 and -2, or IEEE C57.12.00) and note the parameters that differ, so the design, tests and acceptance are unambiguous.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'k-factor-transformers', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'What Is the K-Factor for a Transformer?',
    question: 'What is the K-factor rating of a transformer?',
    quick: 'The K-factor (a nameplate rating on distribution transformers) quantifies the harmonic content a transformer can handle. Nonlinear loads (VFDs, rectifiers, IT) draw a current with significant harmonics, which raises the winding eddy-current loss; a K-rated transformer is designed with lower winding eddy loss so it can supply its full nameplate kVA to a load of that K-factor without derating; a standard (K-1) unit on the same load would need derating (IEEE C57.110).',
    sections: [
      ['Why harmonics matter', 'Nonlinear loads produce harmonic currents that flow in the windings and cause additional eddy-current and stray losses. A transformer rated for a pure sine (K-1) may overheat on such a load.'],
      ['The K-factor', 'It is a rating describing the harmonic spectrum the transformer can serve: K-1 for a sine wave, K-4, K-9, K-13 and up for increasingly distorted, high-eddy-load currents. It is derived from the harmonic current spectrum.'],
      ['When it is used', 'For data centres, VFD-driven motors, industrial rectifiers and similar nonlinear loads, a K-rated (often dry-type) transformer is specified to avoid derating and overheating.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'transformer-cooling'], types: ['DT', 'DRY'],
  },
  {
    slug: 'winding-current-transformer', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Is a Winding CT (Bushing CT)?',
    question: 'What is a winding or bushing current transformer?',
    quick: 'A bushing CT is a current transformer mounted around the bushing (or the winding lead) of a power transformer. It senses the current without breaking the circuit and feeds the protection (differential, overcurrent) and metering relays. Multiple cores can provide different ratios for protection and metering.',
    sections: [
      ['What it does', 'It reproduces, at a smaller current, the primary current for relays and meters. Being fitted around the bushing, it is compact and needs no separate primary conductor.'],
      ['Use in protection', 'Differential protection compares bushing CTs on the HV and LV windings to detect internal faults; overcurrent protection uses them for back-up and protection.'],
      ['Considerations', 'Accuracy class, ratio, burden and saturation behaviour matter so the CT does not saturate within its accuracy-limit factor and does not misoperate the protection.'],
    ],
    refs: ['IEC 61869-2:2012 (current transformers)', 'IEEE C57.13-2016'],
    comps: ['transformer-bushings', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'traction-transformer', topic: 'Applications', level: 'Intermediate', minutes: 6,
    title: 'What Is a Traction Transformer?',
    question: 'What is a traction transformer and why is it different?',
    quick: 'A traction transformer supplies railway traction systems, either on-board the locomotive (an auxiliary and sometimes traction transformer) or in the trackside substation that steps the grid voltage down to the catenary voltage (e.g. 25 kV, 15 kV or 750 V DC). It must handle vibration, frequent load cycles, reduced space and fire-safe requirements, and be robust in a demanding environment.',
    sections: [
      ['Trackside vs on-board', 'Trackside traction transformers convert the utility voltage to the catenary voltage at the substation; on-board transformers (on rail vehicles) supply the drives and auxiliary loads and are subject to severe vibration and space limits.'],
      ['Design demands', 'They need a ruggedised construction for vibration, dust and temperature; often dry-type or ester-filled for fire safety; and they handle high, rapidly varying loads with frequent starts and stops.'],
      ['Standards', 'Rail projects add specific traction and fire-safety requirements in addition to the IEC/utility rules and the local grid interface.'],
    ],
    refs: ['IEC 60076-1', 'Rail traction standards'],
    comps: ['insulation-materials', 'transformer-bushings', 'transformer-cooling'], types: ['DRY', 'PT'],
  },
  {
    slug: 'scott-transformer', topic: 'Applications', level: 'Advanced', minutes: 5,
    title: 'What Is a Scott Transformer?',
    question: 'What is a Scott transformer connection?',
    quick: 'A Scott transformer (Scott connection) uses two single-phase transformers, connected in a T, to convert a three-phase supply into a balanced two-phase supply, or vice versa. The two units are wound with a specific 50% and 86.6% tapping arrangement so the two-phase outputs are in quadrature. It is used in some traction, special loads and older conversion schemes.',
    sections: [
      ['The connection', 'Two transformers, a main and a teaser, are connected so the teaser is fed from a mid-tap of the main. With the correct windings the three-phase inputs produce a balanced two-phase (or two-phase to three-phase) output.'],
      ['Where it is used', 'Historically for two-phase-to-three-phase conversion, in some traction systems and specialised industrial loads, though less common today.'],
      ['Why it matters', 'It teaches the principles of three-phase-to-two-phase conversion and is still specified in certain niche applications where a two-phase supply or a phase split is needed.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core'], types: ['PT'],
  },
  {
    slug: 'reserve-transformer', topic: 'Grid', level: 'Intermediate', minutes: 5,
    title: 'What Is a Reserve (Spare) Transformer?',
    question: 'What is a reserve transformer and why keep one?',
    quick: 'A reserve (spare) transformer is an identical, off-line unit kept to replace a failed or offline transformer quickly, minimising outage. Utilities and large plants keep spares for critical units, especially at the transmission level where lead times are long. The spare is stored, protected and periodically tested so it is ready to be energised.',
    sections: [
      ['Its purpose', 'Transformer failures can take months to repair or replace, so a spare dramatically cuts the outage. It is especially valuable for large, critical, long-lead transformers.'],
      ['How it is managed', 'The spare is stored under controlled conditions (dry, clean, protected), with its oil and insulation maintained, periodically inspected and tested so it is available at short notice.'],
      ['Why now', 'With lead times of years, keeping a spare is increasingly a prudent part of critical-asset management.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'vpi-processing', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'What Is VPI (Vacuum Pressure Impregnation)?',
    question: 'What is VPI processing of a transformer?',
    quick: 'VPI (vacuum pressure impregnation) is a process that infuses the insulation of a winding (often dry-type) with a liquid resin by applying a vacuum to remove air and then pressure to drive the resin into the insulation. After curing, the winding is compact, sealed and moisture-resistant, with high mechanical and dielectric strength — common for VPI dry-type transformers.',
    sections: [
      ['The process', 'The winding is placed in a tank, a vacuum is applied to evacuate air and moisture, then the resin is introduced under pressure so it penetrates the insulation and fills the voids, and finally the unit is drained and cured (often with heat).'],
      ['What it achieves', 'VPI yields a dense, void-free, moisture-resistant insulation system with improved dielectric, mechanical and thermal performance.'],
      ['Applications', 'It is used for dry-type transformers, motors and reactors, and is an alternative to cast-resin where a robust, impregnated insulation system is needed.'],
    ],
    refs: ['IEC 60076-11 (dry-type)', 'IEC 60076-1'],
    comps: ['insulation-materials', 'conductors-and-core'], types: ['DRY', 'DT'],
  },
  {
    slug: 'induced-voltage-test', topic: 'Testing', level: 'Intermediate', minutes: 5,
    title: 'What Is an Induced Voltage Test (IVT)?',
    question: 'What is an induced voltage (overvoltage) test on a transformer?',
    quick: 'The induced voltage (or induced overvoltage) test applies a higher-than-rated frequency and voltage to the winding to stress the insulation between turns and between windings without over-exciting the core. It verifies the turn-to-turn and winding-to-winding insulation. It is performed alongside the separate-source AC (applied-voltage) withstand test; very-low-frequency (VLF) testing is a cable technique, not a transformer factory test. For Um > 72.5 kV IEC 60076-3:2013 combines the induced test with a partial-discharge measurement (IVPD) at a one-hour level of 1.58 Ur/√3.',
    sections: [
      ['Its purpose', 'It proves the insulation between turns, discs and windings is adequate, which the applied-voltage test (between windings and ground) does not fully cover.'],
      ['How it is done', 'A higher-frequency voltage (so the flux stays in range) is applied to one winding with the other open or grounded as specified, inducing a test voltage across the winding that stresses the internal insulation.'],
      ['What it catches', 'It catches inter-turn weak points, partial discharge and defects in the internal insulation system that could cause a winding failure in service.'],
    ],
    refs: ['IEC 60076-3 (dielectric tests)', 'IEEE C57.12.90'],
    comps: ['insulation-materials', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-bushing-failure', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'Why Do Transformer Bushings Fail?',
    question: 'What causes a transformer bushing to fail?',
    quick: 'Bushing failures are a significant share of major transformer failures (CIGRE TB 642). They come from moisture ingress and contamination, internal partial discharge, insulation aging, overheating at the connections, and mechanical or voltage stress. Because a bushing failure can flash over to the tank or explode, condition monitoring (capacitance and tan-delta) and power-factor testing on the bushing are critical.',
    sections: [
      ['Common causes', 'Moisture and contamination lower the insulation strength; a degraded or delaminated paper/resin core leads to partial discharge and thermal runaway; poor connections overheat; and voltage surges or mechanical stress can initiate breakdown between the grading layers of the core.'],
      ['Why it is dangerous', 'Unlike some faults, a bushing failure can be sudden and energetic, and the porcelain or composite housing can shatter, causing a tank rupture or a fire.'],
      ['Detection and prevention', 'Monitor bushing capacitance and power factor (tan-delta) via the test tap — a rising value indicates moisture or contamination. Regular tan-delta, IR/thermography and PD testing catch problems before failure.'],
    ],
    refs: ['IEC 60137 (bushings)', 'IEEE C57.19.00'],
    comps: ['transformer-bushings', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-overheating', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'What Causes a Transformer to Overheat?',
    question: 'What causes transformer overheating?',
    quick: 'Transformer overheating is most often due to overloading beyond the design thermal limit, a loss or failure of cooling (fan or pump, blocked radiators, low oil or a faulty pump), high ambient temperature, low oil level, or poor oil flow from a sticky valve or sludge. Once the hottest-spot temperature rises too far, the insulation ages rapidly and can fail.',
    sections: [
      ['Load and cooling', 'Running above nameplate without the corresponding cooling (ONAN/ONAF/OFAF) raises the winding and oil temperature. A failed fan or pump, blocked radiator, or a low oil level removes the designed cooling.'],
      ['System and environment', 'High ambient temperature derating, convector blockage, and internal sludge or poor oil flow all reduce the effective cooling or raise the loss.'],
      ['Consequence', 'For non-thermally upgraded paper, each extra 6 K above the 98 °C reference hot-spot roughly doubles the ageing rate (IEC 60076-7), and prolonged overheating can release moisture and lead to a thermal or electrical failure.'],
    ],
    refs: ['IEC 60076-2 (temperature rise)', 'IEC 60076-7 (loading guide)'],
    comps: ['transformer-cooling', 'protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-aging', topic: 'Insulation', level: 'Intermediate', minutes: 6,
    title: 'How Does Transformer Insulation Age?',
    question: 'How does transformer insulation age and what is its life?',
    quick: 'Cellulose insulation ages by thermal, chemical and moisture-driven degradation. Heat, oxygen and water break the paper polymer chains, reducing the degree of polymerisation (DP) and mechanical strength, and releasing water, acids and carbon gases (CO, CO2). Aging is accelerated by high temperature, moisture and acidity, and the end-of-life point is typically set at a DP of about 200-250.',
    sections: [
      ['The reactions', 'Thermal aging breaks the cellulose chains; hydrolysis (with water) and oxidation (with oxygen) accelerate it. The products — water, acids, CO and CO2 — in turn further accelerate aging and lower the dielectric strength.'],
      ['How it is measured', 'The degree of polymerisation (DP) of a paper sample indicates its strength; furan compounds in the oil indicate paper aging. A DP near 200-250 is a common replacement criterion.'],
      ['Practical life', 'The insulation life is a temperature-dependent exponential: modest temperature reductions dramatically extend it. Keeping the unit cool, dry and free of oxygen extends the life.'],
    ],
    refs: ['IEC 60076-7', 'IEEE C57.104'],
    comps: ['insulation-materials', 'oil-fluids-preservation', 'transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'aromatic-paper-insulation', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Is Aromatic (Aramid) Paper Insulation?',
    question: 'What is aramid / aromatic paper insulation and when is it used?',
    quick: 'Aramid (aromatic polyamide, e.g. Nomex) paper is a high-temperature, high-strength insulation used where a higher thermal class or better mechanical/thermal endurance is needed than standard kraft paper — for example in dry-type and high-class transformers, and in the hottest spots of a liquid-filled unit. It is class H (180 C) capable and very tough.',
    sections: [
      ['What it is', 'Aramid paper is made from aromatic polyamide fibres and is supplied in various grades and thicknesses. It has excellent thermal (class H, 180 C) and mechanical properties.'],
      ['Where it is used', 'Dry-type transformers and high-temperature insulation, and in liquid-filled units at the hottest spots, on lead exits, and where higher mechanical strength is needed.'],
      ['Trade-off', 'It is more expensive than kraft or pressboard but allows a higher operating temperature and longer life, so it pays off where load and temperature are high.'],
    ],
    refs: ['IEC 60076-11 (dry-type)', 'IEC 60085 (thermal classification)'],
    comps: ['insulation-materials'], types: ['DRY', 'DT'],
  },
  {
    slug: 'transformer-vector-groups', topic: 'Design', level: 'Beginner', minutes: 5,
    title: 'What Are Transformer Vector Groups (e.g. Dyn11, YNd1)?',
    question: 'What is a transformer vector group (Dyn11, YNd1)?',
    quick: 'The vector group describes the HV and LV winding connections and their phase relationship. The capital letters give the HV winding (D=delta, Y=star/wye, Z=zigzag), the lowercase the LV winding, and the number gives the phase shift in 30-degree steps (e.g. Dyn11 means delta-HV, star-LV plus an 11 o’clock position, i.e. the LV leads the HV by 30° (a 330° lag)). It determines how transformers can be paralleled and the third-harmonic/neutral behaviour.',
    sections: [
      ['Reading the code', 'The first letter is the HV winding connection, the second the LV winding, and the number the phase displacement of the LV relative to the HV (in 30-degree increments on a clock face). A third letter may indicate a tertiary winding.'],
      ['Why it matters', 'Parallel operation requires matching vector groups and phase shift; the connection also affects the neutral, grounding and third-harmonic current.'],
      ['Common groups', 'Dyn11 and Dyn5 (delta-HV, star-LV) are common for distribution; YNd1 and YNd11 (star HV, delta LV) for power and generator step-up; a tertiary is written separately, e.g. YNyn0+d; YNy0 for a star-star with no phase shift.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-inrush-current', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'What Is Transformer Inrush Current?',
    question: 'What is transformer inrush current and why does it happen?',
    quick: 'Magnetising inrush is the large, decaying current that flows when a transformer is energised, caused by the sudden build-up of flux in the core. It can be many times the rated current (often 8-12x, more for large or weakly damped units) and contains a strong second harmonic and DC component. It can stress the transformer and, if not filtered, trip the differential protection.',
    sections: [
      ['Why it occurs', 'On energisation the flux in the core is determined by the voltage and the residual flux from the last de-energisation. If the residual flux has the same polarity as the flux change the applied voltage demands (worst when switching near a voltage zero), the peak flux can approach twice the normal peak plus the residual flux, so the core saturates and draws a very large magnetising current.'],
      ['Its shape', 'The current is initially high, decays over several cycles or seconds, is asymmetric (DC offset), and is rich in the second harmonic and harmonics.'],
      ['Handling it', 'Differential protection is usually given a harmonic (often second-harmonic) restraint or a time delay to avoid a false trip on inrush. The inrush is a normal, non-fault condition.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['conductors-and-core', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-ferroresonance', topic: 'Grid', level: 'Advanced', minutes: 6,
    title: 'What Is Ferroresonance in a Transformer?',
    question: 'What is ferroresonance and why is it dangerous?',
    quick: 'Ferroresonance is a non-linear resonance between a transformer (or its magnetising inductance) and the network capacitance (typically cable capacitance), which can produce sustained overvoltages and overcurrents far above normal. It is caused by the saturation of the transformer core and occurs under certain system configurations, energising sequences, or faults — and can damage the transformer, arresters and other equipment.',
    sections: [
      ['How it occurs', 'A series or parallel resonance forms between the transformer (non-linear inductance) and the line/cable capacitance. Under certain conditions — e.g. a cable with a transformer open or a particular breaker sequence — the voltage is not limited by linear analysis and can jump.'],
      ['Symptoms', 'Severe, sometimes chaotic overvoltages and overcurrents, audible noise, and possible excessive currents that overheat the transformer or damage arresters.'],
      ['Prevention', 'Avoid unfavourable configurations, use proper switching sequences, consider resistive loading, surge arresters and, where needed, a ferroresonance study.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-storage', topic: 'Field Service', level: 'Beginner', minutes: 5,
    title: 'How Should a Transformer Be Stored?',
    question: 'How should a spare transformer be stored?',
    quick: 'A stored transformer must be kept dry, clean and protected: stored on jacks or skids in a dry, ventilated, weather-protected place, with the oil level maintained, the breather kept dry/connected, the bushings covered, and desiccant replaced as needed. Periodic inspection and dielectric/DGA checks keep the spare ready, since moisture and contamination damage the insulation over time.',
    sections: [
      ['Placement', 'Store on a hard, level base (jacks/skids), under cover and away from heat and vibration; keep the tank protected and the bushings and fittings covered.'],
      ['Oil and breather', 'Maintain the correct oil level, keep the conservator and breather functional, and replace the desiccant when it changes colour so moisture does not enter.'],
      ['Periodic checks', 'Inspect for leaks and rust, and periodically check the oil level, moisture and dissolved gas so the spare is ready to energise at short notice.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-transport-handling', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Should a Transformer Be Transported and Handled?',
    question: 'What must be considered when transporting a large transformer?',
    quick: 'Large transformers are transported with the tank either full or under vacuum/nitrogen, on a specialised transport frame or flatbed or barge, with impact and inclination recorders to detect rough handling. Shock, vibration, excessive tilt and humidity must be managed, and the unit inspected (and often the DGA/oil tested) on arrival before it is lifted into place.',
    sections: [
      ['Transport method', 'The unit travels by road, rail or barge depending on size, often on a special low-loader with a transport frame. Shipment may be oil-filled or with the tank under vacuum/nitrogen for very large units.'],
      ['Monitoring', 'Impact and tilt recorders are fitted so any excessive shock or inclination is detected, and the unit must be kept within the manufacturer tilt and handling limits.'],
      ['On arrival', 'Inspect for transit damage, oil leaks and moisture ingress; record the impact history; and perform insulation/DGA checks before installation and commissioning.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'insulation-coordination', topic: 'Standards', level: 'Advanced', minutes: 6,
    title: 'What Is Insulation Coordination?',
    question: 'What is insulation coordination in a power system?',
    quick: 'Insulation coordination is the selection of the insulation levels of equipment so they withstand the system and surge voltages with the right margin, and so surge arresters and protection operate to protect the most expensive equipment. It matches Basic Insulation Level (BIL) to the expected overvoltage, using arresters to clamp surges and choosing BIL so a flashover (if any) occurs at a cheap, replaceable point rather than at a transformer.',
    sections: [
      ['The idea', 'You choose the insulation strength (BIL) of equipment so it survives the normal and switching voltage, and the clearances, so that any surge is diverted by arrester protection before it threatens the asset. The cost rises with BIL, so the design balances cost and risk.'],
      ['How it works', 'Arresters limit the surge voltage to a value below the equipment BIL, with a margin; the BIL increases with system voltage. Coordination ensures the BIL of the transformer (or bushing) is above the protective level of the arrester. A transformer at a given system voltage has a defined BIL and test levels. It is given as e.g. 110 kV system, 550 kV BIL.'],
      ['Applied and induced tests', 'The applied (power-frequency) test proves the insulation to earth and between windings; the induced test proves the inter-turn insulation. Both are specified with the insulation level.'],
      ['Why it matters', 'It prevents insulation failure from lightning or switching surges and ensures that, if a failure does occur, it is at a location and component that is cheaper and safer to replace.'],
    ],
    refs: ['IEC 60071 (insulation coordination)', 'IEC 60076-3', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'core-vs-shell-type', topic: 'Design', level: 'Beginner', minutes: 5,
    title: 'What Is the Difference Between a Core-Type and Shell-Type Transformer?',
    question: 'What is the difference between a core-type and a shell-type transformer?',
    quick: 'In a core-type transformer the windings surround the limbs of the core; in a shell-type transformer the core surrounds the windings. Core-type is simpler, common and easier to repair, with the windings on the core limbs. Shell-type has the core magnetically surrounding the windings, giving good mechanical strength, lower leakage reactance and better impulse response, and is often used for large power and furnace transformers.',
    sections: [
      ['Core-type', 'The core is a simple frame (usually a 3-limb) and the coils are placed on the limbs, with the flux returning through the yokes. It is the most common and easiest to build, test and repair.'],
      ['Shell-type', 'The core wraps around the windings, forming a shell, so the windings are enclosed and more mechanically robust; the flux distribution is better controlled, giving lower leakage and good overload performance.'],
      ['Choosing', 'Core-type is standard for distribution and most power transformers; shell-type is used for large, high-reliability and some specialty units where the better short-circuit and impulse performance matters.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-noise', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'What Determines a Transformer Noise Level?',
    question: 'What causes transformer noise and how is it reduced?',
    quick: 'Transformer noise is dominated by the magnetostriction of the core (the core vibrates with each magnetisation cycle) plus the noise from the cooling fans and pumps. The sound level depends on the flux density, core material, construction, load and cooling, and is reduced by using low-magnetostriction (e.g. high-permeability grain-oriented) steel, a lower flux density, step-lap joints, better clamping and acoustic enclosures. Lower loss does not by itself mean lower noise; amorphous cores are generally not quieter. Standards specify a maximum noise level.',
    sections: [
      ['Sources of noise', 'Core magnetostriction is the main source at about 100-120 Hz and its harmonics; the cooling fans and oil pumps add broadband and tonal noise.'],
      ['How it is reduced', 'Use a lower magnetostriction core material, run at lower flux density, use better core and tank construction, and add sound enclosures or barriers near the site.'],
      ['Standards and rating', 'IEC 60076-10 sets sound-level tests. Transformers are rated for the connected network and local noise limits, so a noise-level limit is often specified.'],
    ],
    refs: ['IEC 60076-10 (sound level)', 'IEEE C57.12.90'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'core-loss-hysteresis-eddy', topic: 'Design', level: 'Intermediate', minutes: 6,
    title: 'What Are Hysteresis and Eddy Current (Core) Losses?',
    question: 'What are hysteresis and eddy current losses?',
    quick: 'Hysteresis loss is the energy lost in repeatedly magnetising and demagnetising the core each cycle; eddy current loss is the energy lost to circulating currents induced in the core laminations. Both depend on the material and the flux density and voltage/frequency, and are the major part of the no-load (iron) loss. They are reduced by using grain-oriented or amorphous steel and thin, insulated laminations.',
    sections: [
      ['Hysteresis loss', 'It is proportional to the area of the hysteresis loop of the core material, so it depends on the material and the peak flux density. Lower coercivity steel (grain-oriented) reduces it.'],
      ['Eddy current loss', 'Each alternating flux induces circulating currents in the core; they are reduced by using thin laminations with insulating coating between them and by choosing a low-loss material. Eddy loss scales with frequency squared and flux squared.'],
      ['Practical effect', 'Together they make up the no-load loss that is present whenever the unit is energised. Reducing them improves efficiency and lowers the running cost, which is why better core steel is worth the extra cost.'],
    ],
    refs: ['IEC 60404 (magnetic steel)', 'IEC 60076-1'],
    comps: ['conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'temperature-rise-test', topic: 'Testing', level: 'Intermediate', minutes: 6,
    title: 'What Is a Transformer Temperature Rise Test?',
    question: 'What is a temperature rise test on a transformer?',
    quick: 'A temperature rise (heat run) test confirms the transformer can carry its rated load without exceeding the specified oil and winding temperature rise. The transformer is loaded (or run at the equivalent loss) until the temperatures stabilise, then the oil and winding, and hottest-spot temperatures are measured and compared against the limits (e.g. IEEE C57.12.00: 65 K average winding; IEC 60076-2:2011 Table 1: 60 K top oil and 65 K average winding for liquid-immersed units). It verifies the cooling design.',
    sections: [
      ['What it proves', 'It verifies that the cooling system can hold the oil and winding temperature rise within the design limit at the rated (or specified) load.'],
      ['How it is run', 'The transformer is loaded to give the rated loss (often by running at rated current, or by a short-circuit back-to-back heat run), and the temperatures are read once they stabilise. The winding temperature is derived from resistance change and the hottest-spot from the design gradient.'],
      ['Why it matters', 'It validates the cooling, confirms the insulation is within its thermal class, and is a type test that establishes the allowed loading.'],
    ],
    refs: ['IEC 60076-2 (temperature rise)', 'IEEE C57.12.90'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'lightning-impulse-test', topic: 'Testing', level: 'Intermediate', minutes: 6,
    title: 'What Is a Lightning Impulse Test?',
    question: 'What is a lightning impulse test on a transformer?',
    quick: 'A lightning impulse test applies a standard 1.2/50 microsecond voltage surge to the transformer winding to prove the insulation can withstand a lightning surge. It is a type test, and a routine test for Um > 72.5 kV (IEC 60076-3:2013). Full-wave (and, for higher voltages, chopped-wave) impulses are applied, and the insulation must not flash over or show a breakdown. It verifies the insulation coordination and the BIL.',
    sections: [
      ['The standard wave', 'A 1.2/50 us lightning impulse (rise time 1.2 us, time to half-value 50 us) is the standard. The full wave is always applied; the chopped wave (cut by a gap) is added for higher-voltage units (in IEC 60076-3:2013 it is included for Um > 170 kV and otherwise by agreement).'],
      ['What it verifies', 'It proves the insulation (especially between turns and windings, and at the BIL) can survive a lightning surge without a flashover or insulation breakdown.'],
      ['Why it matters', 'It confirms the insulation coordination with the arresters and the system overvoltage, so the transformer does not fail on a surge in service.'],
    ],
    refs: ['IEC 60076-3 (dielectric tests)', 'IEEE C57.12.90'],
    comps: ['insulation-materials', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'insulation-resistance-test', topic: 'Testing', level: 'Beginner', minutes: 5,
    title: 'What Is an Insulation Resistance (IR / Megger) Test?',
    question: 'What is an insulation resistance test on a transformer?',
    quick: 'An insulation resistance (IR) test, run with an insulation-resistance tester (megger), measures the DC insulation resistance between windings and between windings and earth, and its ratio to detect moisture, contamination and a weakened insulation. The values are compared over time and against the absorption ratio (PI or DAR) to judge the condition.',
    sections: [
      ['What it does', 'A DC voltage is applied and the leakage current measures the insulation resistance. Low resistance indicates moisture, contamination or a weak path; a rising value with time is a good sign.'],
      ['Testing winding to earth and winding to winding', 'Both are measured, and the results (and the polarisation index) help distinguish a dry, sound insulation from a moist or contaminated one.'],
      ['Interpretation', 'Compare against the manufacturer or a baseline and use the trend. A sudden drop, or a low polarisation index, points to moisture or a developing defect.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-core-build', topic: 'Manufacturing', level: 'Intermediate', minutes: 6,
    title: 'How Is a Transformer Core Built?',
    question: 'How is a transformer core built and stepped?',
    quick: 'A transformer core is built from grain-oriented electrical steel strip, cut into mitred, stepped laminations and stacked (or wound) to form the magnetic circuit with a specified cross-section and step. The laminations are insulated from each other, clamped and the flux density and losses kept within design. The step (or build) and the mitre increase performance.',
    sections: [
      ['Cutting', 'The grain-oriented steel strip is slit and cut to length (sheared) into core plates with mitred corners so the flux aligns with the grain direction and the yoke joints are tight.'],
      ['Building / stacking', 'The plates are stacked (or wound into a loop for a wound core) with a stepped cross-section to fill the coil-window area, with the laminations insulated from each other to limit eddy currents.'],
      ['Clamping and finishing', 'The core is clamped, the yoke and frames fitted, and the unit is finished so the flux density, losses and noise meet the design. The step count and plate width balance loss against filling the window.'],
    ],
    refs: ['IEC 60404 (electrical steel)', 'IEC 60076-1'],
    comps: ['conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'kva-vs-kw', topic: 'Standards', level: 'Beginner', minutes: 4,
    title: 'What Is the Difference Between kVA and kW on a Transformer?',
    question: 'What is the difference between kVA and kW?',
    quick: 'A transformer is rated in kVA (apparent power) — the product of voltage and current — because it supplies both real and reactive power. kW is real power (the work done), equal to kVA times the power factor. A transformer is not rated in kW because its current (and thus heating) is set by the apparent power, regardless of the load power factor.',
    sections: [
      ['kVA (apparent power)', 'It is V x I, the total power the transformer can deliver at the rated voltage and current, and what sets the conductor and core size and heating.'],
      ['kW (real power)', 'It is the power actually used, equal to kVA x power factor. A low power factor load draws more current for the same real power, so it heats the transformer more.'],
      ['Why it matters', 'Since the transformer heating is set by the current (apparent power), it is rated in kVA, not kW. Exceeding the kVA over-heats the unit regardless of the power factor.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'parallel-operation-transformers', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'How Do You Parallel Two Transformers?',
    question: 'How do two transformers work in parallel?',
    quick: 'Transformers are paralleled to increase capacity or for redundancy. For safe parallel operation the transformers must have the same vector group, the same voltage ratio (within tolerance), similar impedance (so load shares correctly), and the same phase sequence. The total capacity is then the sum, but each unit carries load proportional to its rating and inversely to its impedance.',
    sections: [
      ['The requirements', 'Same vector group and phase sequence so the voltages are in phase; same (or near) ratio; and matching impedance within close limits so the load divides correctly. Different impedances cause one unit to over- or under-load.'],
      ['How load shares', 'With equal ratios the load divides inversely with the impedance; with unequal impedance, the lower impedance unit carries more. A circulating current flows if the no-load voltage ratios or phase shifts differ; unequal per-unit impedances only cause unequal load sharing.'],
      ['Why rely on it', 'Paralleling lets you add capacity without replacing a unit and provides redundancy. You must verify the vector group, ratio and impedance before closing the second transformer into service.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['on-load-tap-changers', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-earthing', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Should a Transformer Be Earthed (Grounded)?',
    question: 'How should a transformer be earthed?',
    quick: 'A transformer tank and fittings are earthed to ensure the metal is at earth potential and to carry any fault current back, protecting people and the network. Body/earth grounding uses a low-impedance connection (often copper) to the station earth mat; the neutral is earthed (solidly, or via an impedance) depending on the system. Bonding, low resistance and regular checking are essential.',
    sections: [
      ['What is earthed', 'The tank and frames are earthed; the core is earthed at a single point via an accessible core-earth link; bushing flanges are bonded to the tank; and the neutral is earthed according to the system.'],
      ['Why it matters', 'Earthing keeps the tank and fittings at earth potential so no dangerous voltage appears on the enclosure, and it provides a return path for fault current to operate the protection.'],
      ['Good practice', 'Use a low-resistance conductor and reliable connections to the earth mat, bond all the metal parts, and test the earth (and the core/neutral earth) regularly. A poor earth is a safety and protection risk.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'how-to-compare-transformer-quotes', topic: 'Procurement', level: 'Intermediate', minutes: 7,
    title: 'How Do You Compare Transformer Quotes?',
    question: 'How should you compare transformer quotes?',
    quick: 'Compare transformer quotes on the specification compliance first, then on total cost of ownership (losses, lead time, spares, warranty), not just the price. Normalise each bid to the same rated power, voltage, impedance, loss and test criteria, then assess delivery, reliability, documentation and after-sales. A lower price with higher losses or a longer lead time can cost more over the life.',
    sections: [
      ['Check compliance first', 'Confirm each bid meets the same specification: MVA, voltage, impedance, vector group, losses, cooling, standards and tests. A quote that does not comply is not comparable.'],
      ['Capitalise the losses', 'The no-load and load losses have a real energy cost over the life, often capitalised as a loss-evaluation factor. A unit with lower losses can justify a higher price.'],
      ['Consider TCO and risk', 'Add lead time, warranty, spares, delivery, the manufacturer track record, and any installation/commissioning support. A longer lead time or a weak after-sales offer can be more costly than a small price saving.'],
      ['Make a clean comparison table', 'Untracked fields — tappings, test levels, tank/fittings, noise, transport — can hide differences, so build a clear side-by-side before you decide.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'fat-vs-sat', topic: 'Procurement', level: 'Beginner', minutes: 5,
    title: 'What Is FAT vs SAT in Transformer Procurement?',
    question: 'What is a FAT and a SAT for a transformer?',
    quick: 'FAT (Factory Acceptance Test) happens at the manufacturer to prove the unit meets the spec before shipment; SAT (Site Acceptance Test) happens after installation to confirm it is set up correctly and ready to energise. FAT covers routine/type tests and inspection; SAT covers commissioning checks, protection, connections and a successful energisation.',
    sections: [
      ['FAT', 'Run at the factory, it verifies the design and the unit against the specification — tests, losses, quality, documentation — and any changes are made before it leaves.'],
      ['SAT', 'Run on site after installation, it confirms correct erection, connections, protection settings, auxiliary/cooling operation and that the unit passes the pre-commissioning checks before energisation.'],
      ['Witnessing', 'FAT is often witnessed by the customer (or an inspector) for the agreed tests; SAT is witnessed on site and may include a period of supervised energisation.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-spare-parts', topic: 'Procurement', level: 'Intermediate', minutes: 5,
    title: 'What Transformer Spare Parts Should You Hold?',
    question: 'What spare parts should you keep for a transformer?',
    quick: 'Hold the spares most likely to fail and hardest to get: bushings (at least the critical ratings), gaskets and seals, a spare OLTC/parts, breather/silica gel, fuses/receivers, thermometers and gauges, and a stock of the oil and desiccant. Keep the correct grade of oil and the parts that are critical to a fast return to service, plus the manuals and setting files.',
    sections: [
      ['Critical and long-lead parts', 'Bushings, OLTC parts, gaskets and seals, cooling fans and pumps, and the monitoring/sensing devices are the ones most likely to delay a return to service.'],
      ['Consumables', 'Keep the correct grade of transformer oil, desiccant (silica gel) for the breather, and the filter cartridges for oil treatment.'],
      ['Documentation', 'Keep the drawings, parts lists, fault-finding and setting files and the maintenance and repair manuals so a fault can be diagnosed and fixed quickly.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'on-load-tap-changers', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-winding-failure', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'Why Do Transformer Windings Fail?',
    question: 'What causes a transformer winding to fail?',
    quick: 'Transformer winding failures come from thermal overheating (aging insulation, hot spots), electrical stress (partial discharge, surges, insulation breakdown), mechanical forces (short-circuit deformation, loose clamping), and contamination or moisture. An inter-turn or inter-disc short is often the end result, detectable via DGA (acetylene, hydrogen) and winding resistance/impedance changes.',
    sections: [
      ['Thermal failure', 'Overheating from overloading or poor cooling ages the insulation and can cause a thermal breakdown, sometimes with a turn-to-turn fault. DGA shows ethylene, methane and carbon gases.'],
      ['Electrical failure', 'Surges, partial discharge, or a loss of insulation strength (moisture, contamination) lead to a turn or disc failure. DGA shows hydrogen and acetylene for arcing.'],
      ['Mechanical failure', 'Short-circuit currents create large forces that can buckle, move or loosen the windings; a later failure can follow. Industry tests (windings resistance, impedance, FRA) detect the change.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['conductors-and-core', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oil-leak', topic: 'Failures', level: 'Beginner', minutes: 5,
    title: 'What Causes a Transformer Oil Leak?',
    question: 'What causes a transformer oil leak?',
    quick: 'Transformer oil leaks come from degraded or wrongly fitted gaskets and seals (the most common cause), corroded or cracked welds, loose or faulty valves and flanges, and overpressure or thermal cycling. A leak lowers the oil level, exposes the insulation to air and moisture, and can create a safety and environmental risk, so it should be fixed promptly.',
    sections: [
      ['Common causes', 'Gasket and seal aging, corrosion, weld defects, valve packing leaks, flange joints, and damage from vibration or movement.'],
      ['Why it matters', 'A falling oil level exposes the top of the windings, lets in moisture and air, reduces the cooling and can lead to a breakdown; an external leak is also an environmental and fire risk.'],
      ['Remedies', 'Identify and repair the source — replace the gasket/seal, re-seal the flange or weld, and correct any overpressure or poor maintenance that contributed.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-creepage-distance', topic: 'Standards', level: 'Intermediate', minutes: 5,
    title: 'What Is Creepage Distance and Why Does It Matter?',
    question: 'What is creepage distance and pollution class?',
    quick: 'Creepage distance is the shortest distance along the surface of an insulator (bushing) between the live and earthed ends; it is specified in mm per kV by the pollution class so an external flashover does not occur in a contaminated or wet environment. A higher pollution class (heavier contamination) needs a longer creepage path on the bushing or insulator.',
    sections: [
      ['What it is', 'The path along the insulator surface from the live conductor to earth. In contaminated or salt/industrial conditions, a flashover can develop along this surface if the creepage is too short.'],
      ['Pollution classes', 'The site protects against this by selecting a pollution class (e.g. light, medium, heavy, very heavy), which sets the creepage distance per kV (on the legacy IEC 60071-2 / IEC 60815 scale: 16, 20, 25 and 31 mm/kV for light, medium, heavy and very heavy pollution; IEC TS 60815-1 now expresses this as a unified specific creepage distance).'],
      ['Why it matters', 'It prevents a flashover that would trip the unit, damage the bushing, and disrupt supply. Selecting the right creepage and the right bushing (or profile) is part of the specification.'],
    ],
    refs: ['IEC 60815 (selection of insulators)', 'IEC 60137 (bushings)'],
    comps: ['transformer-bushings', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-moisture-testing', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'How Is Moisture Measured in a Transformer?',
    question: 'How is moisture measured in a transformer?',
    quick: 'Moisture in a transformer is measured in the oil (water content in ppm, often by Karl Fischer titration) and estimated in the paper from the oil water content and the oil temperature using moisture-equilibrium curves, which are valid only near equilibrium. High moisture lowers dielectric strength and accelerates aging, so it is a key condition indicator. Online moisture sensors and oil sampling both track it.',
    sections: [
      ['Measuring in oil', 'A sample is titrated (Karl Fischer) to give the water content in ppm. The value is compared against limits for the oil and loading.'],
      ['Moisture in the paper', 'The paper holds most of the moisture; equilibrium curves (oil water content versus temperature) are used to estimate the paper moisture. The balance shifts with temperature, so the interpretation depends on the temperature.'],
      ['Why it matters', 'Moisture lowers the breakdown voltage, causes partial discharge and accelerates paper aging (and can release water at high temperature). Keeping the unit dry extends the insulation life.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'dry-type-transformer-cooling', topic: 'Applications', level: 'Intermediate', minutes: 5,
    title: 'How Are Dry-Type Transformers Cooled?',
    question: 'How is a dry-type transformer cooled?',
    quick: 'Dry-type transformers are cooled by natural air convection (AN) or forced air (AF) over the windings and core, with the heat carried away by the air through the insulated winding surface. They use AN for natural cooling and AF for forced air (fans) when the rating or ambient demands it, and the air must flow freely and the insulation (class B/F/H) sets the temperature limit.',
    sections: [
      ['AN and AF', 'AN (air natural) is passive convection; AF (air forced) adds fans to raise the heat transfer, so the rated capacity can be higher for the same package — the dry-type equivalent of ONAN/ONAF.'],
      ['Why it differs from oil', 'There is no oil, so the heat must leave through the surface of the windings by air. Cooling is less efficient than oil, so dry-type units are larger for a given rating and the insulation class sets the limit.'],
      ['Improving cooling', 'Good ventilation, adequate clearances, a proper enclosure to keep airflow, and fans (plus a thermostat) control the temperature and maximise the rating.'],
    ],
    refs: ['IEC 60076-11 (dry-type)', 'IEC 60076-2'],
    comps: ['transformer-cooling', 'insulation-materials'], types: ['DRY', 'DT'],
  },
  {
    slug: 'transformer-maintenance-checklist', topic: 'Field Service', level: 'Beginner', minutes: 6,
    title: 'What Is a Transformer Maintenance Checklist?',
    question: 'What should be in a transformer maintenance checklist?',
    quick: 'A transformer maintenance checklist covers routine inspection and testing: oil level and leak check, oil tests (DGA, BDV, moisture, acidity), insulation tests (IR, power factor, PD), the tap-changer and its oil, the cooling system and fans/pumps, the breather and desiccant, the bushings (tan-delta) and connections, and the protection/controls. It is done on a scheduled cycle and after any event.',
    sections: [
      ['Routine visual and condition', 'Check oil level and leaks, the breather and desiccant, the tank and fittings, the cooling and fans/pumps, and the bushings and connections for cleanliness, damage and heating.'],
      ['Oil and insulation tests', 'Sample the oil for DGA, breakdown voltage, moisture and acidity; test the insulation (IR, power factor, PD) and compare against the baseline.'],
      ['Electrical and protection', 'Check the tap-changer and its oil, verify the temperature and monitoring, test the protection and trips, and confirm the earthing and the settings.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'oil-fluids-preservation', 'on-load-tap-changers'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-neutral-earthing', topic: 'Grid', level: 'Intermediate', minutes: 5,
    title: 'How Is a Transformer Neutral Earthed?',
    question: 'How is a transformer neutral earthed and why?',
    quick: 'The neutral is earthed to hold the system at earth potential and to provide a return path for earth faults, and the method (solid, resistance, reactance or insulated) depends on the system voltage and the allowed earth-fault current. Solid earthing gives the highest earth-fault current and the lowest overvoltage on the healthy phases; resistance or reactance earthing limits the earth-fault current and the resulting damage.',
    sections: [
      ['Earthing methods', 'Solid earthing connects the neutral directly to earth; resistance earthing limits the current; resonant (Petersen coil) earthing compensates the capacitive earth-fault current; and a high-impedance or isolated earth is used in some small systems.'],
      ['Why it matters', 'The method sets the earth-fault current, the overvoltage on the healthy phases, and the damage to the windings, so it affects the protection and the transformer design.'],
      ['Design and protection', 'The neutral earthing affects the required insulation and the protection coordination (earth-fault, differential, restricted earth-fault), so it must be chosen and set to match the system.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'oil-breakdown-voltage-test', topic: 'Testing', level: 'Beginner', minutes: 5,
    title: 'What Is a Transformer Oil Breakdown Voltage (BDV) Test?',
    question: 'What is an oil breakdown voltage (BDV) test?',
    quick: 'The breakdown voltage (BDV) test measures the dielectric strength of the insulating oil by applying a rising AC voltage across a small gap until the oil breaks down. A low BDV indicates moisture, contamination or particles in the oil, which lower its ability to withstand voltage. It is a routine, fast oil-condition test.',
    sections: [
      ['How it is done', 'A sample of oil is placed in a test cell with two electrodes a fixed distance apart, and the voltage is raised until a breakdown (spark) occurs. The average of several tests gives the BDV.'],
      ['What it indicates', 'A high BDV shows a strong, clean oil; a low BDV points to water, particles or contamination. It is usually combined with moisture and acidity tests.'],
      ['What happens next', 'A low BDV often means the oil should be filtered or regenerated, or the source of contamination found. It is checked at commissioning and on a periodic test cycle.'],
    ],
    refs: ['IEC 60156 (insulating liquids)', 'IEC 60296 (oil)'],
    comps: ['oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'online-dga-monitoring', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'What Is Online DGA Monitoring?',
    question: 'What does online dissolved-gas monitoring (DGA) do?',
    quick: 'Online DGA monitoring continuously samples the dissolved gases in the transformer oil (hydrogen, methane, ethane, ethylene, acetylene, CO, CO2) and reports the values and rate of change in near real time. It gives an early warning of a developing thermal or electrical fault, so you can intervene before a failure — especially valuable on critical or long-lead transformers.',
    sections: [
      ['What it measures', 'An online monitor extracts the gases from the oil (via a gas-permeable membrane or headspace) and measures them with a sensor or small chromatograph, reporting the key fault gases and trending.'],
      ['Why it is valuable', 'It shows the trend and rate of change, rather than a single sample, so a developing fault is caught early. It is especially useful on large transformers that cannot tolerate an outage.'],
      ['Limitations', 'It covers fewer gases than a full lab test and needs calibration, but combined with a periodic comprehensive lab DGA it gives strong condition intelligence.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'winding-temperature-monitoring', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Is Transformer Winding Temperature Monitored?',
    question: 'How is the winding temperature of a transformer monitored?',
    quick: 'Winding temperature is monitored by winding temperature indicators (WTI) that use a sensor in a top-oil pocket with a heater fed from a load-current CT, adding the winding gradient (a thermal image of the hottest spot) or by measuring the oil temperature and adding a winding gradient, or by the winding resistance. It is used to control the cooling and the loading and to alarm before the hottest-spot limit is exceeded.',
    sections: [
      ['Oil and WTI', 'The oil temperature is measured directly; the winding temperature is derived by a winding-temperature indicator that simulates the heat gradient, giving a proximity to the hottest spot.'],
      ['Fiber-optic (optional)', 'Optical sensors can be placed directly in the winding hottest-spot for a precise reading, useful on large or high-loaded units.'],
      ['Using it', 'The winding temperature drives the cooling control (fans/pumps), the alarm and trip settings, and the loading policy, so it is critical for protecting the insulation life.'],
    ],
    refs: ['IEC 60076-7 (loading guide)', 'IEEE C57.91-2025'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'three-phase-vs-single-phase', topic: 'Applications', level: 'Beginner', minutes: 4,
    title: 'Three-Phase vs Single-Phase Transformers?',
    question: 'What is the difference between a three-phase and single-phase transformer?',
    quick: 'A three-phase transformer has three windings and delivers three-phase power, used for most industrial and grid applications. A single-phase transformer has one winding pair and is used for single-phase distribution, household supply, reference units and some special loads. Three-phase can be one unit, or three single-phase units banked together.',
    sections: [
      ['Three-phase', 'One unit (or a three-unit bank) converts three-phase power with a more compact, economical core. It supplies motors, industrial plants and the grid.'],
      ['Single-phase', 'One winding pair steps a single-phase supply (e.g. to 230/400 V for households or light commercial). Used for distribution, single-phase loads and reference applications.'],
      ['Banking single-phase units', 'Three single-phase units can be connected (banked) to form a three-phase transformer, useful for spares and for very large units where transporting a single three-phase unit is impractical.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-short-circuit-forces', topic: 'Design', level: 'Advanced', minutes: 6,
    title: 'What Are the Forces on a Transformer During a Short Circuit?',
    question: 'What forces act on a transformer during a short circuit?',
    quick: 'During a short circuit, the fault current produces large electromagnetic forces on the windings that scale with the square of the current. Radial forces push the outer winding outwards (tension) and the inner winding inwards (compression), while axial forces compress the windings (from the radial leakage flux at the winding ends) and increase where ampere-turns are unbalanced. The design must size the conductors, spacers and clamping so these forces do not deform or collapse the windings.',
    sections: [
      ['Radial forces', 'The leakage field interacts with the winding current to push the conductors radially: the outer winding is under tension, the inner under compression. Buckling or stretching is the risk.'],
      ['Axial forces', 'Axial compressive forces exist even with balanced ampere-turns, because the leakage flux turns radial at the winding ends; ampere-turn imbalance (for example at tapping zones) increases them and can push the windings apart axially. Clamping and end rings must resist this.'],
      ['Design and testing', 'The designer sizes the conductor and the axial/radial support, and the transformer is proven by the short-circuit withstand test (IEC 60076-5) so it survives the worst-case fault.'],
    ],
    refs: ['IEC 60076-5 (short-circuit)', 'IEEE C57.12.90'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
    eq: 'F ∝ I² (force scales with the square of the fault current)',
  },
  {
    slug: 'tap-changer-faults', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'What Faults Occur in an On-Load Tap-Changer (OLTC)?',
    question: 'What are common on-load tap-changer faults?',
    quick: 'Common OLTC faults are contact wear or burning, diverter-switch and resistor failures (often from a broken transition path), mechanism and motor-drive faults, and oil contamination or gas (acetylene) from arcing. OLTC faults are a significant share of transformer failures (CIGRE TB 642), and are detected by acetylene in the OLTC oil, contact resistance, temperature and operation monitoring.',
    sections: [
      ['Contact and diverter faults', 'The tap contacts and the diverter (especially the resistor/arc path) wear and arc under load. This is seen as acetylene in the OLTC oil and as increased contact resistance.'],
      ['Mechanical and drive faults', 'The drive, the mechanism and the coupling can seize, slip or fail to complete a tap change, causing a mis-position.'],
      ['Detection and prevention', 'Monitor the OLTC oil (DGA for acetylene), the contact resistance and the drive/temperature; follow the maintenance cycle and change the contacts and oil as specified.'],
    ],
    refs: ['IEC 60214 (tap-changers)', 'IEC 60076-1'],
    comps: ['on-load-tap-changers', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'pad-mounted-transformer', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'What Is a Pad-Mounted Transformer?',
    question: 'What is a pad-mounted transformer?',
    quick: 'A pad-mounted transformer is a self-contained distribution transformer in a tamper-resistant enclosure, mounted on a concrete pad at ground level, with the primary and secondary terminations in a separate compartment. It is common in North American underground distribution and typically liquid-filled. Confirm the primary termination and feed arrangement for the specific unit.',
    sections: [
      ['Its design', 'It sits on a pad, with the tank and a separate compartment for the HV and LV terminations, so it is safe and convenient for service and completely enclosed and tamper-resistant.'],
      ['Where it is used', 'Underground residential distribution (URD), commercial and light-industrial applications, and where the transformer is at grade rather than pole-mounted.'],
      ['Why it matters', 'It provides compact, low-profile power distribution for a local area. The insulating fluid, rating and enclosure depend on the application.'],
      ['U.S. sourcing checklist', 'For a quote, give the phase count, kVA, primary and secondary voltages, primary termination and radial or loop feed, liquid type, enclosure requirements and delivery destination. Include the serving utility’s specification and any required approvals. Request a current drawing, test documentation and a written lead time. A directory listing is not proof of pad-mount capability or stock.'],
    ],
    refs: ['IEEE C57.12.34', 'IEEE C57.12.38', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'tank-and-mechanical'], types: ['DT'],
  },
  {
    slug: 'pole-mounted-transformer', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'What Is a Pole-Mounted Transformer?',
    question: 'What is a pole-mounted transformer?',
    quick: 'A pole-mounted transformer is a small distribution transformer mounted on a utility pole, stepping the MV distribution voltage down to low voltage for a few households or a small area. It is typically oil-filled, self-cooled (ONAN), rated from a few kVA to a few hundred kVA, and simple, robust and low-cost.',
    sections: [
      ['Its design', 'It is a compact, liquid-filled distribution unit mounted on the pole by brackets, with HV and LV bushings and lightning protection. It is self-cooled and needs minimal maintenance.'],
      ['Where it is used', 'Overhead distribution networks, especially in suburban, rural and developing grids, delivering power close to the load.'],
      ['Why it matters', 'It is the standard low-cost way to step the grid voltage down at the pole and is produced at very large volume. Newer, more efficient units reduce no-load loss.'],
    ],
    refs: ['IEEE C57.12.20', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'oil-fluids-preservation'], types: ['DT'],
  },
  {
    slug: 'transformer-oil-filtering', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Is Transformer Oil Filtered and Regenerated?',
    question: 'How is transformer oil filtered and treated?',
    quick: 'Transformer oil is treated by passing it through a filter and a vacuum-degassing/regeneration plant that removes particles, water and dissolved gases, and in regeneration also removes acids, sludge and oxidation products. The result is a cleaner, drier, higher-BDV oil that restores the dielectric strength and slows aging. The oil is then returned or the unit filled/refilled under vacuum.',
    sections: [
      ['Filtration', 'Mechanical filters remove particles, and a vacuum plant removes water and dissolved gases, raising the BDV and reducing the moisture.'],
      ['Regeneration', 'Regeneration (e.g. with a fuller earth or clay system) also removes acids, sludge and oxidation products, restoring the oil closer to new condition.'],
      ['When and how', 'Oil is treated when the BDV, moisture, acidity or DGA drift; the process is done on-line or off-line, often while the transformer is out of service, and the unit is then re-filled under vacuum.'],
    ],
    refs: ['IEC 60296 (oil)', 'IEC 60076-1'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-failure-cost', topic: 'Procurement', level: 'Intermediate', minutes: 5,
    title: 'What Does a Transformer Failure Cost?',
    question: 'What is the total cost of a transformer failure?',
    quick: 'A transformer failure costs far more than the replacement unit: the repair or replacement, the lost revenue and production during the outage, the labour and project cost, and the potential penalty or safety/environmental cost. For a large or critical unit the indirect cost (outage, lost sales, network disruption) often far exceeds the direct asset cost, which is why reliability, spares and monitoring pay for themselves.',
    sections: [
      ['Direct costs', 'The repair or replacement, the freight, the on-site installation and commissioning, and the testing.'],
      ['Indirect costs', 'The value of the lost output, the production or revenue during the outage, the network constraints, and any penalties or service disruption to customers.'],
      ['Why it matters', 'For a critical unit the indirect cost dominates, so investing in condition monitoring, spares, and a reliable OEM is nearly always cheaper than the cost of an unplanned failure.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-pressure-relief-device', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Is a Transformer Pressure Relief Device (PRD)?',
    question: 'What is a pressure relief device on a transformer?',
    quick: 'A pressure relief device (PRD) is a safety valve on the transformer tank that opens to relieve the pressure inside the tank if it rises dangerously — for example during a major internal fault that creates gas and excess pressure. It protects the tank from rupture or explosion. Once it operates, the device must be reset or replaced and the cause investigated.',
    sections: [
      ['What it does', 'It vents the tank when the internal pressure exceeds a set limit, releasing the gas/oil and preventing a tank rupture. It is fitted on the tank, often near the conservator and the top of the tank.'],
      ['When it operates', 'A serious internal fault (e.g. an arc or a short) can generate gas and raise the pressure rapidly; the PRD opens to relieve it. A pressure spike from a blocked outlet, or a ruptured diaphragm, can also trigger it.'],
      ['After operation', 'The PRD is reset (or replaced), the fault that caused the pressure rise is investigated, and the unit is inspected and tested before being returned to service.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-hermetically-sealed', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Is a Hermetically Sealed Transformer?',
    question: 'What is a hermetically sealed transformer?',
    quick: 'A hermetically sealed transformer has a fully sealed tank that does not breathe — the oil is contained and the headspace is kept as nitrogen or a vacuum or a sealed gas cushion, so moisture and air cannot enter. It is used for distribution transformers where low maintenance, a long life and no breather are wanted, and it is often oil-filled with a corrugated tank to absorb oil expansion.',
    sections: [
      ['How it differs', 'Unlike a conservator-type unit that breathes, the sealed unit has no air ingress, so the oil stays dry and needs no breather. The tank expands and contracts (often via corrugations) to absorb the oil volume change.'],
      ['Advantages', 'No moisture or oxygen ingress, lower maintenance, longer oil life and a compact design — used widely for distribution and pad-mounted transformers.'],
      ['Considerations', 'The sealed design means the pressure can rise with temperature, so the tank and relief must be rated; oil top-up is rarely needed.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'oil-fluids-preservation'], types: ['DT'],
  },
  {
    slug: 'transformer-furan-analysis', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'What Is Furan Analysis?',
    question: 'What is furan analysis and what does it tell you?',
    quick: 'Furan analysis measures the furanic compounds in the transformer oil that are released as the paper (cellulose) insulation degrades. The furan content is a direct indicator of the state of aging of the solid insulation, so it complements DGA — which looks at the oil — by telling you how much of the paper has degraded. Rising furans indicate accelerated paper aging or a local hot spot.',
    sections: [
      ['What it measures', 'Furans are the by-products of cellulose (paper) degradation. The most common, 2FAL (2-furfuraldehyde), is measured in the oil and its level indicates the degree of paper aging.'],
      ['Why it is useful', 'DGA sees the gas in the oil, but furans specifically show the condition of the paper insulation — the aging/damage that is the real life-limiting factor.'],
      ['Interpreting', 'A rising furan level (or a sudden jump) indicates accelerated aging or a hot spot; combined with DGA, oil tests and a DP sample, it helps you decide the remaining life and the next action.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-paper-oil-insulation-system', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Is the Paper-Oil Insulation System?',
    question: 'What is the paper-oil insulation system?',
    quick: 'Most large oil-filled transformers use a combined paper-oil insulation system: the solid cellulose (kraft paper, pressboard) provides the mechanical and dielectric structure, and the insulating oil fills the interstices, cools and adds dielectric strength. The oil and paper work together, so the condition of both — moisture, aging, contamination — determines the insulation strength and the transformer life.',
    sections: [
      ['The roles', 'The paper and pressboard give the mechanical support and the main dielectric barrier; the oil fills the gaps, cools the windings and adds dielectric strength (both are better together than apart).'],
      ['Why they work together', 'The oil impregnaates the paper, eliminating air gaps that would otherwise cause partial discharge. The paper is strong and the oil provides the resistance to breakdown in the gaps.'],
      ['Why condition matters', 'Moisture and aging degrade both: water in the paper lowers the dielectric strength, and the paper aging releases water, acids and gases. Keeping the oil dry and the paper cool is the key to life.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60599'],
    comps: ['insulation-materials', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-winding-resistance-test', topic: 'Testing', level: 'Intermediate', minutes: 5,
    title: 'What Is a Winding Resistance Test?',
    question: 'What is a transformer winding resistance test?',
    quick: 'The winding resistance test measures the DC resistance of each winding by passing a DC current and reading the voltage, so the resistance (V/I) is obtained. It detects a poor joint, a loose or broken connection, or a turn fault by comparing the phases or against a baseline, and it is also used to derive the winding temperature in the temperature-rise test.',
    sections: [
      ['What it does', 'A DC current is applied and the voltage drop measured, giving the resistance of the winding and any connected leads/terminals.'],
      ['Why it is done', 'It checks the winding and connections for a problem: a higher-than-expected or unequal phase resistance points to a loose or broken joint, or a winding fault.'],
      ['Also used for temperature', 'The change in resistance with the temperature is used to calculate the winding temperature in the temperature-rise (heat run) test.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-unit-station-transformer', topic: 'Applications', level: 'Intermediate', minutes: 5,
    title: 'What Is a Unit (Station) Transformer?',
    question: 'What is a unit / station transformer at a power plant?',
    quick: 'A unit (or station) transformer supplies the auxiliary power to a power plant (pumps, fans, controls) and is fed either from the generator terminals (a unit transformer) or from the grid (a station/start-up transformer). A unit transformer steps the generator voltage down to the plant auxiliary voltage, so the plant can run and start up.',
    sections: [
      ['Unit transformer', 'It is connected to the generator terminal and steps the voltage down to the plant auxiliary (e.g. 13.8 kV to 400 V / 6.6 kV) for the pumps, fans, drives and controls.'],
      ['Station / start-up transformer', 'It is fed from the grid and provides a start-up source so the plant can be started when the generator is off, and can supply the auxiliaries in an emergency.'],
      ['Why it matters', 'Reliable auxiliary power is essential to run and start the plant, so the unit/station transformer is critical to availability and is usually well-protected and monitored.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['transformer-bushings', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulating-liquids', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Insulating Liquids Are Used in Transformers?',
    question: 'What types of insulating liquid are used in a transformer?',
    quick: 'The main insulating liquids are mineral oil (the standard, cost-effective choice), natural esters (biodegradable, high fire point, from vegetable oils), and synthetic esters (high fire point, often for transformers and flame-retardant applications). Silicone oil is used for a few fire-critical designs. Each has a different fire point, environmental profile, cost and compatibility.',
    sections: [
      ['Mineral oil', 'The traditional insulating oil, refined from petroleum. It is the standard for most oil-filled transformers, with good dielectric and cooling properties and sold to IEC 60296.'],
      ['Esters', 'Natural and synthetic esters have a much higher fire point, are biodegradable and are used where fire safety and environmental risk matter (e.g. indoor, in fire-sensitive or protected areas).'],
      ['Other liquids', 'Silicone oil is used in some high-fire-point designs. The choice depends on the fire risk, the environmental requirements, the cost and the compatibility with the insulation and the design.'],
    ],
    refs: ['IEC 60296 (mineral oil)', 'IEC 61099 (esters)', 'IEC 62770 (natural esters)'],
    comps: ['oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-cooling-maintenance', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Is a Transformer Cooling System Maintained?',
    question: 'How is a transformer cooling system maintained?',
    quick: 'Maintain the cooling system by cleaning the radiators and coolers (blocked fin/airways reduce cooling), checking and greasing the fans and their motors, ensuring the oil pumps run and the oil flows, and verifying the temperature control, thermostats and, for OFAF, the oil and air flow. A dirty or failed cooling system rapidly reduces the rating and risks overheating.',
    sections: [
      ['Clean the heat exchangers', 'Radiators and coolers must be kept free of dirt, leaves and blockage so air flows freely; a blocked radiator drastically cuts the cooling.'],
      ['Check fans and pumps', 'Inspect and lubricate the fans and motors, check the fan and pump operation (and the direction of rotation), and verify the oil level and flow for OFAF/ODAF units.'],
      ['Verify control and thermal', 'Check the thermostats and the temperature control, confirm the cooling stages switch on correctly, and test that a loss-of-auxiliaries condition is detected and the rating is downgraded safely.'],
    ],
    refs: ['IEC 60076-2', 'IEC 60076-7'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-voltage-regulation', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'What Is Transformer Voltage Regulation?',
    question: 'What is voltage regulation of a transformer?',
    quick: 'Voltage regulation is the change in the secondary voltage from no-load to full load, expressed as a percentage of the no-load voltage. It is caused by the impedance (resistance and reactance) drop in the windings, and it is affected by the load and its power factor. Lower regulation means a more stable voltage; it is improved by a lower impedance, by on-load tap-changing and by the load power factor.',
    sections: [
      ['The definition', 'Regulation = (Vno-load − Vfull-load) / Vno-load × 100. It is the voltage drop from the winding impedance as the load increases.'],
      ['Causes', 'The resistance and leakage reactance of the windings drop the voltage under load; the effect depends on the load and the power factor (a lagging load gives a larger drop).'],
      ['Why it matters', 'A large regulation means the output voltage falls a lot with load, which can harm the equipment being supplied. On-load tap-changers compensate it, and a lower impedance gives better regulation but a higher short-circuit current.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['on-load-tap-changers', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-distribution-voltage-levels', topic: 'Applications', level: 'Beginner', minutes: 5,
    title: 'What Are the Common Distribution Voltage Levels?',
    question: 'What voltage levels are used for distribution?',
    quick: 'Distribution voltage levels vary by the grid and country, but common medium-voltage (MV) classes are 11 kV, 13.8 kV, 22 kV, 33 kV and 34.5 kV, stepping down to a low voltage (LV) for end use, usually 400/230 V in Europe and 480/277 V or 208/120 V in North America. The MV/LV distribution transformer is the most numerous in the grid.',
    sections: [
      ['MV distribution', 'Typical MV classes: 11 kV and 33 kV (UK and much of the Commonwealth), 13.8 kV and 34.5 kV (North America), 20 kV (Continental Europe), 22 kV (Asia and elsewhere). The distribution transformer steps these down.'],
      ['LV at the customer', 'European and much of the world LV is 400/230 V (three-phase/four-wire); North America uses 480/277 V and 208/120 V, with many single-phase 120/240 V services.'],
      ['Why it matters', 'The number and size of MV/LV distribution transformers depends on the voltage class and the load density; the choice affects the losses, the footprint and the cost of distribution.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['oil-fluids-preservation', 'transformer-bushings'], types: ['DT'],
  },
  {
    slug: 'transformer-winding-manufacturing', topic: 'Manufacturing', level: 'Intermediate', minutes: 6,
    title: 'How Are Transformer Windings Made?',
    question: 'How is a transformer winding manufactured?',
    quick: 'A transformer winding is wound from insulated copper or aluminium conductor (round, rectangular, foil or CTC) on a former, with turns laid axially in layers or as discs, and with insulating paper/DDP between turns and layers. The winding is tightly and evenly wound, then clamped, dried and often VPI-impregnated. Quality of the winding (tension, insulation, alignment) is critical to the insulation and short-circuit strength.',
    sections: [
      ['The conductor and insulation', 'The conductor is insulated (enamelled and/or paper-covered) and wound with insulating paper/DDP between the turns and layers for the insulation. Large windings use CTC or foil.'],
      ['The wound form', 'The winding is wound on a cylindrical former as concentric layers or as a stack of disc coils, with careful tension and alignment so the turns are even and tightly packed.'],
      ['Drying and finishing', 'The winding is dried (to remove moisture), clamped and often vacuum-pressure impregnated (VPI) for dry-type, then assembled into the core and tank.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60317 (winding wires)'],
    comps: ['conductors-and-core', 'insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-tanking-assembly', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'How Is a Transformer Tanked and Assembled?',
    question: 'How is a transformer tanked and assembled?',
    quick: 'After the core and windings are dried, they are lowered into the tank, the bushings, tap-changer, conservator, valves and fittings are fitted, and the tank is evacuated and filled with degassed dry oil. The assembly must be clean, leak-tight and free of moisture so the insulated active part is protected and the unit is oil-filled and ready for testing.',
    sections: [
      ['Lowering the active part', 'The dried core-and-windings (active part) is carefully lowered into the cleaned tank, with the leads and connections aligned.'],
      ['Fitting the components', 'The bushings, on-load tap changer, conservator, breather, valves, gauges and cooling are installed, and the tank is sealed leak-tight.'],
      ['Filling with oil', 'The tank is evacuated and filled with degassed, dry oil under vacuum to remove air and moisture, then the unit is topped up and checked for leaks and level.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'oil-fluids-preservation', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-acidity-test', topic: 'Diagnostics', level: 'Intermediate', minutes: 5,
    title: 'What Is the Transformer Oil Acidity (Neutralisation) Test?',
    question: 'What does the transformer oil acidity test measure?',
    quick: 'The acidity (neutralisation) test measures the acid content of the oil in mg KOH/g, a direct indicator of oil aging. As the oil oxidises it forms acids, so a rising acidity indicates reduced oil quality, a risk of sludge and paper aging, and the need for oil treatment or replacement. It is a routine oil-condition test.',
    sections: [
      ['What it measures', 'The acid number (total acid number, TAN) is the weight of KOH needed to neutralise the acids in the oil, in mg KOH/g.'],
      ['What it indicates', 'Acids form as the oil ages and oxidises; a rising acidity signals aging, a risk of sludge and varnish and accelerated paper aging.'],
      ['When to act', 'High acidity usually means the oil should be regenerated or replaced, or the source (oxygen, moisture, high temperature) addressed.'],
    ],
    refs: ['IEC 62021 (acid number)', 'IEC 60296 (oil)'],
    comps: ['oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-fire-protection', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'How Are Transformers Protected Against Fire?',
    question: 'How is a transformer protected against fire?',
    quick: 'Transformer fire protection uses a combination of plant measures and fire-fighting systems: an oil-containment pit/catch, fire walls and separation, temperature, Buchholz and pressure/overtemperature protection, inert gas or nitrogen suppression, and on larger units a water mist, CO2, or a deluge system. Good design, condition monitoring and maintenance reduce the risk of a fire in the first place.',
    sections: [
      ['Prevention by design', 'Use fire-resistant insulation (esters), proper cooling and protection, avoid overload, contain the oil (bunds/catch pits and fire walls) and separate the transformer from other plant.'],
      ['Detection', 'Temperature, Buchholz, pressure, and differential and overtemperature protection trip the unit before a fire, and fire detectors and monitoring raise the alarm.'],
      ['Suppression', 'Water mist, CO2, nitrogen or a deluge system suppresses a fire; the choice depends on the size, location and whether the transformer is indoors or out.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['protection-monitoring', 'oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-material-selection', topic: 'Standards', level: 'Intermediate', minutes: 6,
    title: 'How Are Transformer Insulation Materials Selected?',
    question: 'How do you select transformer insulation materials?',
    quick: 'Select insulation materials by the required thermal class (A/B/F/H), the dielectric stress and clearances, the mechanical duty, and the compatibility with the insulating fluid. Kraft paper/pressboard for oil units, aramid and epoxy for dry-type, and DDP for interturn, are chosen so the insulation can withstand the temperature, voltage and mechanical forces while staying compatible and contaminant-free.',
    sections: [
      ['Thermal and dielectric', 'The material must suit the hot-spot temperature (for oil-immersed cellulose, IEC 60076-7 uses 98 °C for normal kraft and 110 °C for thermally upgraded paper; dry-type uses IEC 60085 classes) and withstand the dielectric stress at the clearances and the impulse level.'],
      ['Mechanical and process', 'It must hold its shape under clamping and short-circuit forces, and be compatible with the winding process, drying and impregnation.'],
      ['Compatibility with the fluid', 'The insulation must be compatible with the oil or ester and free of conductive particles and contaminants that could degrade the dielectric strength.'],
    ],
    refs: ['IEC 60085 (thermal classification)', 'IEC 60641 (pressboard)', 'IEC 60763 (laminates)'],
    comps: ['insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-borescope-inspection', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'What Is a Borescope (Internal) Inspection of a Transformer?',
    question: 'What is a borescope inspection of a transformer?',
    quick: 'A borescope inspection looks inside the tank through an opening (for example after oil drain) with a fibre-optic or video scope to inspect the windings, core, leads and insulation for deformation, dust, tracking, burns or moisture — without a full dismantling. It is used after a trip, a short-circuit, or a suspect test to find the physical cause of a problem.',
    sections: [
      ['What it does', 'A flexible or rigid scope is inserted into the tank (often where the oil has been drained or at an inspection port) to view the windings, core, clamping, leads and insulation.'],
      ['What it finds', 'Track marks, burns, deformation of the windings, dust or debris, moisture and oil sludge, loose connections and other physical defects.'],
      ['Why it is used', 'It gives a visual confirmation of a fault that a test suggested, without an expensive full dismantling, and helps plan the repair.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-cooling-pumps', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Does a Transformer Oil Pump Do?',
    question: 'What is the role of the oil pump in a transformer?',
    quick: 'In OFAF/ODAF (forced-oil) cooled transformers, an oil pump circulates the oil through the windings and the coolers, so the heat is removed more efficiently than by natural convection. The pump is often used with directed oil flow to control the winding temperature. It must run correctly, and loss of the pump (or of the oil flow) is a serious risk that requires downgrading the rating.',
    sections: [
      ['Why it is used', 'Forced oil circulation (OFAF/ODAF) increases the heat transfer so a larger rating or a more compact unit is possible, and directed oil flow keeps the winding temperature even.'],
      ['Operation and control', 'The pump is switched by the temperature control and must be kept running with the correct oil flow; the cooler/gasket and the pump motor are inspected and maintained.'],
      ['Risk of failure', 'If the pump stops or the oil flow is lost, the cooling falls and the unit must be derated or tripped to avoid overheating and accelerated aging.'],
    ],
    refs: ['IEC 60076-2', 'IEC 60076-7'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-drying', topic: 'Field Service', level: 'Intermediate', minutes: 6,
    title: 'How Is a Transformer Insulation Dried?',
    question: 'How is transformer insulation dried?',
    quick: 'Transformer insulation is dried to remove moisture, which lowers the dielectric strength and accelerates aging. Drying methods include hot-oil circulation, vacuum drying, and for large units a low-frequency or vapour-phase drying (with a hot solvent). The goal is to reduce the moisture in the paper to a safe level (e.g. well below 2%) before the unit is recommissioned, verified by moisture/DP measurement.',
    sections: [
      ['The problem', 'Moisture in the insulation lowers the breakdown voltage, causes partial discharge and accelerates aging; insulation should be kept dry by design and by the breather.'],
      ['Drying methods', 'Hot-oil circulation, vacuum drying, or vapour-phase/low-frequency drying are used to drive the water out, often with a heated tank and a vacuum.'],
      ['Verification', 'The success is verified by insulation resistance, power factor, moisture (oil and paper), DP, and sometimes a drying curve, before the unit is returned to service.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60599'],
    comps: ['oil-fluids-preservation', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-power-quality-impact', topic: 'Applications', level: 'Intermediate', minutes: 6,
    title: 'How Does a Transformer Affect Power Quality?',
    question: 'How does a transformer affect power quality?',
    quick: 'A transformer affects power quality through its impedance (which causes a voltage drop and regulation, and limits fault current), its magnetising inrush on energisation, its no-load/load losses, its harmonics interaction (eddy losses, K-factor), and its nonlinear magnetising current. Harmonics from nonlinear loads increase the eddy/stray loss, and a transformer can also be derated or need a K-rating for a high-harmonic load.',
    sections: [
      ['Voltage regulation', 'The impedance causes a voltage drop under load, so the transformer regulates the secondary voltage (and tap-changing compensates it).'],
      ['Harmonics', 'Nonlinear loads produce harmonics that increase the eddy and stray loss and heat the windings, so a K-rated or derated transformer may be needed.'],
      ['Inrush and magnetising current', 'The magnetising current (and inrush on energisation) contains harmonics, which can distort the voltage and trip sensitive protection; the transformer contributes its own nonlinear characteristic.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'transformer-cooling'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-type-selection', topic: 'Applications', level: 'Intermediate', minutes: 6,
    title: 'How Do You Choose the Right Transformer Type?',
    question: 'How do you choose the right transformer for an application?',
    quick: 'Choose the transformer type by the rating and voltage, the duty (power, distribution, dry-type, converter, furnace, traction), the environment (indoor/outdoor, fire risk, space, altitude), the cooling, the standards and the total cost of ownership. Weigh power vs distribution, oil vs dry-type, cooling class, impedance and losses against the application and the site so the unit is reliable, efficient and economical.',
    sections: [
      ['Cardinal data', 'Start with the MVA/kVA, both voltages, frequency, tappings and the vector group, then the cooling, insulation class and losses.'],
      ['Type and duty', 'Pick the type for the duty: power for bulk transmission, distribution for the network, dry-type or ester for fire-sensitive/indoor, and converter/furnace/traction for the specialized loads. Reduce or avoid over-rating.'],
      ['Site and economics', 'Consider the environment (fire risk, space, altitude, noise), the cooling, and the total cost of ownership (losses, lead time, spares).'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-cooling'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-life-aging', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'What Determines the Life of a Transformer?',
    question: 'What determines the useful life of a transformer?',
    quick: 'A transformer life is governed mainly by the thermal aging of the insulation. The winding hottest-spot temperature sets the aging rate: roughly, for non-thermally upgraded paper, each 6 K above the 98 °C reference hot-spot doubles the ageing rate and halves the insulation life (IEC 60076-7). Moisture, oxygen, overloads and harmonics accelerate aging, while keeping the unit cool, dry, well-documented and well-maintained extends the life. Many reactors and power transformers reach 30-40 years, and good life management can push this further.',
    sections: [
      ['The aging driver', 'The paper insulation ages with temperature; the hottest-spot temperature is the key. It is set by the load, the ambient, the cooling and the design.'],
      ['Accelerating factors', 'Moisture, oxygen, acidity, overload, harmonics and a poor cooling or oil condition accelerate aging and reduce the life.'],
      ['Life management', 'Monitor DGA, moisture and furans, control the loading within the guide, keep the oil dry, and plan the replacement with a condition-based approach.'],
    ],
    refs: ['IEC 60076-7 (loading guide)', 'IEEE C57.91-2025'],
    comps: ['oil-fluids-preservation', 'transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'oltc-maintenance', topic: 'Field Service', level: 'Intermediate', minutes: 6,
    title: 'How Is an On-Load Tap-Changer (OLTC) Maintained?',
    question: 'How is an on-load tap changer maintained?',
    quick: 'OLTC maintenance follows the manufacturer cycle: inspect the contacts and the diverter for wear and arcing, test the oil (DGA for acetylene) and change it, check the drive and mechanism, measure the contact resistance, and verify the operation and the position. Many OLTCs are now sealed-for-life but still need periodic oil and DGA checks. Tap-changers are a significant share of major transformer failures (CIGRE TB 642), so OLTC maintenance matters.',
    sections: [
      ['Routine checks', 'Verify the operation and the position, check the motor drive and mechanism, and inspect the contacts and diverter for wear and arc tracking.'],
      ['Oil and DGA', 'Test the OLTC oil for acetylene and contamination; a rising acetylene indicates contact arcing, and the oil is changed per the schedule.'],
      ['Contact and wear', 'Measure the contact resistance and follow the manufacturer contact-wear limits; check the drive and the spring/diverter condition and replace as specified.'],
    ],
    refs: ['IEC 60214 (tap-changers)', 'IEEE C57.12.00'],
    comps: ['on-load-tap-changers', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'reactor-vs-transformer', topic: 'Grid', level: 'Intermediate', minutes: 5,
    title: 'What Is the Difference Between a Reactor and a Transformer?',
    question: 'What is the difference between a reactor and a transformer?',
    quick: 'A transformer transfers power between two circuits with a defined voltage ratio; a reactor (shunt or series) is an inductive device that absorbs or regulates reactive power with no secondary (or a fixed coupling) — it is essentially an inductor, often a single-winding device. A shunt reactor absorbs reactive power to control voltage; a series reactor limits current/rating. Transformers step voltage; reactors absorb reactance.',
    sections: [
      ['Transformer', 'A two-winding (or autotransformer) device that transfers power with a voltage ratio, isolating or stepping the voltage, with losses, tappings and a magnetic coupling.'],
      ['Reactor', 'A mainly inductive device — a shunt reactor absorbs reactive power to hold the voltage, a series reactor limits current and fault level; it has a low magnetic coupling and no true secondary.'],
      ['How to tell', 'A transformer steps the voltage and has a rating in MVA and a ratio; a reactor is rated in MVAr (shunt) or ohms/current (series) and its main effect is on reactive power or fault current, not voltage transformation.'],
    ],
    refs: ['IEC 60076-1', 'IEC 60076-6 (reactors)'],
    comps: ['conductors-and-core', 'protection-monitoring'], types: ['PT'],
  },
  {
    slug: 'transformer-testing-sequence', topic: 'Testing', level: 'Intermediate', minutes: 6,
    title: 'What Is the Order of Transformer Tests?',
    question: 'What is the sequence of transformer tests?',
    quick: 'Transformer tests follow a sequence: first the electrical measurements (ratio, polarity, winding resistance, vector group), then the performance tests (no-load and load loss, impedance), the temperature-rise test where it is included, and then the dielectric tests, with impulse tests before the AC (applied and induced) tests so the induced/partial-discharge test is the final dielectric check (IEC 60076-3:2013). Lightning impulse is a type test and is routine for Um > 72.5 kV (IEC 60076-3:2013). Short-circuit withstand is a special test by agreement (IEC 60076-5), not a type test. Routine tests are run on every unit, with type tests on the design.',
    sections: [
      ['Measurement', 'Turns ratio and polarity, vector group, winding resistance and the short-circuit impedance/leakage reactance are measured first.'],
      ['Dielectric tests', 'Lightning (and switching) impulse tests come first, followed by the applied-voltage (windings to earth) and induced-voltage tests, so the induced test with partial-discharge measurement is the final dielectric check.'],
      ['Performance and temperature', 'No-load and load losses and impedance are measured before the dielectric sequence; the temperature-rise test (a type test) is done before the dielectric tests when it is included; special tests follow by agreement.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'winding-overheating', topic: 'Failures', level: 'Intermediate', minutes: 6,
    title: 'What Causes Winding Overheating and Hot Spots?',
    question: 'What causes a winding hot spot (overheating)?',
    quick: 'A winding hot spot is a local over-temperature caused by uneven cooling or current distribution, a partial oil-flow block, a stray loss, a poor connection, or an overload. The winding-temperature gradient and the design set the hottest-spot. A persistent hot spot ages the insulation locally and can cause an overheating or thermal failure. It is seen by temperature monitoring, DGA and a thermal inspection.',
    sections: [
      ['Causes', 'Uneven cooling, a blocked oil channel, stray loss in the winding, a loose/poor connection, a turn fault, or a local overload create a hot spot.'],
      ['Why it is dangerous', 'The insulation at the hot spot ages faster, so a local failure can develop even if the average temperature is fine.'],
      ['Detection', 'Winding-temperature measurement, fibre-optic hot-spot sensors, DGA (for overheating gases), and a thermographic inspection reveal a hot spot.'],
    ],
    refs: ['IEC 60076-7', 'IEEE C57.91-2025'],
    comps: ['transformer-cooling', 'protection-monitoring', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'dry-type-design', topic: 'Design', level: 'Intermediate', minutes: 6,
    title: 'How Is a Dry-Type Transformer Designed?',
    question: 'How is a dry-type transformer designed?',
    quick: 'A dry-type transformer has no oil, so the windings are insulated and cooled by air (or cast in epoxy/resin for a cast-resin type). The design must size the insulation (class B/F/H), the creepage and clearances, the airflow and cooling, and the short-circuit strength, with a higher temperature-rise limit and a larger footprint than an oil unit. Cast-resin and VPI windings are the two main styles.',
    sections: [
      ['Insulation and class', 'The insulation is class B, F or H (up to 155/180 C), using epoxy, aramid or polyester, so the temperature-rise limit is higher than oil-filled. The clearances and creepage must be large for air.'],
      ['Cooling and size', 'Air cooling is less effective, so the windings and enclosure are larger, and the design must provide good airflow and minimise barriers that trap heat.'],
      ['Winding style', 'Cast-resin (epoxy-encapsulated) or VPI (resin-impregnated) windings; the choice depends on the environment, the rating and the manufacturer.'],
    ],
    refs: ['IEC 60076-11 (dry-type)', 'IEC 60076-2'],
    comps: ['insulation-materials', 'transformer-cooling'], types: ['DRY', 'DT'],
  },
  {
    slug: 'transformer-seismic-design', topic: 'Design', level: 'Advanced', minutes: 6,
    title: 'How Are Transformers Designed for Seismic Zones?',
    question: 'How is a transformer designed for an earthquake?',
    quick: 'In a seismic zone a transformer must withstand the expected ground motion without sliding, toppling, or damaging the tank, bushings and active part. Seismic design adds hard-anchored supports, bracing of the tank and bushings, and assessment of the natural frequency against the ground response, so the unit and its connections survive a design-level earthquake. Standards (e.g. IEEE 693) give a required performance level.',
    sections: [
      ['The risk', 'An earthquake can slide or topple the transformer, break the bushings and connections, or damage the tank and internal leads.'],
      ['Design measures', 'Anchor the unit, brace the tank and the bushing stacks, and assess the response so it is stiff enough and the connections can accommodate the movement.'],
      ['Standards', 'IEEE 693 (and local codes) define the required seismic qualification level, which is considered for the location and the site.'],
    ],
    refs: ['IEEE 693 (seismic qualification)', 'IEC 60076-1'],
    comps: ['tank-and-mechanical', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oil-regeneration', topic: 'Field Service', level: 'Intermediate', minutes: 6,
    title: 'What Is Transformer Oil Regeneration?',
    question: 'What is transformer oil regeneration?',
    quick: 'Oil regeneration restores aged oil closer to new condition by removing the oxidation and aging products — acids, sludge, and polar compounds — usually with a fuller-earth or clay treatment, often combined with filtration and degassing. It lowers the acidity, raises the BDV and improves (lowers) the colour number, extending the oil and the transformer life, and is cheaper than a full oil replacement for a large unit.',
    sections: [
      ['What it removes', 'It strips the acids, sludge, varnish and oxidation products that accumulate with aging, restoring the oil quality.'],
      ['The process', 'The oil is passed through a clay/earth reactor (or a regeneration column) that adsorbs the polar products, often followed by filtration, degassing and re-inhibition with an antioxidant.'],
      ['When to do it', 'When the acidity, BDV, colour or sludge indicate aging, regeneration restores the oil; combined with drying and DGA it can extend the transformer life.'],
    ],
    refs: ['IEC 60296 (oil)', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-warranty', topic: 'Procurement', level: 'Intermediate', minutes: 5,
    title: 'What Does a Transformer Warranty Cover?',
    question: 'What should a transformer warranty cover?',
    quick: 'A transformer warranty (typically 12-24 months) is a guarantee against defects in design, materials and workmanship, and covers the repair or replacement of a unit that fails under normal use. It usually excludes damage from misuse, overload, lightning, improper installation and wear. The warranty period, the defined failure and the repair/replacement terms and any payment terms should be in the contract.',
    sections: [
      ['What is covered', 'Faults from design, materials and manufacture, found under normal use within the warranty period. The remedy is usually repair or replacement at the suppliers cost.'],
      ['What is excluded', 'Damage from misuse, overloading, lightning and surges, improper installation, transport, modification, or wear of normal-wearing parts.'],
      ['What to check', 'Confirm the period (usually 12-24 months from commissioning), the defined failure and remedy, any site-service and inspection terms, and the consequential-damage (indirect loss) exclusion.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00 (contract context)'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-condition-assessment', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'What Is a Transformer Condition Assessment?',
    question: 'What is a transformer condition assessment?',
    quick: 'A condition assessment brings together the DGA, oil tests, insulation tests, records, loading history, inspections and, where available, FRA and data from monitoring to score the transformer condition, estimate its remaining life, and recommend action. It answers whether to continue, maintain, refurbish or replace, and is the basis for a condition-based replacement plan.',
    sections: [
      ['Gather the data', 'Collect the DGA trend, oil tests (moisture, acidity, BDV, furans), insulation results (IR, power factor, PD), FRA (if done), the tap-changer, the loading and fault history, and the inspection findings.'],
      ['Score the condition', 'Assess each part (windings, oil, core, bushings, tap-changer, tank) against limits and trend, and combine the results into an overall condition and risk score.'],
      ['Recommend', 'Based on the score, decide to continue, maintain (oil treatment, drying), refurbish, or replace, and plan the action with a risk-based priority.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-rating-plate', topic: 'Standards', level: 'Beginner', minutes: 4,
    title: 'What Is on a Transformer Rating Plate?',
    question: 'What does a transformer nameplate / rating plate show?',
    quick: 'A transformer rating plate (nameplate) gives the manufacturer, serial, the rated kVA/MVA, both rated voltages and the voltage ratio, the frequency, the impedance, the cooling class, the vector group, the insulation levels, the temperature rise, and the connection/diagram. It is the authoritative summary of the design and is essential for operation, parallel and maintenance.',
    sections: [
      ['Electrical ratings', 'Rated MVA/kVA, voltage ratio and both voltage classes, frequency, impedance (%Z) and the vector group (losses are often added by agreement).'],
      ['Design and duty', 'The cooling class (ONAN/ONAF/OFAF), the temperature rise, the insulation levels (LI/AC), and the oil type.'],
      ['Identification and connection', 'Manufacturer, serial and type, the year and standard, the connection (vector) diagram, and the tapping range and positions.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'on-load-tap-changers'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-grid-connection', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'What Is Involved in Connecting a Transformer to the Grid?',
    question: 'What is required to connect a transformer to the grid?',
    quick: 'Grid connection requires meeting the system operator grid code: the correct voltage, impedance and protection coordination, a grid-connection study (fault level, voltage regulation, harmonic and stability), the protection settings, the metering, and the approval/commissioning tests. The transformer must be designed and its protection set so it can connect and operate without causing a disturbance.',
    sections: [
      ['The study', 'A grid-connection study checks the fault level, voltage regulation, harmonics, reactive and stability, and the interaction with the network.'],
      ['Protection and settings', 'The protection (differential, overcurrent, earth-fault, back-up) and the settings are coordinated with the network and the system operator.'],
      ['Approval and commissioning', 'The operator approves the design and the connection, and the unit is commissioned and tested to confirm it meets the grid code and is safe to energise.'],
    ],
    refs: ['IEC 60076-1', 'Grid codes (system operator)'],
    comps: ['protection-monitoring', 'on-load-tap-changers'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-acceptance-testing', topic: 'Testing', level: 'Intermediate', minutes: 5,
    title: 'What Is Acceptance Testing of a Transformer?',
    question: 'What is acceptance testing of a transformer?',
    quick: 'Acceptance testing verifies that the delivered transformer meets the specification and is fit to accept: it combines the routine/type test report with an on-site or FAT acceptance check of the key parameters (ratio, resistance, impedance, losses, insulation, oil condition, tap-changer, protection and cooling) against the contract. It is the gate before the unit is put into service.',
    sections: [
      ['Review the reports', 'Check the factory routine and type-test report against the specification, and confirm the losses, impedance, ratio, vector group and insulation values.'],
      ['On-site verification', 'On site, confirm the ratio and vector group, winding resistance, insulation (IR, power factor), oil condition, tap-changer operation, protection and cooling, and the physical installation.'],
      ['The acceptance gate', 'Resolve any deviation or failure before the unit is energised; acceptance confirms the seller has delivered what was specified.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['protection-monitoring', 'on-load-tap-changers', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-decommissioning', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Is a Transformer Decommissioned?',
    question: 'How is a transformer safely decommissioned?',
    quick: 'Decommissioning a transformer involves disconnecting and de-energising, isolating and earthing, draining the oil, cleaning and - where required for further use - drying and testing. The oil and any PCB-containing materials are handled as hazardous waste, the tank is drained and cleaned, and the unit is either removed, stored or disposed of per the environment rules. Safety, oil handling and permitting are key.',
    sections: [
      ['De-energise and isolate', 'Trip and isolate the transformer, earth it, disconnect the busbars and cables, and make it safe to work on.'],
      ['Oil and waste handling', 'Drain the oil, treat or dispose of it (and any PCB-bearing material) as hazardous waste per the local rules, and manage the pollution risk.'],
      ['Removal or disposal', 'Remove the tank/active part, store or scrap it responsibly, and correctly dispose of or recycle the materials and any hazardous parts.'],
    ],
    refs: ['IEC 60076-1', 'Local environmental/PCB rules'],
    comps: ['oil-fluids-preservation', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-substation-design', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'How Is a Transformer Fitted Into a Substation?',
    question: 'What is involved in substation transformer design?',
    quick: 'Substation design places the transformer(s) with the correct clearances, fire-protection (walls/containment), foundations, earthing, busbar and cable connections, protection, metering and ventilation, and considers the fault level, noise, oil containment and future expansion. The transformer and the substation are designed together so the rating, voltage and protection are coordinated.',
    sections: [
      ['Layout and clearances', 'The transformer is placed to meet the electrical clearances, the site constraints, the access for maintenance, the fire separation and the future expansion.'],
      ['Connections and protection', 'The busbar/cable, the bushing and the connection, the protection and the metering are designed, and the fault level and voltage regulation checked.'],
      ['Ancillaries', 'Oil containment and fire protection, earthing, cooling, ventilation and the control/protection panel are provided as part of the substation.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-bushings', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oil-sampling', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Is Transformer Oil Sampled Correctly?',
    question: 'How is a transformer oil sample taken?',
    quick: 'A correct oil sample is taken from a clean, dry, sample valve after flushing, into a clean, dry, appropriate container (or gas-tight syringe for DGA), without letting moisture or air in, and at a representative operating condition. The sample is labelled and sent to a lab for the DGA, BDV, moisture and acidity tests. A clean, controlled sample prevents a false result.',
    sections: [
      ['Prepare and flush', 'Use a clean, dry container, flush the sample valve with the oil, and take the sample into the vial without air or moisture.'],
      ['Control the conditions', 'Sample at a representative temperature and avoid a sample that is contaminated by rain, dirt or a stale line.'],
      ['Label and ship', 'Label the sample with the unit and date, and send it promptly to the lab, since gas can escape or the oil can age if it sits.'],
    ],
    refs: ['IEC 60599', 'IEC 60296'],
    comps: ['oil-fluids-preservation', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-capacity-upgrade', topic: 'Applications', level: 'Intermediate', minutes: 5,
    title: 'How Do You Increase the Capacity of a Transformer?',
    question: 'Can you increase the capacity of a transformer?',
    quick: 'You cannot easily raise the nameplate rating of an existing transformer, but you can increase the available capacity by upgrading the cooling (ONAN to ONAF/OFAF, if the design allows and the impedance/insulation permit), or by improving the load management. A true capacity increase usually means a new or larger transformer, or replacing a smaller unit in a substation with a larger one.',
    sections: [
      ['Cooling upgrade', 'Adding fans or pumps (ONAN to ONAF/OFAF) can raise the rating if the design, insulation class and impedance allow, subject to the manufacturer and the temperature limits.'],
      ['Load management', 'Better load monitoring, phase balancing and using a spare can increase the usable capacity without changing the transformer.'],
      ['A larger unit', 'For a real capacity gain, install a larger transformer or add a parallel unit, subject to the substation space, protection and the fault level.'],
    ],
    refs: ['IEC 60076-7', 'IEEE C57.91-2025'],
    comps: ['transformer-cooling', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-transport-clearances', topic: 'Procurement', level: 'Intermediate', minutes: 5,
    title: 'What Are the Transport and Access Limits for a Transformer?',
    question: 'What transport and site-access limits apply to a large transformer?',
    quick: 'A large transformer is limited by road and rail weight/height/width, the bridge and turning constraints, the crane capacity, and the substation access and clearance. The transformer is shipped on a specialised transport frame or barge, and the route and site access are surveyed to confirm the weight, dimensions, lifting and the drop. These constraints can limit the size that can be delivered.',
    sections: [
      ['Weight and dimensions', 'The weight and the overall dimensions set the transport mode and the route; a road or rail limit can dictate the maximum size or the shipment method (e.g. by barge).'],
      ['Route and site survey', 'The route, bridges, corners, tunnels and the substation access and crane are surveyed so a unit can be delivered and positioned.'],
      ['Lifting and access', 'Confirm the crane capacity, the access, the foundation and the clearances so the unit can be set in place.'],
    ],
    refs: ['IEC 60076-1', 'Transport/site requirements'],
    comps: ['tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-vacuum-drying', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'What Is Vacuum Drying of a Transformer?',
    question: 'Why is a transformer insulation vacuum-dried?',
    quick: 'Vacuum drying removes moisture and air from the insulation of the active part before it is oil-filled, so the dielectric strength is high and the risk of partial discharge and aging is low. The core-and-windings are heated under a vacuum to drive off the water, then the oil is added under vacuum. The dryness is verified by the moisture and the insulation tests.',
    sections: [
      ['Why dry it', 'Moisture in the insulation lowers the breakdown voltage, causes partial discharge and accelerates aging. Removing it before oil filling is essential.'],
      ['The process', 'The active part is heated (in a vacuum oven) so the water evaporates, and a vacuum is applied to lower the boiling point and remove the vapor, then the dry unit is filled with degassed dry oil under vacuum.'],
      ['Verification', 'The dryness is checked by measuring the moisture (in the oil/paper), the insulation resistance and power factor, and the dielectric strength before the unit proceeds.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['insulation-materials', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-core-clamping', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'Why Is a Transformer Core and Clamping Important?',
    question: 'What does the core clamping do in a transformer?',
    quick: 'The core clamping holds the laminations firmly so they do not vibrate, slip or loosen, which would raise the noise, increase the losses and damage the insulation. The clamping frames, the core bolts (insulated), and the end rings must hold the core and the windings tight against the short-circuit and vibration forces, without grounding or creating a shorted turn.',
    sections: [
      ['What it does', 'It clamps the core laminations and the windings so they stay rigid under vibration, transport and short-circuit forces, and holds the magnetic circuit together.'],
      ['Why it matters', 'A loose core vibrates (raising the noise), increases the loss and can chafe or damage the insulation; a wrong clamping can also create a fault.'],
      ['Good practice', 'The clamping must be even, the core bolts insulated (to avoid a shorted turn), and the core earthed at one point (with insulation elsewhere) so the flux and the stray current are controlled.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-monitoring', topic: 'Diagnostics', level: 'Intermediate', minutes: 6,
    title: 'How Is Transformer Insulation Monitored?',
    question: 'How do you monitor the condition of transformer insulation?',
    quick: 'Insulation is monitored by a combination of periodic and online tests: insulation resistance and power factor, partial discharge (electrical and acoustic), moisture and furans in the oil, DGA (for the gases), and winding temperature and hot-spot measurement. Online monitoring (DGA, PD, bushings, temperature) gives a trending, early-warning signal, while periodic lab tests give a comprehensive picture. The combination catches a developing insulation fault early.',
    sections: [
      ['Periodic tests', 'Insulation resistance, power factor/tan-delta, partial discharge, moisture, DGA and furans are done on a schedule and compared to the baseline.'],
      ['Online monitoring', 'Online DGA, PD sensors, bushing (capacitance/tan-delta) and temperature monitors give a continuous trending and early warning on critical units.'],
      ['Interpreting', 'A rising tan-delta, moisture, PD, or a step change in the DGA or bushing readings indicates a developing insulation problem, prompting a closer look.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-loss-evaluation', topic: 'Procurement', level: 'Intermediate', minutes: 6,
    title: 'What Is Loss Evaluation / Capitalisation?',
    question: 'What is transformer loss evaluation?',
    quick: 'Loss evaluation (loss capitalization) converts the transformer no-load and load losses into a monetary value over the life, so bids can be compared on the total cost of ownership, not just the price. A loss-evaluation factor (in $/kW or $/W) is set for the no-load and load loss, and each unit is priced as the purchase price plus the capitalised value of its losses. A lower-loss unit can justify a higher price.',
    sections: [
      ['The idea', 'Because the losses cost energy every year of the life, a buyer sets a value (e.g. $/kW for the no-load and load loss) and adds the capitalised loss to the purchase price for a fair comparison.'],
      ['How it is used', 'Set the evaluation factors for the no-load and load loss (they differ), compute the loss value for each bid, and compare the total.'],
      ['Why it matters', 'It rewards a lower-loss, higher-efficiency transformer, which often pays for itself even if the purchase price is higher.'],
    ],
    eq: 'TOC = purchase price + A·P0 + B·Pk, with A = h·c·PVF ($/kW of no-load loss) and B = A·LLF ($/kW of load loss), where h = 8,760 h/yr, c = energy cost, PVF = [1 − (1+i)^−n]/i and LLF = loss-load factor',
    work: 'Illustrative assumptions: energy cost $0.080/kWh, discount rate 5 %, 40-year life. PVF = [1 − 1.05^−40]/0.05 ≈ 17.159. A = 8,760 × 0.080 × 17.159 ≈ $12,025 per kW of no-load loss. With a loss-load factor of 0.25, B ≈ 0.25 × 12,025 ≈ $3,006 per kW of load loss. A bid with 1 kW lower no-load loss is therefore worth about $12,000 more in price.',
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-temperature-rise-standard', topic: 'Standards', level: 'Intermediate', minutes: 5,
    title: 'What Is the Standard Temperature Rise of a Transformer?',
    question: 'What is the standard temperature rise of a transformer?',
    quick: 'The temperature rise is the highest temperature above the ambient the winding (and oil) can reach at rated load, set by the standard. For liquid-immersed units IEC 60076-2:2011 (Table 1) sets 60 K top oil, 65 K average winding (70 K for directed oil flow) and 78 K hot-spot; IEEE C57.12.00 uses 65 K average winding, 65 K top oil and 80 K hot-spot. The rise is verified in the temperature-rise test.',
    sections: [
      ['The rise and the class', 'The temperature rise (e.g. 65 K) is the increase above the ambient at rated load. For dry-type units the insulation system class (IEC 60076-11) sets the limits; for liquid-immersed units the fixed rise limits of IEC 60076-2 apply.'],
      ['IEEE vs IEC', 'IEEE commonly uses a 65 °C rise (top oil and average winding); IEC 60076-2 uses 60 K top oil and 65 K average winding (70 K for OD cooling) for liquid-immersed units. The two differ in the basis and the convention.'],
      ['Why it matters', 'The rise governs the loading and the insulation life, so it must be verified by the temperature-rise test and respected in service.'],
    ],
    refs: ['IEC 60076-2 (temperature rise)', 'IEEE C57.12.00'],
    comps: ['transformer-cooling', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-transient-overvoltage', topic: 'Design', level: 'Advanced', minutes: 6,
    title: 'What Is a Switching (Transient) Overvoltage on a Transformer?',
    question: 'What is a switching overvoltage and how does it affect a transformer?',
    quick: 'A switching overvoltage is a transient voltage spike caused by a switching operation (e.g. opening or closing a breaker, or re-energising a line, cable or reactor), which can stress the transformer insulation. It usually has a lower peak but a slower front and longer duration than a lightning surge (tens to thousands of microseconds), and can interact with the transformer, especially a lightly loaded or reactor-connected unit, leading to a flashover or insulation damage if the margin is not adequate.',
    sections: [
      ['What it is', 'A fast, oscillating voltage surge from a switching event, sometimes combined with the transformer resonance, giving a high overvoltage at a specific point.'],
      ['The risk', 'It can stress the insulation at the line end or the winding, and with certain configurations (cable, reactor) can cause ferroresonance or a high transient, so the BIL and the margin matter.'],
      ['Protection', 'Surge arresters, choosing the right switching sequence and the insulation margin, and a switching study protect against it and the overvoltage.'],
    ],
    refs: ['IEC 60071 (insulation coordination)', 'IEC 60076-3'],
    comps: ['transformer-bushings', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-enclosure-type', topic: 'Applications', level: 'Intermediate', minutes: 5,
    title: 'What Are the Transformer Enclosure / Housing Types?',
    question: 'What are the different transformer enclosure types?',
    quick: 'Transformers are made for indoor and outdoor service: an outdoor unit is weatherproof with IP-rated bushings and a sealed tank; an indoor unit may be in a metal or enclosed housing, or a pad-mounted/unit-substation enclosure. The enclosure (IP rating, material, ventilation, fire rating, access) is chosen for the site and the environment, and for indoor fire-safety and noise.',
    sections: [
      ['Outdoor vs indoor', 'Outdoor units have weatherproof bushings, a sealed tank and a high IP rating; indoor units may be in a ventilated enclosure or a room, with extra attention to fire and ventilation.'],
      ['Enclosure types', 'Pad-mounted, unit-substation, or a simple metal housing; the enclosure provides the IP rating, fire rating, ventilation and access for the site.'],
      ['Choosing', 'Match the IP rating, the material (steel, GRP), the cooling and the fire and noise requirements to the location, indoor or outdoor.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-bushings'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-bushing-sf6', topic: 'Components', level: 'Advanced', minutes: 5,
    title: 'What Is a Dry / SF6 (Gas-Filled) Bushing?',
    question: 'What is an SF6 or gas-insulated bushing?',
    quick: 'An SF6 (gas-filled) or dry bushing uses compressed SF6 gas or a solid insulation (RIP/RIS) instead of oil as the insulation between the conductor and the grounded housing. It is used in GIS, gas-insulated equipment and where no oil is wanted, being compact, leak-and-fire-safe and pollution-resistant. The insulation largely uses a gas or a solid core, so it suits sealed and indoor applications.',
    sections: [
      ['Why use it', 'SF6 and dry bushings need no oil, are compact, have a high dielectric strength and a low fire risk, and suit GIS and sealed, indoor or pollution-prone sites.'],
      ['Construction', 'The core is a gas (SF6) gap or a solid resin-impregnated (RIP/RIS) insulation; the interface with the GIS or a transformer tank must be compatible.'],
      ['Considerations', 'SF6 is a greenhouse gas, so it must be handled and recycled; dry/solid bushings avoid that but can be more sensitive to moisture and PD.'],
    ],
    refs: ['IEC 60137 (bushings)', 'IEC 60076-1'],
    comps: ['transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-altitude-derating', topic: 'Standards', level: 'Intermediate', minutes: 5,
    title: 'How Does Altitude Affect a Transformer?',
    question: 'How does high altitude affect a transformer?',
    quick: 'At high altitude the air is thinner, so its dielectric strength and cooling are reduced. This means the insulation clearance and creepage may need to be increased, and the transformer may need to be derated (or its cooling increased) because the air cooling and the dielectric are less effective. Standards give a derating and clearance correction, and the design must account for the site altitude.',
    sections: [
      ['Dielectric effect', 'Thinner air has a lower dielectric strength, so the insulation clearance and creepage often need a correction at altitude, and the BIL/impulse margin must be checked.'],
      ['Cooling effect', 'Air cooling is less effective at altitude, so for air-cooled units the rating may need derating or the cooling increased.'],
      ['How to handle it', 'Specify the site altitude, apply the standard correction (e.g. for clearance and derating), and design (or derate) the unit for the altitude so it performs correctly.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00 (altitude correction)'],
    comps: ['transformer-cooling', 'insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-dielectric-strength', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Is the Dielectric Strength of a Transformer?',
    question: 'What is the dielectric strength of a transformer?',
    quick: 'Dielectric strength is the maximum electric field the insulation can withstand before a breakdown. For the oil and the paper it depends on the cleanliness, moisture, temperature and the thickness. It is what the insulation system relies on, and it is verified by the breakdown-voltage (oil) and applied/impulse dielectric tests. Keeping the oil and paper dry, clean and moisture-free preserves the dielectric strength.',
    sections: [
      ['What it is', 'The highest electric stress the insulation can take before it breaks down; a high dielectric strength means the insulation can withstand a high voltage.'],
      ['What it depends on', 'Moisture, particles, contamination, temperature, pressure and the thickness/geometry all reduce or set the strength. A dry, clean oil is much stronger than a wet one.'],
      ['Why it matters', 'The dielectric strength of the oil and the paper sets the insulation margin and the BIL; a loss of it leads to a partial discharge and a failure.'],
    ],
    refs: ['IEC 60156 (oil BDV)', 'IEC 60076-1'],
    comps: ['oil-fluids-preservation', 'insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-insulation-barrier-design', topic: 'Insulation', level: 'Advanced', minutes: 6,
    title: 'How Are Transformer Insulation Barriers Designed?',
    question: 'How are the insulation barriers (pressboard) designed?',
    quick: 'Insulation barriers (pressboard, crepe paper, angle rings and end rings) are designed to control the electric field and provide the dielectric path between the windings, leads and earth. Their thickness, position, radius and the creepage length are set so the stress is low and the risk of a partial discharge or flashover is minimal. The design uses the field and the creepage, with the barriers chosen for the voltage, the temperature and the mechanical duty.',
    sections: [
      ['Their role', 'Barriers (pressboard, angle rings, end rings, lead exits) separate the windings and control the field, providing a dielectric path and a creepage distance.'],
      ['Design factors', 'Thickness, position and radius set the local field; the creepage and the stress along and across the barrier are chosen to avoid a partial discharge or flashover.'],
      ['Materials and duty', 'Pressboard (and aramid for high temperature) is selected for the voltage, temperature and mechanical duty, and the barrier is formed and dried to be compatible with the oil.'],
    ],
    refs: ['IEC 60641 (pressboard)', 'IEC 60076-3'],
    comps: ['insulation-materials'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-winding-oil-ducts', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'What Are Winding Oil Ducts and Why Do They Matter?',
    question: 'What are winding oil ducts?',
    quick: 'Winding oil ducts are the cooling channels between the winding discs or layers, through which the oil (or air for a dry-type) flows to carry away the heat. Properly sized and evenly spaced ducts keep the winding temperature uniform and the hot-spot low. A blocked or malformed duct creates a hot spot and accelerated aging, so the duct spacing and the oil flow are an important part of the design.',
    sections: [
      ['What they are', 'The vertical (and horizontal) gaps or spacers between the winding discs/layers that let the oil flow through the winding and remove heat.'],
      ['Why they matter', 'Uniform, adequate oil flow keeps the winding temperature even and the hot-spot low. A blockage or a narrow duct creates a hot spot.'],
      ['Design and construction', 'The duct width, the spacer count and the oil-flow path are set to balance the cooling and the electrical and mechanical design, and are kept clean and open.'],
    ],
    refs: ['IEC 60076-2', 'IEC 60076-7'],
    comps: ['transformer-cooling', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-lead-design', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'What Are Transformer Leads and How Are They Designed?',
    question: 'What are transformer leads and how are they designed?',
    quick: 'Leads are the insulated connections that carry the current from the windings to the bushings, tap-changer and the external terminations. They are sized for the current and the voltage, insulated for the dielectric stress and creepage at the exits, and supported against the electromagnetic and vibration forces. The lead exit and the connection to the bushing must be carefully designed to avoid a partial discharge, heating or a mechanical failure.',
    sections: [
      ['What they do', 'Leads connect the windings to the bushings, the tap-changer and the external terminations, carrying the rated and fault current.'],
      ['Design factors', 'They are sized for current and voltage, insulated for the dielectric and creepage at the exits, and supported/bonded to withstand the forces and vibration.'],
      ['Why it matters', 'A poor lead exit or connection can overheat, cause a partial discharge, or fail mechanically, so the lead design is critical to reliability.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-dga-sampling-interval', topic: 'Diagnostics', level: 'Intermediate', minutes: 5,
    title: 'How Often Should Transformer Oil (DGA) Be Sampled?',
    question: 'How often should transformer oil be tested (DGA)?',
    quick: 'The DGA/test interval depends on the transformer rating, age, criticality and the rate of change. A large or critical unit may be tested annually or on a longer interval, with more frequent (or online) monitoring after a new fault, on a critical or fast-trending unit. A new unit is baselined at commissioning, and the interval is shortened if the DGA trend rises. The manufacturer and IEC/IEEE give a recommended schedule.',
    sections: [
      ['Baseline and routine', 'A baseline DGA is taken at commissioning, then routine samples on a scheduled interval (e.g. annually for a large unit, less often for a small one).'],
      ['Increasing frequency', 'If the DGA trend rises or a fault is suspected, the interval is shortened or online monitoring added, and a close watch kept on the rate.'],
      ['Why the interval matters', 'A too-long interval can miss a fast-developing fault; a too-short one is costly. The interval follows the age, criticality and the trend.'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-partial-discharge-test', topic: 'Testing', level: 'Advanced', minutes: 6,
    title: 'What Is a Partial Discharge (PD) Test?',
    question: 'What is a partial discharge test on a transformer?',
    quick: 'A partial discharge (PD) test measures the small, localised discharges that occur in a void or defect in the insulation when a high voltage is applied, and reports the apparent charge. IEC 60076-3 accepts oil-immersed windings at ≤ 250 pC at 1.58 Ur/√3, with no rise greater than 50 pC, and ≤ 100 pC at 1.2 Ur/√3. Apparent charge is measured by IEC 60270:2025.',
    sections: [
      ['What it measures', 'It applies the induced-voltage profile and detects the PD pulses. Apparent charge, in picocoulombs, is measured by the method in IEC 60270:2025.'],
      ['Acceptance', 'IEC 60076-3: ≤ 250 pC at 1.58 Ur/√3, no rise greater than 50 pC during that measuring period, and ≤ 100 pC at 1.2 Ur/√3.'],
      ['When it is done', 'In IEC 60076-3:2013 the induced test with PD measurement (IVPD) is a routine test for Um > 72.5 kV (special below), and PD measurement is a routine test on dry-type units under IEC 60076-11, and it is also used online to detect a developing PD source in service.'],
    ],
    refs: ['IEC 60270:2025 (PD measurement)', 'IEC 60076-3'],
    comps: ['protection-monitoring', 'insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-tap-changer-selector', topic: 'Components', level: 'Advanced', minutes: 5,
    title: 'What Is the Tap Selector in an OLTC?',
    question: 'What does the tap selector do in an on-load tap-changer?',
    quick: 'The tap selector is the part of the OLTC that makes the connection to each winding tapping, while the diverter (or vacuum) switch handles the actual current interruption and transition. The selector moves the connection to the desired tap, and the diverter bridges the transition so the current is never interrupted. The selector contacts do not interrupt current but must carry it and be well-insulated. It is a maintenance point, although the diverter contacts are the main wear item.',
    sections: [
      ['Its role', 'The selector connects the tap-changer to the selected winding tapping; the diverter switch then makes the transition to the new tap under load.'],
      ['How it works', 'The selector is moved to the required tap while it carries no switched current, and the diverter (oil or vacuum) carries out the current-transfer transition with a resistor or reactor.'],
      ['Maintenance', 'The selector contacts must be checked for wear, and the diverter and its oil (including DGA for acetylene) serviced; the diverter contacts, not the selector, are the main wear item.'],
    ],
    refs: ['IEC 60214 (tap-changers)', 'IEC 60076-1'],
    comps: ['on-load-tap-changers', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oil-oxidation', topic: 'Diagnostics', level: 'Intermediate', minutes: 5,
    title: 'What Is Transformer Oil Oxidation and How Is It Controlled?',
    question: 'What is transformer oil oxidation?',
    quick: 'Oil oxidation is the reaction of the oil with oxygen, accelerated by heat, to form acids, sludge and varnish that lower the dielectric strength and accelerate paper aging. It is controlled by limiting oxygen (a membrane or bladder conservator, a nitrogen blanket or a sealed tank), using an inhibited oil (an antioxidant), keeping the temperature down, and by regular testing (acidity, interfacial tension) so the oil can be filtered or regenerated before it degrades further.',
    sections: [
      ['The reaction', 'Oxygen and heat oxidise the oil, producing acids, peroxides, sludge and varnish. Water and metal catalyze the reaction.'],
      ['Its effect', 'Acids and sludge lower the dielectric strength, wet and age the paper, and can form deposits; it is the main oil-aging mechanism.'],
      ['How to control it', 'Use an inhibited (antioxidant) oil, minimise oxygen contact (sealed tank, membrane conservator or nitrogen blanket), keep the temperature low, and test/filter/regenerate the oil on a schedule.'],
    ],
    refs: ['IEC 60296 (oil)', 'IEEE C57.104'],
    comps: ['oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-cooling-class-rating', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'How Does the Cooling Class Affect the Transformer Rating?',
    question: 'How does the cooling class affect a transformer rating?',
    quick: 'The cooling class (ONAN, ONAF, OFAF, OFWF/ODAF) directly sets the rated output. Natural cooling (ONAN) is the lowest rating, and adding fans (ONAF) or pumps (OFAF) raises the rating of the same unit for a given temperature rise. The nameplate gives the rating per cooling stage, e.g. 40 MVA ONAN and 60 MVA ONAF. A better cooling class gives a higher rating, but uses auxiliaries that need a supply.',
    sections: [
      ['ONAN, ONAF, OFAF', 'ONAN is fully natural and lowest-rated; ONAF adds fans; OFAF/ODAF adds both fans and pumps, giving a higher rating for the same unit.'],
      ['Multi-stage rating', 'A unit is often nameplated at different ratings per cooling stage (e.g. ONAN and ONAF), and the load is set by which stage is running.'],
      ['The trade-off', 'A higher cooling class gives a smaller, lighter unit but requires auxiliary power and a loss of auxiliaries handling; the design and the loading guide set the safe use.'],
    ],
    refs: ['IEC 60076-2', 'IEC 60076-7'],
    comps: ['transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-sizing-calculation', topic: 'Design', level: 'Intermediate', minutes: 6,
    title: 'How Do You Size a Transformer?',
    question: 'How do you calculate the rating of a transformer?',
    quick: 'Size a transformer by summing the connected load, adding the diversity and any future growth, and allowing for the power factor and the step voltage. The kVA/MVA rating = (connected load kW) / power factor, adjusted for diversity and a margin, so the unit can serve the peak and allow a small overload reserve. The voltage, impedance and vector group are set by the network and the system. A design tool (or calculator) does the per-unit check.',
    sections: [
      ['Estimate the load', 'Sum the connected load, apply the diversity so the co-incident demand is used, add the expected growth, and account for the motor inrush and any special load.'],
      ['Convert to kVA', 'Divide the real load (kW) by the power factor to get the kVA, and add a margin for the load and the voltage (and a small overload reserve).'],
      ['Set the rest', 'Choose the voltage ratio, impedance, vector group and cooling to match the network and the application, then check the regulation and the fault level.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'transformer-cooling'], types: ['PT', 'DT'],
    calc: 'calculator.html',
  },
  {
    slug: 'transformer-insulation-paper-grades', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Are the Grades of Transformer Insulation Paper?',
    question: 'What grades of insulation paper are used?',
    quick: 'Transformer insulation paper is graded by its thickness, density and finish, and the type (kraft, thermally-upgraded, aramid, crepe). The grade is chosen for the dielectric stress, the mechanical duty and the temperature. Higher grades (denser, thermally-upgraded or aramid) withstand more stress and heat and are used where the design demands it, while standard kraft is used for the bulk of the winding insulation.',
    sections: [
      ['The types', 'Kraft (standard), thermally-upgraded kraft (TUK), crepe paper (for stretches and leads), aramid (high temperature) and pressboard (structural). The type sets the thermal and dielectric class.'],
      ['The grade', 'Thickness, density and finish (and the oil absorption) are chosen for the void-free dielectric path, the mechanical and the electrical duty.'],
      ['Choosing', 'Pick the paper by the voltage, the temperature rise, the mechanical forces and the oil compatibility; denser, higher-grade paper for the high-stress areas.'],
    ],
    refs: ['IEC 60554 (cellulose paper)', 'IEC 60076-1'],
    comps: ['insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-creepage-clearance', topic: 'Insulation', level: 'Intermediate', minutes: 5,
    title: 'What Is Clearance vs Creepage in a Transformer?',
    question: 'What is the difference between clearance and creepage?',
    quick: 'Clearance is the shortest distance through the air between two conductive parts; creepage is the shortest distance along the surface of an insulator between them. Clearance handles the air dielectric; creepage handles the contaminated or wet surface path. A higher pollution or voltage class needs a longer clearance and creepage, so the design sets both to avoid a flashover or a flash-over along the surface.',
    sections: [
      ['Clearance', 'The air gap between conductors (or to earth). It must be large enough for the voltage and impulse, accounting for the air dielectric strength.'],
      ['Creepage', 'The surface path along an insulator (bushing, barrier). It must be long enough so a contaminated or wet surface does not flashover; it is specified in mm/kV by the pollution class.'],
      ['Why both', 'Both are needed: clearance for the air gap and creepage for the surface, and both are set by the voltage and the site (altitude and pollution).'],
    ],
    refs: ['IEC 60076-3', 'IEC 60815'],
    comps: ['insulation-materials', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-winding-forming', topic: 'Manufacturing', level: 'Intermediate', minutes: 5,
    title: 'How Are Transformer Windings Formed and Shaped?',
    question: 'How is a transformer winding formed?',
    quick: 'A winding is formed by winding the insulated conductor on a former (mandrel) in layers or discs, with the correct tension, the spacing and the insulation, so the turns are even and the winding is tight. After winding, it is clamped, the shape held by the insulation and the spacers, and dried and impregnated. The winding geometry and the clamping determine the insulation and the short-circuit strength.',
    sections: [
      ['The winding process', 'The conductor (round, rectangular, foil or CTC) is wound on a former with the tension, the turns per layer/disc and the insulation set by the design.'],
      ['Holding the shape', 'Spacers, the insulation and the clamping hold the winding shape and the cooling ducts, and the clamping resists the short-circuit forces.'],
      ['Drying and finishing', 'The formed winding is dried to remove moisture and, for dry-type, impregnated; then it is assembled into the core and the tank.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'insulation-materials'], types: ['PT', 'DT', 'DRY'],
  },
  {
    slug: 'transformer-core-annealing', topic: 'Manufacturing', level: 'Advanced', minutes: 5,
    title: 'What Is Core Annealing?',
    question: 'Why is the transformer core steel annealed?',
    quick: 'Core annealing relieves the stress in the grain-oriented electrical steel caused by cutting and laminating, so the magnetic properties (low loss and high permeability) are restored. The laminations are annealed in a controlled atmosphere furnace at the right temperature, Stress-relief annealing applies mainly to wound cores and some cut laminations; the steel’s insulating coating is applied at the mill and survives the anneal. Good annealing keeps the magnetic domains aligned and the loss low.',
    sections: [
      ['Why anneal', 'Cutting and processing introduce stress into the grain-oriented steel, degrading its magnetic properties; annealing relieves it so the loss and the permeability are restored.'],
      ['The process', 'The laminations are annealed in a controlled (reducing) atmosphere at the right temperature and time, then cooled; the mill-applied insulating coating is retained.'],
      ['Why it matters', 'A correctly annealed core has low loss and high permeability; poor annealing raises the losses and the magnetising current.'],
    ],
    refs: ['IEC 60404 (electrical steel)', 'IEC 60076-1'],
    comps: ['conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-dga-ratio-interpretation', topic: 'Diagnostics', level: 'Advanced', minutes: 6,
    title: 'How Are the DGA Gas Ratios Interpreted?',
    question: 'How do you interpret the DGA gas ratios?',
    quick: 'The gas ratios compare pairs of key gases to classify a fault. Common approaches are the Rogers ratios (e.g. CH4/H2, C2H2/C2H4, C2H4/C2H6), the Doernenburg ratios, and the Duval triangle, which assign a fault type — partial discharge, thermal (of rising temperature), or electrical (arcing). The ratios are used with the absolute values and the trend, and the diagnosis guides the next step. Different interpretations exist for mineral oil, ester and other cases.',
    sections: [
      ['The ratios', 'Rogers uses CH4/H2, C2H2/C2H4, C2H4/C2H6; Doernenburg uses CH4/H2, C2H2/C2H4, C2H2/CH4 and C2H6/C2H2 (CO2/CO is a separate indicator of paper involvement); each assigns a fault type by the ratio bands.'],
      ['The categories', 'The ratios separate partial-discharge, thermal faults (low/high temperature) and arcing (electrical) faults.'],
      ['Using it', 'Apply the ratio method, combine it with the absolute gas values and the trend, and verify with an inspection; use the correct interpretation for the fluid (oil or ester).'],
    ],
    refs: ['IEC 60599', 'IEEE C57.104'],
    comps: ['protection-monitoring', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-stray-loss', topic: 'Design', level: 'Advanced', minutes: 6,
    title: 'What Is Stray (Eddy) Loss in a Transformer?',
    question: 'What is stray loss and why does it matter?',
    quick: 'Stray loss is the additional loss from the leakage flux inducing eddy currents in the tank, the core, the leads and the metallic parts, on top of the winding and core loss. It rises with the load (and harmonics) and heats the tank and the metallic parts, causing hot spots and reducing efficiency. It is controlled by using non-magnetic/screened parts, conductive shields and by the design, and is part of the load loss.',
    sections: [
      ['What it is', 'The leakage field from the windings cuts the tank, core, leads and other metallic parts, inducing eddy currents that cause loss and heat.'],
      ['Why it matters', 'It adds to the load loss (lowering efficiency) and can cause a hot spot in the tank or the clamps, so it is a design and a thermal concern.'],
      ['How it is reduced', 'Use non-magnetic materials, conductive/amagnetic shields, and design the close metallic parts to reduce the flux, keeping the stray loss and the heating low.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['conductors-and-core', 'tank-and-mechanical', 'transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-zero-sequence-test', topic: 'Testing', level: 'Advanced', minutes: 5,
    title: 'What Is a Zero-Sequence Test?',
    question: 'What is the zero-sequence impedance test?',
    quick: 'A zero-sequence test measures the zero-sequence impedance of a transformer, which governs the earth-fault current and the protection. It is done by applying a single-phase or zero-sequence voltage (or by exciting the windings in a defined way) and measuring the impedance. The value is used for the earth-fault protection and the system-earth-earthing, especially for a star winding with a neutral that is earthed.',
    sections: [
      ['What it measures', 'The zero-sequence impedance (the impedance seen by the zero-sequence current), which determines the earth-fault current distribution and the protection setting.'],
      ['How it is done', 'The transformer is excited so the zero-sequence current flows, and the impedance is measured. Z0 follows the winding connection and the core (3-limb, 5-limb or shell), so the result is read for that arrangement.'],
      ['Why it matters', 'It sets the earth-fault current and the protection and earthing coordination, so it is a special test by agreement for a transformer with an earthed neutral.'],
    ],
    refs: ['IEC 60076-1:2011', 'IEEE C57.12.90-2026'],
    comps: ['protection-monitoring', 'conductors-and-core'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-efficiency-eco-design', topic: 'Standards', level: 'Intermediate', minutes: 6,
    title: 'What Are the Transformer Efficiency (Eco-design) Requirements?',
    question: 'What are the transformer efficiency / eco-design rules?',
    quick: 'Eco-design/energy-efficiency regulations (e.g. the EU Ecodesign regulation, the US DOE distribution-transformer standard, and national rules) set minimum efficiency levels (Tier 1/2) for distribution transformers, driven by no-load and load loss limits. They push lower-loss, higher-efficiency units to cut the energy use and the losses over the life. The rules affect the design, the material (better steel) and the price, and vary by region and rating.',
    sections: [
      ['The rules', 'EU Ecodesign (Tier 1/2), US DOE distribution-transformer standards and national rules set a minimum efficiency (or a maximum loss) by rating.'],
      ['What they drive', 'The loss limits push lower-loss core steel (amorphous, better CRGO), careful design and higher efficiency, at a higher first cost.'],
      ['The effect', 'The efficiency class is now a key specification and a cost driver, and the rule varies by region and transformer rating.'],
    ],
    refs: ['IEC 60076-1', 'EU Ecodesign Regulation / DOE standards'],
    comps: ['conductors-and-core', 'transformer-cooling'], types: ['DT'],
  },
  {
    slug: 'transformer-fire-containment', topic: 'Applications', level: 'Intermediate', minutes: 5,
    title: 'What Are Transformer Fire Containment Measures?',
    question: 'What fire containment measures are used for a transformer?',
    quick: 'Transformer fire containment uses oil-containment (a bund/catch pit) to prevent a spread, fire walls and separation to contain a fire, and often a fire-fighting system (deluge, water mist, or nitrogen/CO2). The measures contain the oil and a fire so it does not reach other plant or spread, and are sized for the largest unit. They are part of substation and indoor design.',
    sections: [
      ['Oil containment', 'A catch pit (bund) under the transformer contains a full oil release and any fire-fighting water, so the oil does not spread.'],
      ['Separation and walls', 'Fire walls, spacing and a fire-rated enclosure contain a fire and protect adjacent equipment.'],
      ['Suppression', 'A deluge, water-mist, nitrogen or foam system suppresses the fire; the choice depends on the size, location and the indoor/outdoor case.'],
    ],
    refs: ['IEC 60076-1', 'Fire-protection rules (NFPA/IEEE)'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-cooling-bank', topic: 'Design', level: 'Intermediate', minutes: 5,
    title: 'How Are Transformer Cooling (Radiator) Banks Arranged?',
    question: 'How are transformer cooling banks arranged?',
    quick: 'Cooling (radiator) banks are arranged around the tank to provide the required area for the losses, with the banks positioned for even oil flow and a good air supply. They are sized and spaced for the design temperature rise, and connected by the oil taps on the tank. On ONAF units fans are mounted on or near the banks, and the banks must be kept clean and free to let the air flow.',
    sections: [
      ['Arrangement', 'The radiator banks are arranged around the tank with the correct area, spacing and oil-flow path for the design cooling.'],
      ['Air and fans', 'For ONAF, fans are mounted on/beside the banks to force the air and raise the cooling; the air must flow freely and be unobstructed.'],
      ['Maintenance', 'Keep the banks clean (dirt and leaves block the air), check the fans and the oil flow, and confirm the arrangement meets the temperature-rise design.'],
    ],
    refs: ['IEC 60076-2', 'IEC 60076-7'],
    comps: ['transformer-cooling'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-tank-rupture', topic: 'Failures', level: 'Advanced', minutes: 6,
    title: 'What Causes a Transformer Tank to Rupture?',
    question: 'What causes a transformer tank to rupture?',
    quick: 'A transformer tank ruptures when the internal pressure rises faster than the pressure-relief device can handle — usually from a violent internal arcing fault (a short), a severe overpressure, or a blocked/failing relief. The gas generated by the fault, with the oil, raises the pressure. A massive rupture can be catastrophic, so the protection, the relief, the corrosion and the defect must be managed to prevent it.',
    sections: [
      ['The cause', 'A severe internal fault (arcing, a short) generates gas and pressure rapidly; if the relief is blocked or too slow, or the pressure exceeds the tank wall strength, the tank can rupture.'],
      ['Why a burst', 'A weak or corroded tank, an oversized/failed relief, or a protection failure all raise the rupture risk.'],
      ['Prevention', 'Correct protection (differential, Buchholz, pressure-relief), a functional pressure-relief device, a sound tank, and a good condition/no-overload practice minimise the risk.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-protection-coordination', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'What Is Protection Coordination for a Transformer?',
    question: 'How is a transformer protected and the protection coordinated?',
    quick: 'A transformer is protected by differential, overcurrent, earth-fault, and back-up protection, and the settings are coordinated so the correct device operates for a fault without an unnecessary outage. The protection is coordinated with the upstream and downstream protection and set to clear a transformer fault fast, distinguish it from an inrush or an external fault, and provide back-up. The settings and the relay grading are the heart of it.',
    sections: [
      ['The protection', 'Differential for an internal fault, overcurrent and earth-fault for back-up, and the Buchholz/pressure for a gas or pressure fault.'],
      ['Coordination', 'The settings are graded so the nearest protection operates first, and the fast differential clears a transformer fault, with a back-up from the overcurrent and an external-time delay.'],
      ['Avoid a false trip', 'The differential uses a harmonic bias/time delay so the transformer inrush does not trip it; the coordination avoids an unnecessary outage for an external fault.'],
    ],
    refs: ['IEEE C37.91 (transformer protection)', 'IEC 60076-1'],
    comps: ['protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-reactive-power-control', topic: 'Grid', level: 'Intermediate', minutes: 6,
    title: 'How Does a Transformer Help Control Reactive Power?',
    question: 'How does a transformer affect reactive power?',
    quick: 'A transformer affects reactive power through its impedance (a voltage drop and slight reactive absorption) and, more importantly, through an on-load tap-changer (which changes the voltage and hence the reactive flow), and via a shunt reactor or capacitor on its bus. The transformer regulates the voltage, which controls the reactive power and the power factor in the network, and a tap-changer or a reactor at the substation is used to balance it.',
    sections: [
      ['Impedance and drop', 'The transformer impedance causes a voltage drop and a slight reactive absorption, so it affects the voltage and the reactive flow.'],
      ['Tap-changer and voltage', 'The on-load tap-changer regulates the secondary voltage, which in turn changes the reactive power flow to the load and the network.'],
      ['Reactive devices', 'A shunt reactor (to absorb) or a capacitor (to supply) at the substation, coordinated with the transformer, controls the reactive power and the power factor.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.00'],
    comps: ['on-load-tap-changers', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-shunt-vs-series-reactor', topic: 'Grid', level: 'Advanced', minutes: 5,
    title: 'What Is the Difference Between a Shunt and a Series Reactor?',
    question: 'What is the difference between a shunt and a series reactor?',
    quick: 'A shunt reactor is connected phase-to-earth (shunt) to absorb reactive power and control the voltage; a series reactor is connected in series with the line to limit the current and the fault level. The shunt reactor is rated in MVAr and reduces the voltage, while the series reactor is rated in ohms/current and limits the short-circuit and inrush current. They serve different purposes but are both single-winding inductive devices.',
    sections: [
      ['Shunt reactor', 'Connected across the line, it absorbs reactive power, reducing the voltage (used on lightly loaded lines and cables).'],
      ['Series reactor', 'Connected in series, it limits the current, the fault level and the inrush; it has a small reactance and a large current rating.'],
      ['Choosing', 'A shunt reactor for voltage control; a series reactor for current/fault limiting. They are sometimes both needed in a substation.'],
    ],
    refs: ['IEC 60076-6 (reactors)', 'IEEE C57.21'],
    comps: ['conductors-and-core', 'protection-monitoring'], types: ['PT'],
  },
  {
    slug: 'transformer-site-preparation', topic: 'Procurement', level: 'Beginner', minutes: 5,
    title: 'What Site Preparation Does a Transformer Need?',
    question: 'What site preparation does a transformer need?',
    quick: 'Site preparation for a transformer covers the foundation (a concrete pad/plinth, oil-containment), the clearances, the access for delivery (road/crane/survey), the earthing, the cable/busbar connection provision, the fire protection and the space for the cooling and maintenance. It is all arranged before the unit arrives so it can be set, connected and commissioned.',
    sections: [
      ['Foundation and containment', 'A suitable pad/plinth, an oil-containment (bund/catch pit) and the fire protection are built for the transformer.'],
      ['Access and crane', 'The delivery route, the crane access and the clearance for the unit and the transfer are arranged.'],
      ['Connections and earthing', 'The earthing, the cable/busbar terminations and the control/protection wiring are provided, ready for the unit.'],
    ],
    refs: ['IEC 60076-1', 'Site/civil requirements'],
    comps: ['tank-and-mechanical', 'protection-monitoring'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-oltc-oil', topic: 'Components', level: 'Intermediate', minutes: 5,
    title: 'What Is the OLTC Oil and How Is It Maintained?',
    question: 'What is the on-load tap-changer oil?',
    quick: 'The OLTC has its own (often separate) oil in the diverter compartment. It is tested for the same condition (BDV, moisture, DGA) but the focus is on acetylene, which indicates contact arcing from a diverter/contact fault. The oil is changed on a schedule and when the acetylene rises. The tap-changer oil is a key maintenance point because tap-changers are a significant share of transformer failures (CIGRE TB 642).',
    sections: [
      ['Why separate oil', 'The diverter switches are in their own oil compartment so the arcing products are kept from the main oil, and the OLTC oil is tested and changed separately.'],
      ['What to test', 'BDV, moisture and DGA, with the acetylene level indicating contact arcing. A rise in acetylene means the contacts/diverter need attention.'],
      ['Maintenance', 'Change and filter the oil per the schedule, check the contacts, and trend the OLTC-compartment DGA against the manufacturer’s guidance (IEEE C57.139) rather than using it as a trip.'],
    ],
    refs: ['IEC 60214 (tap-changers)', 'IEC 60599'],
    comps: ['on-load-tap-changers', 'oil-fluids-preservation'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-winding-clamping', topic: 'Design', level: 'Advanced', minutes: 5,
    title: 'How Are Transformer Windings Clamped?',
    question: 'How are transformer windings clamped?',
    quick: 'Transformer windings are clamped between the end rings and the frame, with axial pressure applied so the windings stay rigid and resist the short-circuit forces. The clamping pressure is set by the design so the winding is firmly held without over-compressing (which could damage the insulation). The clamping and the end-ring pressure are critical to the short-circuit withstand and to preventing a loose-winding vibration and noise.',
    sections: [
      ['What it does', 'The clamp and the end rings apply an axial pressure so the winding stays rigid and the turns do not move under the short-circuit or vibration.'],
      ['The pressure', 'The clamping pressure is set so the winding is firm but not over-compressed, so the insulation is not damaged and the mechanical strength is adequate.'],
      ['Why it matters', 'A correct clamp resists the short-circuit forces and prevents a loose-winding vibration, noise and insulation chafing.'],
    ],
    refs: ['IEC 60076-5 (short-circuit)', 'IEEE C57.12.90'],
    comps: ['conductors-and-core', 'tank-and-mechanical'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-fault-current', topic: 'Design', level: 'Advanced', minutes: 6,
    title: 'How Do You Calculate Transformer Fault Current?',
    question: 'How is the transformer short-circuit (fault) current calculated?',
    quick: 'The transformer fault current is calculated from the per-unit impedance: Isc = Irated × 100 / Z% (in per-unit, I_fault = I_rated / Z_pu), assuming an infinite source; network impedance reduces it. A lower impedance gives a higher fault current. The short-circuit current is the maximum the winding and the network must withstand, and it sets the short-circuit withstand duty and the protection. A design tool (or calculator) does the per-unit calculation.',
    sections: [
      ['The formula', 'In per-unit, the fault current is the rated current divided by the impedance (I_fault = I_rated / Z_pu). The lower the %Z, the higher the fault current.'],
      ['What it sets', 'The impedance (chosen in the design) and the network impedance set the maximum fault current, which in turn sets the short-circuit withstand duty, the bushing ratings and the protection settings.'],
      ['Why it matters', 'A higher fault current needs a larger withstand and heavier protection; the impedance is chosen to balance the fault level and the regulation.'],
    ],
    refs: ['IEC 60076-5 (short-circuit)', 'IEC 60076-1'],
    comps: ['conductors-and-core', 'protection-monitoring'], types: ['PT', 'DT'],
    calc: 'calculator.html',
  },
  {
    slug: 'transformer-transport-damage', topic: 'Field Service', level: 'Intermediate', minutes: 5,
    title: 'How Do You Inspect a Transformer for Transport Damage?',
    question: 'How do you check a transformer after transport?',
    quick: 'After transport, inspect the transformer for transit damage: check the impact/tilt recorder, the oil level (and for a leak), the bushings and fittings, the tank for dents/rust, and the internal condition (via the DGA, oil and, if the tank was damaged, an internal inspection). A significant impact or a tilt beyond the limit, or a moisture ingress, must be assessed before proceeding. The DGA and oil tests, and an IR/ratio test, confirm the unit is intact.',
    sections: [
      ['Check the recorders', 'Read the impact and tilt recorders to see if the unit exceeded the limits during the trip.'],
      ['Inspect the tank and fittings', 'Look for dents, rust, a leak, a damaged bushing or fitting, and check the oil level.'],
      ['Electric tests', 'Verify the insulation (IR, power factor), the DGA and the oil, and the ratio, so the unit is confirmed intact before it is commissioned.'],
    ],
    refs: ['IEC 60076-1', 'IEEE C57.12.90'],
    comps: ['tank-and-mechanical', 'oil-fluids-preservation', 'transformer-bushings'], types: ['PT', 'DT'],
  },
  {
    slug: 'transformer-standard-testing-requirements', topic: 'Standards', level: 'Intermediate', minutes: 6,
    title: 'What Tests Does a Transformer Standard Require?',
    question: 'What tests does a transformer standard require?',
    quick: 'The IEC 60076 (and IEEE C57) standards require a set of routine, type and special tests. Routine tests (ratio, resistance, no-load/load loss, impedance, dielectric, oil) are run on every unit. Above 72.5 kV, capacitance and tan δ, insulation resistance and DGA are routine as well (IEC 60076-1:2011 cl. 11.1.2.2). Lightning impulse is a type test and is also routine for Um > 72.5 kV (IEC 60076-3:2013). Temperature rise is a type test. Short-circuit withstand is a special test by agreement (IEC 60076-5), as are sound level and the other agreed diagnostics.',
    sections: [
      ['Routine tests', 'Run on every unit: ratio, winding resistance, no-load and load loss, impedance, applied and induced voltage, and the oil tests. For Um above 72.5 kV, IEC 60076-1:2011 clause 11.1.2.2 adds capacitance and tan δ, insulation resistance and dissolved-gas analysis to the routine list. Lightning impulse is routine for Um > 72.5 kV (IEC 60076-3:2013).'],
      ['Type tests', 'Run on a design: the temperature-rise test, and lightning impulse when Um ≤ 72.5 kV. Short-circuit withstand is not a type test.'],
      ['Special tests', 'Run by agreement: short-circuit withstand (IEC 60076-5), sound level, zero-sequence, harmonics and frequency-response analysis. DGA is in this group only when Um is 72.5 kV or below.'],
    ],
    refs: ['IEC 60076-1:2011 (cl. 11.1.2.2)', 'IEEE C57.12.90-2026'],
    comps: ['protection-monitoring', 'transformer-cooling'], types: ['PT', 'DT'],
  },
];
const CATS = ['Design', 'Manufacturing', 'Testing', 'Diagnostics', 'Failures', 'Insulation', 'Components', 'Applications', 'Grid', 'Procurement', 'Standards', 'Field Service'];

function makersFor(types) {
  const out = []; const seen = {};
  MANUF.forEach(function (g) {
    g.makers.forEach(function (x) {
      const t = String(x[3] || '').toUpperCase();
      if (types.some(function (tt) { return t.indexOf(tt) >= 0; }) && !seen[x[0]]) { seen[x[0]] = 1; out.push({ name: x[0], country: g.country, slug: slugify(g.country) }); }
    });
  });
  return out.slice(0, 6);
}
const fmt = function (d) { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

function toc(secs) { return '<ul>' + secs.map(function (s) { return '<li><a href="#' + slugify(s[0]) + '">' + esc(s[0]) + '</a></li>'; }).join('') + '</ul>'; }

function articlePage(a) {
  const { componentSlugHref } = require('./lib/component-href');
  const compLinks = (a.comps || []).map(function (c) { return '<a class="tpill" href="' + componentSlugHref('../', c) + '">' + esc(COMPONENTS[c] || c) + '</a>'; }).join(' ');
  const today = '27 Aug 2026';
  const updated = a.updated ? fmt(a.updated) : '20 Oct 2026'; // default: knowledge technical audit
  const ct = Math.round((a.minutes * 200 + 40) / 55); // rough words ≈ minutes
  const meta = '<div class="ameta"><span>Published ' + today + '</span><span>Updated ' + updated + '</span><span>' + a.minutes + ' min read</span><span class="lvl">' + esc(a.level) + '</span><span class="topic">' + esc(a.topic) + '</span></div>';
  const body = a.sections.map(function (s) {
    if (!Array.isArray(s) || typeof s[0] !== 'string' || typeof s[1] !== 'string' || s[0].length < 2 || s[1].length < 2) {
      throw new Error('knowledge section must be [title, body] in ' + a.slug);
    }
    return '<h2 id="' + slugify(s[0]) + '">' + esc(s[0]) + '</h2><p>' + esc(s[1]) + '</p>';
  }).join('');
  const eq = a.eq ? '<div class="eq"><b style="color:var(--accent)">Equation</b> — ' + esc(a.eq) + '</div>' : '';
  const srcList = KSOURCES[a.slug];
  if (!Array.isArray(srcList) || srcList.length < 2) throw new Error('knowledge article ' + a.slug + ' has no entry in data/knowledge-sources.json');
  const refs = '<h2>References</h2><p style="font-size:.85rem;color:var(--muted)">Standards are cited by edition; clause or table numbers are given only where verified. Check the current edition before contractual use.</p><ul class="krefs">' + srcList.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
  const ex = a.work ? '<div class="box"><b style="color:var(--accent)">Worked example</b><p style="margin-top:6px">' + esc(a.work) + '</p></div>' : '';
  const links = '<h2>Related</h2><div class="rel">' +
    (a.calc ? '<a class="tpill" href="../' + a.calc + '">' + esc(a.calcLabel || 'Calculator') + '</a>' : '') +
    (a.model ? '<a class="tpill" href="../' + a.model + '">3D model</a>' : '') +
    (a.slug === 'power-factor-test' ? '<a class="tpill" href="/engineer-track/module-3.html">Site checks and reporting</a><a class="tpill" href="https://standards.ieee.org/ieee/C57.152/7662/">IEEE C57.152-2025 field guide</a>' : '') +
    require('./lib/part-hub-links').linksFor(a.slug).map(function (l) { return '<a class="tpill" href="/parts/' + l[0] + '/">' + esc(l[1]) + '</a>'; }).join('') +
    '<a class="tpill" href="../books.html">Book series</a><a class="tpill" href="../academy.html">Academy</a></div>';
  const sourcing = a.slug === 'pad-mounted-transformer'
    ? '<p><a href="/manufacturers/distribution-transformers/usa/">Browse U.S. distribution transformer manufacturers</a> or <a href="/rfq.html">draft a transformer RFQ</a>.</p>'
    : '';
  const compSec = compLinks ? '<h2>Related components</h2><div>' + compLinks + '</div>' : '';
  const faq = [
    { q: a.question, a: a.quick }];
  const faqSchema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(function (f) { return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }; }) };
  const techSchema = { '@context': 'https://schema.org', '@type': 'TechArticle', headline: a.title, datePublished: '2026-08-27', dateModified: a.updated || '2026-10-20', author: { '@type': 'Organization', name: 'TransformerPath', url: 'https://transformerpath.com/' }, publisher: { '@type': 'Organization', name: 'TransformerPath' }, mainEntityOfPage: 'https://transformerpath.com/knowledge/' + a.slug + '.html' };
  const schema = '<script type="application/ld+json">' + JSON.stringify(faqSchema) + '</script><script type="application/ld+json">' + JSON.stringify(techSchema) + '</script>';
  const liS = (a.quick.length > 155 ? a.quick.slice(0, 150).replace(/\s+\S*$/, '') + '…' : a.quick);

  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(a.title) + ' | TransformerPath</title>' +
    '<meta name="description" content="' + esc(liS) + '">' +
    '<link rel="canonical" href="https://transformerpath.com/knowledge/' + a.slug + '.html">' +
    '<meta property="og:type" content="article"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(a.title) + '"><meta property="og:url" content="https://transformerpath.com/knowledge/' + a.slug + '.html">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="index,follow">' +
    '<link rel="stylesheet" href="../style.css?v=' + ASSETS.css + '"><link rel="preconnect" href="https://www.googletagmanager.com" crossorigin><link rel="preconnect" href="https://www.google-analytics.com"><link rel="icon" type="image/svg+xml" href="../brand/favicon.svg">' +
    '<style>.k-wrap{max-width:800px;margin:0 auto;padding:44px 20px 90px}.k-wrap h1{font-size:1.85rem;color:var(--ink);line-height:1.2}.k-wrap .lead{color:var(--muted);font-size:1.02rem;line-height:1.6}.k-wrap h2{font-size:1.3rem;color:var(--ink);margin:30px 0 8px}.k-wrap p{color:var(--text);line-height:1.7}.ameta{display:flex;flex-wrap:wrap;gap:10px;font-size:.8rem;color:var(--muted);margin:10px 0 4px}.ameta span{padding:2px 8px;border:1px solid var(--border);border-radius:999px}.lvl,.topic{color:var(--accent);font-weight:600}.quick{background:rgba(245,166,35,.08);border:1px solid var(--accent);border-radius:10px;padding:12px 16px;margin:16px 0}.quick b{color:var(--accent)}.eq{background:var(--bg);border:1px dashed var(--accent);border-radius:8px;padding:10px 14px;margin:14px 0;font-family:monospace;font-size:.92rem}.box{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:12px 16px;margin:14px 0}.rel{margin:6px 0}.tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.74rem;color:var(--text);margin:3px 4px 3px 0}.k-wrap .toc{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px 18px 10px 10px;font-size:.9rem}.k-wrap .toc ul{padding-left:18px;margin:4px 0}.k-wrap .toc a{color:var(--accent)}.method{font-size:.8rem;color:var(--muted);border-top:1px solid var(--border);margin-top:34px;padding-top:14px}</style>' + schema +
    '<link rel="stylesheet" href="../tp-nav.css?v=' + ASSETS.css + '">\n</head>\n<body>\n' + HEAD + '\n<main class="k-wrap">' +
    '<nav style="font-size:.8rem;color:var(--muted);margin-bottom:12px"><a href="../knowledge.html" style="color:var(--accent)">Knowledge</a> › ' + esc(a.topic) + '</nav>' +
    '<h1>' + esc(a.title) + '</h1>' + meta +
    '<div class="quick"><b>Quick answer</b> — ' + esc(a.quick) + '</div>' +
    '<div class="toc"><b>Contents</b>' + toc(a.sections) + '</div>' +
    '<div class="lead" style="margin-top:18px">' + esc(a.question) + '</div>' +
    body + sourcing + (a.slug === 'transformer-rfq-specification' ? tankClaimEvidence() : '') + eq + ex + refs + links + compSec +
    '<div class="method">Technical content is prepared from engineering references, standards frameworks, manufacturer documentation and industry sources. Contractual or compliance decisions should refer to current official standards. <b>TransformerPath Technical Editorial.</b></div>' +
    (tpAff.TRIP_KNOWLEDGE[a.slug] ? tpAff.tripOffers({ slug: a.slug, place: tpAff.TRIP_KNOWLEDGE[a.slug], prefix: '../', disclosureHref: '../affiliate-disclosure.html' }) : '') +
    '<div class="box" style="text-align:center;margin-top:22px"><b style="color:var(--text)">Source transformers for this application</b><p style="color:var(--muted);font-size:.9rem;margin:6px 0 10px">Submit an RFQ or browse manufacturers and components.</p>' +
    '<a class="btn btn-amber" href="../rfq.html" data-track="rfq_started" data-track-component_category="' + esc(a.title) + '">Submit an RFQ</a> <a class="btn btn-outline btn-sm" href="../list-company.html" data-track="supplier_claim_started">Get Verified</a></div>' +
    '</main>\n' + FOOT + '\n<script src="../analytics.js?v=' + ASSETS.js + '" defer></script>\n</body>\n</html>';
}

// Quoting record only: this block deliberately has no form action, network,
 // persistent storage, uploader, or calculation/approval logic.
function tankClaimEvidence() {
  return `<section id="tank-claim-evidence" class="box" aria-labelledby="tank-claim-title">
<h2 id="tank-claim-title">Record evidence behind an internal-arc tank claim</h2>
<p>Use this only if the buyer’s specification asks for internal-arc withstand evidence on a liquid-filled transformer. A test, analysis and supplier statement are different kinds of evidence. Ask which tank and accessory configuration is covered, and note any differences from the offered design. <a href="https://www.cigre.org/article/future-proofing-transformer-tanks-why-passive-protection-against-internal-arc-should-be-studied">CIGRE task-force overview</a>.</p>
<p id="tank-claim-note">This creates a draft on this page. Nothing is stored or sent by TransformerPath. Use non-confidential document references, not reports or drawings. Missing evidence stays unverified; the record is not a pass, approval or certification.</p>
<fieldset aria-describedby="tank-claim-note" style="min-width:0;border:0;margin:0;padding:0">
<legend style="font-weight:700">Optional quote evidence record</legend>
<label for="tank-claim-clause" style="display:block;margin-top:10px">Buyer requirement, clause and revision</label>
<input id="tank-claim-clause" maxlength="160" autocomplete="off" style="box-sizing:border-box;width:100%">
<label for="tank-claim-design" style="display:block;margin-top:10px">Offered tank and accessories covered, or differences</label>
<input id="tank-claim-design" maxlength="240" autocomplete="off" style="box-sizing:border-box;width:100%">
<label for="tank-claim-type" style="display:block;margin-top:10px">Evidence type</label>
<select id="tank-claim-type" autocomplete="off" style="box-sizing:border-box;width:100%"><option>Not supplied</option><option>Test report</option><option>Engineering analysis</option><option>Manufacturer statement only</option><option>More than one type (describe in reference)</option></select>
<label for="tank-claim-ref" style="display:block;margin-top:10px">Evidence reference, revision/date and any exclusions</label>
<input id="tank-claim-ref" maxlength="240" autocomplete="off" style="box-sizing:border-box;width:100%">
<button class="btn btn-outline btn-sm" type="button" id="tank-claim-build" hidden style="margin-top:12px">Prepare copyable record</button>
<label for="tank-claim-output" style="display:block;margin-top:10px">Copyable record · engineer review required</label>
<textarea id="tank-claim-output" rows="7" readonly style="box-sizing:border-box;width:100%;max-width:100%">Internal-arc tank evidence — Engineer review required
Buyer requirement, clause and revision: [Not supplied]
Offered tank and accessories covered, or differences: [Not supplied]
Evidence type: [Not supplied]
Evidence reference, revision/date and exclusions: [Not supplied]</textarea>
<noscript><p>JavaScript is off. Copy the blank record above and fill it in separately.</p></noscript>
</fieldset>
<script>(function(){
  var get=function(id){return document.getElementById(id);};
  var button=get('tank-claim-build'), output=get('tank-claim-output');
  if(!button || !output) return;
  var fields=[['Buyer requirement, clause and revision','tank-claim-clause'],['Offered tank and accessories covered, or differences','tank-claim-design'],['Evidence type','tank-claim-type'],['Evidence reference, revision/date and exclusions','tank-claim-ref']];
  button.hidden=false;
  button.addEventListener('click',function(){
    output.value=['Internal-arc tank evidence — Engineer review required'].concat(fields.map(function(field){
      var value=get(field[1]).value.trim();
      return field[0]+': '+(!value || value==='Not supplied' ? '[Not supplied]' : value);
    })).join(String.fromCharCode(10));
    output.focus(); output.select();
  });
})();</script>
</section>`;
}

function membership(taxonomy) {
  const owner = {};
  (taxonomy.clusters || []).forEach(function (cluster) {
    const members = [];
    if (cluster.pillar_slug) members.push(cluster.pillar_slug);
    (cluster.spokes || []).forEach(function (slug) { members.push(slug); });
    members.forEach(function (slug) {
      if (!owner[slug]) owner[slug] = [];
      owner[slug].push(cluster.id);
    });
  });
  return owner;
}

function hubCard(a, grade, lifecycle, label, role) {
  const search = [a.title, a.question, a.topic, a.slug, a.level, lifecycle, label].join(' ').toLowerCase();
  const roleHtml = role === 'pillar' ? '<span class="kh-role">Pillar</span>' : '';
  return '<a class="card kcard" href="knowledge/' + a.slug + '.html" data-topic="' + esc(a.topic) + '" data-level="' + esc(a.level) + '" data-lifecycle="' + esc(lifecycle) + '" data-search="' + esc(search) + '">' +
    roleHtml +
    '<span class="topic" style="color:var(--accent);font-size:.72rem;text-transform:uppercase">' + esc(a.topic) + '</span>' +
    '<h3>' + esc(a.title) + '</h3>' +
    '<span class="kh-meta">' + esc(a.level) + ' · ' + a.minutes + ' min · <span class="kh-grade kh-grade-' + esc(grade) + '">' + esc(grade) + '</span></span>' +
    '<span class="kh-life">' + esc(label) + '</span>' +
    '</a>';
}

function hubClientScript() {
  return '<script>\n' +
    '(function () {\n' +
    '  var form = document.getElementById("kh-filters");\n' +
    '  if (!form) return;\n' +
    '  var cards = Array.prototype.slice.call(document.querySelectorAll("a.kcard"));\n' +
    '  var clusters = Array.prototype.slice.call(document.querySelectorAll("[data-kh-cluster]"));\n' +
    '  var countEl = document.getElementById("kh-count");\n' +
    '  var groups = [];\n' +
    '  function flatten(node, out) {\n' +
    '    if (typeof node === "string") out.push(node.toLowerCase());\n' +
    '    else if (Array.isArray(node)) node.forEach(function (n) { flatten(n, out); });\n' +
    '    else if (node && typeof node === "object") Object.keys(node).forEach(function (k) { flatten(node[k], out); });\n' +
    '  }\n' +
    '  function needlesFor(token) {\n' +
    '    var set = [token];\n' +
    '    groups.forEach(function (terms) {\n' +
    '      var hit = terms.some(function (term) {\n' +
    '        if (!term || term.length < 2) return false;\n' +
    '        if (term === token) return true;\n' +
    '        if (token.length >= 3 && term.length >= 3 && (term.indexOf(token) !== -1 || token.indexOf(term) !== -1)) return true;\n' +
    '        return false;\n' +
    '      });\n' +
    '      if (hit) terms.forEach(function (term) { if (term && term.length >= 3) set.push(term); });\n' +
    '    });\n' +
    '    return set;\n' +
    '  }\n' +
    '  function matchesQuery(text, query) {\n' +
    '    var tokens = query.toLowerCase().trim().split(/\\s+/).filter(Boolean);\n' +
    '    if (!tokens.length) return true;\n' +
    '    return tokens.every(function (tok) {\n' +
    '      return needlesFor(tok).some(function (n) { return n.length >= 2 && text.indexOf(n) !== -1; });\n' +
    '    });\n' +
    '  }\n' +
    '  function apply() {\n' +
    '    var topic = form.topic.value;\n' +
    '    var level = form.level.value;\n' +
    '    var life = form.lifecycle.value;\n' +
    '    var query = form.q.value || "";\n' +
    '    var shown = 0;\n' +
    '    cards.forEach(function (card) {\n' +
    '      var ok = (!topic || card.getAttribute("data-topic") === topic) &&\n' +
    '        (!level || card.getAttribute("data-level") === level) &&\n' +
    '        (!life || card.getAttribute("data-lifecycle") === life) &&\n' +
    '        matchesQuery(card.getAttribute("data-search") || "", query);\n' +
    '      card.classList.toggle("is-hidden", !ok);\n' +
    '      if (ok) shown++;\n' +
    '    });\n' +
    '    clusters.forEach(function (sec) {\n' +
    '      sec.hidden = !sec.querySelector("a.kcard:not(.is-hidden)");\n' +
    '    });\n' +
    '    if (countEl) countEl.textContent = "Showing " + shown + " of " + cards.length + " articles";\n' +
    '  }\n' +
    '  form.addEventListener("submit", function (ev) { ev.preventDefault(); apply(); });\n' +
    '  form.addEventListener("input", apply);\n' +
    '  form.addEventListener("change", apply);\n' +
    '  fetch("/data/search-synonyms.json").then(function (r) { return r.json(); }).then(function (data) {\n' +
    '    groups = (data.categories || []).map(function (cat) {\n' +
    '      var terms = [];\n' +
    '      flatten(cat.primary_keyword, terms);\n' +
    '      flatten(cat.synonyms, terms);\n' +
    '      flatten(cat.abbreviations, terms);\n' +
    '      flatten(cat.technical_terms, terms);\n' +
    '      flatten(cat.local_language_terms, terms);\n' +
    '      return terms;\n' +
    '    });\n' +
    '    apply();\n' +
    '  }).catch(function () {});\n' +
    '  apply();\n' +
    '})();\n' +
    '</script>\n';
}

function build() {
  const taxonomy = JSON.parse(fs.readFileSync('data/knowledge-taxonomy.json', 'utf8'));
  const labels = taxonomy.lifecycle_labels || {};
  const bySlug = {};
  ARTICLES.forEach(function (a) { bySlug[a.slug] = a; });
  const owner = membership(taxonomy);
  const missing = ARTICLES.filter(function (a) { return !owner[a.slug] || owner[a.slug].length !== 1 || !taxonomy.lifecycle || !taxonomy.lifecycle[a.slug]; });
  if (missing.length) {
    console.error('build-knowledge: taxonomy does not place every article in exactly one cluster with a lifecycle');
    missing.forEach(function (a) { console.error('  ' + a.slug); });
    process.exit(1);
  }

  fs.mkdirSync('knowledge', { recursive: true });
  const keep = {};
  const grades = {};
  ARTICLES.forEach(function (a) {
    const html = articlePage(a);
    fs.writeFileSync('knowledge/' + a.slug + '.html', html);
    grades[a.slug] = scoreHtml(html).grade;
    keep[a.slug + '.html'] = 1;
    console.log('OK knowledge/' + a.slug + '.html');
  });
  fs.readdirSync('knowledge').forEach(function (name) {
    if (name.endsWith('.html') && !keep[name]) {
      fs.unlinkSync('knowledge/' + name);
      console.log('removed knowledge/' + name);
    }
  });

  const topics = CATS.filter(function (c) { return ARTICLES.some(function (a) { return a.topic === c; }); });
  const levels = [];
  ARTICLES.forEach(function (a) { if (levels.indexOf(a.level) < 0) levels.push(a.level); });
  const lives = taxonomy.lifecycle_values || [];
  function options(values, labelOf) {
    return '<option value="">All</option>' + values.map(function (v) {
      return '<option value="' + esc(v) + '">' + esc(labelOf ? labelOf(v) : v) + '</option>';
    }).join('');
  }

  const listItems = [];
  let position = 0;
  const clusterHtml = taxonomy.clusters.map(function (cluster, index) {
    const ordered = [];
    if (cluster.pillar_slug) ordered.push(cluster.pillar_slug);
    (cluster.spokes || []).forEach(function (slug) { ordered.push(slug); });
    const cards = ordered.map(function (slug) {
      const a = bySlug[slug];
      const life = taxonomy.lifecycle[slug];
      const role = slug === cluster.pillar_slug ? 'pillar' : 'spoke';
      position += 1;
      listItems.push({ '@type': 'ListItem', position: position, name: a.title, url: 'https://transformerpath.com/knowledge/' + a.slug + '.html' });
      return hubCard(a, grades[slug], life, labels[life] || life, role);
    }).join('');
    return '<section class="kh-cluster" id="cluster-' + esc(cluster.id) + '" data-kh-cluster="' + esc(cluster.id) + '">' +
      '<h2>' + (index + 1) + '. ' + esc(cluster.title) + '</h2>' +
      '<div class="grid kh-grid">' + cards + '</div></section>';
  }).join('');

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://transformerpath.com/' },
      { '@type': 'ListItem', position: 2, name: 'Knowledge', item: 'https://transformerpath.com/knowledge.html' }
    ]
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Transformer knowledge articles',
    numberOfItems: listItems.length,
    itemListElement: listItems
  };
  const schema = '<script type="application/ld+json">' + JSON.stringify(breadcrumb) + '</script><script type="application/ld+json">' + JSON.stringify(itemList) + '</script>';
  const hubStyle = '<style>' +
    '.kh-filters{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px;align-items:flex-end}' +
    '.kh-filters label{display:flex;flex-direction:column;gap:4px;font-size:.75rem;color:var(--muted)}' +
    '.kh-filters select,.kh-filters input{background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:8px 10px;font:inherit;min-width:150px}' +
    '.kh-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}' +
    '.kcard{display:flex;flex-direction:column;gap:6px;padding:16px}' +
    '.kcard.is-hidden{display:none}' +
    '.kh-meta,.kh-life{font-size:.8rem;color:var(--muted)}' +
    '.kh-role{font-size:.72rem;font-weight:700;color:var(--accent);text-transform:uppercase}' +
    '.kh-grade{font-weight:700}' +
    '.kh-grade-DEEP{color:var(--green)}' +
    '.kh-grade-OK{color:var(--accent)}' +
    '.kh-cluster h2{font-size:1.2rem;color:var(--ink);margin:22px 0 8px}' +
    '#kh-count{font-size:.85rem;color:var(--muted);margin:8px 0 0}' +
    '</style>';

  const idx = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Transformer Knowledge — Technical Answers | TransformerPath</title>' +
    '<meta name="description" content="Clear, source-referenced answers to transformer engineering questions — design, manufacturing, testing, diagnostics, insulation, components and applications.">' +
    '<link rel="canonical" href="https://transformerpath.com/knowledge.html">' +
    '<link rel="stylesheet" href="style.css?v=' + ASSETS.css + '">' +
    '<link rel="icon" type="image/svg+xml" href="brand/favicon.svg">' +
    '<link rel="stylesheet" href="tp-nav.css?v=' + ASSETS.css + '">' +
    hubStyle + schema +
    '</head><body>' +
    HEAD +
    '\n<section class="hero" style="padding:48px 0 26px"><div class="container" style="max-width:960px"><h1 style="font-size:2rem">Transformers, explained</h1><p style="color:var(--muted);max-width:720px">Best answers to transformer-engineering questions — written neutrally, referenced to standards, and linked to the tools, components, manufacturers and book chapters that go deeper.</p></div></section>' +
    '<main id="main" class="container" style="max-width:960px;padding:0 0 60px">' +
    '<form id="kh-filters" action="/knowledge.html" method="get">' +
    '<label for="kh-topic">Topic<select id="kh-topic" name="topic">' + options(topics) + '</select></label>' +
    '<label for="kh-level">Level<select id="kh-level" name="level">' + options(levels) + '</select></label>' +
    '<label for="kh-life">Lifecycle<select id="kh-life" name="lifecycle">' + options(lives, function (v) { return labels[v] || v; }) + '</select></label>' +
    '<label for="kh-q">Search<input id="kh-q" name="q" type="search" placeholder="Search articles" autocomplete="off"></label>' +
    '</form>' +
    '<p id="kh-count">' + ARTICLES.length + ' articles</p>' +
    '<noscript><p style="font-size:.85rem;color:var(--muted)">Filters and search run in the browser. Every article stays linked below.</p></noscript>' +
    clusterHtml +
    '<p style="font-size:.8rem;color:var(--muted);margin-top:30px">Technical content is prepared from engineering references, standards frameworks, manufacturer documentation and industry sources. Contractual or compliance decisions should refer to current official standards. <b>TransformerPath Technical Editorial.</b></p>' +
    '</main>' + FOOT + '\n' +
    hubClientScript() +
    '<script src="analytics.js?v=' + ASSETS.js + '" defer></script>\n</body>\n</html>';
  fs.writeFileSync('knowledge.html', require('./lib/shadow-asset-paths').rootAbsoluteAssets(idx));
  console.log('OK knowledge.html index |', ARTICLES.length, 'articles');
  tpAff.stampStaticTrips();
}

if (require.main === module) build();
module.exports = { ARTICLES: ARTICLES, CATS: CATS, build: build };
