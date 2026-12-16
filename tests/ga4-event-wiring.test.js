'use strict';
/* GA4 audit wiring: dist stamp coverage + delegated events in analytics.js.
   Events must stay consent-gated, carry no typed query/form data, and never
   claim a confirmed conversion from a click or submit attempt. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const stamp = require('../lib/analytics-stamp');

// --- Stamp: missing tags are added once, existing tags are left alone ---
const bare = '<html><body><h1>Learn</h1></body></html>';
const stamped = stamp.ensureAnalytics(bare, 'learn/design/module-1/index.html');
assert.ok(stamped.includes('/consent.js') && stamped.includes('/analytics.js'));
assert.equal(stamp.ensureAnalytics(stamped, 'learn/design/module-1/index.html'), stamped);
const analyticsOnly = '<html><body><script src="../../analytics.js?v=2" defer></script></body></html>';
const fixed = stamp.ensureAnalytics(analyticsOnly, 'manufacturers/acme/index.html');
assert.ok(fixed.includes('/consent.js'));
assert.equal((fixed.match(/analytics\.js/g) || []).length, 1, 'no duplicate analytics tag');
const consentOnly = '<html><body><script src="/consent.js" defer></script></body></html>';
assert.ok(stamp.ensureAnalytics(consentOnly, 'guides/x/index.html').includes('/analytics.js'));
// Exclusions: admin, offline, redirect stubs.
assert.equal(stamp.ensureAnalytics(bare, 'admin/operations.html'), bare);
assert.equal(stamp.ensureAnalytics(bare, 'admin.html'), bare);
assert.equal(stamp.ensureAnalytics(bare, 'offline.html'), bare);
const stub = '<html><head><meta http-equiv="refresh" content="0;url=/manufacturers/acme/"></head><body></body></html>';
assert.equal(stamp.ensureAnalytics(stub, 'manufacturers/old/index.html'), stub);
// A copy mention is not a tag.
const mention = '<html><body><p>We load analytics.js after consent.</p></body></html>';
assert.ok(stamp.ensureAnalytics(mention, 'about.html').includes('src="/analytics.js"'));
// build-dist actually applies the stamp.
const dist = fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8');
assert.ok(dist.includes("require('./lib/analytics-stamp')") && dist.includes('ensureAnalytics('));
// The directory-batch generator no longer withholds the tag from non-EPC sections.
const batch = fs.readFileSync(path.join(root, 'build-directory-batch.js'), 'utf8');
assert.ok(!batch.includes("section.dir === 'epc' ? '<script"), 'batch generator stamps every section');
// The mislabelled account_created CTA is now signup intent.
assert.ok(!fs.readFileSync(path.join(root, 'intel.html'), 'utf8').includes('account_created'));

// --- Delegated events through the real analytics.js ---
const code = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');
function page(href, consent) {
  const listeners = new Map(), scripts = [];
  const values = new Map(consent ? [['tp-cookie-consent', consent]] : []);
  const document = {
    referrer: '',
    documentElement: { scrollHeight: 1000 },
    querySelector: () => scripts.find(n => n['data-tp-ga4']) || null,
    querySelectorAll: () => [],
    getElementById: () => null,
    body: { innerText: '', scrollHeight: 1000 },
    createElement: tag => ({ tag, setAttribute(k, v) { this[k] = v; } }),
    head: { appendChild(node) { if (node.tag === 'script') scripts.push(node); } },
    addEventListener(type, fn) { (listeners.get('d:' + type) || listeners.set('d:' + type, []).get('d:' + type)).push(fn); }
  };
  const context = {
    document, location: new URL(href), URL, URLSearchParams, Date, WeakSet, WeakMap,
    setTimeout, clearTimeout, innerHeight: 800, scrollY: 0,
    localStorage: { getItem: k => values.get(k) || null },
    addEventListener(type, fn) { (listeners.get(type) || listeners.set(type, []).get(type)).push(fn); }
  };
  context.window = context;
  vm.runInContext(code, vm.createContext(context));
  const fire = (key, args = {}) => { for (const fn of listeners.get(key) || []) fn(args); };
  fire('d:DOMContentLoaded');
  const events = () => Array.from(context.dataLayer || [], r => Array.from(r)).filter(r => r[0] === 'event');
  const names = () => events().map(r => r[1]);
  return { context, fire, events, names, values };
}
function el(props) {
  const node = Object.assign({ getAttribute: () => null, getAttributeNames: () => [], textContent: '' }, props);
  node.closest = sel => {
    if (sel.includes('data-linkedin')) return null;
    if (sel.includes('[data-track]')) return node.getAttribute('data-track') ? node : null;
    if (sel.includes('#googleBtn')) return node.id === 'googleBtn' || node.tagName === 'A' ? node : null;
    if (sel.includes('a[href]')) return node.tagName === 'A' ? node : null;
    return node;
  };
  return node;
}

// Learn view + engaged, outbound by section, search/filter without values.
const learn = page('https://transformerpath.com/learn/design/module-1/', 'accepted');
assert.deepEqual(learn.names(), ['learn_view']);
assert.deepEqual(JSON.parse(JSON.stringify(learn.events()[0][2])), { section: 'learn', module: 'design_module-1' });
learn.context.scrollY = 300; // 300 + 800 >= 75% of 1000
learn.fire('scroll');
learn.fire('scroll');
assert.deepEqual(learn.names(), ['learn_view', 'learn_engaged']);

const events = page('https://transformerpath.com/events/wetex/', 'accepted');
assert.deepEqual(events.names(), ['event_view']);
events.fire('d:click', { target: el({ tagName: 'A', getAttribute: k => (k === 'href' ? 'https://example.org/register?token=secret' : null) }) });
assert.deepEqual(events.names(), ['event_view', 'outbound_click']);
assert.deepEqual(JSON.parse(JSON.stringify(events.events()[1][2])), { section: 'events', kind: 'external' });
assert.ok(!JSON.stringify(events.events()).includes('secret'), 'destination URL/token never sent');
// A data-track link is owned by the data-track handler, not outbound_click.
events.fire('d:click', { target: el({ tagName: 'A', getAttribute: k => (k === 'href' ? 'https://example.org/' : k === 'data-track' ? 'event_registration_click' : null), getAttributeNames: () => ['data-track'] }) });
assert.deepEqual(events.names(), ['event_view', 'outbound_click', 'event_registration_click']);

const stepPath = '/events/step-power-transformers-2027/es/';
const attrs = {
  'data-track': 'event_registration_click', 'data-track-event_id': 'step-power-transformers-2027',
  'data-track-placement': 'edition_es', 'data-track-registration_type': 'organiser',
  href: 'https://www.step-latam.com/registro/?ref=secret'
};
const stepClick = el({ tagName: 'A', getAttribute: k => attrs[k] || null, getAttributeNames: () => Object.keys(attrs) });
const stepPage = page('https://transformerpath.com' + stepPath + '?private=secret', 'accepted');
stepPage.fire('d:click', { target: stepClick });
assert.deepEqual(stepPage.names(), ['event_view', 'event_registration_click']);
assert.deepEqual(JSON.parse(JSON.stringify(stepPage.events()[1][2])), {
  event_id: 'step-power-transformers-2027', placement: 'edition_es', registration_type: 'organiser', event_path: stepPath
});
const deniedStep = page('https://transformerpath.com' + stepPath, 'denied');
deniedStep.fire('d:click', { target: stepClick });
assert.deepEqual(deniedStep.names(), []);
const wrongStepRoute = page('https://transformerpath.com/events.html', 'accepted');
wrongStepRoute.fire('d:click', { target: stepClick });
assert.deepEqual(JSON.parse(JSON.stringify(wrongStepRoute.events().find(r => r[1] === 'event_registration_click')[2])), {});

const dir = page('https://transformerpath.com/manufacturers.html', 'accepted');
const search = el({ tagName: 'INPUT', id: 'tpSearch', type: 'search', value: 'someone@example.com' });
dir.fire('d:input', { target: search });
const filter = el({ tagName: 'SELECT', id: 'countryFilter', value: 'UAE' });
dir.fire('d:change', { target: filter });
dir.fire('d:change', { target: filter }); // once per control
assert.deepEqual(dir.names(), ['filter_use']);
setTimeout(() => {
  assert.deepEqual(dir.names(), ['filter_use', 'directory_search']);
  assert.ok(!JSON.stringify(dir.events()).includes('example.com'), 'typed query never sent');
  assert.ok(!JSON.stringify(dir.events()).includes('UAE'), 'filter value never sent');

  // Calculator first use on a tool page; signup intent; consent gate.
  const tool = page('https://transformerpath.com/tools/dga/', 'accepted');
  tool.fire('d:input', { target: el({ tagName: 'INPUT', id: 'h2', type: 'number' }) });
  tool.fire('d:input', { target: el({ tagName: 'INPUT', id: 'ch4', type: 'number' }) });
  assert.deepEqual(tool.names(), ['calculator_started']);
  assert.deepEqual(JSON.parse(JSON.stringify(tool.events()[0][2])), { tool: 'dga_interpreter' });

  const ws = page('https://transformerpath.com/workspace.html', 'accepted');
  ws.fire('d:submit', { target: { id: 'magicForm', getAttribute: () => null } });
  ws.fire('d:click', { target: el({ id: 'googleBtn', tagName: 'BUTTON' }) });
  ws.fire('d:click', { target: el({ tagName: 'A', textContent: 'Account', getAttribute: k => (k === 'href' ? '/workspace.html' : null) }) });
  assert.deepEqual(ws.names(), ['signup_started', 'signup_started'], 'footer Account link is not signup intent');
  assert.equal(ws.events()[0][2].method, 'magic_link');
  assert.equal(ws.events()[1][2].method, 'google');

  const noConsent = page('https://transformerpath.com/learn/design/module-1/', null);
  noConsent.fire('d:click', { target: el({ tagName: 'A', getAttribute: k => (k === 'href' ? 'https://example.org/' : null) }) });
  assert.deepEqual(noConsent.names(), [], 'nothing fires before consent');

  // Profile view for a previously untracked section.
  const svc = page('https://transformerpath.com/services/actom/', 'accepted');
  assert.deepEqual(svc.names(), ['directory_profile_view']);
  assert.deepEqual(JSON.parse(JSON.stringify(svc.events()[0][2])), { section: 'services', source: 'actom' });

  console.log('GA4 wiring: stamp coverage, delegated events, no PII, consent gate passed.');
}, 900);
