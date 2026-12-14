#!/usr/bin/env node
/* TTC-7 directory batch. Official sites were fetched on 11 Dec 2026.
 * A figure that was not on those pages is not written. No emails, phones,
 * personal names, or contact_flag. Sister-company certificates are not copied.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function read(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}
function write(rel, doc) {
  fs.writeFileSync(path.join(root, rel), JSON.stringify(doc, null, 2) + '\n');
}

const CHECKED = '2026-12-11';

const manuf = read('data/manufacturers.json');
function country(name) {
  return manuf.find(function (group) { return group.country === name; });
}
function ensureMaker(group, row) {
  if (!group) throw new Error('missing country ' + row[0]);
  if (group.makers.some(function (maker) { return maker[0] === row[0]; })) return;
  group.makers.push(row);
}

const uae = country('UAE');
uae.makers = uae.makers.filter(function (maker) { return maker[0] !== 'Federal Power Transformers LLC'; });
if (!country('GCC')) {
  const at = manuf.indexOf(country('Qatar'));
  manuf.splice(at, 0, { country: 'GCC', region: 'Middle East', flag: '', makers: [] });
}
ensureMaker(country('GCC'), [
  'Federal Power Transformers LLC',
  'ICAD-1, Mussafah, Abu Dhabi',
  'https://federalpowertransformers.com',
  'PT,DRY,DT'
]);
ensureMaker(country('USA'), [
  'Emerald Transformer',
  'McKinney, TX',
  'https://www.emeraldtransformer.com',
  'PT,DT'
]);
ensureMaker(country('China'), [
  'Chongqing Yuhe Electric Power Equipment Co., Ltd.',
  'Fuling District, Chongqing',
  'https://www.yoheep.com/en/about-us.html',
  'PT,DT,DRY'
]);
ensureMaker(country('India'), [
  'Modern Transformers Pvt. Ltd.',
  'Ghaziabad',
  'https://www.moderntransformers.com',
  'PT,DT,DRY'
]);
ensureMaker(country('South Africa'), [
  'GANELEC',
  'Johannesburg',
  'https://ganelec.co.za',
  'PT,DT,DRY'
]);
ensureMaker(country('South Africa'), [
  'Transformer Manufacturers (Pty) Ltd',
  'Germiston',
  'https://transformerman.com',
  'DT'
]);
write('data/manufacturers.json', manuf);

const accessories = read('data/accessories.json');
const xinya = accessories.suppliers.find(function (row) {
  return row.slug === 'jiang-su-xinya-high-voltage-testing-equipment-co-ltd' ||
    row.slug === 'jiangsu-xinya-high-voltage-testing-equipment-co-ltd';
});
if (xinya) xinya.slug = 'jiangsu-xinya-high-voltage-testing-equipment-co-ltd';

function addAccessory(row) {
  if (accessories.suppliers.some(function (existing) { return existing.slug === row.slug; })) return;
  accessories.suppliers.push(row);
}
const accessoryBase = {
  listing_status: 'unclaimed',
  listing_tier: 'listed',
  verification_status: 'Unclaimed',
  verification_date: '—',
  updated: CHECKED,
  role: 'MANUFACTURER'
};
[
  {
    name: 'Aqua Tech Polymers',
    slug: 'aqua-tech-polymers',
    country: 'India',
    state: 'Madhya Pradesh',
    city: 'Indore',
    website: 'https://aquatechpolymers.com',
    categories: ['Pressboard and kraft bonding adhesives'],
    description: 'Indore manufacturer of bonding adhesives for transformer insulation, including press-board adhesive and kraft-paper adhesive. The official site names grades ATP-3900B and ATP-120 for power-transformer bonding. A plant rating beyond those grades is not stated here.',
    directory_source_title: 'Aqua Tech Polymers official site',
    directory_evidence_url: 'https://aquatechpolymers.com/',
    evidence_source: 'Official site checked 11 December 2026.'
  },
  {
    name: 'Precise Electricals',
    slug: 'precise-electricals',
    country: 'India',
    state: 'Maharashtra',
    city: 'Thane',
    website: 'https://preciseelectricals.com',
    categories: ['Low-voltage current transformers and voltage transformers'],
    description: 'Thane manufacturer of low-voltage instrument transformers, founded in 1971. The official site lists current transformers and voltage transformers. A maximum voltage or burden range is not copied beyond that product list.',
    directory_source_title: 'Precise Electricals official site',
    directory_evidence_url: 'https://preciseelectricals.com/',
    evidence_source: 'Official site checked 11 December 2026. Founded 1971 is on the company site.'
  },
  {
    name: 'Shankar Brazing Works',
    slug: 'shankar-brazing-works',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    website: 'https://shankarbrazingworks.com',
    categories: ['Bushing metal parts, LV windings, busbars, flexible jumpers, and epoxy bushings'],
    description: 'Mumbai manufacturer of transformer bushing metal parts, LV windings, fabricated busbars, laminated copper flexible jumpers, and epoxy bushings. The contact page gives the works address in Mumbai, Maharashtra. A voltage class for the bushings is not stated here.',
    directory_source_title: 'Shankar Brazing Works official site',
    directory_evidence_url: 'https://shankarbrazingworks.com/',
    evidence_source: 'Official site and contact page checked 11 December 2026.'
  },
  {
    name: 'Gurukrupa Enterprise',
    slug: 'gurukrupa-enterprise',
    country: 'India',
    state: 'Gujarat',
    city: 'Vadodara',
    website: 'https://gurukrupaent.com',
    categories: ['Pressboard / insulation materials', 'Electrical insulation materials'],
    description: 'Vadodara supplier of transformer insulating materials, including epoxy resin and hardener, fiberglass components, silica gel, and bushing insulation parts. This is Gurukrupa Enterprise at gurukrupaent.com. It is a separate listing from any other Gurukrupa firm. Founded in 2000, as the about page states.',
    directory_source_title: 'Gurukrupa Enterprise official site',
    directory_evidence_url: 'https://gurukrupaent.com/',
    evidence_source: 'Official about and contact pages checked 11 December 2026.'
  },
  {
    name: 'Navkar Transcore Pvt. Ltd.',
    slug: 'navkar-transcore-pvt-ltd',
    country: 'India',
    state: 'Gujarat',
    city: 'Ahmedabad',
    website: 'https://www.ntplindia.co.in',
    categories: ['CRGO (core steel)', 'Magnetic cores'],
    description: 'Ahmedabad maker of CRGO slit rolls, transformer laminations, built cores, shunt-reactor cores, and toroidal cores. A maximum core mass or a loss grade is not stated here.',
    directory_source_title: 'Navkar Transcore official site',
    directory_evidence_url: 'https://www.ntplindia.co.in/',
    evidence_source: 'Official site checked 11 December 2026.'
  },
  {
    name: 'CMSA',
    slug: 'cmsa',
    country: 'Colombia',
    state: 'Antioquia',
    city: 'Medellín',
    website: 'https://cmsa.com.co',
    categories: ['Winding wire', 'CRGO (core steel)', 'Electrical insulation materials'],
    description: 'Medellín supplier of enamelled copper and aluminium wire, silicon electrical steel, electrical insulation, and transformer accessories. The official catalogue publishes those product groups. A manufacturing plant rating is not stated here.',
    directory_source_title: 'CMSA official site',
    directory_evidence_url: 'https://cmsa.com.co/',
    evidence_source: 'Official site checked 11 December 2026.'
  },
  {
    name: 'RHM International',
    slug: 'rhm-international',
    country: 'USA',
    state: 'Massachusetts',
    city: 'Brookline',
    website: 'https://rhmintl.com',
    categories: ['Bushings (HV, LV)'],
    description: 'Brookline, Massachusetts maker of dry-type high-voltage equipment. The official site lists transformer bushings using RIF insulation, wall and special bushings, current transformers, and cable terminators. The contact page gives 280 Clark Road, Brookline, MA. A maximum system voltage is not copied here.',
    directory_source_title: 'RHM International official site',
    directory_evidence_url: 'https://rhmintl.com/',
    evidence_source: 'Official site and contact page checked 11 December 2026.'
  },
  {
    name: 'CM Tap Changer',
    slug: 'cm-tap-changer',
    country: 'Brazil',
    state: 'Paraná',
    city: 'Curitiba',
    website: 'https://cmtapchangerlatam.com',
    categories: ['Tap changers (OLTC / DETC)'],
    description: 'Curitiba supplier of on-load tap changers, off-circuit tap changers, motor-drive units, filters, and relays for transformer tap changers. The official site publishes those product groups in Portuguese. A voltage class is not stated here.',
    directory_source_title: 'CM Tap Changer official site',
    directory_evidence_url: 'https://cmtapchangerlatam.com/',
    evidence_source: 'Official site checked 11 December 2026.'
  },
  {
    name: 'Nantong Baiwei Electric Co., Ltd.',
    slug: 'nantong-baiwei-electric-co-ltd',
    country: 'China',
    state: 'Jiangsu',
    city: 'Nantong',
    website: 'https://www.ntbwelectric.com',
    categories: ['Winding wire', 'Copper / CTC conductors'],
    description: 'Nantong magnet-wire manufacturer, brand BAIWEI Electric, established in 2008. The official site lists enamelled winding wire, including enamelled copper flat wire, paper-insulated wire, and Nomex-covered continuously transposed cable (CTC). A conductor size range is not stated here.',
    directory_source_title: 'Nantong Baiwei Electric official site',
    directory_evidence_url: 'https://www.ntbwelectric.com/',
    evidence_source: 'Official site checked 11 December 2026.'
  }
].forEach(function (row) { addAccessory(Object.assign({}, accessoryBase, row)); });
write('data/accessories.json', accessories);

const services = read('data/services.json');
function addService(row) {
  if (services.services.some(function (existing) { return existing.id === row.id; })) return;
  services.services.push(row);
}
[
  {
    id: 'srv:transformer-technologies-llc',
    company_name: 'Transformer Technologies LLC',
    country: 'USA',
    state_province: 'Oregon',
    city: 'Salem',
    website: 'https://www.transformertechnologies.com',
    service_types: ['Transformer recycling and dismantling', 'PCB handling'],
    description: 'Salem, Oregon service company for transformer and oil recycling, on-site dismantling, and PCB handling. The official site publishes those services. A disposal-capacity figure is not stated here.',
    verification_source: 'https://www.transformertechnologies.com/',
    capability_source_url: 'https://www.transformertechnologies.com/'
  },
  {
    id: 'srv:transformer-lifecycle-services-llc',
    company_name: 'Transformer Lifecycle Services, LLC',
    country: 'USA',
    state_province: 'Florida',
    city: 'Altamonte Springs',
    website: 'https://asplundhpower.com/tls/',
    service_types: ['Transformer and substation services', 'Maintenance'],
    description: 'Altamonte Springs transformer and substation service company within Asplundh Power. The official page titles the business as independent transformer and substation services and publishes maintenance work. An installation rating is not stated on the page checked.',
    verification_source: 'https://asplundhpower.com/tls/',
    capability_source_url: 'https://asplundhpower.com/tls/'
  },
  {
    id: 'srv:transformer-service-inc',
    company_name: 'Transformer Service Inc',
    country: 'USA',
    state_province: 'New Hampshire',
    city: 'Concord',
    website: 'https://transformer-svc.com',
    service_types: ['Transformer oil testing', 'Oil re-refining', 'Leak repair', 'LTC service'],
    description: 'Concord, New Hampshire transformer service company. The official site publishes oil testing and analysis in its laboratory, oil re-refining, leak repair, and LTC and tap-changer service. A laboratory accreditation is not stated here.',
    verification_source: 'https://transformer-svc.com/',
    capability_source_url: 'https://transformer-svc.com/'
  },
  {
    id: 'srv:cm-tap-changer',
    company_name: 'CM Tap Changer',
    country: 'Brazil',
    state_province: 'Paraná',
    city: 'Curitiba',
    website: 'https://cmtapchangerlatam.com',
    service_types: ['Tap-changer service'],
    description: 'Curitiba company publishing on-load and off-circuit tap changers, motor drives, filters, and relays. Service scope beyond the products named on the site is not stated here.',
    verification_source: 'https://cmtapchangerlatam.com/',
    capability_source_url: 'https://cmtapchangerlatam.com/'
  },
  {
    id: 'srv:transformer-manufacturers-pty-ltd',
    company_name: 'Transformer Manufacturers (Pty) Ltd',
    country: 'South Africa',
    state_province: 'Gauteng',
    city: 'Germiston',
    website: 'https://transformerman.com',
    service_types: ['Rewinding', 'Refurbishment'],
    description: 'Germiston company that manufactures medium-range distribution transformers and publishes rewinding and refurbishment. The contact page gives 14 Simon Bekker Road, Germiston South. A maximum unit rating is not stated here.',
    verification_source: 'https://transformerman.com/',
    capability_source_url: 'https://transformerman.com/about-us/'
  },
  {
    id: 'srv:henque-1579-pty-ltd',
    company_name: 'Henque 1579 (Pty) Ltd',
    country: 'South Africa',
    state_province: 'Mpumalanga',
    city: 'Secunda',
    website: 'https://www.switchgearoil.co.za',
    service_types: ['Transformer oil purification', 'Transformer and switchgear repair'],
    description: 'Secunda service company, Henque 1579 (Pty) Ltd, trading as SWITCHGEAR. The official site publishes transformer oil purification and transformer and switchgear repair and maintenance. A purification throughput is not stated here.',
    verification_source: 'https://www.switchgearoil.co.za/',
    capability_source_url: 'https://www.switchgearoil.co.za/'
  },
  {
    id: 'srv:sd-crt',
    company_name: 'SD-CRT',
    country: 'Türkiye',
    state_province: 'İstanbul',
    city: 'İstanbul',
    website: 'https://sd-crt.com',
    service_types: ['Cast-resin transformer engineering', 'Factory acceptance testing', 'Coil replacement'],
    description: 'İstanbul engineering firm for cast-resin dry-type transformers. The official site publishes engineering, factory acceptance testing, coil replacement, and turnkey factory setups. A design rating limit is not stated here.',
    verification_source: 'https://sd-crt.com/en',
    capability_source_url: 'https://sd-crt.com/en'
  }
].forEach(function (row) {
  addService(Object.assign({
    verification_status: 'Unclaimed',
    verification_date: '—',
    profile_page: true,
    directory_publish: true
  }, row));
});
write('data/services.json', services);

const machinery = read('data/machinery.json');
if (!machinery.machinery.some(function (row) { return row.slug === 'acore-filtration'; })) {
  machinery.machinery.push({
    id: 'mach:acore-filtration',
    name: 'Acore Filtration',
    manufacturer: 'Acore Filtration',
    category_id: 'MAC_OIL_FILTRATION',
    category: 'Oil Purification & Filtration Plants',
    country: 'China',
    city: 'Chongqing',
    website: 'https://www.acoreoilpurifier.com',
    machine_type: 'Vacuum transformer oil purifiers, mobile purification plants, dry-air generators, and oil testing equipment',
    transformer_application: 'Chongqing manufacturer of vacuum transformer oil purifiers, mobile oil purification plants, dry-air generators, and oil testing equipment. A flow-rate range is not stated here.',
    source: 'https://www.acoreoilpurifier.com/',
    last_verified: CHECKED,
    slug: 'acore-filtration',
    directory_publish: true,
    profile_page: true,
    rfq_eligible: true
  });
}
machinery.total_machinery_records = machinery.machinery.length;
write('data/machinery.json', machinery);

const stated = read('data/stated-profiles.json');
stated['chongqing-yuhe-electric-power-equipment-co-ltd'] = {
  city: 'Fuling District, Chongqing',
  short_description: 'Chongqing Yuhe Electric Power Equipment Co., Ltd. (重庆渝和电力设备有限公司), trading as Yohe, is one equipment company founded in 2011. yuhedl.com and yoheep.com describe that same manufacturer. The English about page lists oil-immersed transformers (S11, S13, S20, S22), epoxy-resin cast dry-type transformers at 10–35 kV (SCB11, SCB12, SCB13, SCB14, SCB18), and amorphous-alloy transformers (SCBH15, SCBH17, SCBH19 and S(B)H15/21/25-M). The product index also lists YB-series box-type substations and HV/LV switchgear. A unit kVA range is not stated on the pages checked. Certifications of the sister engineering and survey companies are not copied here.',
  product_types: 'Oil-immersed distribution and power transformers; epoxy-resin cast dry-type transformers; amorphous-alloy transformers; box-type substations; HV/LV switchgear',
  max_voltage_kv: '35',
  founded_year: '2011',
  plants: 'Building H, No. 188 Julong Avenue, Lidu, Fuling District, Chongqing (yuhedl.com); No. 27, Juye Avenue, Ma\'an Street, Fuling District, Chongqing (yoheep.com)'
};
stated['modern-transformers-pvt-ltd'] = {
  city: 'Ghaziabad',
  short_description: 'Ghaziabad transformer manufacturer. The official site lists distribution, power, inverter-duty, earthing, and furnace-duty transformers. A maximum unit rating is not stated here.'
};
stated['ganelec'] = {
  city: 'Johannesburg',
  short_description: 'Johannesburg manufacturer and distributor of distribution transformers, oil-immersed and dry-type transformers, transformer radiators, and tanks. The about page says the manufacturing factory is in Johannesburg and that products conform to IEC standards. A maximum unit rating is not stated here.'
};
stated['transformer-manufacturers-pty-ltd'] = {
  city: 'Germiston',
  short_description: 'Germiston manufacturer of medium-range distribution transformers, also publishing rewinding and refurbishment. A maximum unit rating is not stated here.'
};
stated['emerald-transformer'] = Object.assign({}, stated['emerald-transformer'] || {}, {
  city: 'McKinney, TX',
  short_description: 'United States transformer company. The locations page names a headquarters in McKinney, Texas, and publishes repair, remanufacture, and recycling services. A single-plant new-unit rating is not claimed from that page.'
});
write('data/stated-profiles.json', stated);

const directory = read('data/event-directory.json');
function retargetXinya(node) {
  if (Array.isArray(node)) {
    node.forEach(retargetXinya);
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (node.slug === 'jiang-su-xinya-high-voltage-testing-equipment-co-ltd') {
    node.slug = 'jiangsu-xinya-high-voltage-testing-equipment-co-ltd';
    node.directory = 'accessories';
    node.href = '/accessories/jiangsu-xinya-high-voltage-testing-equipment-co-ltd/';
  }
  Object.keys(node).forEach(function (key) { retargetXinya(node[key]); });
}
retargetXinya(directory);
write('data/event-directory.json', directory);

const extras = read('data/permanent-id-extras.json');
function addExtra(row) {
  if (extras.some(function (existing) { return existing.slug === row.slug; })) return;
  extras.push(row);
}
[
  ['aqua-tech-polymers', 'Aqua Tech Polymers', 'India', 'accessories'],
  ['precise-electricals', 'Precise Electricals', 'India', 'accessories'],
  ['shankar-brazing-works', 'Shankar Brazing Works', 'India', 'accessories'],
  ['gurukrupa-enterprise', 'Gurukrupa Enterprise', 'India', 'accessories'],
  ['navkar-transcore-pvt-ltd', 'Navkar Transcore Pvt. Ltd.', 'India', 'accessories'],
  ['cmsa', 'CMSA', 'Colombia', 'accessories'],
  ['rhm-international', 'RHM International', 'USA', 'accessories'],
  ['cm-tap-changer', 'CM Tap Changer', 'Brazil', 'accessories'],
  ['nantong-baiwei-electric-co-ltd', 'Nantong Baiwei Electric Co., Ltd.', 'China', 'accessories'],
  ['transformer-technologies-llc', 'Transformer Technologies LLC', 'USA', 'services'],
  ['transformer-lifecycle-services-llc', 'Transformer Lifecycle Services, LLC', 'USA', 'services'],
  ['transformer-service-inc', 'Transformer Service Inc', 'USA', 'services'],
  ['henque-1579-pty-ltd', 'Henque 1579 (Pty) Ltd', 'South Africa', 'services'],
  ['sd-crt', 'SD-CRT', 'Türkiye', 'services'],
  ['acore-filtration', 'Acore Filtration', 'China', 'machinery']
].forEach(function (row) {
  addExtra({ slug: row[0], name: row[1], country: row[2], directory: row[3] });
});
write('data/permanent-id-extras.json', extras);

const integrity = read('data/directory-integrity.json');
integrity.flags = integrity.flags || [];
if (!integrity.flags.some(function (flag) {
  return flag.directory === 'manufacturers' && flag.name === 'Federal Power Transformers LLC' && flag.field === 'country';
})) {
  integrity.flags.push({
    directory: 'manufacturers',
    name: 'Federal Power Transformers LLC',
    country: 'GCC',
    field: 'country',
    label: 'regional_not_a_country',
    checked: CHECKED,
    source: 'https://federalpowertransformers.com',
    note: 'Public directory country is the GCC region. The plant city stays on the census row.'
  });
  write('data/directory-integrity.json', integrity);
}

console.log('TTC-7 source records written');
