'use strict';
const assert = require('node:assert/strict');
const { handler } = require('../functions/paypal-sandbox');
const origin = 'https://deploy-preview-999--transformerpath.netlify.app';
const merchant = 'SBMERCHANT123';
const auth = { origin };
const amount = { currency_code: 'USD', value: '19.00' };
const order = 'SANDBOXORD1234567';
let state, captured = false, allowOrder = true, omitCapture = false, count = 0, creds = 0, captureKey;
const calls = [];
Object.assign(process.env, {
  TP_PAYPAL_SANDBOX: '1', TP_PAYPAL_SANDBOX_ORIGIN: origin,
  PAYPAL_SANDBOX_CLIENT_ID: 'mock-only-client', PAYPAL_SANDBOX_CLIENT_SECRET: 'mock-only-secret',
  PAYPAL_SANDBOX_MERCHANT_ID: merchant, PAYPAL_SANDBOX_STATE_SECRET: 'mock-only-state-secret-123456789101112'
});
const body = value => new Response(JSON.stringify(value), { status: 200 });
global.fetch = async (url, opts) => {
  calls.push(url);
  assert.equal(new URL(url).origin, 'https://api-m.sandbox.paypal.com');
  if (url.endsWith('/v1/oauth2/token')) {
    creds++;
    return body({ access_token: 'bearer-mock', expires_in: 3600 });
  }
  if (url.endsWith('/orders')) {
    const req = JSON.parse(opts.body);
    assert.equal(req.intent, 'CAPTURE');
    assert.deepEqual(req.purchase_units[0].amount, amount);
    assert.equal(req.purchase_units[0].custom_id, state);
    assert.equal(req.purchase_units[0].payee.merchant_id, merchant);
    assert.equal(opts.headers['PayPal-Request-Id'], state);
    return body({ id: order, links: [{ rel: 'payer-action', href: 'https://www.sandbox.paypal.com/checkoutnow?token=' + order }] });
  }
  if (url.endsWith('/capture')) {
    count++;
    captureKey = opts.headers['PayPal-Request-Id'];
    captured = true;
    return body({ id: order });
  }
  assert.ok(url.endsWith('/' + order));
  return body({ id: order, intent: 'CAPTURE', status: captured ? 'COMPLETED' : 'APPROVED', purchase_units: [{
    reference_id: 'buyer_guide_us_eu', custom_id: state, amount, payee: { merchant_id: allowOrder ? merchant : 'OTHERTEST1234' },
    ...(captured && !omitCapture ? { payments: { captures: [{ id: 'SANDBOXCAP1234567', amount, status: 'COMPLETED' }] } } : {})
  }] });
};
const get = (query = {}, cookie, requestOrigin = origin) => handler({ httpMethod: 'GET', rawUrl: requestOrigin + '/.netlify/functions/paypal-sandbox', headers: { cookie }, queryStringParameters: query });
const post = (action, cookie, other = {}) => handler({ httpMethod: 'POST', rawUrl: origin + '/.netlify/functions/paypal-sandbox', headers: { ...auth, cookie, ...other }, body: 'action=' + action + '&state=' + state + '&amount=1.00' });
const getCookie = r => r.headers['set-cookie'].split(';')[0];
const getState = r => /name="state" value="([^"]+)"/.exec(r.body)[1];
(async () => {
  assert.equal((await get({}, '', 'https://transformerpath.com')).statusCode, 404);
  assert.equal(calls.length, 0);
  process.env.TP_PAYPAL_SANDBOX = '0';
  assert.equal((await get()).statusCode, 404);
  process.env.TP_PAYPAL_SANDBOX = '1';
  const landing = await get();
  assert.equal(landing.statusCode, 200);
  assert.match(landing.body, /USD 19.00 in test funds/);
  assert.equal(landing.headers['x-robots-tag'], 'noindex, nofollow');
  assert.match(landing.headers['set-cookie'], /Secure; HttpOnly; SameSite=Lax/);
  state = getState(landing);
  assert.equal((await post('start', getCookie(landing), { origin: 'https://another.example' })).statusCode, 400);
  const start = await post('start', getCookie(landing));
  assert.equal(start.statusCode, 303);
  assert.equal(count, 0);
  const orderCookie = getCookie(start);
  assert.equal((await get({ token: 'INCORRECTORDER1234' }, orderCookie)).statusCode, 400);
  const back = await get({ token: order }, orderCookie);
  assert.match(back.body, /Confirm sandbox capture/);
  assert.equal(count, 0);
  assert.equal((await post('capture', orderCookie + '0')).statusCode, 400);
  allowOrder = false;
  assert.equal((await post('capture', orderCookie)).statusCode, 409);
  assert.equal(count, 0);
  allowOrder = true;
  const verified = await post('capture', orderCookie);
  assert.match(verified.body, /Sandbox capture confirmed/);
  assert.equal(count, 1);
  assert.match(captureKey, /^[a-f0-9]{36}$/);
  assert.equal(creds, 1);
  assert.match((await post('capture', orderCookie)).body, /Sandbox capture confirmed/);
  assert.equal(count, 1);
  omitCapture = true;
  assert.doesNotMatch((await post('capture', orderCookie)).body, /Sandbox capture confirmed/);
  assert.equal(count, 1);
  const cancelled = await get({ cancel: '1' }, orderCookie);
  captured = false;
  state = getState(cancelled);
  assert.equal((await post('start', getCookie(cancelled))).statusCode, 303);
  console.log('PayPal sandbox: production lockout, amount, merchant, state, cancel, capture and replay checks passed');
})().catch(err => { console.error(err); process.exitCode = 1; });
