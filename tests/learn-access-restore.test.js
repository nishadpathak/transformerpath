/* A paid Learning buyer on a fresh phone can get a personal access link
 * emailed to their purchase address, unlock that phone, and land back on
 * the exact lesson they were on. No second payment, no sign-up. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

process.env.TP_PERSONAL_ACCESS_SECRET = 'test-restore-secret';
process.env.RESEND_API_KEY = 'test-resend';
process.env.RESEND_FROM = 'TransformerPath <hello@transformerpath.com>';
process.env.STRIPE_SECRET_KEY = 'sk_test_restore';
process.env.SITE_URL = 'https://transformerpath.com';

/* ── return-to-lesson helpers in tp-learn.js ─────────────────────── */
const learn = require('../tp-learn.js');
assert.strictEqual(learn.nextFromHash('#access=abc.def&next=%2Flearn%2Fdesign%2Fchapter-7%2F%23losses'), '/learn/design/chapter-7/#losses');
assert.strictEqual(learn.tokenFromHash('#access=abc.def&next=%2Flearn%2F'), 'abc.def');
assert.strictEqual(learn.nextFromHash('#access=abc&next=https%3A%2F%2Fevil.example'), '');
assert.strictEqual(learn.nextFromHash('#access=abc&next=%2F%2Fevil.example'), '');
assert.strictEqual(learn.nextFromHash('#access=abc&next=%2Flearn%2F..%2F..%2Fx'), '');
assert.strictEqual(learn.safeReturn('javascript:alert(1)'), '');
assert.strictEqual(learn.safeReturn('/calculator.html'), '/calculator.html');

const tpLearn = read('tp-learn.js');
assert.ok(tpLearn.includes('rememberGatedPage()'), 'locked chapter remembers the page');
assert.ok(/if \(back\) location\.href = back;/.test(tpLearn), 'unlock returns to the saved lesson');
assert.ok(tpLearn.includes("'/.netlify/functions/access-link'"), 'resend form posts to access-link');

const gate = read('course-gate.js');
assert.ok(gate.includes('rememberPage();'), 'course gate remembers the page it locked');
assert.ok(!gate.includes("location.pathname + '#' + (location.hash"), 'paid return no longer writes a double hash');
assert.ok(gate.includes('learn.html#access-help'));
assert.ok(gate.includes("p + '|' + Date.now()"), 'course gate stamps the saved page with a time');
assert.ok(tpLearn.includes('RETURN_TTL') && tpLearn.includes('localStorage.removeItem(RETURN_KEY)'), 'an old saved page is ignored and cleared');

const page = read('learn.html');
for (const needle of ['id="tp-access-resend"', 'id="tp-access-resend-status"', 'Email me my access link', 'id="tp-access-form"']) {
  assert.ok(page.includes(needle), 'learn.html has ' + needle);
}

/* ── mailer ──────────────────────────────────────────────────────── */
const mail = require('../functions/lib/access-link-mail');
const personal = require('../functions/lib/personal-access');
assert.strictEqual(mail.safeNext('/learn/design/chapter-4/'), '/learn/design/chapter-4/');
assert.strictEqual(mail.safeNext('//evil.example/'), '');
assert.strictEqual(mail.safeNext('https://evil.example/'), '');

function capture() {
  const sent = [];
  const f = async (url, opts) => {
    sent.push({ url: url, body: opts && opts.body ? JSON.parse(opts.body) : null, opts: opts });
    return { ok: true, json: async () => ({}) };
  };
  f.sent = sent;
  return f;
}

(async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const f1 = capture();
  const r1 = await mail.sendAccessLink({ email: 'Buyer@Example.com', plan: 'learner', paidAt: nowSec - 86400, next: '/learn/design/chapter-9/' }, f1);
  assert.ok(r1.sent, 'link sent');
  assert.strictEqual(f1.sent.length, 1);
  assert.deepStrictEqual(f1.sent[0].body.to, ['buyer@example.com'], 'goes only to the purchase email');
  const text = f1.sent[0].body.text;
  const link = /https:\/\/transformerpath\.com\/learn\.html#access=([A-Za-z0-9._-]+)&next=([^\s]+)/.exec(text);
  assert.ok(link, 'email carries the learn link with next');
  assert.strictEqual(decodeURIComponent(link[2]), '/learn/design/chapter-9/');
  const v = personal.verify(link[1], 'buyer@example.com');
  assert.ok(v.valid, 'emailed token redeems with the purchase email');
  assert.ok(!personal.verify(link[1], 'someone@else.com').valid, 'and not with another email');
  assert.strictEqual(r1.exp, nowSec - 86400 + mail.TERM_SECONDS, 'expiry is 12 months from purchase, never extended');
  assert.ok(text.includes('TransformerPath Team'));

  const old = await mail.sendAccessLink({ email: 'b@example.com', plan: 'learner', paidAt: nowSec - mail.TERM_SECONDS - 10 }, capture());
  assert.strictEqual(old.reason, 'expired', 'a lapsed term gets no link');

  /* ── self-serve function ──────────────────────────────────────── */
  const fn = require('../functions/access-link');
  const learningSession = {
    id: 'cs_test_1', status: 'complete', payment_status: 'paid', created: nowSec - 3600,
    metadata: { product: 'learning' }, customer_details: { email: 'buyer@example.com' }
  };
  function stripeAndMail(sessions) {
    const calls = [];
    const f = async (url, opts) => {
      calls.push({ url: url, opts: opts });
      if (url.indexOf('api.stripe.com') !== -1) return { ok: true, json: async () => ({ data: sessions }) };
      return { ok: true, json: async () => ({}) };
    };
    f.calls = calls;
    return f;
  }
  const post = (body) => fn.handler({ httpMethod: 'POST', body: JSON.stringify(body) });
  fn._test.setMinReplyMs(0);
  fn._test.setStore(null);

  fn._test.reset();
  let f2 = stripeAndMail([learningSession]);
  fn._test.setFetch(f2);
  let res = JSON.parse((await post({ email: 'buyer@example.com', next: '/learn/design/chapter-12/' })).body);
  assert.ok(res.ok);
  const stripeCall = f2.calls.find((c) => c.url.indexOf('api.stripe.com') !== -1);
  assert.ok(decodeURIComponent(stripeCall.url).includes('customer_details[email]=buyer@example.com'), 'looks up the exact email');
  const mailCall = f2.calls.find((c) => c.url.indexOf('api.resend.com') !== -1);
  assert.ok(mailCall, 'buyer gets an email');
  assert.deepStrictEqual(JSON.parse(mailCall.opts.body).to, ['buyer@example.com']);
  assert.ok(JSON.parse(mailCall.opts.body).text.includes('next=%2Flearn%2Fdesign%2Fchapter-12%2F'));

  // Same reply for an address that never paid, and no email goes out.
  fn._test.reset();
  f2 = stripeAndMail([]);
  fn._test.setFetch(f2);
  res = JSON.parse((await post({ email: 'stranger@example.com' })).body);
  assert.deepStrictEqual(res, { ok: true, configured: true }, 'no hint whether the email is a customer');
  assert.ok(!f2.calls.some((c) => c.url.indexOf('api.resend.com') !== -1));

  // Unpaid, expired or non-course sessions do not qualify.
  fn._test.reset();
  f2 = stripeAndMail([
    Object.assign({}, learningSession, { payment_status: 'unpaid' }),
    Object.assign({}, learningSession, { created: nowSec - mail.TERM_SECONDS - 5 }),
    Object.assign({}, learningSession, { metadata: {} })
  ]);
  fn._test.setFetch(f2);
  await post({ email: 'buyer@example.com' });
  assert.ok(!f2.calls.some((c) => c.url.indexOf('api.resend.com') !== -1), 'no link without a current paid course');

  // Cooldown: a second ask within 10 minutes sends nothing more.
  fn._test.reset();
  f2 = stripeAndMail([learningSession]);
  fn._test.setFetch(f2);
  await post({ email: 'buyer@example.com' });
  await post({ email: 'buyer@example.com' });
  assert.strictEqual(f2.calls.filter((c) => c.url.indexOf('api.resend.com') !== -1).length, 1, 'cooldown');

  // A failed send answers like a non-buyer (no customer reveal) and frees
  // the cooldown, so a retry sends once mail works again.
  fn._test.reset();
  let failMail = true;
  let mailCalls = 0;
  f2 = async (url) => {
    if (url.indexOf('api.stripe.com') !== -1) return { ok: true, json: async () => ({ data: [learningSession] }) };
    mailCalls++;
    return { ok: !failMail, json: async () => ({}) };
  };
  fn._test.setFetch(f2);
  res = JSON.parse((await post({ email: 'buyer@example.com' })).body);
  assert.deepStrictEqual(res, { ok: true, configured: true }, 'a failed send looks the same as no purchase');
  failMail = false;
  res = JSON.parse((await post({ email: 'buyer@example.com' })).body);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(mailCalls, 2, 'retry right after a failed send tries the mail again');

  // Shared cooldown: a key already claimed by another instance sends nothing.
  fn._test.reset();
  const claimed = new Set();
  fn._test.setStore({
    from: () => ({
      insert: async (row) => { if (claimed.has(row.event_id)) return { error: { code: '23505' } }; claimed.add(row.event_id); return { error: null }; },
      delete: () => ({ eq: async (k, v) => { claimed.delete(v); return { error: null }; } })
    })
  });
  f2 = stripeAndMail([learningSession]);
  fn._test.setFetch(f2);
  await post({ email: 'buyer@example.com' });
  fn._test.reset(); // a different instance: empty memory, same table
  await post({ email: 'buyer@example.com' });
  assert.strictEqual(f2.calls.filter((c) => c.url.indexOf('api.resend.com') !== -1).length, 1, 'cooldown is shared across instances');
  assert.ok([...claimed][0].indexOf('buyer') === -1, 'the cooldown key never holds the address');
  fn._test.setStore(null);

  // Refunds, discounts, line items and paging.
  const refunded = Object.assign({}, learningSession, { payment_intent: { latest_charge: { refunded: true } } });
  assert.strictEqual(fn._test.bestCourse([refunded], nowSec), null, 'a refunded checkout gets no link');
  const partly = Object.assign({}, learningSession, { payment_intent: { latest_charge: { refunded: false, amount_refunded: 100 } } });
  assert.ok(fn._test.bestCourse([partly], nowSec), 'a partial refund keeps access');
  const free = Object.assign({}, learningSession, { payment_status: 'no_payment_required' });
  assert.ok(fn._test.bestCourse([free], nowSec), 'a fully discounted course can ask again');
  const byLine = Object.assign({}, learningSession, { metadata: {}, line_items: { data: [{ price: { id: 'price_learn_199', product: 'prod_x' } }] } });
  assert.strictEqual(fn._test.bestCourse([byLine], nowSec).plan, 'learner', 'a line-item course qualifies');

  fn._test.reset();
  const pages = [];
  f2 = async (url) => {
    if (url.indexOf('api.stripe.com/v1/checkout/sessions?') !== -1) {
      pages.push(url);
      if (pages.length === 1) return { ok: true, json: async () => ({ has_more: true, data: [Object.assign({}, learningSession, { id: 'cs_other', metadata: {} })] }) };
      return { ok: true, json: async () => ({ has_more: false, data: [learningSession] }) };
    }
    return { ok: true, json: async () => ({}) };
  };
  fn._test.setFetch(f2);
  await post({ email: 'buyer@example.com' });
  assert.strictEqual(pages.length, 2, 'follows has_more');
  assert.ok(pages[1].indexOf('starting_after=cs_other') !== -1);
  assert.ok(decodeURIComponent(pages[0]).includes('expand[]=data.line_items'), 'expands line items');

  // Mixed-case purchase email: asked as typed and in lower case.
  fn._test.reset();
  const asked = [];
  f2 = async (url) => {
    if (url.indexOf('api.stripe.com/v1/checkout/sessions?') !== -1) {
      const e = new URL(url).searchParams.get('customer_details[email]');
      asked.push(e);
      return { ok: true, json: async () => ({ data: e === 'Buyer@Example.com' ? [learningSession] : [] }) };
    }
    return { ok: true, json: async () => ({}) };
  };
  fn._test.setFetch(f2);
  await post({ email: 'Buyer@Example.com' });
  assert.deepStrictEqual(asked, ['Buyer@Example.com', 'buyer@example.com'], 'asks Stripe with the typed case and lower case');

  // A course known only from product metadata is fetched with the product expanded.
  const byProduct = Object.assign({}, learningSession, { id: 'cs_prod', payment_link: null, metadata: {}, line_items: { data: [{ price: { id: 'price_unknown', product: 'prod_learn' } }] } });
  let single = '';
  fn._test.setFetch(async (url) => {
    single = url;
    return { ok: true, json: async () => Object.assign({}, byProduct, { line_items: { data: [{ price: { id: 'price_unknown', product: { id: 'prod_learn', metadata: { product: 'learning' } } } }] } }) };
  });
  const resolved = await fn._test.withProducts([byProduct], nowSec);
  assert.ok(decodeURIComponent(single).includes('expand[]=line_items.data.price.product'), 'expands the product for one session');
  assert.ok(fn._test.bestCourse(resolved, nowSec), 'a product-metadata course qualifies');

  // A duplicate claim held by another instance is not kept in this one's memory.
  fn._test.reset();
  const owned = new Set(['x']);
  let sends = 0;
  fn._test.setStore({ from: () => ({
    insert: async (row) => (owned.has('held') ? { error: { code: '23505' } } : (owned.add(row.event_id), { error: null })),
    delete: () => ({ eq: async () => ({ error: null }) })
  }) });
  owned.add('held');
  fn._test.setFetch(async (url) => { if (url.indexOf('api.resend.com') !== -1) sends++; return { ok: true, json: async () => ({ data: [learningSession] }) }; });
  await post({ email: 'buyer@example.com' });
  owned.delete('held');
  await post({ email: 'buyer@example.com' });
  assert.strictEqual(sends, 1, 'once the other instance frees the row, this instance can send');
  fn._test.setStore(null);

  // Highest tier wins.
  const best = fn._test.bestCourse([learningSession, Object.assign({}, learningSession, { metadata: { product: 'team' } })], nowSec);
  assert.strictEqual(best.plan, 'enterprise');

  res = JSON.parse((await post({ email: 'not-an-email' })).body);
  assert.strictEqual(res.ok, false);

  delete process.env.RESEND_API_KEY;
  res = JSON.parse((await post({ email: 'buyer@example.com' })).body);
  assert.strictEqual(res.configured, false, 'reports not switched on when mail is not configured');
  process.env.RESEND_API_KEY = 'test-resend';
  delete process.env.RESEND_FROM;
  res = JSON.parse((await post({ email: 'buyer@example.com' })).body);
  assert.strictEqual(res.configured, false, 'a missing sender address is not switched on either');
  process.env.RESEND_FROM = 'TransformerPath <hello@transformerpath.com>';

  // Reply time does not depend on whether a link was sent.
  fn._test.reset();
  fn._test.setMinReplyMs(120);
  fn._test.setFetch(stripeAndMail([]));
  let t0 = Date.now();
  await post({ email: 'nobody@example.com' });
  assert.ok(Date.now() - t0 >= 115, 'replies wait for the minimum time');
  fn._test.setMinReplyMs(0);

  /* ── webhook emails the link after a course checkout ─────────── */
  const hook = read('functions/stripe-webhook.js');
  assert.ok(hook.includes("require('./lib/access-link-mail')") && hook.includes('sendAccessLink({ email: email, plan: course.tier, paidAt: session.created })'));

  // Pro and Team Payment Links: classified from the expanded session; the link
  // goes out after the event is recorded; delayed payments get it later.
  const webhook = require('../functions/stripe-webhook');
  const order = [];
  const mailClaims = new Set();
  webhook._setPersistenceForTests({
    eventProcessed: async () => false,
    markProcessed: async () => { order.push('marked'); },
    claimLinkMail: async (sid) => { if (mailClaims.has(sid)) return false; mailClaims.add(sid); return true; },
    writeEntitlement: async () => { order.push('entitlement'); },
    userIdForEmail: async () => 'user_1',
    writeLead: async () => {}, upsertLead: async () => {}
  });
  webhook._setCourseFetchForTests(async (url) => {
    order.push('stripe');
    assert.ok(url.indexOf('expand[]=payment_link') !== -1);
    return { ok: true, json: async () => ({ id: 'cs_pro', payment_link: { id: 'plink_pro', url: 'https://buy.stripe.com/fZu00c3pScJL1NC3v4fYY01' } }) };
  });
  const realFetch = global.fetch;
  global.fetch = async (url) => { if (String(url).indexOf('api.resend.com') !== -1) order.push('mail'); return { ok: true, json: async () => ({}) }; };
  const proSession = { id: 'cs_pro', object: 'checkout.session', status: 'complete', payment_status: 'paid', created: nowSec - 60, payment_link: 'plink_pro', metadata: {}, customer_details: { email: 'pro@example.com' } };
  let out = await webhook._handleForTests({ id: 'evt_pro', type: 'checkout.session.completed', data: { object: proSession } });
  assert.strictEqual(out.statusCode, 200);
  assert.strictEqual(JSON.parse(out.body).product, 'professional', 'Pro link checkout is a course');
  assert.ok(order.indexOf('mail') > order.indexOf('marked'), 'link is mailed after the event is recorded');
  order.length = 0;
  out = await webhook._handleForTests({ id: 'evt_delay1', type: 'checkout.session.completed', data: { object: Object.assign({}, proSession, { payment_status: 'unpaid' }) } });
  assert.ok(order.indexOf('mail') === -1, 'no link while a delayed payment is unpaid');
  assert.ok(order.indexOf('entitlement') === -1, 'no access while a delayed payment is unpaid');
  mailClaims.clear();
  out = await webhook._handleForTests({ id: 'evt_delay2', type: 'checkout.session.async_payment_succeeded', data: { object: proSession } });
  assert.ok(order.indexOf('mail') !== -1, 'link goes out once the delayed payment succeeds');
  assert.ok(order.indexOf('entitlement') !== -1, 'access is written once the delayed payment succeeds');
  // A retry of the same checkout (or a store that cannot record the claim)
  // sends no second link.
  order.length = 0;
  out = await webhook._handleForTests({ id: 'evt_delay2_retry', type: 'checkout.session.async_payment_succeeded', data: { object: proSession } });
  assert.ok(order.indexOf('mail') === -1, 'one link per checkout session, even when Stripe retries');
  assert.ok(hook.includes("'access_link_mail:' + sessionId") && /return !error;/.test(hook), 'mail claim needs a recorded row');
  // A failed Stripe lookup is retried by Stripe, not recorded as "not a course".
  order.length = 0;
  webhook._setCourseFetchForTests(async () => ({ ok: false, status: 503, json: async () => ({}) }));
  out = await webhook._handleForTests({ id: 'evt_delay3', type: 'checkout.session.async_payment_succeeded', data: { object: proSession } });
  assert.strictEqual(out.statusCode, 500, 'lookup failure asks Stripe to retry');
  assert.ok(order.indexOf('marked') === -1, 'event is not recorded when the lookup fails');
  global.fetch = realFetch;
  webhook._setCourseFetchForTests(null);

  const script = read('scripts/issue-personal-access-link.js');
  assert.ok(script.includes("arg('next', '')"), 'team script can name the lesson to reopen');

  // Paid learners who are locked out reach Learn access support, kept apart from sales and RFQs.
  const learnPage = read('learn.html');
  assert.ok(/<form name="learn-access-support"[^>]*data-netlify="true"/.test(learnPage), 'Learn access support has its own form');
  assert.ok(learnPage.includes('name="form-name" value="learn-access-support"'), 'support form posts under its own name');
  const learnJs = read('tp-learn.js');
  assert.ok(!/hello@transformerpath\.com/.test(learnJs), 'recovery messages point to access support, not the general inbox');
  const contactPage = read('contact.html');
  assert.ok(contactPage.includes('/learn.html#learn-support'), 'contact page sends paid learners to access support');
  assert.ok(!/<option>[^<]*Learn/i.test(contactPage), 'the sales contact form has no Learn access topic');

  assert.ok(tpLearn.includes("current && current.link") && tpLearn.includes("safeReturn(path + sectionHash(location.hash)) || safeReturn(path)"), 'link lesson is kept; bad anchors fall back to the page');
  assert.ok(gate.includes("cur[2] === 'link'"), 'course gate keeps the link lesson too');

  console.log('learn-access-restore PASS');
})().catch((e) => { console.error(e); process.exit(1); });
