/* Build-time markup for the local-only TP buyer evidence sheets. */
'use strict';

const records = {
  'delivery-route': {
    title: 'Heavy-haul route review',
    intro: 'Record the preliminary shipping envelope before order, and match the final shipping drawing to the haulier’s survey before dispatch. A changed mass, package geometry or configuration reopens that review.',
    caution: 'This record does not establish route feasibility or a permit. The haulier and relevant authorities decide.',
    fields: [
      ['shipment', 'Project / shipment reference'],
      ['route', 'Named origin, destination and route reference'],
      ['envelope', 'Envelope stage', 'select', ['Preliminary for quote', 'Final for dispatch', 'Changed; review reopened']],
      ['drawing', 'Current shipping drawing and revision'],
      ['package', 'Heaviest / largest package: mass, dimensions and units', 'area'],
      ['survey', 'Haulier’s dated survey and drawing revision reviewed', 'area'],
      ['restrictions', 'Restrictions, exceptions and agreed dispatch hold point', 'area'],
      ['permits', 'Permit owner, references, status and due date', 'area'],
      ['review', 'Named haulier reviewer and signoff reference/date']
    ],
    links: [
      ['Collett’s route-survey scope', 'https://www.collett.co.uk/consulting/'],
      ['Building-access worksheet', '/learn/installation-path/#building-access']
    ]
  },
  'building-access': {
    title: 'Building-access fit sheet',
    intro: 'Have the installation lead mark up both the move-in and future removal paths against the unit’s OEM drawing. Keep shipping envelope, handling envelope and final operating clearances separate.',
    caution: 'This sheet records evidence and open items. It cannot approve a route, floor, lift or installation.',
    fields: [
      ['asset', 'Asset identification and OEM drawing/revision'],
      ['path', 'Move-in and removal path drawing/revision'],
      ['openings', 'Limiting openings and turns; evidence reference', 'area'],
      ['envelope', 'Handling configuration and envelope; drawing reference', 'area'],
      ['floors', 'Floor-load verification reference and structural reviewer', 'area'],
      ['clearances', 'Installed clearances and service access; evidence reference', 'area'],
      ['action', 'Open items, named owner and due date', 'area'],
      ['review', 'Installation lead’s review reference and date']
    ],
    links: [
      ['Eaton installation guidance for dry-type units', 'https://www.eaton.com/content/dam/eaton/products/low-voltage-power-distribution-controls-systems/transformer/transformer-dry-type-install-best-practices-white-paper-WP009003EN.pdf'],
      ['Heavy-haul route review', '/logistics.html#delivery-route']
    ]
  },
  'containment-handover': {
    title: 'Oil-containment handover record',
    intro: 'Have the site environmental lead record usable containment capacity, the approved drainage arrangement and who owns follow-up after storms. Include the signed reference in the owner’s installation handover.',
    caution: 'Record the project requirements; this sheet gives no universal capacity, discharge or draining rule.',
    fields: [
      ['asset', 'Asset / containment reference and inspection date'],
      ['basis', 'Governing project and jurisdictional requirements'],
      ['capacity', 'Usable capacity and units; verification reference', 'area'],
      ['drainage', 'Approved drainage arrangement and document reference', 'area'],
      ['storm', 'Post-storm inspection owner and trigger from site plan', 'area'],
      ['exceptions', 'Open findings, action owner and due date', 'area'],
      ['review', 'Environmental lead’s signed handover reference and date']
    ],
    links: [
      ['US EPA example for oil-filled equipment', 'https://www.epa.gov/oil-spills-prevention-and-preparedness-regulations/secondary-containment-oil-filled-operation']
    ]
  },
  'storage-custodian': {
    title: 'Transformer storage custodian log',
    intro: 'Record receipt condition and retention requirements for this exact unit and shipped configuration. The next inspection date comes from the governing OEM or contract requirement, not a standard interval supplied by TP.',
    caution: 'Storage status and warranty coverage do not establish readiness to energize.',
    fields: [
      ['asset', 'Asset ID, model and serial number'],
      ['basis', 'Exact-model OEM document/revision and storage location'],
      ['receipt', 'Received configuration and condition; dated evidence reference', 'area'],
      ['custodian', 'Named storage custodian and handover date'],
      ['inspection', 'Latest inspection, evidence reference and next due date', 'area'],
      ['warranty', 'Written warranty start trigger and contract clause', 'area'],
      ['exceptions', 'Exceptions, approver or OEM response, owner and next action', 'area'],
      ['review', 'Custodian review date and record revision']
    ],
    links: [
      ['Eaton manual example (not a substitute for the exact-model manual)', 'https://www.eaton.com/content/dam/eaton/products/medium-voltage-power-distribution-control-systems/iec-assemblies-mv-switchgear/ulusoy-dry-type-transformers/eaton-ulusoy-transformer-manual-mn009002-en-us.pdf#page=6']
    ]
  },
  'spare-deployment': {
    title: 'Private spare deployment plan',
    intro: 'Use a tabletop exercise to test the path from fault to replacement. Keep physical availability separate from the owner’s review of transport, installation and outage arrangements.',
    caution: 'This is a private planning note, not a booking or request to providers, and a restoration estimate is not a commitment.',
    fields: [
      ['asset', 'Asset scenario / proposed substitute and approval reference'],
      ['stock', 'Spare planning status', 'select', ['On hand; plan not reviewed', 'Proposed; availability unconfirmed', 'Owner review documented']],
      ['release', 'Release authority, stock location and release conditions', 'area'],
      ['haul', 'Transport lead, readiness and logistics plan reference', 'area'],
      ['install', 'Installation lead, required approvals and evidence reference', 'area'],
      ['outage', 'Outage window, authorizing role and dependencies', 'area'],
      ['restore', 'Estimated restoration time, assumptions and basis', 'area'],
      ['exercise', 'Tabletop review date, open actions, owners and due dates', 'area']
    ],
    links: [
      ['US Department of Energy resilience report', 'https://www.energy.gov/sites/default/files/2024-10/EXEC-2022-001242%20-%20Large%20Power%20Transformer%20Resilience%20Report%20signed%20by%20Secretary%20Granholm%20on%207-10-24.pdf#page=28']
    ]
  },
  'disposal-evidence': {
    title: 'PCB classification and disposal record',
    intro: 'Keep classification evidence separate from the scrap quotation. Record what the laboratory or responsible authority actually classified, including any equipment parts or compartments not covered.',
    caution: 'Unknown is not PCB-free. Use the applicable local requirements and an appropriately authorized disposal provider, with independent confirmation from the responsible environmental reviewer.',
    fields: [
      ['asset', 'Asset ID and jurisdiction'],
      ['status', 'Classification evidence status', 'select', ['Unknown / not evidenced', 'Report received; review pending', 'Classification recorded by reviewer']],
      ['evidence', 'Lab report or lawful classification reference, date and result', 'area'],
      ['coverage', 'Components/compartments covered and known evidence gaps', 'area'],
      ['contractor', 'Responsible contractor, authorization and approved route reference', 'area'],
      ['closeout', 'Shipment/manifest and disposal closeout references', 'area'],
      ['review', 'Environmental reviewer, dated decision and any outstanding actions', 'area']
    ],
    links: [
      ['US EPA transformer disposal example', 'https://www.epa.gov/sites/default/files/2015-08/documents/pcb-disposal_0.pdf#page=26']
    ]
  }
};

const assets = '<link rel="stylesheet" href="/learn/installation-path/evidence.css"><script src="/learn/installation-path/evidence.js" defer></script>';
const localNote = 'Entries are not submitted or stored by this worksheet. Print or save a PDF in your approved workspace, then clear any sensitive notes before leaving the device.';
function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
}

function evidenceRecord(key) {
  if (!Object.hasOwn(records, key)) throw new Error('Unknown buyer evidence record: ' + key);
  const r = records[key];
  return [
    '<section class="tp-evidence-record" id="' + esc(key) + '" data-evidence-record aria-labelledby="' + esc(key) + '-title">',
    '  <h2 id="' + esc(key) + '-title" data-evidence-title>' + esc(r.title) + '</h2>',
    '  <p>' + esc(r.intro) + '</p>',
    '  <p class="tp-evidence-note" data-evidence-caution>' + esc(r.caution) + '</p>',
    '  <details>',
    '    <summary>Open ' + esc(r.title.toLowerCase()) + '</summary>',
    '    <p class="tp-evidence-note">' + esc(localNote) + '</p>',
    '    <div class="tp-evidence-grid">',
    ...r.fields.map(([slug, label, type, options]) => {
      const id = esc(key + '-' + slug);
      const control = type === 'select'
        ? '<select id="' + id + '" autocomplete="off" data-evidence-value><option value="">Not recorded</option>' +
          options.map(option => '<option>' + esc(option) + '</option>').join('') + '</select>'
        : type === 'area'
          ? '<textarea id="' + id + '" maxlength="800" rows="2" autocomplete="off" spellcheck="false" data-evidence-value></textarea>'
          : '<input id="' + id + '" type="text" maxlength="240" autocomplete="off" spellcheck="false" data-evidence-value>';
      return '      <label for="' + id + '"' + (type === 'area' ? ' class="tp-evidence-wide"' : '') + '><span>' + esc(label) + '</span>' + control + '</label>';
    }),
    '    </div>',
    '    <div class="tp-evidence-actions" data-evidence-actions hidden><button type="button" data-evidence-print>Print / save as PDF</button><button type="button" data-evidence-clear>Clear this sheet</button></div>',
    '  </details>',
    '  <ul class="tp-evidence-links">' + r.links.map(([label, url]) => '<li><a href="' + esc(url) + '">' + esc(label) + '</a></li>').join('') + '</ul>',
    '</section>'
  ].join('\n');
}

module.exports = { assets, evidenceRecord };
