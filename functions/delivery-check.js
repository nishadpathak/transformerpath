/* Which paid orders have no record of delivery?
 *
 * GET -> { ok, orders: [{ ref, date }] }
 *
 * An order is listed when its Checkout Session is paid, not refunded, more
 * than an hour old, created on or after SINCE, and its payment carries no
 * tp_delivered mark. Course unlocks mark themselves (verify-access); listings
 * and other manual orders are always listed once, so a person fulfils them.
 * The repository and this endpoint are public: only the last 8 characters of
 * the payment id and the date are returned. No email, name, or amount.
 */
'use strict';

const SINCE = Math.floor(Date.parse('2027-01-02T00:00:00Z') / 1000);
const WINDOW_DAYS = 45;
const GRACE_SECONDS = 60 * 60;
const CACHE_MS = 10 * 60 * 1000;
const MAX_PAGES = 5;
let cache = null;

function reply(statusCode, obj) {
  return { statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) };
}

function undelivered(sessions, nowSec) {
  return (sessions || []).filter(function (s) {
    if (!s || s.status !== 'complete' || s.payment_status !== 'paid') return false;
    if (!(s.created >= SINCE) || s.created > nowSec - GRACE_SECONDS) return false;
    const pi = s.payment_intent && typeof s.payment_intent === 'object' ? s.payment_intent : null;
    if (pi && pi.latest_charge && pi.latest_charge.refunded === true) return false;
    return !(pi && pi.metadata && pi.metadata.tp_delivered);
  }).map(function (s) {
    const pi = s.payment_intent;
    const id = String((pi && typeof pi === 'object' ? pi.id : pi) || s.id);
    return { ref: id.slice(-8), date: new Date(s.created * 1000).toISOString().slice(0, 10) };
  });
}

async function listSessions(key, nowSec) {
  const all = [];
  let after = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const q = new URLSearchParams({ status: 'complete', limit: '100' });
    q.set('created[gte]', String(Math.max(SINCE, nowSec - WINDOW_DAYS * 86400)));
    q.append('expand[]', 'data.payment_intent.latest_charge');
    if (after) q.set('starting_after', after);
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions?' + q.toString(), {
      headers: { Authorization: 'Bearer ' + key }
    });
    if (!res.ok) throw new Error('stripe list failed');
    const body = await res.json();
    const data = body.data || [];
    all.push.apply(all, data);
    if (!body.has_more || !data.length) return all;
    after = data[data.length - 1].id;
  }
  throw new Error('too many sessions');
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Method not allowed' });
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return reply(503, { ok: false, reason: 'not configured' });
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return reply(200, cache.body);
  try {
    const nowSec = Math.floor(now / 1000);
    const body = { ok: true, orders: undelivered(await listSessions(key, nowSec), nowSec) };
    cache = { at: now, body: body };
    return reply(200, body);
  } catch (e) {
    return reply(502, { ok: false, reason: 'stripe lookup failed' });
  }
};
exports._undelivered = undelivered;
