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

  // Highest tier wins.
  const best = fn._test.bestCourse([learningSession, Object.assign({}, learningSession, { metadata: { product: 'team' } })], nowSec);
  assert.strictEqual(best.plan, 'enterprise');

  res = JSON.parse((await post({ email: 'not-an-email' })).body);
  assert.strictEqual(res.ok, false);

  delete process.env.RESEND_API_KEY;
  res = JSON.parse((await post({ email: 'buyer@example.com' })).body);
  assert.strictEqual(res.configured, false, 'reports not switched on when mail is not configured');
  process.env.RESEND_API_KEY = 'test-resend';

  /* ── webhook emails the link after a course checkout ─────────── */
  const hook = read('functions/stripe-webhook.js');
  assert.ok(hook.includes("require('./lib/access-link-mail')") && hook.includes('sendAccessLink({ email: email, plan: course.tier, paidAt: session.created })'));

  const script = read('scripts/issue-personal-access-link.js');
  assert.ok(script.includes("arg('next', '')"), 'team script can name the lesson to reopen');

  console.log('learn-access-restore PASS');
})().catch((e) => { console.error(e); process.exit(1); });
