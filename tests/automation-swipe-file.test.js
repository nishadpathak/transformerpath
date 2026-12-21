'use strict';
/* tests/automation-swipe-file.test.js — 12 real automations, honest
 * status, every link target exists, no fake scarcity/value/gate claims,
 * FAQ schema mirrors visible answers, wiring present. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { AUTOMATIONS, STATUSES, renderCards, checklistText } = require('../lib/automation-swipe-file');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

assert.strictEqual(AUTOMATIONS.length, 12, 'exactly 12 automations');
const ids = new Set(AUTOMATIONS.map((a) => a.id));
assert.strictEqual(ids.size, 12, 'unique ids');
for (const a of AUTOMATIONS) {
  assert.ok(STATUSES.includes(a.status), a.id + ' honest status');
  assert.ok(a.trigger && a.guardrail && a.audience, a.id + ' trigger/guardrail/audience');
  assert.strictEqual(a.steps.length, 3, a.id + ' three steps');
  assert.ok(a.href.startsWith('/'), a.id + ' site-relative href');
  const target = a.href.endsWith('/') ? a.href.slice(1) + 'index.html' : a.href.slice(1);
  assert.ok(fs.existsSync(path.join(ROOT, target)), a.id + ' target exists: ' + target);
  assert.ok(!/\$\s?997|10\+?\s*hours|24 hours/i.test(JSON.stringify(a)), a.id + ' no fake value/scarcity');
}
const byId = Object.fromEntries(AUTOMATIONS.map((a) => [a.id, a]));
assert.strictEqual(byId['daily-brief-review'].status, 'Free founding list');
assert.ok(/not sending yet/.test(byId['daily-brief-review'].guardrail), 'newsletter honesty');
assert.ok(/never ranking/.test(byId['claim-listing'].guardrail), 'payment boundary');
assert.ok(/not generative AI/.test(byId['ai-lab-spec-finder'].guardrail), 'AI honesty');
assert.ok(/never guarantees offers/.test(byId['rfq-board'].guardrail), 'RFQ honesty');

const cards = renderCards(AUTOMATIONS);
assert.strictEqual((cards.match(/swipe-card/g) || []).length, 12, '12 cards rendered');
assert.ok(checklistText(AUTOMATIONS).includes('12 automations, no gate'));

const html = read('automation-swipe-file.html');
assert.strictEqual((html.match(/automation-swipe-file:start/g) || []).length, 1, 'single generated block');
assert.strictEqual((html.match(/class="swipe-card"/g) || []).length, 12, '12 cards on page');
assert.ok(html.includes('rel="canonical" href="https://transformerpath.com/automation-swipe-file.html"'));
assert.ok(/not a transformer factory or buyer/.test(html), 'platform clarifier');
assert.ok(/no comment or DM gate/.test(html), 'no gate stated');
assert.ok(!/14-day refund policy/.test(html), 'no blanket refund phrasing');
assert.ok(!/\$997|save 10|next 24 hours/i.test(html), 'no fake scarcity/value on page');
for (const a of AUTOMATIONS) assert.ok(html.includes('href="' + a.href + '"'), 'page links ' + a.id);

// FAQ schema parses and mirrors visible Q&A.
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(ld, 'JSON-LD present');
const graph = JSON.parse(ld[1])['@graph'];
const faq = graph.find((n) => n['@type'] === 'FAQPage');
assert.ok(faq && faq.mainEntity.length === 3, 'FAQPage with 3 questions');
for (const q of faq.mainEntity) {
  assert.ok(html.includes(q.name), 'visible question mirrors schema: ' + q.name);
}

// Wiring: sitemap entry, inbound footer link, netlify gate.
assert.ok(read('sitemap-core.xml').includes('https://transformerpath.com/automation-swipe-file.html'), 'sitemap-core entry');
assert.ok(read('subscribe.html').includes('/automation-swipe-file.html'), 'subscribe footer link');
assert.ok(read('netlify.toml').includes('tests/automation-swipe-file.test.js'), 'netlify gate wired');
assert.ok(read('docs/automation-swipe-file.md').includes('Pre-send gate'), 'social draft gated');

console.log('automation-swipe-file.test.js PASS');
