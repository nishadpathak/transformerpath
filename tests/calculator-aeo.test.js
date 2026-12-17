'use strict';
/* Calculator AEO: answer-first plain-HTML block above the workbench,
 * visible Q&A mirrored exactly in FAQPage JSON-LD, guide/3D/RFQ/plan
 * links resolve, Learning/Pro/Tenders CSV prices from config,
 * conditional refund (no blanket guarantee), non-certification scope,
 * To-confirm discipline. Injector must stay idempotent. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const aeo = require('../lib/calculator-aeo');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
const html = fs.readFileSync(path.join(root, 'calculator.html'), 'utf8');
const price = (k) => '$' + Math.round(PAYMENT_LINKS[k].amountCents / 100);
const exists = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean.startsWith('/')) return true;
  const rel = clean.slice(1);
  return !rel || fs.existsSync(path.join(root, rel)) ||
    fs.existsSync(path.join(root, rel, 'index.html'));
};

assert.strictEqual((html.match(/calculator-aeo:start/g) || []).length, 1, 'single AEO block');
assert.strictEqual((html.match(/calculator-aeo-schema:start/g) || []).length, 1, 'single AEO schema');
assert(html.includes('id="calculator-aeo"'), 'AEO anchor');
assert(html.indexOf('id="calculator-aeo"') < html.indexOf('id="calc-mode"'),
  'AEO block above workbench inputs');
assert(html.includes(aeo.LEAD.replace(/&/g, '&amp;')), 'visible lead matches lib');
assert(html.includes('26-chapter') && html.includes('11 interactive 3D models'), 'course/models facts');
assert(html.includes('not stamped engineering or product certification'), 'non-certification lead');
assert(html.includes('Non-Certification &amp; Engineering Scope Notice'), 'scope notice');
assert(html.includes('To confirm'), 'To-confirm discipline');
assert(!/14-day refund policy/i.test(html), 'no blanket refund phrasing');
assert(html.includes('not a blanket guarantee'), 'conditional refund wording');
for (const k of ['learning', 'engineering_pro', 'csv_tenders']) {
  assert(html.includes(price(k)), 'config price ' + k + ' ' + price(k));
}
for (const [href] of aeo.GUIDES) {
  assert(html.includes('href="' + href + '"'), 'guide link ' + href);
  assert(exists(href), 'guide target exists ' + href);
}
for (const href of ['/rfq.html', '/power3d.html', '/explorer.html', '/learn.html', '/pricing.html', '/data.html']) {
  assert(html.includes('href="' + href + '"'), 'link ' + href);
  assert(exists(href), 'target exists ' + href);
}

/* FAQPage schema parses and mirrors visible Q&A exactly */
const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map((m) => JSON.parse(m[1]));
const faq = blocks.find((b) => b['@type'] === 'FAQPage');
assert(faq, 'FAQPage schema present');
assert.strictEqual(faq.url, 'https://transformerpath.com/calculator.html', 'canonical FAQ url');
assert.strictEqual(faq.mainEntity.length, aeo.QA.length, 'FAQ count');
aeo.QA.forEach(([q, a], i) => {
  assert.strictEqual(faq.mainEntity[i].name, q, 'FAQ question ' + i);
  assert.strictEqual(faq.mainEntity[i].acceptedAnswer.text, a, 'FAQ answer ' + i);
  assert(html.includes('<h3>' + q + '</h3>'), 'visible question ' + i);
});
assert(!JSON.stringify(faq).includes('“') && !JSON.stringify(faq).includes('”'),
  'no smart-quote delimiters in schema');

/* gate wiring */
const netlify = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
assert(netlify.includes('node tests/calculator-aeo.test.js'), 'wired into Netlify gate');

console.log('calculator-aeo PASS');
