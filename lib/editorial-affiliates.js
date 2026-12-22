'use strict';

// Set a placement only after the network approves TransformerPath and the
// exact deep link is verified for this page, market, and product. Never put
// application links, credentials, or automatic redirects in this file.
const links = require('./editorial-affiliate-links.json');
// Autodesk replaces the placeholder-only #497 draft. No link is rendered
// until the exact CJ asset has been independently checked and approved.
function autodesk(id, boundary = '</main>') {
  return {
    id, boundary, partner: 'autodesk', network: 'CJ',
    hosts: ['www.anrdoezrs.net', 'www.jdoqocy.com', 'www.kqzyfj.com', 'www.dpbolvw.net', 'www.tkqlhce.com'],
    path: /^\/click-\d+-\d+\/?$/,
    label: 'Explore Autodesk CAD software',
    text: 'Optional tools for drawings and parts models. This software does not validate an electrical design or its compliance with a standard.',
  };
}
const pages = {
  'calculator.html': [autodesk('calculator_autodesk', '<footer>')],
  'construction-guide.html': [autodesk('construction_autodesk', '<footer>')],
  'learn/volume-6/module-1/index.html': [autodesk('learn_windings_autodesk')],
  'learn.html': [{
    id: 'learn_edx', partner: 'edx', hosts: ['edx.org', 'www.edx.org', 'edx.sjv.io'],
    label: 'Explore power-systems courses on edX',
    text: 'Look for coverage of three-phase power and grid equipment. Check the syllabus, prerequisites and certificate terms with the provider.',
  }],
  'guides/index.html': [{
    id: 'guides_springer', partner: 'springer', hosts: ['link.springer.com'],
    label: 'Browse power-engineering books on Springer Nature Link',
    text: 'For background reading. A textbook is not a substitute for the standard and edition named in your contract.',
  }],
  'learn/installation-path/index.html': [{
    id: 'installation_us_training', partner: '360training', hosts: ['www.360training.com', '360training.com'],
    path: /^\/(?:course\/(?:electrical-safety-training-online|lockout-tagout|lockouttagout-gi)|osha-campus\/osha-training\/nfpa70e-training)\/?$/,
    label: 'Browse U.S. electrical-safety courses at 360training',
    text: 'For U.S. readers only. Confirm the edition, site requirements and course acceptance with your employer. A course is not authorization to work on equipment.',
  }],
  'guides/site-tests-before-energization/index.html': [{
    id: 'site_tests_distrimesure', partner: 'distrimesure', hosts: ['distrimesure.com', 'www.distrimesure.com', 'distrimesure.fr', 'www.distrimesure.fr'],
    label: 'Browse professional test instruments at Distrimesure',
    text: 'A retail catalogue, not a test-instrument specification. Confirm territory, safety rating, measurement range and calibration with your test lead before ordering.',
  }, {
    id: 'site_tests_farnell_uk', partner: 'farnell', hosts: ['uk.farnell.com'],
    path: /^\/c\/test-measurement(?:\/|$)/,
    label: 'Browse test and measurement instruments at Farnell UK',
    text: 'UK storefront only. This is a retail option, not a product approval or an instrument specification. Confirm the range, safety rating and calibration before ordering.',
  }],
};
const atlantaHotel = {
  id: 'dtech_atlanta_hotel', partner: 'expedia', hosts: ['www.expedia.com', 'expedia.com'],
  path: /^\/Downtown-Atlanta-Atlanta-Hotels\.0-n800004-0\.Travel-Guide-Filter-Hotels\/?$/,
  label: 'Compare downtown Atlanta hotels on Expedia',
};
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

function validate(data) {
  const entries = [...Object.values(pages).flat(), atlantaHotel];
  const byId = new Map(entries.map(p => [p.id, p]));
  for (const [id, item] of Object.entries(data)) {
    const p = byId.get(id);
    if (!p || !item || item.approvedFor !== 'transformerpath.com' || typeof item.url !== 'string' || (p.network && item.network !== p.network)) throw Error('Invalid editorial affiliate placement: ' + id);
    let url;
    try { url = new URL(item.url); } catch { throw Error('Invalid editorial affiliate URL: ' + id); }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash ||
        !p.hosts.includes(url.hostname) || url.pathname === '/' || (p.path && !p.path.test(url.pathname)) ||
        /affiliate.program|\/affiliates?(\/|$)|\/sign[ -]?up(\/|$)/i.test(url.pathname)) {
      throw Error('Unverified editorial affiliate destination: ' + id);
    }
  }
}
function link(p, href) {
  return '<a href="' + esc(href) + '" rel="sponsored noopener nofollow" data-track="affiliate_click" data-track-partner="' +
    p.partner + '" data-track-context="' + p.id + '">' + p.label + '</a>';
}
const hasPage = file => Object.hasOwn(pages, file);
function buildRender(data = links) {
  validate(data);
  return (file, html) => {
    const active = (hasPage(file) ? pages[file] : []).filter(p => Object.hasOwn(data, p.id));
    if (!active.length) return html;
    const boundary = active[0].boundary || '</main>';
    if (active.some(p => (p.boundary || '</main>') !== boundary) || html.split(boundary).length !== 2) throw Error('Missing or ambiguous affiliate placement: ' + file);
    return html.replace(boundary, () => active.map(p =>
      '<aside class="guide-note" style="margin:1.5rem auto;padding:1rem;max-width:68rem;border:1px solid var(--border);border-radius:10px" aria-labelledby="' + p.id + '">' +
      '<h2 id="' + p.id + '" style="font-size:1.12rem">Optional external resource</h2><p>' + p.text + '</p>' +
      '<p>Affiliate link: TransformerPath may earn a commission on eligible purchases. <a href="/affiliate-disclosure.html">Affiliate disclosure</a>.</p>' +
      '<p>' + link(p, data[p.id].url) + '</p></aside>\n'
    ).join('') + boundary);
  };
}
function buildEventHotel(data = links) {
  validate(data);
  return (ev, today) => {
    if (!ev || !/^\d{4}-\d{2}-\d{2}$/.test(today || '') ||
        ev.id !== 'distributech-2027' || ev.type !== 'exhibition' ||
        ev.city !== 'Atlanta' || ev.country !== 'USA' || ev.venue !== 'Georgia World Congress Center' ||
        ev.start !== '2027-03-01' || ev.end !== '2027-03-04' || ev.date_status !== 'CONFIRMED' || today >= ev.start) return '';
    return '<aside class="tp-hotel-alternative" style="margin-top:12px" aria-labelledby="' + atlantaHotel.id + '">' +
      '<p id="' + atlantaHotel.id + '"><strong>Hotels for DTECH 2027</strong></p>' +
      '<p><a href="https://www.distributech.com/event-information/hotel-travel">Official DTECH housing and travel information</a>. Registered attendees can book through the link in their confirmation email.</p>' +
      (Object.hasOwn(data, atlantaHotel.id) ?
        '<p>Optional independent comparison, not the official room block or an event endorsement. Confirm the location and dates before booking.</p>' +
        '<p>Affiliate link: TransformerPath may earn a commission on eligible bookings. ' +
        link(atlantaHotel, data[atlantaHotel.id].url) + '</p>' : '') + '</aside>';
  };
}
module.exports = { hasPage, buildRender, buildEventHotel, render: buildRender(), eventHotel: buildEventHotel() };
