'use strict';
/* Builds /directory/supplier-search/: a plain-language search over the
 * European makers that have a published source for kV or MVA, with the
 * makers that have none listed apart. Matching lives in
 * lib/supplier-search.js and is embedded in the page unchanged, so the
 * server-rendered answer and the browser answer come from the same code. */
const fs = require('fs');
const path = require('path');
const S = require('./supplier-search');
const geo = require('./directory-geo');

const ORIGIN = 'https://transformerpath.com';
const PATH = '/directory/supplier-search/';
const DEFAULT_Q = '132/33 kV, 50 MVA, European manufacturers';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Only facts with a source go in: deliveries from
 * data/europe-documented-deliveries.json, stated kV and MVA from
 * data/manufacturer-specs.json. Listing plans and badges are not read. */
function buildData(root) {
  const R = root || path.join(__dirname, '..');
  const deliveries = JSON.parse(fs.readFileSync(path.join(R, 'data/europe-documented-deliveries.json'), 'utf8'));
  const specs = JSON.parse(fs.readFileSync(path.join(R, 'data/manufacturer-specs.json'), 'utf8'));
  const model = geo.loadModel(R);
  const eu = geo.publishedRegions(model).find((r) => r.slug === 'europe');
  const countries = new Set(eu.countries.map((c) => c.country));
  const makers = [];
  (specs.companies || []).forEach((c) => {
    if (!countries.has(c.country)) return;
    const kv = c.max_voltage_kv && c.max_voltage_kv.value != null ? { value: c.max_voltage_kv.value, source_url: c.max_voltage_kv.source_url, verified: c.max_voltage_kv.verified, quote: c.max_voltage_kv.quote } : null;
    const mva = c.mva && c.mva.max != null ? { max: c.mva.max, source_url: c.mva.source_url, verified: c.mva.verified, quote: c.mva.quote } : null;
    if (!kv && !mva) return;
    const file = path.join(R, 'manufacturers', c.slug, 'index.html');
    makers.push({ slug: c.slug, name: c.name, country: c.country, href: fs.existsSync(file) ? '/manufacturers/' + c.slug + '/' : '', kv, mva });
  });
  const sourced = new Set(makers.map((m) => m.slug).concat(deliveries.deliveries.map((d) => d.slug)));
  const sourcedNames = new Set(makers.map((m) => m.name.toLowerCase()).concat(deliveries.deliveries.map((d) => d.maker.toLowerCase())));
  const unsourced = [];
  eu.countries.forEach((c) => {
    (c.makers || []).forEach((k) => {
      const href = geo.profileHref(k[0], model.slugs);
      const slug = href ? href.split('/')[2] : 'name:' + k[0];
      if (sourced.has(slug) || sourcedNames.has(String(k[0]).toLowerCase())) return;
      unsourced.push({ slug, name: k[0], country: c.country, href, codes: String(k[3] || '').split(',').map((x) => x.trim()).filter(Boolean) });
    });
  });
  return { checked: deliveries.checked, specsChecked: specs.checked, makers, deliveries: deliveries.deliveries, unsourced };
}

function reasonHtml(r) {
  return '<li>' + esc(r.text) + '. <a href="' + esc(r.source) + '" rel="noopener" target="_blank">' + esc(r.source_name) + '</a>' +
    (r.checked ? ', read ' + esc(r.checked) : '') + (r.quote ? ' <q>' + esc(r.quote) + '</q>' : '') + '</li>';
}
function nameHtml(e) {
  return e.href ? '<a href="' + esc(e.href) + '">' + esc(e.name) + '</a>' : esc(e.name);
}
const KIND = { delivery: 'Documented delivery', capability: 'Maker’s stated capability' };

/* Same markup as the browser script writes, so the first answer works
 * without JavaScript. */
function resultsHtml(res) {
  if (res.note) return '<p class="ss-note">' + esc(res.note) + '</p>';
  const q = res.query;
  let h = '<p class="ss-read">Read as: ' + (q.kv != null ? 'highest voltage <strong>' + S.fmt(q.kv) + ' kV</strong>' : 'no voltage given') + ', ' +
    (q.mva != null ? 'power <strong>' + S.fmt(q.mva) + ' MVA</strong>' : 'no power given') + '. European makers only.</p>';
  if (q.outside) h += '<p class="ss-note">This search covers European makers. You mentioned ' + esc(q.outside) + ', which it does not cover yet.</p>';
  h += '<h3>Matches (' + res.matches.length + ')</h3>';
  h += res.matches.length ? '<ol class="ss-list">' + res.matches.map((e) => '<li class="ss-item" data-kind="' + e.kind + '"><p><strong>' + nameHtml(e) + '</strong>, ' + esc(e.country) + ' · <span class="ss-kind">' + KIND[e.kind] + '</span></p><ul>' + e.reasons.map(reasonHtml).join('') + '</ul>' + (e.scale ? '<p class="ss-note">' + esc(e.scale) + '</p>' : '') + '</li>').join('') + '</ol>'
    : '<p>No maker has a source that covers both values. Check the near matches below.</p>';
  h += '<h3>Near matches (' + res.near.length + ')</h3>';
  h += res.near.length ? '<ul class="ss-list">' + res.near.map((e) => '<li class="ss-item" data-kind="near"><p><strong>' + nameHtml(e) + '</strong>, ' + esc(e.country) + '</p><p class="ss-gap">' + e.gaps.map(esc).join('. ') + '.</p><ul>' + e.reasons.map(reasonHtml).join('') + '</ul></li>').join('') + '</ul>'
    : '<p>None.</p>';
  h += '<details class="ss-missing"><summary>Makers with no sourced kV or MVA on file (' + res.missing.length + ')</summary><p>These European makers are in the directory for this kind of transformer, but no source we hold states their kV or MVA. They may well build your rating; ask them, or send us a source.</p><ul>' +
    res.missing.map((e) => '<li>' + nameHtml(e) + ', ' + esc(e.country) + '</li>').join('') + '</ul></details>';
  return h;
}

const QUESTIONS = [
  '132/33 kV, 50 MVA, European manufacturers',
  '410/120/15.75 kV autotransformer, 450 MVA',
  '65/16.5 kV transformer, 32 MVA',
  'three 23 MVA transformers for a hydro plant',
  '110/23 kV three-phase oil power transformers'
];

const FAQ = [
  ['How do I find a European manufacturer for a 132/33 kV, 50 MVA transformer?', 'Type the rating as you would write it, for example "132/33 kV, 50 MVA". The search reads the highest voltage and the power, then shows makers with a published delivery or a stated rating that covers both, each with its source, then near matches and makers with no sourced rating.'],
  ['What counts as a match?', 'A match is a maker with one published source that covers both values: a documented delivery at or above your rating, or the maker’s own page stating a rating at or above it. Deliveries are listed before stated capability. A source for much larger units is marked, because it does not show the maker builds your smaller rating.'],
  ['Can a supplier pay to rank higher?', 'No. The search reads only published deliveries and makers’ own stated ratings. Order is by kind of evidence, then by name. Listing plans, badges and claims are not read, so paying does not change the results.'],
  ['Why is a maker I know in the “no sourced rating” list?', 'We hold no published source for its kV or MVA yet. That says nothing about what it can build. Makers and buyers can send a source through the correction form, and we read it before adding it.'],
  ['How do I choose a transformer supplier?', 'Shortlist on delivered evidence, not catalogue maximums: has the factory delivered your voltage and MVA class together, to a named customer, on a dated record? Then compare quotes on one basis — the same delivery point, test scope and validity — because a quote missing factory acceptance testing or freight is not cheaper, just narrower. TransformerPath’s supplier search shows the source behind each kV and MVA value and keeps unsourced makers in a separate list.']
];

function render(data, opts) {
  const o = opts || {};
  const first = S.match(DEFAULT_Q, data);
  const title = 'Find European transformer suppliers by kV and MVA';
  const desc = 'Ask in plain words, such as 132/33 kV, 50 MVA. Each European maker that matches shows the delivery or stated rating behind it, with the source.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', '@id': ORIGIN + PATH + '#app', name: title, url: ORIGIN + PATH, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'TransformerPath Team', url: ORIGIN + '/' }, description: desc },
    { '@type': 'FAQPage', '@id': ORIGIN + PATH + '#faq', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Europe manufacturers', item: ORIGIN + '/directory/region/europe/' }, { '@type': 'ListItem', position: 2, name: 'Supplier search', item: ORIGIN + PATH }] }
  ] };
  const css = '.wrap{max-width:960px;margin:0 auto;padding:28px 16px 72px}.wrap p,.wrap li{line-height:1.6}.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin:14px 0}' +
    '.ss-form{display:flex;flex-wrap:wrap;gap:10px}.ss-form input{flex:1 1 320px;min-height:48px;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font:inherit}.ss-form button{min-height:48px;padding:0 20px;border-radius:8px;border:0;background:var(--accent);color:#fff;font-weight:700;cursor:pointer}' +
    '.ss-examples button{margin:4px 6px 0 0;padding:6px 10px;border:1px solid var(--border);border-radius:999px;background:transparent;color:var(--text);font:inherit;font-size:.85rem;cursor:pointer}' +
    '.ss-list{padding-left:1.2rem}.ss-item{margin:10px 0;overflow-wrap:anywhere}.ss-item>p{margin:.2rem 0}.ss-item ul{margin:.2rem 0;font-size:.92rem}.ss-kind{font-size:.85rem;color:var(--muted)}.ss-gap{font-size:.92rem}.ss-note,.ss-read{color:var(--muted);font-size:.92rem}.ss-missing summary{cursor:pointer;font-weight:700}.ss-missing ul{columns:2 240px;font-size:.9rem}';
  const script = '(function(){' + S.fmt.toString() + S.parse.toString() + S.match.toString() +
    'var DATA=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';' +
    'var KIND=' + JSON.stringify(KIND) + ';' +
    'function esc(s){return String(s==null?"":s).replace(/[&<>"\']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;","\'":"&#39;"}[c];});}' +
    'function reasonHtml(r){return "<li>"+esc(r.text)+". <a href=\\""+esc(r.source)+"\\" rel=\\"noopener\\" target=\\"_blank\\">"+esc(r.source_name)+"</a>"+(r.checked?", read "+esc(r.checked):"")+(r.quote?" <q>"+esc(r.quote)+"</q>":"")+"</li>";}' +
    'function nameHtml(e){return e.href?"<a href=\\""+esc(e.href)+"\\">"+esc(e.name)+"</a>":esc(e.name);}' +
    'var S={fmt:fmt};' + resultsHtml.toString() +
    'var f=document.getElementById("ss-form"),out=document.getElementById("ss-results");if(!f||!out)return;' +
    'function run(q){out.innerHTML=resultsHtml(match(q,DATA));}' +
    'f.addEventListener("submit",function(e){e.preventDefault();var q=f.q.value;run(q);try{history.replaceState(null,"","?q="+encodeURIComponent(q));}catch(x){}});' +
    'Array.prototype.forEach.call(document.querySelectorAll("[data-q]"),function(b){b.addEventListener("click",function(){f.q.value=b.getAttribute("data-q");run(f.q.value);});});' +
    'var p=new URLSearchParams(location.search).get("q");if(p){f.q.value=p;run(p);}' +
    '})();';
  const body = '<main class="wrap" id="main">' +
    '<p><a href="/directory/region/europe/">← Europe transformer manufacturers</a></p>' +
    '<h1>Find European transformer suppliers by kV and MVA</h1>' +
    '<p>Type the rating you need in plain words. The search reads the highest voltage and the power, then shows which European makers have a published source that covers it. Every match names its source: a documented delivery to a named customer, or the maker’s own stated rating. Near matches and makers with no sourced rating are kept apart.</p>' +
    '<form class="card" id="ss-form" action="' + PATH + '" method="get" role="search"><label for="ss-q"><strong>Your question</strong></label><div class="ss-form">' +
    '<input id="ss-q" name="q" type="search" value="' + esc(DEFAULT_Q) + '" autocomplete="off" aria-describedby="ss-help"><button type="submit">Search</button></div>' +
    '<p class="ss-note" id="ss-help">Examples from real buyer notices:</p><div class="ss-examples">' + QUESTIONS.map((q) => '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div></form>' +
    '<section class="card" aria-live="polite"><h2>Results</h2><noscript><p class="ss-note">The search runs in your browser and needs JavaScript. Without it, the results below are for the example question: ' + esc(DEFAULT_Q) + '.</p></noscript><div id="ss-results">' + resultsHtml(first) + '</div></section>' +
    '<section class="card"><h2>How results are chosen</h2><ul>' +
    '<li><strong>Matches:</strong> one published source covers both your voltage and your power. Documented deliveries come first, then the maker’s own stated capability. Within each, order is alphabetical.</li>' +
    '<li><strong>Near matches:</strong> a source covers part of your rating, or falls short. The gap is spelled out.</li>' +
    '<li><strong>No sourced rating:</strong> makers listed in the directory for this kind of transformer, with no source on file for kV or MVA.</li>' +
    '<li><strong>Paid listings:</strong> the search does not read listing plans, badges or claims, so paying cannot change the results.</li>' +
    '</ul><p class="ss-note">Data: ' + data.deliveries.length + ' documented deliveries (sources read ' + esc(data.checked) + ') and ' + data.makers.length + ' makers’ stated ratings (checked ' + esc(data.specsChecked) + '). A match is evidence of experience or a stated range, not an approval, a qualification or a quote. Compiled by the TransformerPath Team.</p></section>' +
    '<section class="card faq" aria-labelledby="faq-title"><h2 id="faq-title">Frequently asked</h2>' + FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('') + '</section>' +
    '<section class="card"><h2>Next steps</h2><ul>' +
    '<li><a href="/directory/documented-deliveries/">Documented deliveries in Europe</a>: every delivery behind these matches.</li>' +
    '<li><a href="/correct-company.html">Send a source</a> for a maker’s delivery or rating. It is free and does not change the order.</li>' +
    '<li><a href="/rfq.html">Request quotes</a> for your rating.</li>' +
    '</ul></section></main>';
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(title) + ' | TransformerPath</title>\n<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + ORIGIN + PATH + '">\n<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + ORIGIN + PATH + '">\n<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<meta name="robots" content="index,follow"><link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">\n<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><meta name="theme-color" content="#0d1b2e">\n' +
    '<style>' + css + '</style>\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<script src="/consent.js" defer></script></head><body>\n<a class="skip-link" href="#main">Skip to content</a>\n' +
    body + '<script>' + script + '</script>' +
    (o.footer || '<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="margin:8px 0 0;color:var(--muted);font-size:.85rem">&#169; 2026 TransformerPath. All rights reserved.</p></div></footer>') +
    '\n</body></html>\n';
}

module.exports = { PATH, DEFAULT_Q, QUESTIONS, buildData, render, resultsHtml };
