/* Idempotency + rate limiting (system design 2026-12-13).
 * Unit: deterministic keys, header support, dedupe store TTL/eviction,
 * token bucket refill + Retry-After, client-IP keying.
 * Integration: Stripe Idempotency-Key on both checkout functions,
 * watchlist + RFQ (notify) dedupe, 429s on every wired write function.
 * Run: node tests/system-design-idempotency-rate.test.js
 */
'use strict';

const assert = require('assert');

/* watchlist-subscribe reads RESEND_API_KEY at module load. */
process.env.RESEND_API_KEY = 're_test_fixture_not_a_real_key';

const idempotency = require('../lib/idempotency');
const rateLimit = require('../lib/rate-limit');
const createCheckout = require('../functions/create-checkout');
const checkoutContinue = require('../functions/checkout-continue');
const watchlist = require('../functions/watchlist-subscribe');
const notify = require('../functions/notify');

let passed = 0;
function check(name, ok, detail) {
  assert.ok(ok, name + (detail ? ' — ' + detail : ''));
  passed += 1;
  console.log('ok  ' + name);
}

function unit() {
  const a = idempotency.deterministicKey('checkout', { email: 'a@example.com', product: 'x', meta: { b: 2, a: 1 } });
  const b = idempotency.deterministicKey('checkout', { meta: { a: 1, b: 2 }, product: 'x', email: 'a@example.com' });
  check('deterministic key ignores key order', a === b);
  check('key changes with payload', a !== idempotency.deterministicKey('checkout', { email: 'b@example.com', product: 'x' }));
  check('key changes with scope', a !== idempotency.deterministicKey('other', { email: 'a@example.com', product: 'x', meta: { b: 2, a: 1 } }));
  check('key carries no raw email', a.indexOf('a@example.com') === -1 && a.length < 255);

  const hdr = idempotency.resolveKey({ headers: { 'Idempotency-Key': 'intent-12345678' } }, 'checkout', { x: 1 });
  check('client header wins', hdr.source === 'header' && hdr.key.indexOf('checkout:hdr:') === 0);
  const hdr2 = idempotency.resolveKey({ headers: { 'idempotency-key': 'intent-12345678' } }, 'checkout', { x: 999 });
  check('same header + different payload = same key (client owns intent)', hdr.key === hdr2.key);
  const bad = idempotency.resolveKey({ headers: { 'idempotency-key': 'no spaces allowed!!' } }, 'checkout', { x: 1 });
  check('invalid header falls back to payload key', bad.source === 'payload');

  let t = 1000000;
  const store = idempotency.createMemoryStore({ ttlMs: 1000, maxEntries: 2, now: function () { return t; } });
  store.set('k1', { v: 1 });
  check('store returns recorded value', store.get('k1').v === 1);
  t += 1001;
  check('store entry expires after TTL', store.get('k1') === undefined);
  store.set('a', 1); store.set('b', 2); store.set('c', 3);
  check('store evicts oldest beyond maxEntries', store.get('a') === undefined && store.get('c') === 3 && store.size() === 2);

  let bt = 0;
  const bucket = rateLimit.createTokenBucket({ capacity: 2, refillPerSecond: 1, now: function () { return bt; } });
  check('bucket allows burst to capacity', bucket.consume('ip').allowed && bucket.consume('ip').allowed);
  const denied = bucket.consume('ip');
  check('bucket denies past capacity with Retry-After', !denied.allowed && denied.retryAfterSeconds === 1 && denied.limit === 2);
  check('other key has its own bucket', bucket.consume('other-ip').allowed);
  bt += 1000;
  check('bucket refills over time', bucket.consume('ip').allowed);
  bt += 60000;
  bucket.consume('ip'); bucket.consume('ip');
  check('refill caps at capacity', !bucket.consume('ip').allowed);

  check('clientKey prefers Netlify IP header',
    rateLimit.clientKey({ headers: { 'x-nf-client-connection-ip': '203.0.113.7', 'x-forwarded-for': '198.51.100.1' } }) === '203.0.113.7');
  check('clientKey takes first forwarded hop',
    rateLimit.clientKey({ headers: { 'X-Forwarded-For': '198.51.100.1, 10.0.0.1' } }) === '198.51.100.1');
  check('clientKey rejects garbage / absent',
    rateLimit.clientKey({ headers: { 'x-forwarded-for': 'not-an-ip' } }) === 'unknown'
    && rateLimit.clientKey({}) === 'unknown');

  const r429 = rateLimit.tooManyRequests({ limit: 15, remaining: 0, retryAfterSeconds: 42 });
  check('429 shape: status, Retry-After, JSON error',
    r429.statusCode === 429 && r429.headers['retry-after'] === '42'
    && JSON.parse(r429.body).error === 'rate_limited'
    && JSON.parse(r429.body).retry_after_seconds === 42);
}

function post(handler, body, headers) {
  return handler({
    httpMethod: 'POST',
    headers: headers || { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body)
  });
}

async function integration() {
  const savedFetch = global.fetch;
  const savedEnv = Object.assign({}, process.env);
  try {
    idempotency._resetForTests();
    rateLimit._resetForTests();
    process.env.STRIPE_SECRET_KEY = 'sk_test_fixture_not_a_real_key';
    process.env.STRIPE_PRICE_VERIFIED_MANUFACTURER = 'price_1TestFixture';

    /* --- create-checkout: Stripe Idempotency-Key --- */
    const stripeKeys = [];
    global.fetch = async function (url, opts) {
      stripeKeys.push(opts.headers['Idempotency-Key']);
      return { ok: true, status: 200, json: async function () { return { id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1', livemode: false }; } };
    };
    const buy = { product: 'verified_manufacturer', email: 'Buyer@Example.com', company_slug: 'ormazabal' };
    const first = await post(createCheckout.handler, buy);
    const retry = await post(createCheckout.handler, buy);
    check('create-checkout succeeds', first.statusCode === 200 && retry.statusCode === 200);
    check('create-checkout retry sends same Stripe Idempotency-Key',
      !!stripeKeys[0] && stripeKeys[0] === stripeKeys[1], stripeKeys.join(' vs '));
    await post(createCheckout.handler, Object.assign({}, buy, { email: 'other@example.com' }));
    check('different buyer = different Stripe key', stripeKeys[2] !== stripeKeys[0]);
    await post(createCheckout.handler, buy, {
      'content-type': 'application/json', 'idempotency-key': 'client-intent-abcdef'
    });
    check('client Idempotency-Key header is honoured (scoped+hashed)',
      stripeKeys[3].indexOf('create-checkout:hdr:') === 0 && stripeKeys[3].indexOf('client-intent') === -1);

    /* --- create-checkout: 429 (env-tuned bucket) --- */
    process.env.TP_RATE_LIMIT_CREATE_CHECKOUT_CAPACITY = '2';
    process.env.TP_RATE_LIMIT_CREATE_CHECKOUT_REFILL_PER_MINUTE = '2';
    const ip = { 'content-type': 'application/json', 'x-nf-client-connection-ip': '203.0.113.9' };
    await post(createCheckout.handler, buy, ip);
    await post(createCheckout.handler, buy, ip);
    const limited = await post(createCheckout.handler, buy, ip);
    check('create-checkout 429 + Retry-After past limit',
      limited.statusCode === 429 && Number(limited.headers['retry-after']) >= 1
      && JSON.parse(limited.body).error === 'rate_limited');
    delete process.env.TP_RATE_LIMIT_CREATE_CHECKOUT_CAPACITY;
    delete process.env.TP_RATE_LIMIT_CREATE_CHECKOUT_REFILL_PER_MINUTE;
    rateLimit._resetForTests();

    /* --- checkout-continue: Stripe key stable across attempts --- */
    checkoutContinue._leadInsertForTests = async function () { return { saved: true }; };
    const contKeys = [];
    global.fetch = async function (url, opts) {
      const u = String(url);
      if (u.indexOf('/v1/payment_links') !== -1) {
        return { ok: false, status: 403, json: async function () { return { error: { code: 'more_permissions_required' } }; } };
      }
      if (u.indexOf('/v1/prices?') !== -1) {
        return { ok: true, json: async function () { return { data: [{ id: 'price_1TestFixture', active: true }] }; } };
      }
      contKeys.push(opts.headers['Idempotency-Key']);
      return { ok: true, status: 200, json: async function () { return { id: 'cs_test_2', url: 'https://checkout.stripe.com/c/pay/cs_test_2' }; } };
    };
    const contBuy = { product: 'verified_manufacturer', email: 'buyer@example.com', slug: 'ormazabal' };
    const c1 = await post(checkoutContinue.handler, contBuy);
    const c2 = await post(checkoutContinue.handler, contBuy);
    check('checkout-continue succeeds', c1.statusCode === 200 && c2.statusCode === 200);
    check('checkout-continue retry sends same Stripe Idempotency-Key',
      !!contKeys[0] && contKeys[0] === contKeys[1], contKeys.join(' vs '));

    /* Form (non-JSON) path: 429 stays HTML with Retry-After. */
    process.env.TP_RATE_LIMIT_CHECKOUT_CONTINUE_CAPACITY = '1';
    process.env.TP_RATE_LIMIT_CHECKOUT_CONTINUE_REFILL_PER_MINUTE = '1';
    const formEvent = function () {
      return {
        httpMethod: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-nf-client-connection-ip': '203.0.113.10' },
        body: 'product=verified_manufacturer&email=buyer%40example.com&slug=ormazabal'
      };
    };
    const f1 = await checkoutContinue.handler(formEvent());
    const f2 = await checkoutContinue.handler(formEvent());
    check('checkout-continue form 429 is HTML + Retry-After',
      f1.statusCode === 302 && f2.statusCode === 429
      && Number(f2.headers['retry-after']) >= 1
      && f2.headers['content-type'].indexOf('text/html') === 0);
    delete process.env.TP_RATE_LIMIT_CHECKOUT_CONTINUE_CAPACITY;
    delete process.env.TP_RATE_LIMIT_CHECKOUT_CONTINUE_REFILL_PER_MINUTE;
    delete checkoutContinue._leadInsertForTests;
    rateLimit._resetForTests();

    /* --- watchlist-subscribe: dedupe + rate limit --- */
    let mailCalls = 0;
    global.fetch = async function () {
      mailCalls += 1;
      return { ok: true, status: 200, text: async function () { return ''; } };
    };
    const sub = { email: 'alerts@example.com', presets: ['DEWA', 'Etimad'], keywords: 'transformer' };
    const s1 = await post(watchlist.handler, sub);
    const s2 = await post(watchlist.handler, Object.assign({}, sub, { presets: ['Etimad', 'DEWA'] }));
    check('watchlist signup succeeds and emails once',
      s1.statusCode === 200 && JSON.parse(s1.body).emailed_user === true && mailCalls === 2);
    check('watchlist identical resubmission deduped (preset order aside)',
      JSON.parse(s2.body).deduped === true && mailCalls === 2);
    const s3 = await post(watchlist.handler, Object.assign({}, sub, { keywords: 'reactor' }));
    check('watchlist changed keywords is a new intent',
      JSON.parse(s3.body).deduped === undefined && mailCalls === 4);

    process.env.TP_RATE_LIMIT_WATCHLIST_SUBSCRIBE_CAPACITY = '1';
    process.env.TP_RATE_LIMIT_WATCHLIST_SUBSCRIBE_REFILL_PER_MINUTE = '1';
    const wIp = { 'content-type': 'application/json', 'x-nf-client-connection-ip': '203.0.113.11' };
    await post(watchlist.handler, { email: 'one@example.com', presets: ['DEWA'] }, wIp);
    const wLimited = await post(watchlist.handler, { email: 'two@example.com', presets: ['DEWA'] }, wIp);
    check('watchlist 429 + Retry-After past limit',
      wLimited.statusCode === 429 && Number(wLimited.headers['retry-after']) >= 1);
    delete process.env.TP_RATE_LIMIT_WATCHLIST_SUBSCRIBE_CAPACITY;
    delete process.env.TP_RATE_LIMIT_WATCHLIST_SUBSCRIBE_REFILL_PER_MINUTE;
    rateLimit._resetForTests();
    idempotency._resetForTests();

    /* --- notify (RFQ intake): dedupe + rate limit --- */
    process.env.CONTEXT = 'production';
    let notifyCalls = 0;
    global.fetch = async function () {
      notifyCalls += 1;
      return {
        ok: true, status: 200,
        headers: { get: function () { return null; } },
        text: async function () { return ''; },
        json: async function () { return {}; }
      };
    };
    const rfq = { form: 'rfq', email: 'buyer@example.com', reference: 'RFQ-TEST-1', rating: '25 MVA' };
    const nHeaders = { 'content-type': 'application/json', host: 'transformerpath.com' };
    const n1 = await post(notify.handler, rfq, nHeaders);
    const n2 = await post(notify.handler, rfq, nHeaders);
    check('RFQ notify sends once', JSON.parse(n1.body).sent === true && notifyCalls === 1);
    check('identical RFQ resubmission deduped',
      JSON.parse(n2.body).sent === true && JSON.parse(n2.body).deduped === true && notifyCalls === 1);
    const n3 = await post(notify.handler, Object.assign({}, rfq, { rating: '40 MVA' }), nHeaders);
    check('changed RFQ is a new enquiry', JSON.parse(n3.body).sent === true && notifyCalls === 2);

    process.env.TP_RATE_LIMIT_NOTIFY_CAPACITY = '1';
    process.env.TP_RATE_LIMIT_NOTIFY_REFILL_PER_MINUTE = '1';
    const nIp = Object.assign({}, nHeaders, { 'x-nf-client-connection-ip': '203.0.113.12' });
    await post(notify.handler, Object.assign({}, rfq, { reference: 'RFQ-TEST-2' }), nIp);
    const nLimited = await post(notify.handler, Object.assign({}, rfq, { reference: 'RFQ-TEST-3' }), nIp);
    check('notify 429 + Retry-After past limit',
      nLimited.statusCode === 429 && Number(nLimited.headers['retry-after']) >= 1
      && JSON.parse(nLimited.body).error === 'rate_limited');
    delete process.env.TP_RATE_LIMIT_NOTIFY_CAPACITY;
    delete process.env.TP_RATE_LIMIT_NOTIFY_REFILL_PER_MINUTE;
  } finally {
    global.fetch = savedFetch;
    Object.keys(process.env).forEach(function (k) {
      if (!(k in savedEnv)) delete process.env[k];
    });
    Object.assign(process.env, savedEnv);
    idempotency._resetForTests();
    rateLimit._resetForTests();
  }
}

(async function () {
  unit();
  await integration();
  console.log('\nsystem-design idempotency + rate limit: PASS (' + passed + ' checks)');
})().catch(function (e) {
  console.error(e);
  process.exit(1);
});
