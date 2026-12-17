'use strict';
/* 3D hub AEO: answer-first plain-HTML fallback on both free explorers,
 * part -> guide/hub map, all 10 practical guides, calculator/components/
 * tenders/markets/RFQ links, Learning/Pro/Tenders CSV prices from config,
 * conditional refund, non-certification, WebPage+BreadcrumbList+FAQPage+
 * Course JSON-LD matching visible copy, reverse links from calculator/RFQ.
 * Injector must stay idempotent (single marker per page). */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const hub = require('../lib/three-d-hub');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const price = (k) => '$' + Math.round(PAYMENT_LINKS[k].amountCents / 100);
const exists = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean.startsWith('/')) return true;
  const rel = clean.slice(1);
  if (!rel) return true;
  return fs.existsSync(path.join(root, rel)) ||
    fs.existsSync(path.join(root, rel, 'index.html'));
};

for (const file of Object.keys(hub.PAGES)) {
  const html = read(file);
  const page = hub.PAGES[file];
  assert.strictEqual((html.match(/data-3d-hub>/g) || []).length, 1, file + ' single hub block');
  assert.strictEqual((html.match(/data-3d-hub-schema/g) || []).length, 1, file + ' single hub schema');
  assert(html.includes('id="three-d-hub"'), file + ' hub anchor');
  assert(html.includes('<strong>' + page.lead.replace(/&/g, '&amp;') + '</strong>') ||
    html.includes(page.lead.slice(0, 80)), file + ' answer-first lead visible');
  assert(html.includes('without sign-up for the free preview'), file + ' free preview stated');
  assert(html.includes('not a product certification'), file + ' non-certification');
  assert(html.includes('plain HTML alongside the canvas'), file + ' WebGL fallback stated');
  assert(html.includes('Updated 17 Dec 2026'), file + ' updated date visible');
  for (const [q, a] of page.qa) {
    assert(html.includes(q), file + ' question visible: ' + q);
    assert(html.includes(a.slice(0, 60)), file + ' answer visible: ' + q);
  }
  for (const [href, label] of hub.GUIDES) {
    assert(html.includes('href="' + href + '"'), file + ' guide link ' + href);
    assert(html.includes(label.replace(/&/g, '&amp;')), file + ' guide label ' + label);
    assert(exists(href), 'guide target exists ' + href);
  }
  /* 3D component mapping: 7 sub-assemblies x guides/hubs/key check */
  assert.strictEqual(hub.COMPONENT_MAP.length, 7, 'component map has 7 rows');
  for (const col of ['3D component / sub-assembly', 'Primary practical guides',
    'Matching component &amp; directory hubs', 'Key check &amp; workflow']) {
    assert(html.includes(col), file + ' mapping column ' + col);
  }
  assert(html.includes('stay marked <strong>To confirm</strong>'), file + ' To confirm discipline');
  const stats = require('../data/site-stats.json');
  assert(html.includes(stats.manufacturers + ' makers across ' + stats.manufacturingCountries + ' countries'),
    file + ' maker/country counts from site-stats');
  for (const row of hub.COMPONENT_MAP) {
    assert(html.includes(row.name.replace(/&/g, '&amp;')), file + ' component row ' + row.name);
    assert(row.guides.length >= 3 && row.hubs.length >= 1, row.name + ' guides/hubs present');
    assert(/To confirm/.test(row.check), row.name + ' check keeps To confirm');
    for (const [href, label] of row.guides.concat(row.hubs)) {
      assert(exists(href), row.name + ' target exists ' + href);
      assert(html.includes('href="' + href + '"'), file + ' ' + row.name + ' link ' + href);
      const plain = label.replace(/\{(makers|countries|learning|pro|csv)\}/g, '').trim();
      assert(html.includes(plain.split(' (')[0].replace(/&/g, '&amp;')),
        file + ' ' + row.name + ' label ' + label);
    }
  }
  for (const name of ['Core &amp; windings (active part)', 'Tap-changer (OLTC / off-circuit)',
    'Bushings &amp; leads', 'Cooling system (radiators, fans/pumps, cooling mode)',
    'Insulating liquid &amp; solid insulation (oil, esters, transformerboard)',
    'Protection &amp; monitoring accessories (e.g. Buchholz relay)',
    'Tank &amp; enclosure (oil-immersed vs cast-resin)']) {
    assert(html.includes(name), file + ' supplied component ' + name);
  }
  for (const href of ['/calculator.html', '/components.html', '/tenders.html', '/markets.html',
    '/rfq.html', '/learn.html', '/pricing.html', '/data.html', '/terms.html']) {
    assert(html.includes('href="' + href + '"'), file + ' hub link ' + href);
    assert(exists(href), 'hub target exists ' + href);
  }
  assert(html.includes('Learning (' + price('learning')), file + ' Learning price from config');
  assert(html.includes('Engineering Pro (' + price('engineering_pro')), file + ' Pro price from config');
  assert(html.includes('Tenders CSV (' + price('csv_tenders')), file + ' CSV price from config');
  assert(html.includes('11 interactive 3D models'), file + ' 11 models claim');
  assert(html.includes('26-chapter'), file + ' course claim');
  assert(html.includes('no auto-renewal'), file + ' no auto-renewal');
  assert(html.includes('not a blanket guarantee'), file + ' conditional refund');
  assert(!/14-day refund policy/.test(html), file + ' no blanket refund phrasing');

  const m = html.match(/<script type="application\/ld\+json" data-3d-hub-schema>([\s\S]*?)<\/script>/);
  assert(m, file + ' schema present');
  const graph = JSON.parse(m[1])['@graph'];
  const byType = (t) => graph.find((n) => n['@type'] === t);
  const web = byType('WebPage');
  assert(web && web.url === page.url && web.dateModified === hub.UPDATED, file + ' WebPage node');
  assert.strictEqual(web.description, page.lead, file + ' schema lead matches visible');
  const crumbs = byType('BreadcrumbList').itemListElement;
  assert.deepStrictEqual(crumbs.map((c) => c.position), [1, 2, 3], file + ' breadcrumb positions');
  assert.strictEqual(crumbs[2].item, page.url, file + ' breadcrumb self');
  const faq = byType('FAQPage').mainEntity;
  assert.strictEqual(faq.length, page.qa.length, file + ' FAQ count');
  faq.forEach((entry, i) => {
    assert.strictEqual(entry.name, page.qa[i][0], file + ' FAQ question matches visible');
    assert.strictEqual(entry.acceptedAnswer.text, page.qa[i][1], file + ' FAQ answer matches visible');
  });
  const app = byType('WebApplication');
  assert(app && app.url === page.url, file + ' WebApplication canonical url (not /3d)');
  assert(app.isAccessibleForFree === true && app.offers.price === '0', file + ' WebApplication free');
  assert(app.applicationCategory && app.operatingSystem, file + ' WebApplication category/os');
  assert(app.provider && app.provider.url === 'https://transformerpath.com/', file + ' WebApplication provider');
  assert(/not a product certification/.test(app.description), file + ' WebApplication non-certification');
  const course = byType('Course');
  assert(course && course.offers.price === String(Math.round(PAYMENT_LINKS.learning.amountCents / 100)),
    file + ' Course offer price from config');
  assert(course.offers.priceCurrency === 'USD', file + ' Course currency');
}

/* Page-specific facts, not copied across variants */
assert(read('power3d.html').includes('100 MVA, 132/33 kV YNd11'), 'power3d reference design');
assert(read('explorer.html').includes('cast-resin and dry VPI'), 'explorer modes');

/* Reverse links: calculator + RFQ deep-link back to both explorers */
for (const file of ['calculator.html', 'rfq.html']) {
  const html = read(file);
  assert(html.includes('data-3d-reverse-link'), file + ' reverse link block');
  assert(html.includes('href="/power3d.html"'), file + ' links power3d');
  assert(html.includes('href="/explorer.html"'), file + ' links explorer');
}

/* Supplied-template URL validation: /3d, /learn, /pricing do not exist;
 * schema must use the real canonicals on every touched page. */
const schemaBlocks = (file) => [...read(file).matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .map((m) => JSON.parse(m[1]));
for (const file of ['power3d.html', 'explorer.html', 'learn.html', 'pricing.html']) {
  const raw = JSON.stringify(schemaBlocks(file));
  assert(!raw.includes('transformerpath.com/3d\"') && !raw.includes('transformerpath.com/3d/'),
    file + ' no invented /3d url');
  assert(!/"https:\/\/transformerpath\.com\/(learn|pricing)"/.test(raw),
    file + ' no extensionless /learn or /pricing url');
  assert(!/14-day refund policy/.test(raw), file + ' no blanket refund phrasing in schema');
}
/* Learn Course + breadcrumb (supplied template 2, canonical-corrected) */
{
  const blocks = schemaBlocks('learn.html');
  const course = blocks.find((b) => b['@type'] === 'Course');
  assert(course && course.url === 'https://transformerpath.com/learn.html', 'learn Course canonical url');
  assert(/11 interactive 3D models/.test(course.description), 'learn Course 11 models');
  assert(/12 months access/.test(course.description) && /not a blanket guarantee/.test(course.description),
    'learn Course term + conditional refund');
  const learn = course.offers.find((o) => o.name === 'Learning');
  const pro = course.offers.find((o) => o.name === 'Engineering Pro');
  assert(learn.price === String(Math.round(PAYMENT_LINKS.learning.amountCents / 100)), 'learn Learning price from config');
  assert(pro.price === String(Math.round(PAYMENT_LINKS.engineering_pro.amountCents / 100)), 'learn Pro price from config');
  const crumbs = blocks.find((b) => b['@type'] === 'BreadcrumbList').itemListElement;
  assert.deepStrictEqual(crumbs.map((c) => c.position), [1, 2], 'learn breadcrumb positions');
  assert.strictEqual(crumbs[1].item, 'https://transformerpath.com/learn.html', 'learn breadcrumb self');
}
/* Pricing comparison offers (supplied template 3, no duplicate nodes) */
{
  const blocks = schemaBlocks('pricing.html');
  const product = blocks.find((b) => b.name === 'TransformerPath Learning Access');
  assert(product && product.url === 'https://transformerpath.com/pricing.html', 'pricing Product canonical url');
  const offers = product.offers.offers;
  const learn = offers.find((o) => o.name === 'Learning');
  const pro = offers.find((o) => o.name === 'Engineering Pro');
  assert(learn.price === String(Math.round(PAYMENT_LINKS.learning.amountCents / 100)), 'pricing Learning price from config');
  assert(pro.price === String(Math.round(PAYMENT_LINKS.engineering_pro.amountCents / 100)), 'pricing Pro price from config');
  for (const o of [learn, pro]) {
    assert(o.url === 'https://transformerpath.com/pricing.html', 'pricing offer url canonical');
    assert(/12 months access/.test(o.description) && /no auto-renewal/.test(o.description), 'pricing offer term');
    assert(/not a blanket guarantee/.test(o.description), 'pricing offer conditional refund');
    assert(/not a product certification/.test(o.description), 'pricing offer non-certification');
  }
  assert(/11 interactive 3D models/.test(learn.description), 'pricing Learning 11 models');
}

/* Inspector bridge: clicked-part panel carries the same guide mapping
 * (pages loading component-3d-bridge.js). Root explorers do not load the
 * bridge, so their mapping is the plain-HTML table asserted above. */
{
  const bridge = read('component-3d-bridge.js');
  assert(bridge.includes('Practical guides for this part'), 'bridge guide block heading');
  assert(bridge.includes('To confirm'), 'bridge To confirm discipline');
  assert(/not a product certification/.test(bridge), 'bridge non-certification');
  const guideHrefs = [...bridge.matchAll(/'(\/guides\/[a-z-]+\/)'/g)].map((m) => m[1]);
  assert(guideHrefs.length >= 20, 'bridge maps guides per component category');
  for (const href of new Set(guideHrefs)) assert(exists(href), 'bridge guide exists ' + href);
  for (const kw of ['buchholz', 'radiator', 'bushing', 'oltc', 'transformerboard']) {
    assert(bridge.toLowerCase().includes(kw), 'bridge matches part keyword ' + kw);
  }
}

console.log('three-d-hub PASS');
