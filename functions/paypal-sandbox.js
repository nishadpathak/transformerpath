'use strict';

const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
const API = 'https://api-m.sandbox.paypal.com';
const APPROVAL = 'https://www.sandbox.paypal.com';
const ROUTE = '/.netlify/functions/paypal-sandbox';
const COOKIE = '__Host-tp-paypal-sandbox';
const SKU = 'buyer_guide_us_eu';
const PRICE = (PAYMENT_LINKS[SKU].amountCents / 100).toFixed(2);
const TTL = 20 * 60;
const ID = /^[A-Z0-9]{10,32}$/;
const MERCHANT = /^[A-Z0-9]{13}$/;
let tokenCache;

function config() {
  if (process.env.TP_PAYPAL_SANDBOX !== '1') return null;
  const origin = process.env.TP_PAYPAL_SANDBOX_ORIGIN || '';
  if (!/^https:\/\/deploy-preview-\d+--transformerpath\.netlify\.app$/.test(origin)) return null;
  const client = process.env.PAYPAL_SANDBOX_CLIENT_ID;
  const secret = process.env.PAYPAL_SANDBOX_CLIENT_SECRET;
  const merchant = process.env.PAYPAL_SANDBOX_MERCHANT_ID || '';
  const key = process.env.PAYPAL_SANDBOX_STATE_SECRET || '';
  return client && secret && MERCHANT.test(merchant) && key.length >= 32 ? { origin, client, secret, merchant, key } : null;
}

function view(statusCode, message, form, extra = {}) {
  return {
    statusCode,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      ...extra
    },
    body: '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PayPal sandbox | TransformerPath</title><style>body{font:1rem system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem;line-height:1.5}button{font:inherit;padding:.7rem 1rem}</style><main><h1>TransformerPath PayPal sandbox</h1><p>US–EU buyer guide · USD ' + PRICE + ' in test funds. No real charge or download.</p><p role="status">' + message + '</p>' + (form || '') + '</main></html>'
  };
}

function form(action, label, state = '') {
  return '<form method="post" action="' + ROUTE + '"><input type="hidden" name="action" value="' + action + '">' +
    (state ? '<input type="hidden" name="state" value="' + state + '">' : '') + '<button>' + label + '</button></form>';
}
function sign(key, value) {
  return createHmac('sha256', key).update(value).digest('hex');
}
function cookie(value, maxAge) {
  return COOKIE + '=' + value + '; Max-Age=' + maxAge + '; Path=/; Secure; HttpOnly; SameSite=Lax';
}
function seal(cfg, state, order = '-') {
  const unsigned = [state, order, Math.floor(Date.now() / 1000) + TTL].join('.');
  return unsigned + '.' + sign(cfg.key, unsigned);
}
function session(event, cfg) {
  const value = Object.entries(event.headers || {}).find(([k]) => k.toLowerCase() === 'cookie')?.[1] || '';
  const raw = value.split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  const split = /^([a-f0-9-]{36})\.(-|[A-Z0-9]{10,32})\.(\d{10})\.([a-f0-9]{64})$/.exec(raw);
  if (!split || Number(split[3]) <= Date.now() / 1000) return null;
  const [, state, order, expiry, sig] = split;
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(sign(cfg.key, [state, order, expiry].join('.')), 'hex'))) return null;
  return { state, order };
}

async function fetchJson(path, options) {
  const waits = [0, 200, 550];
  let response;
  for (const delay of waits) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      response = await fetch(API + path, { ...options, signal: AbortSignal.timeout(2300), redirect: 'error' });
    } catch {
      continue;
    }
    if (response.status !== 429 && response.status < 500) break;
  }
  if (!response) throw new Error('network');
  const body = await response.json();
  if (!response.ok) {
    const debug = body?.debug_id;
    console.warn('PayPal sandbox HTTP', response.status, typeof debug === 'string' && /^[a-z0-9]{8,32}$/i.test(debug) ? debug : '');
    const err = new Error('provider');
    err.declined = Array.isArray(body?.details) && body.details.some(x => x.issue === 'INSTRUMENT_DECLINED');
    throw err;
  }
  return body;
}

async function accessToken(cfg) {
  if (tokenCache?.client === cfg.client && tokenCache.until > Date.now()) return tokenCache.token;
  const tok = await fetchJson('/v1/oauth2/token', {
    method: 'POST',
    headers: { authorization: 'Basic ' + Buffer.from(cfg.client + ':' + cfg.secret).toString('base64'),
      'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials'
  });
  if (typeof tok.access_token !== 'string' || !Number.isFinite(Number(tok.expires_in))) throw new Error('token');
  tokenCache = { client: cfg.client, token: tok.access_token, until: Date.now() + Math.max(0, Number(tok.expires_in) - 60) * 1000 };
  return tok.access_token;
}

function matchesMoney(amount) {
  return amount?.currency_code === 'USD' && amount?.value === PRICE;
}

function matchesOrder(o, id, state, merchant) {
  const line = o.purchase_units?.[0];
  return o.id === id && o.intent === 'CAPTURE' && o.purchase_units?.length === 1 &&
    line?.reference_id === SKU && line?.custom_id === state && line?.payee?.merchant_id === merchant &&
    matchesMoney(line?.amount);
}

function captureStatus(o) {
  const captures = o.purchase_units?.[0]?.payments?.captures;
  if (!Array.isArray(captures) || captures.length !== 1 || !ID.test(captures[0].id || '') || !matchesMoney(captures[0].amount)) return '';
  if (o.status === 'COMPLETED' && captures[0].status === 'COMPLETED') return 'COMPLETED';
  return captures[0].status === 'PENDING' ? 'PENDING' : '';
}

exports.handler = async function (event) {
  const cfg = config();
  let requestOrigin;
  try { requestOrigin = new URL(event.rawUrl).origin; } catch {}
  if (!cfg || requestOrigin !== cfg.origin) return { statusCode: 404, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }, body: 'Not found' };
  const s = session(event, cfg);
  if (event.httpMethod === 'GET') {
    const q = event.queryStringParameters || {};
    if (q.cancel) {
      const state = randomUUID();
      return view(200, 'Returned without confirming a sandbox capture.', form('start', 'Start again', state), { 'set-cookie': cookie(seal(cfg, state), TTL) });
    }
    if (q.token) {
      if (!s || s.order !== q.token) return view(400, 'This return does not match an active test checkout. Reopen the preview.');
      return view(200, 'Returned from PayPal. Confirm to capture test funds.', form('capture', 'Confirm sandbox capture', s.state));
    }
    const state = randomUUID();
    return view(200, 'Use a PayPal sandbox buyer account.', form('start', 'Open PayPal sandbox', state), { 'set-cookie': cookie(seal(cfg, state), TTL) });
  }
  if (event.httpMethod !== 'POST') return view(405, 'Method not allowed.');
  const origin = Object.entries(event.headers || {}).find(([k]) => k.toLowerCase() === 'origin')?.[1];
  const fields = new URLSearchParams(typeof event.body === 'string' && event.body.length <= 512 ? event.body : '');
  const action = fields.get('action');
  if (origin !== cfg.origin || !s ||
      (action !== 'start' && action !== 'capture') || fields.get('state') !== s.state ||
      (action === 'start' ? s.order !== '-' : !ID.test(s.order))) return view(400, 'This test session is invalid or expired. Reopen the preview.');
  try {
    const auth = 'Bearer ' + await accessToken(cfg);
    if (action === 'start') {
      const o = await fetchJson('/v2/checkout/orders', {
        method: 'POST',
        headers: { authorization: auth, 'content-type': 'application/json', 'PayPal-Request-Id': s.state },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{ reference_id: SKU, custom_id: s.state, description: 'TransformerPath US–EU buyer guide (sandbox)',
            amount: { currency_code: 'USD', value: PRICE }, payee: { merchant_id: cfg.merchant } }],
          payment_source: { paypal: { experience_context: { brand_name: 'TransformerPath', user_action: 'CONTINUE', shipping_preference: 'NO_SHIPPING',
            return_url: cfg.origin + ROUTE, cancel_url: cfg.origin + ROUTE + '?cancel=1' } } }
        })
      });
      const href = o.links?.find(x => ['approve','payer-action'].includes(x.rel))?.href;
      if (!ID.test(o.id || '') || !href) throw new Error('order');
      const link = new URL(href);
      if (link.origin !== APPROVAL || link.pathname !== '/checkoutnow' || link.searchParams.get('token') !== o.id || link.username || link.password) throw new Error('approval');
      return view(303, 'Redirecting to the PayPal sandbox.', '', { location: link.href, 'set-cookie': cookie(seal(cfg, s.state, o.id), TTL) });
    }
    const orderPath = '/v2/checkout/orders/' + s.order;
    let o = await fetchJson(orderPath, { headers: { authorization: auth } });
    if (!matchesOrder(o, s.order, s.state, cfg.merchant)) return view(409, 'The order could not be verified. No capture was attempted.');
    if (o.status === 'APPROVED') {
      await fetchJson(orderPath + '/capture', { method: 'POST',
        headers: { authorization: auth, 'content-type': 'application/json', 'PayPal-Request-Id': sign(cfg.key, 'capture:' + s.order).slice(0, 36) },
        body: '{}' });
      o = await fetchJson(orderPath, { headers: { authorization: auth } });
      if (!matchesOrder(o, s.order, s.state, cfg.merchant)) return view(409, 'Capture result could not be verified. Check the sandbox dashboard.');
    }
    const status = captureStatus(o);
    if (status === 'COMPLETED') return view(200, 'Sandbox capture confirmed. No real money moved and no product was unlocked.', '', { 'set-cookie': cookie('', 0) });
    return view(409, 'Sandbox capture is not confirmed. Check the order again before restarting.', form('capture', 'Check sandbox status', s.state));
  } catch (err) {
    if (err.declined) return view(409, 'The sandbox funding source was declined. Reopen the preview to try another sandbox funding source.');
    return view(502, 'PayPal sandbox could not confirm this step. Retry this step, not a new order.', form(action, 'Retry this step', s.state));
  }
};
