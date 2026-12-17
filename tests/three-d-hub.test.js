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
  for (const row of hub.PART_ROWS) {
    assert(html.includes(row[0].replace(/&/g, '&amp;')), file + ' part row ' + row[0]);
    assert(exists(row[1]) && exists(row[3]), file + ' part targets exist ' + row[0]);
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

console.log('three-d-hub PASS');
