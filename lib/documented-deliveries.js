'use strict';
/* Documented transformer deliveries in Europe.
 * Builds directory/documented-deliveries/index.html from
 * data/europe-documented-deliveries.json (what a published source says was
 * delivered) and data/manufacturer-specs.json (what the maker says it can
 * build). The two are shown side by side and never merged. */
const ORIGIN = 'https://transformerpath.com';
const PATH = '/directory/documented-deliveries/';
const STATUSES = { delivered: 'Delivered', commissioned: 'Commissioned', handed_over: 'Handed over', energized: 'Energized' };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function day(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return (d ? d + ' ' : '') + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y;
}
function num(n) { return n == null ? null : Number(n).toLocaleString('en-US'); }

function validate(data, opts) {
  const o = opts || {};
  const errors = [];
  if (!data || !Array.isArray(data.deliveries) || !data.deliveries.length) return ['no deliveries'];
  if (!DAY.test(data.checked || '')) errors.push('checked date missing');
  const ids = new Set();
  for (const r of data.deliveries) {
    const at = r.id || '(no id)';
    if (!r.id || ids.has(r.id)) errors.push(at + ': id missing or repeated');
    ids.add(r.id);
    for (const k of ['maker', 'slug', 'customer', 'site', 'country', 'status_text', 'source_name']) if (!r[k]) errors.push(at + ': ' + k + ' missing');
    if (!STATUSES[r.status]) errors.push(at + ': status must be one of ' + Object.keys(STATUSES).join(', ') + ' (orders do not count)');
    if (r.kv == null && r.mva == null) errors.push(at + ': needs kV or MVA');
    if (r.kv != null && !(r.kv > 0)) errors.push(at + ': kv must be positive');
    if (r.mva != null && !(r.mva > 0)) errors.push(at + ': mva must be positive');
    if (!(Number.isInteger(r.units) && r.units > 0)) errors.push(at + ': units must be a positive whole number');
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(r.date || '')) errors.push(at + ': date must be YYYY-MM-DD, or YYYY-MM when only the month is published');
    if (!DAY.test(r.checked || '')) errors.push(at + ': checked must be YYYY-MM-DD');
    if (!/^https:\/\/[^\s"<>]+$/.test(r.source_url || '')) errors.push(at + ': source_url must be https');
    if (o.slugs && !o.slugs.has(r.slug)) errors.push(at + ': no manufacturer profile for ' + r.slug);
  }
  return errors;
}

function capabilityFor(specs, slug) {
  const c = (specs.companies || []).find((x) => x.slug === slug);
  if (!c) return null;
  const kv = c.max_voltage_kv && c.max_voltage_kv.value != null ? c.max_voltage_kv : null;
  const mva = c.mva && c.mva.max != null ? c.mva : null;
  if (!kv && !mva) return null;
  return { name: c.name, kv, mva };
}

function rating(r) {
  const parts = [];
  if (r.kv != null) parts.push(num(r.kv) + ' kV' + (r.kv_note ? ' (' + r.kv_note + ')' : ''));
  else parts.push('kV not stated');
  if (r.mva != null) parts.push(num(r.mva) + ' MVA');
  else parts.push('MVA not stated');
  return parts.join(' · ');
}

function capabilityHtml(cap) {
  if (!cap) return '<div class="dd-cap"><p class="dd-label">Stated capability (the maker’s own claim)</p><p>No sourced capability on file for this maker yet.</p></div>';
  const lines = [];
  if (cap.kv) lines.push('<li>Up to ' + num(cap.kv.value) + ' kV, <a href="' + esc(cap.kv.source_url) + '" rel="noopener" target="_blank">maker’s page</a>, read ' + day(cap.kv.verified) + '</li>');
  if (cap.mva) lines.push('<li>Up to ' + num(cap.mva.max) + ' MVA, <a href="' + esc(cap.mva.source_url) + '" rel="noopener" target="_blank">maker’s page</a>, read ' + day(cap.mva.verified) + '</li>');
  return '<div class="dd-cap"><p class="dd-label">Stated capability (the maker’s own claim, not a delivery)</p><ul>' + lines.join('') + '</ul></div>';
}

function card(r, specs) {
  const cap = capabilityFor(specs, r.slug);
  const unitWord = r.units === 1 ? '1 unit' : r.units + ' units';
  return '<article class="dd-card" data-delivery="' + esc(r.id) + '" data-kv="' + (r.kv == null ? '' : r.kv) + '" data-mva="' + (r.mva == null ? '' : r.mva) + '" data-country="' + esc(r.country) + '">' +
    '<p class="dd-meta">' + esc(r.country) + ' · ' + STATUSES[r.status] + ' · source dated <time datetime="' + r.date + '">' + day(r.date) + '</time></p>' +
    '<h3><a href="/manufacturers/' + esc(r.slug) + '/">' + esc(r.maker) + '</a></h3>' +
    '<p class="dd-rating">' + esc(rating(r)) + ' · ' + unitWord + '</p>' +
    '<p><strong>Customer and site:</strong> ' + esc(r.customer) + ', ' + esc(r.site) + '</p>' +
    '<p><strong>What the source says:</strong> ' + esc(r.status_text) + '.</p>' +
    '<p class="dd-src"><a href="' + esc(r.source_url) + '" rel="noopener" target="_blank">' + esc(r.source_name) + '</a>, read ' + day(r.checked) + '</p>' +
    capabilityHtml(cap) +
    '<p class="dd-actions"><a href="/correct-company.html?company=' + encodeURIComponent(r.maker.split(' (')[0].split(',')[0]) + '">Correct this entry</a> · <a href="/claim-listing/' + esc(r.slug) + '/">Claim this listing (free)</a></p>' +
    '</article>';
}

const FAQ = [
  ['How do I check whether a manufacturer has delivered a 400 kV transformer in Europe?', 'Set the minimum voltage to 400 kV on this page. Each remaining entry names the maker, the customer, the site, the date of the published source and a link to it, so you can read the evidence yourself before you shortlist the maker. A delivery is evidence of experience, not a qualification or approval by the buyer.'],
  ['What is the difference between a documented delivery and stated capability?', 'A documented delivery is a unit that a published source says was delivered, handed over or commissioned for a named customer. Stated capability is the largest rating the maker says it can build, taken from its own pages. Both are useful, but only the first shows that a unit of that size reached a customer, so this page keeps them apart.'],
  ['Can a manufacturer pay to be listed or ranked here?', 'No. Entries are added only from published sources and are ordered by the date of the source, newest first. Claiming a listing and sending a correction are free, and neither changes the order.'],
  ['Why are orders and factory tests left out?', 'An order or a passed factory test does not show that the unit reached the site. Only deliveries, handovers, commissioning and energization reported by a named source are listed.']
];

function render(data, specs, opts) {
  const o = opts || {};
  const rows = data.deliveries.slice().sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const countries = Array.from(new Set(rows.map((r) => r.country))).sort();
  const makers = new Set(rows.map((r) => r.slug)).size;
  const title = 'Transformer deliveries in Europe by kV and MVA';
  const desc = "Power transformers that sources say were delivered in Europe, filterable by kV and MVA, with customer, source and date, apart from the capability makers claim.";
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Dataset', '@id': ORIGIN + PATH + '#dataset', name: 'Documented transformer deliveries in Europe', description: desc, url: ORIGIN + PATH, dateModified: data.checked, isAccessibleForFree: true, license: ORIGIN + '/terms.html', creator: { '@type': 'Organization', name: 'TransformerPath Team', url: ORIGIN + '/' }, spatialCoverage: 'Europe', variableMeasured: ['Rated voltage (kV)', 'Rated power (MVA)', 'Units', 'Source date'] },
      { '@type': 'FAQPage', '@id': ORIGIN + PATH + '#faq', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Europe manufacturers', item: ORIGIN + '/directory/region/europe/' }, { '@type': 'ListItem', position: 2, name: 'Documented deliveries', item: ORIGIN + PATH }] }
    ]
  };
  const css = '.wrap{max-width:1040px;margin:0 auto;padding:28px 16px 72px}.wrap p,.wrap li{line-height:1.6}.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin:14px 0}' +
    '.dd-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px 14px}.dd-filters label{display:block;font-size:.8rem;font-weight:700}.dd-filters input,.dd-filters select{width:100%;box-sizing:border-box;min-height:44px;margin-top:4px;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font:inherit}' +
    '.dd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px;margin:12px 0}.dd-card{min-width:0;overflow-wrap:anywhere;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:15px}.dd-card h3{font-size:1.05rem;margin:.3rem 0}.dd-meta,.dd-src{font-size:.85rem;color:var(--muted)}.dd-rating{font-weight:700;font-size:1.05rem}' +
    '.dd-cap{border-left:3px solid var(--border);padding:4px 0 4px 10px;margin:10px 0;font-size:.9rem}.dd-cap ul{margin:.2rem 0 0;padding-left:1.1rem}.dd-label{font-weight:700;font-size:.8rem;color:var(--muted);margin:0}.dd-actions{font-size:.88rem}.dd-count{font-weight:700}[hidden]{display:none!important}';
  const filter = "(function(){var f=document.getElementById('dd-filter');if(!f)return;var cards=document.querySelectorAll('[data-delivery]'),out=document.getElementById('dd-count'),none=document.getElementById('dd-none'),kvNote=document.getElementById('dd-kv-note');function n(v){var x=parseFloat(v);return isNaN(x)?null:x;}function run(){var kv=n(f.kv.value),mva=n(f.mva.value),c=f.country.value,shown=0;cards.forEach(function(el){var k=n(el.dataset.kv),m=n(el.dataset.mva),ok=true;if(kv!=null&&(k==null||k<kv))ok=false;if(mva!=null&&(m==null||m<mva))ok=false;if(c&&el.dataset.country!==c)ok=false;el.hidden=!ok;if(ok)shown++;});out.textContent=shown+(shown===1?' delivery':' deliveries')+' match';none.hidden=shown>0;kvNote.hidden=kv==null&&mva==null;}f.addEventListener('input',run);f.addEventListener('change',run);f.addEventListener('submit',function(e){e.preventDefault();run();});run();})();";
  let body = '<main class="wrap" id="main">' +
    '<p><a href="/directory/region/europe/">← Europe transformer manufacturers</a></p>' +
    '<h1>Documented transformer deliveries in Europe</h1>' +
    '<p>Find makers that have a published delivery at the voltage and power you need. Each entry is a power transformer that a named source says was delivered, handed over or commissioned for a European customer, with the rating, the customer, the site, the source and its date. Orders, framework agreements and factory tests are not listed.</p>' +
    '<p>Each card also shows the maker’s <strong>stated capability</strong> in a separate box: the largest rating it says it can build, from its own pages. That is a claim about the factory, not evidence of a delivery, so the two are never combined.</p>' +
    '<p class="dd-meta">' + rows.length + ' deliveries from ' + makers + ' makers in ' + countries.length + ' countries. Sources read <time datetime="' + data.checked + '">' + day(data.checked) + '</time>. Ordered by source date, newest first. The order is not a ranking, and no entry is paid.</p>' +
    '<form class="card" id="dd-filter"><h2>Filter by rating</h2><div class="dd-filters">' +
    '<label>Minimum voltage (kV)<input name="kv" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 400"></label>' +
    '<label>Minimum power (MVA)<input name="mva" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 300"></label>' +
    '<label>Country<select name="country"><option value="">All countries</option>' + countries.map((c) => '<option>' + esc(c) + '</option>').join('') + '</select></label>' +
    '</div><p aria-live="polite"><span class="dd-count" id="dd-count">' + rows.length + ' deliveries match</span></p>' +
    '<p class="dd-meta" id="dd-kv-note" hidden>Entries whose source does not state the value you filter on are hidden while that filter is set.</p></form>' +
    '<section aria-labelledby="dd-list-title"><h2 id="dd-list-title">Deliveries</h2><p id="dd-none" hidden>No documented delivery matches. Lower the rating, or check the makers’ stated capability in the <a href="/manufacturers.html?region=Europe">Europe directory</a>.</p>' +
    '<div class="dd-grid">' + rows.map((r) => card(r, specs)).join('') + '</div></section>' +
    '<section class="card"><h2>Add or correct a delivery</h2><p>Manufacturers, buyers and engineers can send a delivery with a link to a published source: a utility or maker press release, a trade magazine report or an official document. Use the <a href="/correct-company.html">correction form</a> and include the customer, the site, the rating and the source link. We read the source before an entry is published. Sending a delivery, correcting one and <a href="/claim.html">claiming a listing</a> are free and do not change the order.</p></section>' +
    '<section class="card faq" aria-labelledby="faq-title"><h2 id="faq-title">Frequently asked</h2>' + FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('') + '</section>' +
    '<section class="card"><h2>Next steps</h2><ul>' +
    '<li><a href="/directory/supplier-search/">Search European suppliers by kV and MVA</a>: type your rating and see sourced matches.</li>' +
    '<li><a href="/directory/region/europe/">Europe transformer manufacturers</a>: the full regional directory.</li>' +
    '<li><a href="/markets/europe/">Europe market hub</a>: buyer portals, open tenders and awards.</li>' +
    '<li><a href="/tools/transformer-sizing/">Transformer sizing calculator</a>: work out the rating to ask for.</li>' +
    '<li><a href="/rfq.html">Request quotes</a> from suppliers for that rating.</li>' +
    '</ul><p class="dd-meta">Compiled by the TransformerPath Team.</p></section>' +
    '</main>';
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(title) + ' | TransformerPath</title>\n<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + ORIGIN + PATH + '">\n<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + ORIGIN + PATH + '">\n<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<meta name="robots" content="index,follow"><link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">\n<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><meta name="theme-color" content="#0d1b2e">\n' +
    '<style>' + css + '</style>\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<script src="/consent.js" defer></script></head><body>\n<a class="skip-link" href="#main">Skip to content</a>\n' +
    body + '<script>' + filter + '</script>' +
    (o.footer || '<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="margin:8px 0 0;color:var(--muted);font-size:.85rem">&#169; 2026 TransformerPath. All rights reserved.</p></div></footer>') +
    '\n</body></html>\n';
}

module.exports = { PATH, STATUSES, validate, capabilityFor, render, FAQ };
