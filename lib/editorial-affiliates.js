'use strict';

// Set a placement only after the network approves TransformerPath and the
// exact deep link is verified for this page, market, and product. Never put
// application links, credentials, or automatic redirects in this file.
const links = require('./editorial-affiliate-links.json');
const pages = {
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
  'guides/site-tests-before-energization/index.html': [{
    id: 'site_tests_distrimesure', partner: 'distrimesure', hosts: ['distrimesure.com', 'www.distrimesure.com', 'distrimesure.fr', 'www.distrimesure.fr'],
    label: 'Browse professional test instruments at Distrimesure',
    text: 'A retail catalogue, not a test-instrument specification. Confirm territory, safety rating, measurement range and calibration with your test lead before ordering.',
  }],
};
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

function buildRender(data = links) {
  const entries = Object.values(pages).flat();
  const byId = new Map(entries.map(p => [p.id, p]));
  for (const [id, item] of Object.entries(data)) {
    const p = byId.get(id);
    if (!p || !item || item.approvedFor !== 'transformerpath.com' || typeof item.url !== 'string') throw Error('Invalid editorial affiliate placement: ' + id);
    let url;
    try { url = new URL(item.url); } catch { throw Error('Invalid editorial affiliate URL: ' + id); }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash ||
        !p.hosts.includes(url.hostname) || url.pathname === '/' ||
        /affiliate.program|\/affiliates?(\/|$)|\/sign[ -]?up(\/|$)/i.test(url.pathname)) {
      throw Error('Unverified editorial affiliate destination: ' + id);
    }
  }
  return (file, html) => {
    const active = (pages[file] || []).filter(p => Object.hasOwn(data, p.id));
    if (!active.length) return html;
    if (html.split('</main>').length !== 2) throw Error('Missing or ambiguous affiliate placement: ' + file);
    return html.replace('</main>', () => active.map(p =>
      '<aside class="guide-note" style="margin:1.5rem auto;padding:1rem;max-width:68rem;border:1px solid var(--border);border-radius:10px" aria-labelledby="' + p.id + '">' +
      '<h2 id="' + p.id + '" style="font-size:1.12rem">Optional external resource</h2><p>' + p.text + '</p>' +
      '<p>Affiliate link: TransformerPath may earn a commission on eligible purchases. <a href="/affiliate-disclosure.html">Affiliate disclosure</a>.</p>' +
      '<p><a href="' + esc(data[p.id].url) + '" rel="sponsored noopener nofollow" data-track="affiliate_click" data-track-partner="' +
      p.partner + '" data-track-context="' + p.id + '">' + p.label + '</a></p></aside>\n'
    ).join('') + '</main>');
  };
}
module.exports = { buildRender, render: buildRender() };
