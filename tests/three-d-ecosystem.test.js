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

/* Supplied standalone modal code, integrated with corrections */
const routes = modal.buildTransformerEcosystemRoutes('tapChanger', { ratedMVA: 63, hvKV: 132, coolingMode: 'ONAF' });
assert.strictEqual(routes.links.rfq, '/rfq.html?part=tapChanger&mva=63&hv_kv=132&cooling=ONAF', 'rfq carries stated inputs only');
assert.deepStrictEqual(routes.briefPayload.toConfirmFields, ['lvKV', 'standardsBasis', 'tapType', 'tapRangePct', 'stepCount'], 'unstated fields To confirm');
assert.strictEqual(routes.briefPayload.source, '3d_explorer', 'payload source');
assert(/not a product certification/.test(routes.briefPayload.nonCertificationNotice), 'payload non-certification');
assert.strictEqual(modal.buildTransformerEcosystemRoutes('unknownPart', {}), null, 'unknown part not guessed as core');
assert.strictEqual(modal.buildTransformerEcosystemRoutes('cooling', {}).links.rfq, '/rfq.html?part=cooling', 'minimal inputs carry no guessed params');
for (const [key, entry] of Object.entries(modal.SUBSYSTEMS)) {
  const r = modal.buildTransformerEcosystemRoutes(key, {});
  for (const href of [r.links.suppliers, r.links.manufacturers, r.links.services, ...r.links.guides.map((g) => g.url)]) {
    assert(exists(href), key + ' route exists ' + href);
  }
}
for (const bad of ['/directory/components/', '/directory/manufacturers/', '/directory/testing-labs/', '/directory/service-and-repair/', '/directory/rental-and-emergency/', "'/rfq/?", 'read-the-nameplate', 'write-the-inquiry', 'frequency-response-traces', 'dissolved-gas-results']) {
  assert(!modalSrc.includes('href = \'' + bad) && !modalSrc.includes("'" + bad), 'invented route not used ' + bad);
}
assert(!/[\u201c\u201d\u2018\u2019]/.test(modalSrc.replace(/invented URLs[\s\S]*?stated inputs only\./, '')), 'no smart-quote delimiters in modal code');
assert(!/\.innerHTML\s*=/.test(modalSrc), 'modal renders via textContent, no innerHTML');
assert(!/window\.open\(/.test(modalSrc), 'modal does not window.open demo triggers');
for (const marker of ['data-rfq-banner', 'data-rfq-chips', 'data-rfq-guides', 'data-rfq-notes', 'data-rfq-continue', 'data-rfq-subtitle', 'Draft ready', 'Continue to free RFQ Board', 'Copy brief text']) {
  assert(modalSrc.includes(marker), 'modal UI marker ' + marker);
}
const noted = modal.buildBrief({ rating: '63', notes: 'Bay 2 replacement' }, '2026-12-17');
assert(noted.text.includes('Notes: Bay 2 replacement'), 'notes carried into brief');


/* End-to-end package readiness tiers (gaps only; rest already built) */
const t2 = modal.evaluateRfqReadiness('tapChanger', { ratedMVA: 63, hvKV: 132, coolingMode: 'ONAF' });
assert.strictEqual(t2.tier, 2, 'missing LV/standards is Tier 2');
assert.deepStrictEqual(t2.missingCore, ['lvKV', 'standardsBasis'], 'Tier 2 missing core named');
assert(t2.banner.includes('Incomplete Spec'), 'Tier 2 banner');
assert.strictEqual(t2.links.pricing, '/pricing.html', 'real pricing route, not supplied /pricing');
const t1 = modal.evaluateRfqReadiness('core', { ratedMVA: 63, hvKV: 132, lvKV: 33, standardsBasis: 'IEC' });
assert.strictEqual(t1.tier, 1, 'core stated is Tier 1 ready to draft');
assert(t1.banner.includes('Draft Ready'), 'Tier 1 banner');
assert(t1.toConfirm.includes('coreLossSpec'), 'Tier 1 open items stay To confirm');
const t3 = modal.evaluateRfqReadiness('windings', { ratedMVA: 63, hvKV: 132, lvKV: 33, standardsBasis: 'IEC', notes: 'paralleling with existing unit' });
assert.strictEqual(t3.tier, 3, 'paralleling without vector/impedance is Tier 3 even with core stated');
assert(t3.flags.some((f) => /vector group and impedance/.test(f)), 'Tier 3 paralleling flag');
const t3dga = modal.evaluateRfqReadiness('insulationOil', { hvKV: 132, standardsBasis: 'IEC', diagnostic: true });
assert.strictEqual(t3dga.tier, 3, 'diagnostic without baseline is Tier 3');
assert.strictEqual(modal.evaluateRfqReadiness('unknownPart', {}), null, 'readiness unknown part not guessed as core');
const tierBrief = modal.buildBrief({ rating: '63' }, '2026-12-17', t2);
assert(tierBrief.text.includes('Readiness: Tier 2'), 'tier carried into copied brief');
assert(modalSrc.includes('evaluateRfqReadiness(currentRoutes.partKey'), 'modal banner wired to tier evaluation');
/* Supplied package errors not copied anywhere in the modal */
for (const bad of ['272 tenders', '14-day refund policy', "'/pricing'"]) {
  assert(!modalSrc.includes(bad), 'supplied error not copied: ' + bad);
}

/* Unified 3D + calculator payload builder (supplied template, corrected) */
const payload = modal.buildRfqBriefFrom3DAndCalculator({ partKey: 'tapChanger', partLabel: 'Wrong Label', calculatorInputs: { ratedMVA: 63, hvKV: 132, coolingMode: 'ONAF' }, notes: 'Bay 2' });
assert.strictEqual(payload.partLabel, 'Tap-Changer (OLTC / Off-Circuit)', 'canonical label wins over caller label');
assert.strictEqual(payload.stated.ratedMVA.value, '63', 'stated echoed verbatim');
assert.deepStrictEqual(payload.toConfirm.map(i => i.key), ['lvKV', 'standardsBasis', 'impedancePct', 'vectorGroup', 'requiredTests'], 'unstated calculator fields To confirm');
assert.strictEqual(payload.evaluation.tier, 2, 'payload carries readiness tier');
assert(payload.plainTextBrief.includes('Subsystem Focus: Tap-Changer') && payload.plainTextBrief.includes('- LV Rating (kV): To confirm') && payload.plainTextBrief.includes('Notes ---'), 'plain-text brief complete');
assert(payload.plainTextBrief.includes('not a product certification'), 'non-certification in brief');
assert.strictEqual(payload.links.rfqBoard, '/rfq.html?part=tapChanger&mva=63&hv_kv=132&cooling=ONAF', 'RFQ link stated-only params');
assert.strictEqual(modal.buildRfqBriefFrom3DAndCalculator({ partKey: 'unknownPart', calculatorInputs: {} }), null, 'unknown part not guessed as core');
const emptyPayload = modal.buildRfqBriefFrom3DAndCalculator({ partKey: 'cooling', calculatorInputs: {} });
assert.strictEqual(emptyPayload.toConfirmCount, 8, 'empty inputs all To confirm, none guessed');
assert(emptyPayload.plainTextBrief.includes('None entered yet'), 'empty brief honest');

/* Gate wiring */
assert(read('netlify.toml').includes('node tests/three-d-ecosystem.test.js'), 'gate wires ecosystem test');

console.log('three-d-ecosystem PASS (' + urls.length + ' validated URLs)');
