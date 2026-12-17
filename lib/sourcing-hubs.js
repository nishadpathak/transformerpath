'use strict';

const directory = require('../data/directory-index.json');
const manufacturers = directory.companies.filter(c => c.kind === 'manufacturer');
const countries = new Set(manufacturers.map(c => c.country).filter(c => c && c !== '—'));
const cents = require('./paid-listings').PAYMENT_LINKS.csv_tenders?.amountCents;
const actions = `<p><a href="/rfq.html">Free RFQ Board</a> · <a href="/data.html#csv_tenders">Tenders CSV${cents ? ' ($' + cents / 100 + ')' : ''}</a> · <a href="/data.html">Data CSVs</a><br>
<small>CSV purchase: one-time payment. <a href="/about.html">Request a refund within 14 days</a>.</small></p>`;

const hubs = {
  CMP_OLTC: {
    intro: 'An on-load tap-changer regulates voltage by changing the effective turns ratio while the transformer carries load. Check the proposed model against the tap-winding diagram. An off-circuit tap changer is not an OLTC.',
    rows: [
      ['Electrical duty', 'Confirm rated through-current and step voltage together, insulation levels, tap range, number of positions, phase arrangement and winding connection.'],
      ['Switching', 'Request the selector and diverter arrangement, vacuum or oil switching method, compartment boundaries, oil sampling points and contact inspection intervals.'],
      ['Acceptance', 'Agree applicable IEC 60214 or IEEE C57.131 editions, routine and type test evidence, witness points and monitoring signals.'],
      ['Fit and service', 'Check tank mounting, drive and controller compatibility, delivery date, spare parts and local overhaul support.']
    ]
  },
  MAT_PRESSBOARD: {
    intro: 'Transformerboard provides solid insulation and mechanical support. Distinguish sheet suppliers from fabricators of finished spacers, cylinders and machined kits.',
    rows: [
      ['Grade', 'Specify the applicable IEC 60641 grade, density, thickness and tolerances.'],
      ['Processing', 'Agree moisture limits, drying and impregnation conditions, dimensional changes and compression data.'],
      ['Delivery', 'Request batch test records, drawing approval, moisture protection and a delivery schedule.']
    ]
  },
  '765-kv': {
    intro: 'For a 765 kV transmission project, start with the named factory. A company voltage ceiling does not establish that a specific plant can build, test or ship your unit.',
    rows: [
      ['Ratings', 'Confirm winding voltages, MVA, insulation levels including impulse withstand, and three-phase unit versus single-phase bank.'],
      ['Factory tests', 'Agree IEC or IEEE/ANSI editions, routine, type and special tests, laboratory capacity, witness points and FAT reports.'],
      ['Site access', 'Check shipping mass and dimensions, route clearances, separate bushing shipments, assembly and site testing.'],
      ['Schedule', 'Ask for current backlog, long-lead components and a dated manufacturing slot.']
    ]
  }
};

function sourcing(key) {
  const hub = hubs[key];
  if (!hub) return '';
  return `<section class="sourcing"><p>${hub.intro}</p>
<p><strong>Scope:</strong> Listing or profile verification is not product certification, type-test approval or a delivery guarantee. Confirm capability and lead time directly.</p>
<h2>What to confirm before requesting a quote</h2>
<table class="hub-tbl"><thead><tr><th>Area</th><th>Ask the supplier</th></tr></thead>
<tbody>${hub.rows.map(([label, question]) => `<tr><th scope="row">${label}</th><td>${question}</td></tr>`).join('')}</tbody></table>
<p><a href="/manufacturers.html">${manufacturers.length} manufacturers across ${countries.size} countries</a> · Directory snapshot: ${directory.generated.slice(0,10)} · <a href="/components.html">Components</a> · <a href="/materials.html">Materials</a></p>
<p><a href="/components/oltc/">OLTC suppliers</a> · <a href="/materials/transformerboard/">Transformerboard</a> · <a href="/manufacturers/capability/765-kv/">765 kV manufacturers</a></p>
<p><a href="/markets.html">Markets</a> · <a href="/markets/canada/">Canada</a> · <a href="/markets/turkiye/">Türkiye</a> · <a href="/tenders.html">Tenders</a> · <a href="/intel.html">Daily Intel</a> · <a href="/ai-lab/#scope">Compare confirmed and inferred scope</a></p>
<p><a href="/guides/transformer-inquiry/">Write the inquiry</a> · <a href="/guides/reading-a-transformer-nameplate/">Read the nameplate</a> · <a href="/guides/vector-group-and-paralleling/">Vector group and paralleling</a> · <a href="/guides/factory-acceptance-tests/">Factory acceptance tests</a> · ${key === 'CMP_OLTC' ? '<a href="/guides/dissolved-gas-analysis/">Dissolved-gas results</a>' : '<a href="/guides/cooling-and-temperature-rise/">Cooling and temperature rise</a>'}</p>
${actions}
<p>Suppliers: <a href="/claim-profile.html">Claim a profile</a> · <a href="/verified.html">Verified profiles</a> · <a href="/sponsor.html">Sponsorships</a></p></section>`;
}

module.exports = { sourcing, actions };
