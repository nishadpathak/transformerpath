#!/usr/bin/env node
/* Programmatic SEO hubs from existing sourced datasets only.
   Indexation gate: a hub is indexable only with >=5 populated records;
   sparser combinations are not generated (no thin doorway pages).
   Counts/prices are read from data at build time, never hard-coded. */
'use strict';
const fs = require('fs');
const path = require('path');
const titleMeta = require('./lib/seo-title-meta');
const { resolveCompanyAlias } = require('./lib/company-aliases');
/* Alias/plant records (e.g. Prolec GE Waukesha) link to the canonical
 * company profile, never to the alias redirect stub. */
const canonicalSlug = c => { const a = resolveCompanyAlias(c.name || ''); return a.aliased ? a.slug : c.slug; };
const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slugify = s => String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const HEAD = fs.readFileSync('_partials/header.html','utf8').trim().replace(/(href|src)="(?!https?:|mailto:|#|\/|data:)([^"]+)"/g,'$1="/$2"');
const dir = JSON.parse(fs.readFileSync('data/directory-index.json','utf8'));
const companies = dir.companies || [];
const tenderData = JSON.parse(fs.readFileSync('data/tenders.json','utf8'));
const tenders = tenderData.tenders || [];
const grids = JSON.parse(fs.readFileSync('data/grids.json','utf8'));
const paid = fs.readFileSync('lib/paid-listings.js','utf8');
const csvCents = Number((paid.match(/csv_tenders:\s*\{[^}]*amountCents:\s*(\d+)/)||[])[1] || 0);
const csvPrice = csvCents ? '$' + (csvCents/100) : null; // only advertise if configured
const MIN = 5;
const typeHas = (c,k) => { const t=(c.transformer_types||{})[k]; return t && (t.__present || Object.keys(t).some(x=>x!=='__present')); };
const labelHas = (c,l) => (c.capability_labels||[]).some(x=>String(x||'').toLowerCase()===l.toLowerCase());
const mfr = companies.filter(c=>c.kind==='manufacturer');

const CAPS = [
 {slug:'power-transformers', title:'Power Transformer Manufacturers', match:c=>typeHas(c,'power'), pool:mfr, guide:'/guides/reading-a-transformer-nameplate/', guideLabel:'Read the transformer nameplate guide'},
 {slug:'distribution-transformers', title:'Distribution Transformer Manufacturers', match:c=>typeHas(c,'distribution'), pool:mfr, guide:'/guides/transformer-inquiry/', guideLabel:'Write the transformer inquiry guide'},
 {slug:'dry-type-transformers', title:'Dry-Type Transformer Manufacturers', match:c=>typeHas(c,'dry_type'), pool:mfr, guide:'/guides/cooling-and-temperature-rise/', guideLabel:'Cooling codes and temperature rise guide'},
 {slug:'generator-step-up', title:'Generator Step-Up Manufacturers', match:c=>labelHas(c,'Generator step-up'), pool:mfr, guide:'/guides/factory-acceptance-tests/', guideLabel:'IEC 60076-1 factory acceptance tests guide'},
 {slug:'765-kv', title:'765 kV Transformer Manufacturers', match:c=>(c.voltage&&c.voltage.num||0)>=765, pool:mfr, guide:'/guides/factory-acceptance-tests/', guideLabel:'IEC 60076-1 factory acceptance tests guide', note:'Listed maximum voltage is a sourced directory field; plant-level capability and utility approval must be verified separately. Group maximums are not plant evidence.'},
 {slug:'oltc-tap-changers', title:'OLTC Tap Changer Suppliers', match:c=>labelHas(c,'Tap changers (OLTC / DETC)'), pool:companies, guide:'/guides/loading-above-nameplate/', guideLabel:'IEEE C57.91 loading guide'},
 {slug:'bushings', title:'Transformer Bushing Suppliers', match:c=>labelHas(c,'Bushings (HV, LV)'), pool:companies, guide:'/guides/site-tests-before-energization/', guideLabel:'Site tests before energization guide'},
 {slug:'transformerboard-suppliers', title:'Transformerboard Suppliers', match:c=>labelHas(c,'Pressboard / insulation materials'), pool:companies, guide:'/guides/insulating-liquid-acceptance/', guideLabel:'Insulating liquid acceptance guide', note:'Records in this hub carry the sourced directory label “Pressboard / insulation materials”; confirm the exact board grade, thickness and insulation system directly with each supplier.'},
];
const TENDER_CATS = [
 {slug:'open-transformer-tenders', title:'Open Transformer Tenders', match:t=>['OPEN','CLOSING_SOON'].includes(t.status)},
 {slug:'confirmed-transformer-scope', title:'Confirmed-Scope Tenders', match:t=>t.transformer_scope==='CONFIRMED'},
 {slug:'substation-tenders', title:'Substation Transformer Tenders', match:t=>/substation/i.test(t.title+' '+t.full_title)},
 {slug:'contract-awards', title:'Transformer Contract Awards', match:t=>t.status==='AWARDED'},
];

function page({url,title,desc,crumbs,body,schema}) {
  const ld = [{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,...(c.url?{item:'https://transformerpath.com'+c.url}:{})}))}, schema];
  return `<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">`+
  `<title>${esc(title)} | TransformerPath</title><meta name="description" content="${esc(desc)}">`+
  `<link rel="canonical" href="https://transformerpath.com${url}"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0d1b2e">`+
  `<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><link rel="stylesheet" href="/style.css?v=15"><link rel="stylesheet" href="/tp-nav.css?v=15">`+
  `<style>.p-wrap{max-width:980px;margin:0 auto;padding:42px 20px 90px}.p-wrap h1{color:var(--ink);font-size:2rem}.p-wrap table{width:100%;border-collapse:collapse;font-size:.9rem}.p-wrap td,.p-wrap th{padding:8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}.p-muted{color:var(--muted)}</style>`+
  ld.map(x=>`<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('')+
  `</head><body>${HEAD}<main id="main" tabindex="-1" class="p-wrap">`+
  `<nav aria-label="Breadcrumb" style="font-size:.85rem;color:var(--muted)">${crumbs.map(c=>c.url?`<a href="${c.url}" style="color:var(--accent)">${esc(c.name)}</a>`:esc(c.name)).join(' › ')}</nav>${body}</main>`+
  `<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="color:var(--muted);font-size:.85rem">© 2026 TransformerPath. Directory and intelligence platform — not a transformer factory or buyer.</p></div></footer>`+
  `<script src="/analytics.js?v=7" defer></script></body></html>\n`;
}
function write(rel, html){ fs.mkdirSync(path.dirname(rel),{recursive:true}); fs.writeFileSync(rel,html); }

let built = [];
for (const cap of CAPS) {
  const rows = cap.pool.filter(cap.match).sort((a,b)=>a.name.localeCompare(b.name));
  if (rows.length < MIN) { console.log('skip sparse',cap.slug,rows.length); continue; }
  const shown = rows.slice(0,60);
  const url = `/manufacturers/capability/${cap.slug}/`;
  const hub = require('./lib/sourcing-hubs').sourcing(cap.slug);
  const body = (hub ? `<h1>${esc(cap.title)}</h1>${hub}<h2>${rows.length} tracked manufacturers</h2>`
    : `<h1>${esc(cap.title)} (${rows.length} tracked)</h1>`)+
   `<p class="p-muted">Sourced directory records only. Listing is not certification, ranking, plant-capability proof, or utility approval; payment never buys ranking or evidence. ${esc(cap.note||'Verify plant-level voltage/MVA evidence before commercial decisions.')}</p>`+
   `<p><b>Provenance:</b> TransformerPath directory dataset generated ${esc(String(dir.generated||'').slice(0,10))}; each row shows its own last-verified date where recorded. Unknown fields are shown as “not stated”, never inferred.</p>`+
   `<table><thead><tr><th>Company</th><th>Country</th><th>Max voltage</th><th>Max MVA</th><th>Evidence</th><th>Last verified</th></tr></thead><tbody>`+
   shown.map(c=>`<tr><td>${fs.existsSync('manufacturers/'+canonicalSlug(c)+'/index.html')?`<a href="/manufacturers/${esc(canonicalSlug(c))}/" style="color:var(--accent)">${esc(c.name)}</a>`:esc(c.name)}</td><td>${esc(c.country||'not stated')}</td><td>${esc(c.voltage&&c.voltage.value||'not stated')}</td><td>${esc(c.mva&&c.mva.value||'not stated')}</td><td>${esc(c.evidence||'UNKNOWN')}</td><td>${esc(c.last_verified||'not stated')}</td></tr>`).join('')+
   `</tbody></table>${rows.length>shown.length?`<p class="p-muted">Showing ${shown.length} of ${rows.length} tracked records alphabetically — use the <a href="/directory.html" style="color:var(--accent)">searchable directory</a> for the full set. Order is alphabetical, not a ranking.</p>`:''}`+
   (cap.slug === '765-kv' ? '' : `<h2>Next steps</h2><ul><li><a href="${cap.guide}" style="color:var(--accent)">${esc(cap.guideLabel)}</a></li><li><a href="/markets.html" style="color:var(--accent)">Country transformer markets and grid operators</a></li><li><a href="/tenders/category/open-transformer-tenders/" style="color:var(--accent)">Open transformer tenders</a></li><li><a href="/rfq.html" style="color:var(--accent)">Post a requirement on the RFQ board</a></li><li><a href="/data.html" style="color:var(--accent)">Directory and tender data CSVs</a></li></ul>`);
  const capCopy = titleMeta.capabilityCopy(cap.title, rows.length);
  write(`manufacturers/capability/${cap.slug}/index.html`, page({url,title:hub ? cap.title : capCopy.title.replace(/ \| TransformerPath$/,''),desc:cap.slug === '765-kv' ? 'Find 765 kV transformer manufacturers and compare sourced voltage and MVA data. Check plant test capacity, transport and lead times before an RFQ.' : capCopy.description,
    crumbs:[{name:'Home',url:'/'},{name:'Manufacturers',url:'/manufacturers.html'},{name:cap.title}],
    body, schema:{'@context':'https://schema.org','@type':'CollectionPage',name:cap.title,url:'https://transformerpath.com'+url,dateModified:String(dir.generated||'').slice(0,10),mainEntity:{'@type':'ItemList',name:cap.title,itemListOrder:'https://schema.org/ItemListUnordered',numberOfItems:rows.length,itemListElement:shown.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,...(fs.existsSync('manufacturers/'+canonicalSlug(c)+'/index.html')?{url:'https://transformerpath.com/manufacturers/'+canonicalSlug(c)+'/'}:{})}))},publisher:{'@type':'Organization',name:'TransformerPath',url:'https://transformerpath.com/'}}}));
  built.push(url);
}
for (const cat of TENDER_CATS) {
  const rows = tenders.filter(cat.match).sort((a,b)=>String(a.deadline||'9999').localeCompare(String(b.deadline||'9999')));
  if (rows.length < MIN) { console.log('skip sparse',cat.slug,rows.length); continue; }
  const shown = rows.slice(0,60);
  const url = `/tenders/category/${cat.slug}/`;
  const scopeCounts = ['CONFIRMED','INFERRED','UNKNOWN'].map(s=>`${s.toLowerCase()} ${rows.filter(t=>t.transformer_scope===s).length}`).join(', ');
  const body = `<h1>${esc(cat.title)} (${rows.length} records)</h1>`+
   `<p class="p-muted">Transformer scope in this set: ${esc(scopeCounts)}. “Inferred” or “unknown” scope is labelled as such and must not be read as a confirmed transformer supply match.</p>`+
   `<p><b>Provenance:</b> tender register updated ${esc(tenderData.updated||'not stated')} (${tenders.length} records, ${tenders.filter(t=>t.status==='AWARDED').length} awarded); each row shows source and last-verified date where recorded.</p>`+
   `<table><thead><tr><th>Tender / award</th><th>Country</th><th>Status</th><th>Scope</th><th>Deadline</th><th>Source</th><th>Last verified</th></tr></thead><tbody>`+
   shown.map(t=>`<tr><td>${fs.existsSync('tenders/'+slugify(t.title)+'/index.html')?`<a href="/tenders/${esc(slugify(t.title))}/" style="color:var(--accent)">${esc(t.title)}</a>`:esc(t.title)}</td><td>${esc(t.country||'not stated')}</td><td>${esc(t.statusLabel||t.status||'not stated')}</td><td>${esc(t.transformer_scope||'UNKNOWN')}</td><td>${esc(t.deadline||'not stated')}</td><td>${esc(t.source||'not stated')}</td><td>${esc(t.last_verified||'not stated')}</td></tr>`).join('')+
   `</tbody></table>${rows.length>shown.length?`<p class="p-muted">Showing ${shown.length} of ${rows.length} records by deadline — see the <a href="/tenders.html" style="color:var(--accent)">full tender board</a>.</p>`:''}`+
   `<h2>Next steps</h2><ul><li><a href="/markets.html" style="color:var(--accent)">Country transformer markets and grid context</a></li><li><a href="/guides/factory-acceptance-tests/" style="color:var(--accent)">IEC 60076-1 factory acceptance tests guide</a></li><li><a href="/guides/transformer-inquiry/" style="color:var(--accent)">Write the transformer inquiry guide</a></li><li><a href="/manufacturers.html" style="color:var(--accent)">Transformer manufacturers directory</a></li>${csvPrice?`<li><a href="/data.html#csv_tenders" style="color:var(--accent)">Tenders CSV — ${csvPrice}</a> (full export; free 10-row sample on the data page)</li>`:''}<li><a href="/rfq.html" style="color:var(--accent)">Post a requirement on the RFQ board</a></li></ul>`;
    const catDesc = `${rows.length} sourced ${cat.title.toLowerCase()} records with country, status, scope grade, deadline and source. Scope is confirmed, inferred or unknown.`;
write(`tenders/category/${cat.slug}/index.html`, page({url,title:`${cat.title} (${rows.length} records)`,desc:catDesc.length<140?catDesc+' Source-tracked.':catDesc,
    crumbs:[{name:'Home',url:'/'},{name:'Tenders',url:'/tenders.html'},{name:cat.title}],
    body, schema:{'@context':'https://schema.org','@type':'Dataset',name:'TransformerPath '+cat.title,url:'https://transformerpath.com'+url,dateModified:tenderData.updated,creator:{'@type':'Organization',name:'TransformerPath',url:'https://transformerpath.com/'},spatialCoverage:{'@type':'Place',name:'Global'}}}));
  built.push(url);
}
/* Internal links from pillar pages (idempotent marker block). */
function inject(file, marker, html){
  if(!fs.existsSync(file)) return;
  let s = fs.readFileSync(file,'utf8');
  const block = `<!--pseo:${marker}-->${html}<!--/pseo:${marker}-->`;
  if (s.includes(`<!--pseo:${marker}-->`)) s = s.replace(new RegExp(`<!--pseo:${marker}-->[\\s\\S]*?<!--/pseo:${marker}-->`), block);
  else if (s.includes('</main>')) s = s.replace('</main>', block+'</main>');
  else return;
  fs.writeFileSync(file,s);
}
inject('manufacturers.html','capability',`<section aria-label="Capability hubs" style="max-width:980px;margin:24px auto;padding:0 20px"><h2>Capability hubs</h2><p>${CAPS.map(c=>`<a href="/manufacturers/capability/${c.slug}/" style="color:var(--accent);font-weight:700">${esc(c.title)}</a>`).join(' · ')}</p></section>`);
const labPath = 'ai-lab/index.html';
const lab = fs.readFileSync(labPath, 'utf8');
const slot = /<!-- lab-examples -->[\s\S]*?<!-- \/lab-examples -->/;
if (!slot.test(lab)) throw new Error('Missing AI Lab examples slot');
write(labPath, lab.replace(slot, () => '<!-- lab-examples -->\n' +
  require('./lib/lab-examples')(tenderData) + '\n<!-- /lab-examples -->'));
inject('tenders.html','category',`<section aria-label="Tender categories" style="max-width:980px;margin:24px auto;padding:0 20px"><h2>Tender categories</h2><p>${TENDER_CATS.map(c=>`<a href="/tenders/category/${c.slug}/" style="color:var(--accent);font-weight:700">${esc(c.title)}</a>`).join(' · ')}</p></section>`);
console.log('programmatic-seo hubs:',built.length,built.join(' '),'| manufacturers',mfr.length,'| tenders',tenders.length,'| grids',grids.length,'| csv',csvPrice);
