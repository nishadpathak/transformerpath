'use strict';
/* Generates europe-shortlist.html + data/closest-competition.json from real
 * directory/spec/tender/event data only. Run: node build-closest-competition.js
 * Example buyer spec (100 MVA at 132 kV) is labelled as an example; the
 * evidence tiers are computed, never asserted. */
const fs = require('fs');
const path = require('path');
const {
  esc, europeanShortlist, productFirstCompare, savedSearch,
  bidWorkflow, noticeChain, exhibitorHub
} = require('./lib/closest-competition');

const root = __dirname;
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const companies = read('companies.json').companies;
const specRecords = read('manufacturer-specs.json').companies;
const tenders = read('tenders.json').tenders;
const eventsData = read('events.json');
const events = Array.isArray(eventsData) ? eventsData : eventsData.events;
const todayIso = new Date().toISOString().slice(0, 10);

const want = { mva: 100, kv: 132 };
const shortlist = europeanShortlist(companies, specRecords, want, []);
const products = productFirstCompare(companies, specRecords, want);
const chains = noticeChain(tenders);
const europeChains = chains.length;
const cwiome = events.filter(e => /CWIEME Berlin/i.test(e.name))
  .sort((a, b) => String(a.start).localeCompare(String(b.start)));
const nextCwiome = cwiome.find(e => e.start >= todayIso) || cwiome[cwiome.length - 1];
const hub = nextCwiome ? exhibitorHub(nextCwiome, companies, todayIso) : null;
const exampleSearch = savedSearch({ regions: ['Europe'], keywords: ['transformer'], min_kv: 132 });
const exampleWorkflow = bidWorkflow({ procurement_id: 'example', deadline: null }, 'assessing', todayIso);

const summary = {
  generated_at: todayIso,
  example_spec: want,
  european_shortlist_counts: shortlist.counts,
  product_first: products.map(p => ({ product: p.product, label: p.label, count: p.count })),
  tender_notice_chains: europeChains,
  chains_with_amendment: chains.filter(c => c.has_amendment).length,
  chains_with_award: chains.filter(c => c.has_award).length,
  exhibitor_hub: hub ? {
    event: hub.event, start: hub.start, upcoming: hub.upcoming,
    exhibitor_list_sourced: hub.exhibitor_list_sourced,
    linked: hub.linked.length, unlinked: hub.unlinked.length
  } : null
};
fs.writeFileSync(path.join(root, 'data', 'closest-competition.json'),
  JSON.stringify(summary, null, 2) + '\n');

const shown = shortlist.rows.filter(r => r.tier !== 'exceeds_stated_maxima').slice(0, 60);
const rowsHtml = shown.map(r => {
  const stated = r.stated && (r.stated.mva_max != null || r.stated.kv_max != null)
    ? `Stated maxima: ${r.stated.mva_max != null ? esc(r.stated.mva_max) + ' MVA' : 'MVA not sourced'}`
      + `${r.stated.mva_source ? ` (<a href="${esc(r.stated.mva_source)}" rel="nofollow noopener">source</a>${r.stated.mva_verified ? ', checked ' + esc(r.stated.mva_verified) : ''})` : ''}`
      + ` · ${r.stated.kv_max != null ? esc(r.stated.kv_max) + ' kV' : 'kV not sourced'}`
      + `${r.stated.kv_source ? ` (<a href="${esc(r.stated.kv_source)}" rel="nofollow noopener">source</a>${r.stated.kv_verified ? ', checked ' + esc(r.stated.kv_verified) : ''})` : ''}`
    : 'No sourced MVA/kV maxima on file.';
  const plants = r.demonstrated_plants.length
    ? `<br>Demonstrated at: ${r.demonstrated_plants.map(p =>
        `${esc([p.label, p.city, p.country].filter(Boolean).join(', '))} (${esc(p.status)}; <a href="${esc(p.source_url)}" rel="nofollow noopener">source</a>${p.verified ? ', checked ' + esc(p.verified) : ''})`).join('; ')}`
    : '';
  return `<li><a href="/manufacturers/${esc(r.slug)}/">${esc(r.name)}</a>${r.country ? ' — ' + esc(r.country) : ''}
    <br><strong>${esc(r.tier_label)}</strong>. ${esc(r.explanation)}
    <br>${stated}${plants}
    <br><small>${esc(r.qualification.label)} · European basis: ${esc(r.european_basis)}</small></li>`;
}).join('\n');

const body = `
<nav aria-label="Breadcrumb"><a href="/index.html">Home</a> › <a href="/compare.html">Compare</a> › European shortlist</nav>
<h1>European transformer shortlist — plant evidence for your spec</h1>
<p>Example buyer requirement: <strong>${want.mva} MVA at ${want.kv} kV</strong>. A supplier is only
labelled <em>Demonstrated at plant</em> when a sourced plant record covers the required MVA and kV
together at the same plant. Separate group maxima are reported as exactly that — never upgraded to
a combination claim. Listings are alphabetical within evidence tier; payment never affects order or tier.</p>
<p><strong>${shortlist.counts.european_companies}</strong> European companies assessed ·
${shortlist.counts.demonstrated_at_plant} demonstrated at plant ·
${shortlist.counts.within_maxima_combination_unproven} within stated maxima (combination unproven) ·
${shortlist.counts.insufficient_evidence} insufficient evidence ·
${shortlist.counts.exceeds_stated_maxima} exceed stated maxima.</p>
<p><a href="${esc(shortlist.rfq_href)}">Carry this spec and shortlist into an RFQ</a> ·
<a href="/compare.html?mva=${want.mva}&amp;kv=${want.kv}">Compare side by side</a></p>
<h2>Listing, capability, approval — three different things</h2>
<ul>
<li><strong>Directory listing only</strong> — the company is listed; no capability evidence or utility approval is claimed.</li>
<li><strong>Capability evidence</strong> — sourced plant/product figures are on file; this is not utility approval.</li>
<li><strong>Utility approval (sourced)</strong> — only shown when a sourced record names the approving utility. Absence of a record is not disapproval.</li>
</ul>
<h2>Shortlist (alphabetical within evidence tier)</h2>
<ol>${rowsHtml}</ol>
<p>Showing ${shown.length} companies. Confirm the exact MVA-at-kV combination with the manufacturer
before shortlisting; TransformerPath is a directory and intelligence platform, not a factory or buyer.</p>
<h2>Start with the product, not the company name</h2>
<ul>${products.map(p => `<li><a href="${esc(p.compare_href)}">${esc(p.label)}</a> — ${p.count} directory companies with explicit capability evidence</li>`).join('\n')}</ul>
<h2>Tenders: saved searches and a bid workflow</h2>
<p>Example saved search (Europe, transformer, ≥132 kV): <a href="${esc(exampleSearch.href)}">open matched tenders</a>.
Notices, amendments, deadlines and awards are tied into one chain per procurement
(${summary.tender_notice_chains} chains on file, ${summary.chains_with_amendment} with amendments,
${summary.chains_with_award} with awards). Bid stages: ${exampleWorkflow.stages.map(s => esc(s.stage)).join(' → ')}.</p>
<h2>Exhibitor hub before the show</h2>
${hub ? `<p>${esc(hub.event)} (${esc(hub.start)}): ${hub.exhibitor_list_sourced
  ? `${hub.linked.length} exhibitors linked to directory profiles, ${hub.unlinked.length} unlinked (flagged, not guessed).`
  : 'no sourced exhibitor list on file for this edition — none claimed.'}</p>
<ul>${hub.pre_show_checklist.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : '<p>No upcoming exhibitor hub on file.</p>'}
`;

const schema = {
  '@context': 'https://schema.org', '@type': 'CollectionPage',
  name: 'European transformer shortlist — plant evidence',
  url: 'https://transformerpath.com/europe-shortlist.html',
  breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://transformerpath.com/' },
    { '@type': 'ListItem', position: 2, name: 'Compare', item: 'https://transformerpath.com/compare.html' },
    { '@type': 'ListItem', position: 3, name: 'European shortlist', item: 'https://transformerpath.com/europe-shortlist.html' }
  ] }
};

const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>European Transformer Shortlist — Plant Evidence | TransformerPath</title>
<meta name="description" content="European transformer suppliers assessed by plant-level evidence for the required MVA and kV together, with source and date beside each rating. Vendor-neutral.">
<link rel="canonical" href="https://transformerpath.com/europe-shortlist.html"><meta name="robots" content="index,follow">
<meta property="og:title" content="European Transformer Shortlist — Plant Evidence | TransformerPath">
<meta property="og:description" content="Which European plant has demonstrated the required voltage and MVA together — evidence and buyer specs carried into the RFQ.">
<link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=15">
<script type="application/ld+json">${JSON.stringify(schema)}</script></head><body>
<a class="skip-link" href="#main">Skip to content</a>
<header><div class="container nav"><a href="/index.html" class="logo"><span class="word">Transformer<span class="accent">Path</span></span></a>
<nav class="tpnav" aria-label="Primary"><a href="/intel.html">Intel</a><a href="/directory.html">Directory</a><a href="/compare.html">Compare</a><a href="/tenders.html">Tenders</a><a href="/events.html">Events</a><a href="/learn.html">Learn</a><a href="/rfq.html">RFQ</a></nav></div></header>
<main id="main" class="container">${body}</main>
<footer class="container"><p>TransformerPath is a directory and intelligence platform — not a transformer factory or buyer. Vendor-neutral: payment buys visibility/verification labour, never ranking or evidence.</p>
<p><a href="/methodology.html#vendor-neutral">Vendor-neutral methodology</a> · <a href="/compare.html">Compare</a> · <a href="/directory.html">Directory</a></p></footer>
</body></html>
`;
fs.writeFileSync(path.join(root, 'europe-shortlist.html'), html);
console.log('europe-shortlist.html + data/closest-competition.json written', JSON.stringify(summary.european_shortlist_counts));
