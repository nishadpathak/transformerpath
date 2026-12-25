'use strict';
/* AI Lab / pricing / RFQ funnel taxonomy: consent gate, enum validation,
   shared page_type/user_role, no PII, no client purchase/refund. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');

function page(href, referrer) {
  const listeners = new Map(), values = new Map([['tp-cookie-consent', 'accepted']]), scripts = [];
  const document = {
    referrer: referrer || '',
    querySelector: () => scripts.find(n => n['data-tp-ga4']) || null,
    querySelectorAll: () => [],
    getElementById: () => null,
    getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }],
    body: { innerText: '' },
    createElement: tag => ({ tag, setAttribute(k, v) { this[k] = v; } }),
    head: { appendChild(n) { if (n.tag === 'script') scripts.push(n); } },
    addEventListener(t, fn) { (listeners.get('d:' + t) || listeners.set('d:' + t, []).get('d:' + t)).push(fn); }
  };
  const context = {
    document, location: new URL(href), URL, URLSearchParams, Date,
    localStorage: { getItem: k => values.get(k) || null },
    addEventListener(t, fn) { (listeners.get(t) || listeners.set(t, []).get(t)).push(fn); }
  };
  context.window = context;
  vm.runInContext(code, vm.createContext(context));
  for (const fn of listeners.get('d:DOMContentLoaded') || []) fn({});
  const events = () => (context.dataLayer || []).map(r => Array.from(r)).filter(r => r[0] === 'event');
  return { context, events };
}

// AI Lab opened with entry source + shared context
let site = page('https://transformerpath.com/ai-lab/', 'https://transformerpath.com/guides/factory-acceptance-tests/');
let opened = site.events().find(r => r[1] === 'ai_lab_opened');
assert.ok(opened, 'ai_lab_opened fires');
assert.equal(opened[2].entry_source, 'guides');
assert.equal(opened[2].page_type, 'ai_lab');
assert.equal(opened[2].user_role, 'unknown');

// Valid taxonomy props pass; invented enums and PII are dropped
site.context.TP_EVENT('ai_lab_response_rendered', {
  mode: 'tender_intel', scope_grade: 'confirmed', citations_count: 3,
  has_scope_tag: true, latency_ms: 12, email: 'a@example.com', query: 'secret terms'
});
site.context.TP_EVENT('ai_lab_response_rendered', { mode: 'made_up_mode', scope_grade: 'guessed', offer_id: 'free_money' });
site.context.TP_EVENT('purchase_completed', { offer_id: 'learning_199', revenue_usd: 199 });
site.context.TP_EVENT('refund_requested', { offer_id: 'learning_199' });
const rendered = site.events().filter(r => r[1] === 'ai_lab_response_rendered');
assert.deepEqual(JSON.parse(JSON.stringify(rendered[0][2])), {
  mode: 'tender_intel', scope_grade: 'confirmed', citations_count: 3,
  has_scope_tag: true, latency_ms: 12, page_type: 'ai_lab', user_role: 'unknown'
});
assert.deepEqual(JSON.parse(JSON.stringify(rendered[1][2])), { page_type: 'ai_lab', user_role: 'unknown' });
// purchase_completed is blocked client-side (server webhook only);
// refund_requested has no client emitter in analytics.js.
assert.equal(site.events().some(r => r[1] === 'purchase_completed'), false);
assert.ok(!/track\('refund_requested'/.test(code), 'no client refund emitter');
assert.ok(!/track\('purchase_completed'/.test(code), 'no client purchase emitter');

// Intel item + hub views and the RFQ board view (added 2026-12-25:
// Intel items previously had no view event at all)
const intelItem = page('https://transformerpath.com/intel/2026/12/example-item/', '');
const itemView = intelItem.events().find(r => r[1] === 'intel_view');
assert.ok(itemView, 'intel_view fires on an Intel item page');
assert.equal(itemView[2].kind, 'item');
assert.equal(itemView[2].page_type, 'intel');
const intelHub = page('https://transformerpath.com/intel.html', '');
const hubView = intelHub.events().find(r => r[1] === 'intel_view');
assert.ok(hubView && hubView[2].kind === 'hub', 'intel_view fires on the Intel hub');
const rfqPage = page('https://transformerpath.com/rfq.html', '');
const rfqView = rfqPage.events().find(r => r[1] === 'rfq_view');
assert.ok(rfqView, 'rfq_view fires on the RFQ board');
assert.equal(rfqView[2].page_type, 'rfq');

// Pricing page viewed + offer taxonomy present in source
site = page('https://transformerpath.com/pricing.html', 'https://transformerpath.com/tenders.html');
const viewed = site.events().find(r => r[1] === 'pricing_page_viewed');
assert.ok(viewed && viewed[2].page_type === 'pricing');
for (const name of ['offer_card_viewed', 'offer_cta_clicked', 'checkout_started',
  'rfq_form_started', 'supplier_profile_clicked', 'verified_inquiry_clicked']) {
  assert.ok(code.includes("'" + name + "'"), name + ' wired in analytics.js');
}
for (const offer of ['tenders_csv_99', 'data_csvs', 'learning_199', 'engineering_pro_599', 'verified_profile', 'sponsorship']) {
  assert.ok(code.includes(offer), offer + ' in taxonomy');
}

// AI Lab page emits its events with controlled props only
const lab = fs.readFileSync(path.join(root, 'ai-lab/index.html'), 'utf8');
for (const name of ['ai_lab_mode_selected', 'ai_lab_starter_prompt_clicked', 'ai_lab_query_submitted',
  'ai_lab_response_rendered', 'ai_lab_source_clicked', 'ai_lab_cta_clicked', 'ai_lab_feedback_submitted']) {
  assert.ok(lab.includes(name), name + ' wired in ai-lab');
}
assert.ok(lab.includes('/analytics.js'), 'ai-lab loads analytics');
assert.ok(!/track\([^)]*(tc-text|qa-text|inq-|m-country|sf-country)[^)]*\)/.test(lab.replace(/val\('[^']+'\)/g, "''")),
  'no raw field values in track calls');

// RFQ submitted carries controlled category + boolean only
const rfq = fs.readFileSync(path.join(root, 'rfq.html'), 'utf8');
assert.ok(rfq.includes("TP_EVENT('rfq_submitted', { has_kv_mva:"), 'rfq_submitted props');
const rfqCall = rfq.match(/TP_EVENT\('rfq_submitted'[^;]*;/)[0];
assert.ok(!/email|country|details/.test(rfqCall), 'no email/country/details in rfq event');

// Monetization + pricing offer annotations
const cta = fs.readFileSync(path.join(root, 'lib/monetization-cta.js'), 'utf8');
assert.ok(cta.includes('data-offer-card') && cta.includes('data-offer-id'), 'monetization offer annotations');
const pricing = fs.readFileSync(path.join(root, 'pricing.html'), 'utf8');
assert.ok(pricing.includes('data-offer-id="learning_199"'), 'pricing learning offer id');
assert.ok(pricing.includes('data-offer-id="verified_profile"'), 'pricing verified offer id');

console.log('Analytics events: AI Lab/pricing/RFQ taxonomy, enum validation, no PII, no client purchase/refund passed.');
