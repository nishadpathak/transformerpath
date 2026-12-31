/* Netlify function: "Email me my access link" for paid Learning buyers.
 *
 * POST {email, next} -> looks up completed, paid, unrefunded Stripe Checkout Sessions for
 * that exact purchase email, and if one is a course bought within the last
 * 12 months, emails a personal access link to that same address (never to
 * anyone else). next is an optional same-site lesson path the link returns
 * to after unlocking.
 *
 * The reply is the same whether or not the email bought anything, so the
 * form cannot be used to find out who is a customer. GET is a config probe.
 *
 * Env (names only): STRIPE_SECRET_KEY, TP_PERSONAL_ACCESS_SECRET,
 * RESEND_API_KEY, RESEND_FROM, SITE_URL; optional SUPABASE_URL and
 * SUPABASE_SECRET_KEY share the 10-minute cooldown across instances.
 */
'use strict';
const crypto = require('crypto');
const { classifyCourse, lineItemCourse } = require('../lib/course-payment');
const mail = require('./lib/access-link-mail');
const personal = require('./lib/personal-access');
const supa = require('./lib/supabase-server');

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const RANK = { learner: 1, professional: 2, enterprise: 3 };
const COOLDOWN_MS = 10 * 60 * 1000;
const PAGE_LIMIT = 100;
const MAX_PAGES = 3;
const recent = new Map();

let fetchOverride = null;
let storeOverride = null;
let minReplyMs = 1500;

function reply(statusCode, obj) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(obj) };
}
function stripeKey() { return (process.env.STRIPE_SECRET_KEY || '').trim(); }
function configured() { return !!stripeKey() && mail.configured(); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* A course checkout counts while it is paid (or fully discounted) and its
 * charge has not been refunded in full. */
function currentPurchase(s) {
  if (!s || s.status !== 'complete') return false;
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return false;
  const pi = s.payment_intent;
  const charge = pi && typeof pi === 'object' ? pi.latest_charge : null;
  if (charge && typeof charge === 'object' && charge.refunded === true) return false;
  return true;
}

/* Most valuable course bought within the last 12 months, or null. */
function bestCourse(sessions, nowSec) {
  let best = null;
  (sessions || []).forEach(function (s) {
    if (!currentPurchase(s)) return;
    const course = lineItemCourse(s) || classifyCourse(s);
    if (!course) return;
    const created = Number(s.created) || 0;
    if (created + mail.TERM_SECONDS <= nowSec) return;
    const rank = RANK[course.tier] || 1;
    if (!best || rank > best.rank || (rank === best.rank && created > best.paidAt)) {
      const paidEmail = (s.customer_details && s.customer_details.email) || s.customer_email || '';
      best = { plan: course.tier, rank: rank, paidAt: created, email: paidEmail };
    }
  });
  return best;
}

async function findSessions(email) {
  const fetcher = fetchOverride || fetch;
  const all = [];
  let after = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const q = new URLSearchParams();
    q.set('customer_details[email]', email);
    q.set('status', 'complete');
    q.set('limit', String(PAGE_LIMIT));
    if (after) q.set('starting_after', after);
    q.append('expand[]', 'data.payment_link');
    q.append('expand[]', 'data.line_items');
    q.append('expand[]', 'data.payment_intent.latest_charge');
    const res = await fetcher('https://api.stripe.com/v1/checkout/sessions?' + q.toString(), {
      headers: { Authorization: 'Bearer ' + stripeKey() }
    });
    if (!res || !res.ok) throw new Error('stripe lookup failed');
    const body = await res.json();
    const data = (body && body.data) || [];
    data.forEach(function (s) { all.push(s); });
    if (!body || !body.has_more || !data.length) break;
    after = data[data.length - 1].id;
  }
  return all;
}

async function findSessionsAnyCase(typed) {
  const forms = [typed];
  if (typed.toLowerCase() !== typed) forms.push(typed.toLowerCase());
  const seen = new Set();
  const out = [];
  for (const f of forms) {
    (await findSessions(f)).forEach(function (s) {
      if (s && s.id && seen.has(s.id)) return;
      if (s && s.id) seen.add(s.id);
      out.push(s);
    });
  }
  return out;
}

/* A list call can expand line items but not their products (Stripe's
 * four-level limit), so a current purchase that is not classified yet is
 * fetched on its own with line_items.data.price.product, as the webhook
 * does. A failed fetch fails the lookup rather than skipping a buyer. */
async function withProducts(sessions, nowSec) {
  const fetcher = fetchOverride || fetch;
  const out = [];
  for (const s of sessions || []) {
    if (!currentPurchase(s) || (Number(s.created) || 0) + mail.TERM_SECONDS <= nowSec
      || lineItemCourse(s) || classifyCourse(s) || !s.id) { out.push(s); continue; }
    const res = await fetcher('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(s.id)
      + '?expand[]=payment_link&expand[]=line_items.data.price.product&expand[]=payment_intent.latest_charge', {
      headers: { Authorization: 'Bearer ' + stripeKey() }
    });
    if (!res || !res.ok) throw new Error('stripe session lookup failed');
    out.push(await res.json());
  }
  return out;
}

/* One ask per email per 10 minutes, shared by every function instance
 * through the webhook_events table when Supabase is set up (the key is a
 * hash, never the address). Without Supabase it falls back to this
 * instance's memory. Returns false while the email is cooling down. */
function cooldownKey(email, now) {
  const h = crypto.createHash('sha256').update(email).digest('hex').slice(0, 32);
  return 'access_link:' + h + ':' + Math.floor(now / COOLDOWN_MS);
}
async function claimCooldown(email, now) {
  const last = recent.get(email);
  if (last && now - last < COOLDOWN_MS) return false;
  const store = storeOverride || (supa.isConfigured() ? supa.client() : null);
  if (store) {
    try {
      const { error } = await store.from('webhook_events').insert({ event_id: cooldownKey(email, now), event_type: 'access_link' });
      // Another instance owns this send; it frees the shared row if its send
      // fails, so nothing is kept in this instance's memory.
      if (error && String(error.code) === '23505') return false;
    } catch (e) { /* fall back to this instance */ }
  }
  recent.set(email, now);
  return true;
}
async function releaseCooldown(email, now) {
  recent.delete(email);
  const store = storeOverride || (supa.isConfigured() ? supa.client() : null);
  if (!store) return;
  try { await store.from('webhook_events').delete().eq('event_id', cooldownKey(email, now)); } catch (e) { /* expires with the window */ }
}

exports.handler = async (event) => {
  if (event.httpMethod === 'GET') {
    const params = (event && event.queryStringParameters) || {};
    if (params.probe === '1' || params.probe === 'names') {
      return reply(200, {
        configured: configured(),
        present: {
          STRIPE_SECRET_KEY: !!stripeKey(),
          TP_PERSONAL_ACCESS_SECRET: personal.configured(),
          RESEND_API_KEY: !!String(process.env.RESEND_API_KEY || '').trim(),
          RESEND_FROM: !!String(process.env.RESEND_FROM || '').trim()
        }
      });
    }
    return reply(200, { configured: configured() });
  }
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  if (!configured()) return reply(200, { ok: false, configured: false });
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Invalid JSON' }); }
  const typed = String(body.email || '').trim();
  const email = typed.toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return reply(200, { ok: false, configured: true, reason: 'email' });

  const started = Date.now();
  // Every answer takes at least the same time, so the reply time does not
  // show whether an email went out.
  const answer = async function (obj) {
    const wait = minReplyMs - (Date.now() - started);
    if (wait > 0) await sleep(wait);
    return reply(200, obj);
  };
  const generic = { ok: true, configured: true };
  const now = started;
  if (!(await claimCooldown(email, now))) return answer(generic);

  try {
    // Stripe matches the purchase email exactly, case included, so ask for
    // the address as typed and in lower case. The link goes to the address
    // the buyer typed, which Stripe matched.
    const sessions = await findSessionsAnyCase(typed);
    const best = bestCourse(await withProducts(sessions, Math.floor(now / 1000)), Math.floor(now / 1000));
    if (best) {
      const sent = await mail.sendAccessLink({ email: best.email || typed, plan: best.plan, paidAt: best.paidAt, next: body.next }, fetchOverride || undefined);
      if (!sent.sent) {
        // Same reply as an address with no purchase, so a mail failure does
        // not show who is a customer. The cooldown is freed so the buyer's
        // own retry can go through once mail works again.
        console.warn('access link not sent', sent.reason);
        await releaseCooldown(email, now);
      }
    }
  } catch (e) {
    console.warn('access link lookup failed');
    await releaseCooldown(email, now);
    return answer({ ok: false, configured: true, reason: 'lookup' });
  }
  return answer(generic);
};

exports._test = {
  bestCourse: bestCourse,
  withProducts: withProducts,
  currentPurchase: currentPurchase,
  cooldownKey: cooldownKey,
  setFetch: function (f) { fetchOverride = f; },
  setStore: function (st) { storeOverride = st; },
  setMinReplyMs: function (ms) { minReplyMs = ms; },
  reset: function () { recent.clear(); }
};
