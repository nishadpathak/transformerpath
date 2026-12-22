'use strict';
const guides = [
  [
    "directory",
    "Where should I start a transformer enquiry?",
    "Start with the job: a new unit, a replacement part or work on an installed transformer. Compare the specific factory or service team, not just the parent company.",
    "Destination;Rating and voltages;Required delivery date",
    "manufacturers",
    "services",
    "rfq"
  ],
  [
    "manufacturers",
    "Can this factory build my transformer?",
    "Ask for a reference at the combined rating and voltage. A factory’s annual MVA output is not the maximum rating of one unit.",
    "Plant address;Cooling and impedance;Applicable test reports",
    "approved-vendors",
    "laboratories",
    "rfq"
  ],
  [
    "manufacturer-listings",
    "How do I check a new manufacturer listing?",
    "Match the legal entity to the production site and request a comparable delivered design. A listing alone does not establish utility approval.",
    "Factory identity;Design reference;Test scope",
    "manufacturers",
    "approved-vendors",
    "rfq"
  ],
  [
    "accessories",
    "Will a replacement accessory fit?",
    "Match the installed part number and drawing revision before accepting an equivalent. Check mounting dimensions and electrical interfaces separately.",
    "Nameplate photo;Terminal layout;Seal and fluid compatibility",
    "components",
    "component-availability",
    "rfq"
  ],
  [
    "components",
    "What makes two transformer parts interchangeable?",
    "Compare the original drawing with the proposed replacement and ask the supplier to identify every deviation in writing.",
    "Original part code;Interface drawing;Operating limits",
    "accessories",
    "materials",
    "rfq"
  ],
  [
    "component-availability",
    "Is listed stock ready to ship?",
    "Ask for a dated stock confirmation for the exact revision. Separate available quantity from units awaiting inspection or production.",
    "Batch traceability;Dispatch location;Reserved quantity",
    "components",
    "logistics",
    "rfq"
  ],
  [
    "materials",
    "How should I compare transformer material offers?",
    "Compare the same grade, finished dimensions and test basis. For electrical steel, compare loss figures at the same frequency and flux density.",
    "Grade and tolerance;Batch certificate;Minimum order and lead time",
    "components",
    "laboratories",
    "rfq"
  ],
  [
    "machinery",
    "How do I compare transformer production lines?",
    "Ask each builder to quote output for the same drawing, material and shift duration. Include changeovers and planned downtime.",
    "Workpiece limits;Acceptance run;Tooling and training",
    "materials",
    "software",
    "directory"
  ],
  [
    "laboratories",
    "Does accreditation cover my transformer test?",
    "Check the current certificate annex for the named facility and test method. An impulse voltage is not an operating voltage or a short-circuit rating.",
    "Test standard and edition;Specimen limits;Witnessing and report date",
    "manufacturers",
    "services",
    "rfq"
  ],
  [
    "services",
    "Can the transformer be repaired on site?",
    "Ask the provider to separate field work from workshop work and identify what must be transported. Confirm how the repaired unit will be tested.",
    "Fault history;Site access and outage;Post-repair tests",
    "rental-emergency",
    "laboratories",
    "rfq"
  ],
  [
    "rental-emergency",
    "What do I need for an emergency transformer rental?",
    "Send both system voltages, frequency and load profile. Ask for the earliest energisation date, including transport and commissioning, not just dispatch.",
    "Connection layout;Rental period;Return and removal costs",
    "logistics",
    "services",
    "directory"
  ],
  [
    "epc",
    "What belongs in a substation EPC quotation?",
    "Use one scope matrix for every bidder. Assign responsibility for civil works, transformer supply, protection integration and energisation.",
    "Single-line diagram;Utility interface;Exclusions and handover tests",
    "utilities",
    "manufacturers",
    "directory"
  ],
  [
    "monitoring",
    "How should I compare transformer monitoring systems?",
    "Separate measured channels from calculated indicators. Ask how alarms and historical data remain accessible if the subscription ends.",
    "Gas or sensor list;Data export;Calibration and recurring fees",
    "software",
    "laboratories",
    "directory"
  ],
  [
    "recycling",
    "Is oil regeneration the same as disposal?",
    "Regeneration treats oil for possible reuse. Disposal removes waste through an appropriate route. Request a documented assessment before comparing these options.",
    "Oil analysis;Transport permissions;Treatment or disposal record",
    "services",
    "laboratories",
    "directory"
  ],
  [
    "approved-vendors",
    "Does approval apply to this order?",
    "Match the issuing utility, factory, product class and validity period to the tender. Approval for another site or rating may not apply.",
    "Original approval notice;Approved scope;Current expiry or revision",
    "utilities",
    "manufacturers",
    "directory"
  ],
  [
    "suppliers",
    "How do I compare supplier quotations?",
    "Normalise currency, delivery terms and exclusions before comparing totals. Separate one-time tooling from recurring unit cost.",
    "Quantity breaks;Freight and duties;Warranty terms",
    "accessories",
    "materials",
    "rfq"
  ],
  [
    "vendors",
    "How should I qualify a vendor?",
    "Identify the contracting entity and the actual maker. Ask distributors for current authorisation covering the product and destination.",
    "Legal entity;Factory or principal;After-sales responsibility",
    "approved-vendors",
    "suppliers",
    "rfq"
  ],
  [
    "education",
    "Which transformer course fits my team?",
    "Choose by the task participants must perform after training. Distinguish attendance certificates from assessed practical competence.",
    "Prerequisites;Hands-on hours;Assessment method",
    "jobs",
    "learn",
    "events"
  ],
  [
    "logistics",
    "What does a transformer heavy-haul quote need?",
    "Provide shipping dimensions and transport mass, not only the MVA rating. Ask who covers the route survey and final positioning.",
    "Centre of gravity;Route and permits;Unloading and jacking",
    "manufacturers",
    "epc",
    "directory"
  ],
  [
    "utilities",
    "How do I find the right utility procurement route?",
    "Identify the network owner for the project location. Check its official procurement portal for current registration and tender requirements.",
    "Network territory;Vendor registration;Tender reference",
    "grids",
    "approved-vendors",
    "markets"
  ],
  [
    "grids",
    "Can I use country grid data as a purchase specification?",
    "Use national data for preliminary screening. Obtain project-specific connection requirements from the relevant operator before ordering.",
    "Connection voltage;Frequency and earthing;Utility specification",
    "utilities",
    "markets",
    "approved-vendors"
  ],
  [
    "buyers-guide",
    "What should a transformer RFQ contain?",
    "Send all bidders the same duty, site conditions and acceptance schedule. Require an explicit list of technical and commercial deviations.",
    "Load and voltage ratio;Loss evaluation;Delivery and tests",
    "manufacturers",
    "laboratories",
    "rfq"
  ],
  [
    "markets",
    "How do I assess a new transformer market?",
    "Check the grid owner, procurement rules and local service arrangements separately. Installed projects do not establish open demand.",
    "Utility requirements;Import responsibilities;Local support",
    "utilities",
    "services",
    "events"
  ],
  [
    "associations",
    "How can I verify industry membership?",
    "Look for the legal entity in the association’s current register. Membership is not product certification or tender approval.",
    "Member category;Region;Current register",
    "education",
    "approved-vendors",
    "events"
  ],
  [
    "software",
    "How do I evaluate transformer engineering software?",
    "Run the same reference case in each tool. Compare assumptions, reproducibility and export formats before committing to a licence.",
    "Supported calculations;Validation example;Annual cost per user",
    "monitoring",
    "education",
    "learn"
  ],
  [
    "jobs",
    "What should I check before applying for a transformer role?",
    "Confirm the employer and vacancy on its careers site. Distinguish factory duties from travelling field assignments.",
    "Work location;Required experience;Application deadline",
    "education",
    "manufacturers",
    "learn"
  ],
  [
    "media",
    "How do I assess a transformer publication?",
    "Check whether the article identifies its original sources and whether sponsorship is disclosed. Confirm technical claims against primary documents.",
    "Publication date;Author expertise;Source links",
    "associations",
    "events",
    "learn"
  ],
  [
    "buyers",
    "How do I check a transformer buying opportunity?",
    "Verify the contracting organisation and original notice before preparing an offer. A directory entry is not an active tender.",
    "Closing date;Eligibility;Official submission route",
    "utilities",
    "approved-vendors",
    "markets"
  ],
  [
    "map",
    "Does a map marker identify a factory?",
    "Confirm whether the address is a plant, sales office or service centre. Ask which location will manufacture or support the order.",
    "Site function;Dispatch address;Service radius",
    "manufacturers",
    "services",
    "directory"
  ],
  [
    "industry-services",
    "Which specialist should I approach first?",
    "For an existing asset, start with the observed issue and available reports. Separate diagnostic work from repair and transport quotations.",
    "Asset history;Required deliverable;Outage date",
    "services",
    "laboratories",
    "rfq"
  ]
];
const labels = {rfq:'Prepare an RFQ',directory:'Browse all directories',learn:'Explore learning resources',events:'Find industry events',epc:'EPC contractors'};
function addGuide(file, html) {
  const row = guides.find(r => r[0]+'.html' === file);
  if (!row || html.includes('id="tp-buying-guide"')) return html;
  const [key, question, answer, checks, ...links] = row;
  const link = target => {
    const query = target === 'rfq' && key === 'services' ? '?directory=service' : '';
    const label = labels[target] || target[0].toUpperCase()+target.slice(1).replace(/-/g,' ');
    return '<a href="/'+target+'.html'+query+'" data-track="directory_guide_click" data-track-section="'+key+'" data-track-destination="'+target+'">'+label+'</a>';
  };
  const block = '<section id="tp-buying-guide" aria-labelledby="tp-buying-question" style="max-width:960px;margin:28px auto;padding:18px;line-height:1.6;overflow-wrap:anywhere;border-top:1px solid var(--border)">' +
    '<h2 id="tp-buying-question" style="font-size:1.25rem">'+question+'</h2><p>'+answer+'</p><ul>'+
    checks.split(';').map(item=>'<li>'+item+'</li>').join('')+'</ul><p>'+links.map(link).join(' · ')+'</p></section>';
  return html.replace(/<\/main\s*>|<footer\b|<\/body>/i, tag => block+tag);
}
module.exports = {addGuide, guides};
