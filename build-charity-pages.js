#!/usr/bin/env node
/* Build static profile pages for the Energy Access & Education Programme
 * charities listed in data/charities.json.
 *
 * One page per charity at /charities/<slug>/ — an individual, indexable
 * profile (like the company profile pages), written for search and for
 * AI answer engines: unique title/meta per charity, an answer-first
 * opening paragraph, a facts table, and schema.org NGO JSON-LD.
 *
 * Every fact on a page comes from data/charities.json, which is verified
 * against the organisation's official website and its official charity
 * register entry. Nothing here is invented. The official website link is
 * a followed link — the backlink is part of the programme gift.
 *
 * Run: node build-charity-pages.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ORIGIN = 'https://transformerpath.com';
const CHECKED = '24 December 2026';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'charities.json'), 'utf8'));
const charities = data.charities || [];

/* Per-charity SEO copy. Titles/descriptions are written for how people
 * actually search for each organisation; the facts in them (register,
 * number, regions, focus) all come from the verified record. */
const SEO = {
  'solaraid': {
    title: 'SolarAid — Solar Energy Access Charity in Malawi & Zambia | TransformerPath',
    meta: 'SolarAid (Solar Aid) is a UK registered charity (1115960) that catalyses markets for solar lights and solar power for homes, schools and clinics in rural Malawi, Zambia and sub-Saharan Africa. Registration, focus areas and official website.',
    lead: 'SolarAid is an international charity, registered in the United Kingdom (Charity Commission no. 1115960), that catalyses markets for solar lights and solar power for homes, schools and clinics in rural sub-Saharan Africa. Founded in 2006 and based in London, it works mainly in Malawi and Zambia, building local solar markets so households can replace kerosene lighting with safe, affordable solar power.'
  },
  'practical-action': {
    title: 'Practical Action — Energy Access & Development Charity | TransformerPath',
    meta: 'Practical Action is a UK registered charity (247257), founded in 1966, that works with communities on practical technology including clean energy access in Africa, Asia and Latin America. Registration, focus areas and official website.',
    lead: 'Practical Action is an international development charity, registered in the United Kingdom (Charity Commission no. 247257), that works with communities on practical technology, including clean energy access. Founded in 1966 as the Intermediate Technology Development Group, it works across Africa, Asia and Latin America, including Bangladesh, Kenya, Malawi, Nepal and Zimbabwe.'
  },
  'renewable-world': {
    title: 'Renewable World — Renewable Energy Access Charity in Kenya, Nepal & Tanzania | TransformerPath',
    meta: 'Renewable World is a UK registered charity (1119467) tackling poverty through renewable energy, promoting affordable, reliable energy services for low-income consumers in Kenya, Nepal and Tanzania. Registration, focus areas and official website.',
    lead: 'Renewable World is a UK registered charity (Charity Commission no. 1119467) that tackles poverty through renewable energy. Based in Brighton and founded in 2007, it promotes affordable, reliable energy services for low-income consumers, with programmes in Kenya, Nepal and Tanzania covering energy for livelihoods, health and education.'
  },
  'we-care-solar': {
    title: 'We Care Solar — Solar Power for Health Facilities & Maternal Care | TransformerPath',
    meta: 'We Care Solar is a US 501(c)(3) nonprofit that designs and deploys solar electric systems, including the Solar Suitcase, to provide reliable light and power in low-resource health facilities worldwide. Registration, focus areas and official website.',
    lead: 'We Care Solar is a US nonprofit (501(c)(3), EIN 30-0627106) based in Berkeley, California, that designs and deploys solar electric systems for health facilities that lack reliable power. Founded in 2010, it is best known for the Solar Suitcase, a portable solar system that provides light and power for maternal and emergency care in low-resource clinics worldwide.'
  },
  'solar-sister': {
    title: 'Solar Sister — Women Clean-Energy Entrepreneurs in Nigeria & Tanzania | TransformerPath',
    meta: 'Solar Sister is a US 501(c)(3) nonprofit that recruits and trains women as clean-energy entrepreneurs who distribute solar lights, home systems and clean cookstoves in off-grid communities in Nigeria and Tanzania. Registration, focus areas and official website.',
    lead: 'Solar Sister is a US nonprofit (501(c)(3), EIN 27-1185128) that recruits and trains women as clean-energy entrepreneurs in off-grid communities in Africa. Founded in 2010, its entrepreneurs distribute solar lights, solar home systems and clean cookstoves, with its main work in Nigeria and Tanzania.'
  },
  'engineers-without-borders-usa': {
    title: 'Engineers Without Borders USA — Community Engineering & Energy Infrastructure NGO | TransformerPath',
    meta: 'Engineers Without Borders USA is a US 501(c)(3) nonprofit that partners with underserved communities to design and build engineering projects, including energy, water and infrastructure systems. Registration, focus areas and official website.',
    lead: 'Engineers Without Borders USA is a US nonprofit (501(c)(3), EIN 84-1589324) that partners with underserved communities to design and build engineering projects, including energy, water and infrastructure systems. Founded in 2002 and based in Denver, Colorado, it works through volunteer engineers and student and professional chapters in the United States and internationally.'
  },
  'givepower-foundation': {
    title: 'GivePower Foundation — Solar Microgrids & Solar Water Farms | TransformerPath',
    meta: 'GivePower Foundation is a US 501(c)(3) nonprofit that builds solar microgrids and solar-powered water desalination systems (Solar Water Farms) for underserved communities. Registration, focus areas and official website.',
    lead: 'GivePower Foundation is a US nonprofit (501(c)(3), EIN 47-1265705) based in Austin, Texas, that builds solar microgrids and solar-powered water desalination systems, called Solar Water Farms, for underserved communities. Founded in 2013, it works in countries including Colombia, Kenya, Tanzania, Haiti, Nepal and the Philippines.'
  },
  'selco-foundation': {
    title: 'SELCO Foundation — Decentralised Solar Energy in India | TransformerPath',
    meta: 'SELCO Foundation is an Indian charitable trust (NGO Darpan KA/2016/0107776) building the ecosystem for decentralised solar energy for homes, livelihoods, health and education in underserved communities in India. Registration, focus areas and official website.',
    lead: 'SELCO Foundation is an Indian charitable trust (NGO Darpan KA/2016/0107776) based in Bangalore that builds the ecosystem for decentralised renewable energy for underserved communities in India. Registered as a trust in 2010, it develops solar power solutions for homes, livelihoods, health and education.'
  },
  'barefoot-college-swrc': {
    title: 'Barefoot College (SWRC) — Solar Mamas & Rural Solar Electrification, India | TransformerPath',
    meta: 'Barefoot College (Social Work and Research Centre, Tilonia) is a registered Indian society (NGO Darpan RJ/2010/0033295) that trains rural women, the Solar Mamas, to build, install and maintain solar power systems. Registration, focus areas and official website.',
    lead: 'Barefoot College, run by the Social Work and Research Centre (SWRC), is a registered society at Tilonia, Rajasthan, India (NGO Darpan RJ/2010/0033295), founded in 1972. It trains rural women, known as Solar Mamas, to build, install and maintain solar power systems in their own villages, and its trainees come from India, Africa, Asia and the Pacific.'
  },
  'pollinate-group': {
    title: 'Pollinate Group — Women Clean-Energy Entrepreneurs in India & Nepal | TransformerPath',
    meta: 'Pollinate Group is an Australian registered charity (ACNC, ABN 96 161 067 492) that trains marginalised women in India and Nepal as micro-entrepreneurs distributing solar lights and clean-energy products. Registration, focus areas and official website.',
    lead: 'Pollinate Group is an Australian registered charity (ACNC, ABN 96 161 067 492) based in South Melbourne that trains marginalised women in India and Nepal as micro-entrepreneurs. Founded in 2012, its entrepreneurs distribute solar lights and other clean-energy and household products in underserved communities.'
  },
  'solar-electric-light-fund': {
    title: 'Solar Electric Light Fund (SELF) — Solar Energy Access Nonprofit Since 1990 | TransformerPath',
    meta: 'The Solar Electric Light Fund (SELF) is a US 501(c)(3) nonprofit (EIN 52-1701564), founded in 1990, that designs and funds community-scale solar projects — water pumping, clinics, schools — in over 25 countries. Registration, focus areas and official website.',
    lead: 'The Solar Electric Light Fund (SELF) is a US nonprofit (501(c)(3), EIN 52-1701564) based in Washington, DC, that designs, funds and implements solar energy projects for communities living in energy poverty. Founded in 1990, it has brought solar electricity to more than one million people in over 25 countries, powering clean-water pumps, health clinics, schools and small farms.'
  },
  'green-empowerment': {
    title: 'Green Empowerment — Renewable Energy & Clean Water Nonprofit | TransformerPath',
    meta: 'Green Empowerment is a US 501(c)(3) nonprofit (EIN 93-1230409), founded in 1997, that works with local partners to deliver renewable energy mini-grids and safe water to rural communities. Registration, focus areas and official website.',
    lead: 'Green Empowerment is a US nonprofit (501(c)(3), EIN 93-1230409) based in Portland, Oregon, that works with local partners around the world to strengthen communities by delivering renewable energy and safe water. Founded in 1997, its projects include community mini-grids, solar systems for health centres and schools, and clean-water systems in Latin America and Southeast Asia.'
  },
  'grid-alternatives': {
    title: 'GRID Alternatives — Nonprofit Solar Installer for Low-Income Communities | TransformerPath',
    meta: 'GRID Alternatives is a US 501(c)(3) nonprofit (EIN 26-0043353), founded in 2001, that installs no-cost rooftop solar for low-income households and provides solar job training, including tribal and international programmes. Registration, focus areas and official website.',
    lead: 'GRID Alternatives is a US nonprofit (501(c)(3), EIN 26-0043353) based in Oakland, California, that installs clean energy technologies for underserved communities. Founded in 2001, it provides no-cost rooftop solar to low-income households, hands-on solar job training, and programmes with tribal communities in the United States and partners in Nicaragua, Nepal and Mexico.'
  },
  'earthspark-international': {
    title: 'EarthSpark International — Solar Microgrids in Haiti | TransformerPath',
    meta: 'EarthSpark International is a US 501(c)(3) nonprofit (EIN 81-1941933), founded in 2008, that builds community-scale solar microgrids in Haiti and smart-metering tools for mini-grid operators. Registration, focus areas and official website.',
    lead: 'EarthSpark International is a US nonprofit (501(c)(3), legal name EarthSpark International Corp, EIN 81-1941933) that builds resilient local energy systems, centred on community-scale solar electricity in Haiti. Founded in 2008, it pioneered prepaid solar microgrids in the town of Les Anglais, and its smart-metering technology supports mini-grid operators in around 30 countries.'
  },
  'honnold-foundation': {
    title: 'Honnold Foundation — Grants for Solar Energy Access Worldwide | TransformerPath',
    meta: 'The Honnold Foundation is a US 501(c)(3) foundation (EIN 83-0833980), founded in 2018, that funds solar energy access for marginalised communities worldwide and develops community-owned solar microgrids. Registration, focus areas and official website.',
    lead: 'The Honnold Foundation is a US grant-making foundation (501(c)(3), EIN 83-0833980) based in Salt Lake City, Utah, that funds solar energy access for marginalised communities worldwide. Founded in 2018, it provides unrestricted grants to grassroots nonprofits doing solar energy access work and develops community-owned solar microgrids, beginning with the Adjuntas microgrid in Puerto Rico.'
  },
  'twende-solar': {
    title: 'Twende Solar — Solar Projects for Under-Resourced Communities | TransformerPath',
    meta: 'Twende Solar is a US 501(c)(3) nonprofit (EIN 47-3795108) run by solar industry professionals that develops and installs solar projects for under-resourced communities worldwide. Registration, focus areas and official website.',
    lead: 'Twende Solar is a US nonprofit (501(c)(3), EIN 47-3795108) based in Portland, Oregon, operated by solar industry professionals. It develops and installs solar projects for under-resourced communities worldwide, bringing solar-powered electricity to schools, clinics and community facilities.'
  },
  'snv': {
    title: 'SNV — Dutch Development Organisation for Energy Access in Africa & Asia | TransformerPath',
    meta: 'SNV (Stichting SNV Nederlandse Ontwikkelingsorganisatie, KvK 41152786) is a Dutch foundation, founded in 1965, working on agri-food, energy and water across Africa and Asia, including off-grid solar market development. Registration, focus areas and official website.',
    lead: 'SNV is a Dutch global development organisation (Stichting SNV Nederlandse Ontwikkelingsorganisatie, Netherlands Chamber of Commerce no. 41152786) working across Africa and Asia in the agri-food, energy and water sectors. Founded in 1965 and based in The Hague, its energy work develops markets for energy access, including off-grid solar, biodigesters and clean cooking.'
  },
  'energy-action-partners': {
    title: 'Energy Action Partners (ENACT) — Community Energy Planning & Mini-Grids | TransformerPath',
    meta: 'Energy Action Partners (ENACT) is a US 501(c)(3) nonprofit (EIN 47-2216555), founded in 2014, that expands energy access through community-led planning — its COMET toolkit has supported mini-grid planning in over 100 communities. Registration, focus areas and official website.',
    lead: 'Energy Action Partners (ENACT) is a nonprofit (US 501(c)(3), legal name Energy Action Partners Inc, EIN 47-2216555) that expands access to sustainable energy services through collaborative, community-led projects. Founded in 2014 and operating from Kuala Lumpur, its Community Energy Toolkit (COMET) has supported participatory energy planning in over 100 communities across Southeast and South Asia, the Pacific and East Africa.'
  },
  'empowered-by-light': {
    title: 'Empowered by Light — Solar Microgrids for Indigenous & Frontline Communities | TransformerPath',
    meta: 'Empowered by Light is a US 501(c)(3) nonprofit (EIN 45-2440266) that installs solar and storage systems for vulnerable communities, with more than 50 projects in nine countries. Registration, focus areas and official website.',
    lead: 'Empowered by Light is a US nonprofit (501(c)(3), legal name Empowered by Light Foundation, EIN 45-2440266) based in Larkspur, California, that installs solar energy systems for vulnerable communities on the frontlines of climate change. It has completed more than 50 solar and energy-storage projects in nine countries, including microgrids for indigenous communities, schools and conservation areas.'
  },
  'little-sun-foundation': {
    title: 'Little Sun Foundation — Solar Lamps for Off-Grid Communities | TransformerPath',
    meta: 'The Little Sun Foundation is a registered charitable association in Germany (VR 35367 B) and a US 501(c)(3) (EIN 30-1068365) that delivers solar light to students, health workers, refugees and off-grid communities. Registration, focus areas and official website.',
    lead: 'The Little Sun Foundation is the charitable arm of the Little Sun project, registered as a charitable association in Berlin, Germany (Little Sun Foundation e.V., register no. VR 35367 B), and as a 501(c)(3) in the United States (EIN 30-1068365). It delivers solar light and solar products to students, health workers, refugees and remote communities without electricity, with a current focus on solar productivity tools for smallholder farmers in Zambia.'
  },
  'footprint-project': {
    title: 'Footprint Project — Mobile Solar Microgrids for Disaster Response | TransformerPath',
    meta: 'Footprint Project is a US 501(c)(3) nonprofit (EIN 82-4976481), founded in 2018, that deploys mobile solar generators and microgrids to communities hit by climate disasters. Registration, focus areas and official website.',
    lead: 'Footprint Project is a US nonprofit disaster-service organisation (501(c)(3), EIN 82-4976481) founded in 2018 that develops and deploys mobile solar generator networks to power disaster response and community resilience. It has provided emergency clean power access to more than 14,000 people after hurricanes, floods and tornadoes across the United States.'
  },
  'indigenized-energy': {
    title: 'Indigenized Energy — Tribal Energy Sovereignty & Solar Nonprofit | TransformerPath',
    meta: 'Indigenized Energy is a Native-led US 501(c)(3) nonprofit (EIN 33-1931683), founded in 2016, that helps tribal nations pursue energy sovereignty through solar energy and coordinates the Tribal Renewable Energy Coalition. Registration, focus areas and official website.',
    lead: 'Indigenized Energy is a Native-led US nonprofit (501(c)(3), legal name Indigenized Energy Inc, EIN 33-1931683) based in Fargo, North Dakota, with a mission to pursue tribal energy sovereignty through renewable energy. Founded in 2016, it works side-by-side with tribal nations to plan, develop and manage resilient energy systems, and coordinates the Tribal Renewable Energy Coalition.'
  }
};

const ISO = { 'United Kingdom': 'GB', 'USA': 'US', 'India': 'IN', 'Australia': 'AU', 'Netherlands': 'NL', 'Germany': 'DE' };

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function slugOf(c) { return String(c.id || '').replace(/^ngo:/, ''); }
function profileUrl(c) { return ORIGIN + '/charities/' + slugOf(c) + '/'; }
function joinList(a) {
  a = (a || []).filter(Boolean);
  if (a.length <= 1) return a.join('');
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}

/* Site shell (header/footer) taken from energy-access.html so the pages
 * carry the same navigation; relative paths are rewritten to root paths
 * because profile pages live two levels deep. */
function shell() {
  const src = fs.readFileSync(path.join(ROOT, 'energy-access.html'), 'utf8');
  const h0 = src.indexOf('<header>');
  const h1 = src.indexOf('</header>') + '</header>'.length;
  const f0 = src.indexOf('<footer>');
  let header = src.slice(h0, h1);
  let footer = src.slice(f0);
  const fix = s => s
    .replace(/href="style\.css/g, 'href="/style.css')
    .replace(/href="tp-nav\.css/g, 'href="/tp-nav.css')
    .replace(/href="brand\/favicon\.svg/g, 'href="/brand/favicon.svg')
    .replace(/src="google-auth-config\.js"/g, 'src="/google-auth-config.js"')
    .replace(/src="tp-auth\.js/g, 'src="/tp-auth.js')
    .replace(/src="tp-nav\.js/g, 'src="/tp-nav.js')
    .replace(/src="tp-pwa\.js/g, 'src="/tp-pwa.js')
    .replace(/href="([a-z0-9][a-z0-9-]*\.html)/g, 'href="/$1')
    .replace(/href="(buy-early|spare-capacity|lead-times|bottlenecks)\//g, 'href="/$1/');
  return { header: fix(header), footer: fix(footer) };
}

function related(c, all) {
  const toks = s => new Set(String(s || '').toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3));
  const myFocus = new Set();
  (c.focus_areas || []).forEach(f => toks(f).forEach(t => myFocus.add(t)));
  const scored = all.filter(o => o !== c).map(o => {
    let score = 0;
    (o.regions_served || []).forEach(r => { if ((c.regions_served || []).includes(r)) score += 3; });
    (o.focus_areas || []).forEach(f => toks(f).forEach(t => { if (myFocus.has(t)) score += 1; }));
    if (o.country === c.country) score += 1;
    return { o, score };
  }).sort((a, b) => b.score - a.score || a.o.display_name.localeCompare(b.o.display_name));
  return scored.slice(0, 3).map(x => x.o);
}

function page(c, all, sh) {
  const slug = slugOf(c);
  const seo = SEO[slug] || { title: c.display_name + ' — Charity Profile | TransformerPath', meta: c.description };
  const url = profileUrl(c);
  const reg = c.registration || {};
  const regions = joinList(c.regions_served);
  const focus = joinList((c.focus_areas || []).map(f => f.toLowerCase()));

  const lead = esc(seo.lead || (c.display_name + ' is a registered charity based in ' +
    esc(c.city) + ', ' + esc(c.country) + '. ' + c.description +
    (regions ? ' It works in ' + regions + '.' : '')));

  const ngo = {
    '@type': 'NGO',
    '@id': url + '#ngo',
    name: c.display_name,
    legalName: c.legal_name,
    url: c.website,
    sameAs: [c.website],
    description: c.description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: c.city,
      addressCountry: ISO[c.country] || c.country
    },
    areaServed: c.regions_served || [],
    knowsAbout: c.focus_areas || [],
    identifier: {
      '@type': 'PropertyValue',
      propertyID: reg.register || 'Charity registration',
      name: (reg.register || 'Registration') + ' number',
      value: reg.number || ''
    },
    mainEntityOfPage: url
  };
  if (c.country === 'USA') ngo.nonprofitStatus = 'https://schema.org/Nonprofit501c3';
  if (c.founded) ngo.foundingDate = String(c.founded);

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      ngo,
      {
        '@type': 'WebPage',
        '@id': url + '#page',
        name: seo.title.replace(/\s*\|\s*TransformerPath\s*$/, ''),
        url: url,
        description: seo.meta,
        about: { '@id': url + '#ngo' },
        isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: ORIGIN + '/' }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' },
          { '@type': 'ListItem', position: 2, name: 'Directory', item: ORIGIN + '/directory.html' },
          { '@type': 'ListItem', position: 3, name: 'Charities & NGOs', item: ORIGIN + '/directory.html?programme=energy-access-education' },
          { '@type': 'ListItem', position: 4, name: c.display_name, item: url }
        ]
      }
    ]
  };

  const facts = [
    ['Legal name', c.legal_name],
    ['Based in', (c.city ? c.city + ', ' : '') + c.country],
    c.founded ? ['Founded', String(c.founded)] : null,
    ['Registered with', reg.register],
    ['Registration number', reg.number],
    ['Regions served', regions],
    ['TransformerPath check', (c.verification_status || 'Charity register checked') + ', ' + CHECKED]
  ].filter(Boolean).map(r =>
    '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>').join('');

  const rel = related(c, all).map(o =>
    '<li><a href="/charities/' + slugOf(o) + '/">' + esc(o.display_name) + '</a> — ' +
    esc(o.country) + '; focus: ' + esc(joinList((o.focus_areas || []).map(f => f.toLowerCase()))) +
    '; works in ' + esc(joinList(o.regions_served)) + '.</li>').join('');

  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n' +
    '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + esc(seo.title) + '</title>\n' +
    '<meta name="description" content="' + esc(seo.meta) + '">\n' +
    '<link rel="canonical" href="' + url + '">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(seo.title.replace(/\s*\|\s*TransformerPath\s*$/, '')) + '">\n' +
    '<meta property="og:description" content="' + esc(seo.meta) + '">\n' +
    '<meta property="og:url" content="' + url + '">\n' +
    '<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<meta name="robots" content="index,follow">\n' +
    '<link rel="stylesheet" href="/style.css?v=16">\n<link rel="stylesheet" href="/tp-nav.css?v=16">\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>\n' +
    '<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 88px}.c-wrap h1{font-size:2rem;color:var(--ink)}.c-wrap h2{font-size:1.2rem;color:var(--ink);margin-top:26px}.c-wrap p{color:var(--text);line-height:1.7}.c-wrap .lead{color:var(--muted);font-size:1rem}.c-wrap .tpill{display:inline-block;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.74rem;color:var(--text);margin:3px 4px 3px 0}.c-wrap .tbl{width:100%;border-collapse:collapse;margin:10px 0}.c-wrap .tbl th{text-align:left;color:var(--muted);font-weight:600;padding:6px 10px;border-bottom:1px solid var(--border);width:40%}.c-wrap .tbl td{padding:6px 10px;border-bottom:1px solid var(--border);color:var(--text)}.c-wrap ul{padding-left:20px;line-height:1.7}.c-wrap .crumbs{font-size:.85rem;color:var(--muted);margin-bottom:14px}.vbadge{color:var(--green);font-weight:700;font-size:.8rem}</style>\n' +
    '</head>\n<body>\n' +
    sh.header + '\n' +
    '<main id="main" class="c-wrap">\n' +
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; <a href="/directory.html">Directory</a> &rsaquo; <a href="/directory.html?programme=energy-access-education">Charities &amp; NGOs</a> &rsaquo; ' + esc(c.display_name) + '</nav>\n' +
    '<h1>' + esc(c.display_name) + '</h1>\n' +
    '<p class="lead">' + lead + '</p>\n' +
    '<p><span class="vbadge">&#10003; Programme listing — Energy Access &amp; Education</span></p>\n' +
    '<p>' + (c.focus_areas || []).map(f => '<span class="tpill">' + esc(f) + '</span>').join('') + '</p>\n' +
    '<h2>' + esc(c.display_name) + ' at a glance</h2>\n' +
    '<table class="tbl">' + facts + '</table>\n' +
    '<p><a class="btn" href="' + esc(c.website) + '" target="_blank" rel="noopener">Visit the official website &rarr;</a></p>\n' +
    '<h2>What ' + esc(c.display_name) + ' does</h2>\n' +
    '<p>' + esc(c.description) + '</p>\n' +
    '<p>Its stated energy-access focus areas are ' + esc(focus) + '. It works in ' + esc(regions) + '.</p>\n' +
    (c.founded ? '<p>' + esc(c.display_name) + ' was founded in ' + c.founded + '. ' + esc(c.founded_basis || '') + '</p>\n' : '') +
    '<h2>Registration and verification</h2>\n' +
    '<p>' + esc(c.display_name) + ' (legal name ' + esc(c.legal_name) + ') is registered with the ' +
    esc(reg.register) + ', registration number ' + esc(reg.number) + '. ' + esc(reg.note || '') +
    ' TransformerPath checked this registration and the organisation&rsquo;s official website on ' + CHECKED +
    ' before listing it. A listing is a directory record: it is not a partnership, endorsement or certification by either side.</p>\n' +
    '<h2>About this listing</h2>\n' +
    '<p>This profile is a free programme listing under TransformerPath&rsquo;s <a href="/energy-access.html">Energy Access &amp; Education Programme</a>, which gives registered electrification and energy-access charities and NGOs the Featured + Verified directory listing at no cost. The listing was created from the organisation&rsquo;s official website and its public charity-register entry. The organisation can claim, correct or remove it at any time by emailing <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>\n' +
    '<p>Browse all programme charities in the <a href="/charities.html">Charities &amp; NGOs directory</a>, or see them in the <a href="/directory.html?programme=energy-access-education">main directory</a>.</p>\n' +
    '<h2>Related energy-access charities</h2>\n<ul>' + rel + '</ul>\n' +
    '</main>\n' +
    sh.footer + '\n';
}

/* ---- Directory hub (/charities.html) ------------------------------------
 * A browsable hub for the charity directory: search plus filters by region
 * served, focus area and country of registration. Filter buckets are a
 * fixed taxonomy; each charity is mapped to buckets from its verified
 * regions_served / focus_areas by the hand-checked tables below. */

const REGION_BUCKETS = [
  ['Africa', ['Africa', 'East Africa', 'West Africa', 'Southern Africa', 'Sub-Saharan Africa']],
  ['South Asia', ['South Asia', 'India', 'Nepal', 'Bangladesh']],
  ['Southeast Asia', ['Southeast Asia']],
  ['Asia (other)', ['Asia']],
  ['Latin America & Caribbean', ['Latin America and the Caribbean', 'Haiti', 'Colombia']],
  ['North America', ['North America', 'USA', 'United States']],
  ['Europe', ['Europe', 'United Kingdom']],
  ['Pacific & Oceania', ['Pacific', 'Oceania']],
  ['Worldwide', ['Worldwide', 'Worldwide (low-resource health facilities)', 'The Americas']]
];

const FOCUS_BUCKETS = {
  'solaraid': ['Solar home systems & lighting'],
  'practical-action': ['Solar home systems & lighting', 'Mini-grids & microgrids', 'Education & training'],
  'renewable-world': ['Productive use of energy', 'Health-facility electrification', 'Mini-grids & microgrids'],
  'we-care-solar': ['Health-facility electrification', 'Education & training'],
  'solar-sister': ['Solar home systems & lighting', 'Education & training'],
  'engineers-without-borders-usa': ['Education & training', 'Water & energy', 'Mini-grids & microgrids'],
  'givepower-foundation': ['Mini-grids & microgrids', 'Water & energy'],
  'selco-foundation': ['Solar home systems & lighting', 'Productive use of energy', 'Health-facility electrification'],
  'barefoot-college-swrc': ['Solar home systems & lighting', 'Education & training'],
  'pollinate-group': ['Solar home systems & lighting', 'Education & training'],
  'solar-electric-light-fund': ['Mini-grids & microgrids', 'Water & energy', 'Health-facility electrification', 'Productive use of energy'],
  'green-empowerment': ['Mini-grids & microgrids', 'Water & energy', 'Health-facility electrification', 'Education & training'],
  'grid-alternatives': ['Solar home systems & lighting', 'Education & training'],
  'earthspark-international': ['Mini-grids & microgrids', 'Productive use of energy'],
  'honnold-foundation': ['Mini-grids & microgrids'],
  'twende-solar': ['Solar home systems & lighting', 'Health-facility electrification'],
  'snv': ['Solar home systems & lighting', 'Productive use of energy'],
  'energy-action-partners': ['Mini-grids & microgrids', 'Education & training'],
  'empowered-by-light': ['Mini-grids & microgrids', 'Water & energy'],
  'little-sun-foundation': ['Solar home systems & lighting', 'Productive use of energy'],
  'footprint-project': ['Mini-grids & microgrids', 'Education & training'],
  'indigenized-energy': ['Solar home systems & lighting', 'Education & training']
};
const FOCUS_LIST = ['Solar home systems & lighting', 'Mini-grids & microgrids', 'Health-facility electrification', 'Productive use of energy', 'Water & energy', 'Education & training'];

function regionBucketsOf(c) {
  const out = [];
  REGION_BUCKETS.forEach(([name, members]) => {
    if ((c.regions_served || []).some(r => members.includes(r))) out.push(name);
  });
  return out;
}

function hubPage(all, sh) {
  const url = ORIGIN + '/charities.html';
  const countries = [...new Set(all.map(c => c.country))].sort();
  const regionNames = [...new Set(all.flatMap(c => c.regions_served || []))].sort();
  const items = all.map((c, i) => ({
    '@type': 'ListItem', position: i + 1, name: c.display_name, url: profileUrl(c)
  }));
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': url, url, name: 'Energy Access Charities & NGOs Directory', isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: ORIGIN + '/' } },
      { '@type': 'ItemList', name: 'Verified energy-access charities and NGOs', numberOfItems: all.length, itemListElement: items },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'Charities & NGOs', item: url }
      ] }
    ]
  };
  const cardsData = all.map(c => ({
    slug: slugOf(c), name: c.display_name, legal: c.legal_name, city: c.city, country: c.country,
    reg: (c.registration || {}).number || '', regName: (c.registration || {}).register || '',
    summary: String(c.description || '').split(/(?<=[.!?])\s/)[0],
    focus: c.focus_areas || [], regions: c.regions_served || [],
    buckets: regionBucketsOf(c), fbuckets: FOCUS_BUCKETS[slugOf(c)] || [],
    profile: '/charities/' + slugOf(c) + '/', site: c.website || ''
  }));
  const regionOptions = REGION_BUCKETS.map(([n]) => n).filter(n => cardsData.some(d => d.buckets.includes(n)));
  const countryOptions = countries;
  const opts = a => a.map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('');
  const noscript = all.map(c =>
    '<li><a href="/charities/' + slugOf(c) + '/"><b>' + esc(c.display_name) + '</b></a> — ' +
    esc(String(c.description || '').split(/(?<=[.!?])\s/)[0]) + '</li>').join('\n');
  const script =
    '<script>\n' +
    'var DATA=' + JSON.stringify(cardsData) + ';\n' +
    'function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}\n' +
    'function render(){\n' +
    '  var q=document.getElementById("q").value.toLowerCase();\n' +
    '  var rg=document.getElementById("f-region").value;\n' +
    '  var fc=document.getElementById("f-focus").value;\n' +
    '  var ct=document.getElementById("f-country").value;\n' +
    '  var out=DATA.filter(function(d){\n' +
    '    if(q && (d.name+" "+d.legal+" "+d.focus.join(" ")+" "+d.regions.join(" ")).toLowerCase().indexOf(q)<0) return false;\n' +
    '    if(rg && d.buckets.indexOf(rg)<0 && d.buckets.indexOf("Worldwide")<0) return false;\n' +
    '    if(fc && d.fbuckets.indexOf(fc)<0) return false;\n' +
    '    if(ct && d.country!==ct) return false;\n' +
    '    return true;\n' +
    '  });\n' +
    '  document.getElementById("count").textContent=out.length+" of "+DATA.length+" charities shown";\n' +
    '  document.getElementById("grid").innerHTML=out.map(function(d){\n' +
    '    var tags=d.focus.map(function(f){return "<span class=\\"tag\\">"+esc(f)+"</span>";}).join(" ")+" "+d.regions.map(function(r){return "<span class=\\"tag rtag\\">"+esc(r)+"</span>";}).join(" ");\n' +
    '    return "<article class=\\"card\\"><h3><a href=\\""+d.profile+"\\">"+esc(d.name)+"</a></h3>" +\n' +
    '      "<p class=\\"meta\\">"+esc(d.city)+", "+esc(d.country)+" · "+esc(d.regName)+": "+esc(d.reg)+"</p>" +\n' +
    '      "<p>"+esc(d.summary)+"</p><p class=\\"tags\\">"+tags+"</p>" +\n' +
    '      "<p><a href=\\""+d.profile+"\\">Full profile &rarr;</a> · <a href=\\""+esc(d.site)+"\\" target=\\"_blank\\" rel=\\"noopener\\">Official website</a></p></article>";\n' +
    '  }).join("");\n' +
    '}\n' +
    '["q","f-region","f-focus","f-country"].forEach(function(id){document.getElementById(id).addEventListener("input",render);});\n' +
    'render();\n' +
    '</script>\n';
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>Energy Access Charities & NGOs Directory — ' + all.length + ' Verified Organisations | TransformerPath</title>\n' +
    '<meta name="description" content="Directory of ' + all.length + ' verified charities and NGOs working on energy access and electrification — solar home systems, mini-grids, health-facility electrification, productive use and training — registered across ' + countries.length + ' countries. Registration checked against the official charity register for every listing.">\n' +
    '<link rel="canonical" href="' + url + '">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:title" content="Energy Access Charities & NGOs Directory | TransformerPath">\n' +
    '<meta property="og:description" content="' + all.length + ' verified energy-access charities and NGOs, each checked against its official charity register. Search and filter by region, focus area and country of registration.">\n' +
    '<meta property="og:url" content="' + url + '">\n' +
    '<meta name="twitter:card" content="summary">\n' +
    '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/tp-nav.css">\n' +
    '<style>.filters{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.filters input,.filters select{padding:9px 10px;border:1px solid #c8cdd4;border-radius:8px;font-size:15px}.filters input{min-width:220px;flex:1}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}.card{border:1px solid #dfe3e8;border-radius:12px;padding:16px;background:#fff}.card h3{margin:0 0 6px}.card .meta{color:#5a6472;font-size:13px;margin:0 0 8px}.tag{display:inline-block;background:#eef2f7;border-radius:20px;padding:2px 9px;font-size:12px;margin:0 4px 4px 0}.rtag{background:#fdf3e0}</style>\n' +
    '</head>\n<body>\n' + sh.header + '\n<main class="wrap prose">\n' +
    '<p class="crumb"><a href="/">Home</a> &rsaquo; Charities &amp; NGOs</p>\n' +
    '<h1>Energy Access Charities &amp; NGOs</h1>\n' +
    '<p><b>' + all.length + ' verified energy-access charities across ' + countries.length + ' countries of registration</b>, working in ' + regionNames.length + ' named regions and countries. Every organisation below is a registered charity or NGO whose registration TransformerPath checked against the official charity register — the Charity Commission, the IRS, NGO Darpan, the ACNC, the Dutch KvK or the German Vereinsregister — on ' + CHECKED + '. A listing is a directory record under the <a href="/energy-access.html">Energy Access &amp; Education Programme</a>; it is not a partnership or endorsement by either side.</p>\n' +
    '<h2>Which charities work on energy access and electrification?</h2>\n' +
    '<p>The charities and NGOs that work on energy access and electrification include solar-lighting and solar-home-system charities such as SolarAid, Solar Sister and the Little Sun Foundation; mini-grid builders such as EarthSpark International, GivePower and Green Empowerment; health-facility electrification specialists such as We Care Solar; and training-led organisations such as Barefoot College and GRID Alternatives. The full verified list is below — search it, or filter by the region served, the focus area and the country of registration.</p>\n' +
    '<div class="filters">\n' +
    '<input id="q" type="search" placeholder="Search charities…" aria-label="Search charities">\n' +
    '<select id="f-region" aria-label="Filter by region served"><option value="">All regions served</option>' + opts(regionOptions) + '</select>\n' +
    '<select id="f-focus" aria-label="Filter by focus area"><option value="">All focus areas</option>' + opts(FOCUS_LIST) + '</select>\n' +
    '<select id="f-country" aria-label="Filter by country of registration"><option value="">All registration countries</option>' + opts(countryOptions) + '</select>\n' +
    '</div>\n' +
    '<p id="count" aria-live="polite"></p>\n' +
    '<div class="grid" id="grid"></div>\n' +
    '<noscript><h2>All listed charities</h2><ul>\n' + noscript + '\n</ul></noscript>\n' +
    '<h2>About this directory</h2>\n' +
    '<p>These organisations are listed free under TransformerPath&rsquo;s <a href="/energy-access.html">Energy Access &amp; Education Programme</a>, which gives registered electrification and energy-access charities and NGOs the Featured + Verified directory listing at no cost, and full access to TransformerPath Learn for students in low-income and lower-middle-income economies. Organisations can claim, correct or remove their listing at any time by emailing <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>. They also appear in the <a href="/directory.html?programme=energy-access-education">main directory</a> under Charities &amp; NGOs.</p>\n' +
    '</main>\n' + sh.footer + '\n' + script + '</body>\n</html>\n';
}

function main() {
  const sh = shell();
  charities.forEach(c => {
    const dir = path.join(ROOT, 'charities', slugOf(c));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(c, charities, sh));
    console.log('built', profileUrl(c));
  });
  console.log('charity profile pages:', charities.length);
  fs.writeFileSync(path.join(ROOT, 'charities.html'), hubPage(charities, sh));
  console.log('built', ORIGIN + '/charities.html');
}

main();
