'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const seo = require('../lib/seo-catalog');
const catalog = seo.create();
for (const path of ['components/oltc','materials/transformerboard','manufacturers/capability/765-kv','ai-lab']) {
  const file = path + '/index.html';
  const page = fs.readFileSync(file, 'utf8');
  for (const [,href] of page.matchAll(/href="\/([^"#?]+)/g)) {
    assert(fs.existsSync(href.endsWith('/') ? href + 'index.html' : href), href);
  }
  assert(page.includes('/data.html#csv_tenders'));
  if (path === 'ai-lab') {
    assert(page.includes('https://dream.kotra.or.kr/') && page.includes('https://tenders.etimad.sa/'));
    const examples = (page.match(/<section id="scope"[\s\S]*?<\/section>/) || [''])[0];
    assert.equal((examples.match(/<summary>/g)||[]).length,3,'three worked examples');
    continue;
  }
  const draft = seo.draft(file,page,catalog);
  assert(draft.draftTitle.length >= 50 && draft.draftTitle.length <= 62,draft.draftTitle);
  assert(draft.draftDesc.length >= 140 && draft.draftDesc.length <= 155,draft.draftDesc);
  const nodes = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([,body]) => { const data = JSON.parse(body); return data['@graph'] || data; });
  assert(nodes.some(n => n['@type'] === 'BreadcrumbList'));
  const list = nodes.find(n => n['@type'] === 'CollectionPage').mainEntity;
  assert.equal(list['@type'], 'ItemList');
  assert(list.itemListElement.length > 0);
}
const render = require('../lib/lab-examples');
const sample = render({updated:'test', tenders:[{status:'AWARDED',transformer_scope:'UNKNOWN'},{status:'OPEN',transformer_scope:'CONFIRMED'}]});
assert(sample.includes('0 confirmed · 0 inferred · 1 unknown'));
assert(!sample.includes('Marinus Link'));
console.log('Sourcing hubs and examples PASS');
