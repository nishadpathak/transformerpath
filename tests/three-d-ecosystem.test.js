'use strict';
/* 3D ecosystem: 4 linked layers, subsystem -> supplier/services/guides
 * matrix, Ecosystem Action Card intent routing, routing helper with URL
 * validation. Counts from site-stats/rental register, prices from config,
 * conditional refund, To-confirm + non-certification/endorsement framing. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const hub = require('../lib/three-d-hub');
const stats = require('../data/site-stats.json');
const rental = require('../data/rental-emergency-providers.json');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const price = (k) => '$' + Math.round(PAYMENT_LINKS[k].amountCents / 100);
const exists = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  assert(clean.startsWith('/'), 'ecosystem href root-absolute: ' + href);
  const rel = clean.slice(1);
  if (!rel) return true;
  return fs.existsSync(path.join(root, rel)) ||
    fs.existsSync(path.join(root, rel, 'index.html'));
};

/* Structure */
assert.strictEqual(hub.ECOSYSTEM_LAYERS.length, 4, 'four ecosystem layers');
assert.strictEqual(hub.ECOSYSTEM_MATRIX.length, 5, 'five matrix rows');
assert.strictEqual(hub.ECOSYSTEM_ACTIONS.length, 6, 'six action-card intents');
for (const row of hub.ECOSYSTEM_MATRIX) {
  assert(row.suppliers.length >= 2 && row.services.length >= 1 && row.guides.length >= 3,
    row.name + ' suppliers/services/guides present');
}

/* URL validation: every ecosystem destination is a real page */
const urls = hub.ecosystemUrls();
assert(urls.length >= 30, 'ecosystem URL set populated: ' + urls.length);
for (const href of urls) assert(exists(href), 'ecosystem target exists ' + href);

/* Routing helper */
assert.strictEqual(hub.ecosystemRoute(''), null, 'empty query routes nowhere');
assert.strictEqual(hub.ecosystemRoute('banana'), null, 'unknown query not guessed');
const oltc = hub.ecosystemRoute('OLTC supplier for tap regulation');
assert.strictEqual(oltc.kind, 'subsystem'); assert.strictEqual(oltc.key, 'tap-changer');
assert(oltc.links.some((l) => l.href === '/components/oltc/'), 'OLTC route to component hub');
const rent = hub.ecosystemRoute('need rental emergency replacement');
assert.strictEqual(rent.key, 'test-service');
assert(rent.links.some((l) => l.href === '/rental-emergency.html' &&
  l.label.includes(rental.companies.length + ' companies')), 'rental route with register count');
const rfq = hub.ecosystemRoute('build an RFQ brief');
assert.strictEqual(rfq.key, 'specify');
assert(rfq.links.some((l) => l.href === '/tools/rfq-readiness/'), 'RFQ route to readiness checker');
for (const q of ['verify cooling', 'source manufacturers', 'track tenders', 'learn course', 'core windings', 'bushings', 'oil tank']) {
  const r = hub.ecosystemRoute(q);
  assert(r && r.links.length >= 3, 'route resolves: ' + q);
  assert(/To confirm/.test(r.toConfirm), 'route keeps To confirm: ' + q);
  assert(/not a product certification or vendor endorsement/.test(r.note), 'route disclaimer: ' + q);
  for (const l of r.links) {
    assert(exists(l.href), 'routed target exists ' + l.href);
    assert(!/\{(makers|countries|rental|learning|pro|csv)\}/.test(l.label), 'tokens filled: ' + l.label);
  }
}

/* Rendered surfaces */
for (const file of ['power3d.html', 'explorer.html', 'tools/parametric-3d/index.html']) {
  const html = read(file);
  assert(html.includes('Ecosystem action card'), file + ' action card');
  for (const a of hub.ECOSYSTEM_ACTIONS) {
    assert(html.includes(a.intent.replace(/&/g, '&amp;')), file + ' intent ' + a.intent);
  }
  assert(html.includes(stats.manufacturers + ' makers across ' + stats.manufacturingCountries + ' countries'),
    file + ' maker/country counts bound');
  assert(html.includes(rental.companies.length + ' companies'), file + ' rental count bound');
  for (const k of ['learning', 'engineering_pro', 'csv_tenders']) {
    assert(html.includes(price(k)), file + ' price ' + k + ' ' + price(k));
  }
  assert(!html.includes('14-day refund policy'), file + ' no blanket refund claim');
  assert(/To confirm/.test(html), file + ' To confirm discipline');
  assert(/not a product certification/.test(html), file + ' non-certification');
}
for (const file of ['power3d.html', 'explorer.html']) {
  const html = read(file);
  assert.strictEqual((html.match(/Ecosystem action card/g) || []).length, 1, file + ' single action card');
  assert(html.includes('four linked layers'), file + ' layers section');
  assert(html.includes('Internal linking matrix'), file + ' matrix section');
  for (const href of urls) assert(html.includes('href="' + href + '"'), file + ' links ' + href);
}


/* RFQ modal */
const modal = require('../lib/rfq-modal');
const empty = modal.buildBrief({}, '2026-12-17');
assert.strictEqual(empty.ready, false, 'empty modal brief not ready');
assert.strictEqual(empty.gaps.length, modal.FIELDS.length, 'all blank fields are gaps');
assert(empty.text.includes('To confirm before quoting'), 'gaps listed To confirm');
assert(/not a product certification/.test(empty.text), 'modal brief non-certification');
assert(/not a transformer factory or buyer/.test(empty.text), 'modal brief platform clarifier');
const stated = modal.buildBrief({ rating: '63 MVA', hvKv: '132' }, '2026-12-17');
assert(stated.text.includes('Rated power (MVA or kVA): 63 MVA'), 'stated value verbatim');
assert(!stated.gaps.includes('Rated power (MVA or kVA)'), 'stated field not a gap');
const full = modal.buildBrief(Object.fromEntries(modal.FIELDS.map((f) => [f[0], 'x'])), '2026-12-17');
assert.strictEqual(full.ready, true, 'fully stated brief ready');
const modalSrc = read('lib/rfq-modal.js');
assert(modalSrc.includes("setAttribute('role', 'dialog')"), 'modal dialog role');
assert(modalSrc.includes("setAttribute('aria-modal', 'true')"), 'modal aria-modal');
assert(modalSrc.includes("'Escape'"), 'modal Escape close');
assert(!/fetch\(|XMLHttpRequest|\.submit\(/.test(modalSrc), 'modal submits nothing');
for (const href of ['/tools/rfq-readiness/', '/rfq.html', '/guides/transformer-inquiry/']) {
  assert(modalSrc.includes(href) && exists(href), 'modal route exists ' + href);
}
for (const file of ['power3d.html', 'explorer.html', 'tools/parametric-3d/index.html']) {
  const html = read(file);
  assert(html.includes('data-rfq-modal-open'), file + ' modal opener');
  assert(html.includes('/lib/rfq-modal.js'), file + ' modal script');
}
assert(read('build-dist.js').includes("'lib/rfq-modal.js'"), 'dist allowlists rfq-modal');

/* Gate wiring */
assert(read('netlify.toml').includes('node tests/three-d-ecosystem.test.js'), 'gate wires ecosystem test');

console.log('three-d-ecosystem PASS (' + urls.length + ' validated URLs)');
