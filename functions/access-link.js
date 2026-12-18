/* Netlify function: "Email me my access link" for paid Learning buyers.
 *
 * POST {email, next} -> looks up completed, paid Stripe Checkout Sessions for
 * that exact purchase email, and if one is a course bought within the last
 * 12 months, emails a personal access link to that same address (never to
 * anyone else). next is an optional same-site lesson path the link returns
 * to after unlocking.
 *
 * The reply is the same whether or not the email bought anything, so the
 * form cannot be used to find out who is a customer. GET is a config probe.
 *
 * Env (names only): STRIPE_SECRET_KEY, TP_PERSONAL_ACCESS_SECRET,
 * RESEND_API_KEY, RESEND_FROM, SITE_URL.
 */
'use strict';
const { classifyCourse } = require('../lib/course-payment');
const mail = require('./lib/access-link-mail');

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const RANK = { learner: 1, professional: 2, enterprise: 3 };
const COOLDOWN_MS = 10 * 60 * 1000;
const recent = new Map();

let fetchOverride = null;

function reply(statusCode, obj) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(obj) };
}
function stripeKey() { return (process.env.STRIPE_SECRET_KEY || '').trim(); }
function configured() { return !!stripeKey() && mail.configured(); }

/* Most valuable course bought within the last 12 months, or null. */
function bestCourse(sessions, nowSec) {
  let best = null;
  (sessions || []).forEach(function (s) {
    if (!s || s.payment_status !== 'paid' || s.status !== 'complete') return;
    const course = classifyCourse(s);
    if (!course) return;
    const created = Number(s.created) || 0;
    if (created + mail.TERM_SECONDS <= nowSec) return;
    const rank = RANK[course.tier] || 1;
    if (!best || rank > best.rank || (rank === best.rank && created > best.paidAt)) {
      best = { plan: course.tier, rank: rank, paidAt: created };
    }
  });
  return best;
}

async function findSessions(email) {
  const q = new URLSearchParams();
  q.set('customer_details[email]', email);
  q.set('status', 'complete');
  q.set('limit', '30');
  q.append('expand[]', 'data.payment_link');
  const fetcher = fetchOverride || fetch;
  const res = await fetcher('https://api.stripe.com/v1/checkout/sessions?' + q.toString(), {
    headers: { Authorization: 'Bearer ' + stripeKey() }
  });
  if (!res || !res.ok) throw new Error('stripe lookup failed');
  const body = await res.json();
  return (body && body.data) || [];
}

exports.handler = async (event) => {
  if (event.httpMethod === 'GET') return reply(200, { configured: configured() });
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  if (!configured()) return reply(200, { ok: false, configured: false });
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Invalid JSON' }); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return reply(200, { ok: false, configured: true, reason: 'email' });

  const generic = { ok: true, configured: true };
  const now = Date.now();
  const last = recent.get(email);
  if (last && now - last < COOLDOWN_MS) return reply(200, generic);
  recent.set(email, now);

  try {
    const best = bestCourse(await findSessions(email), Math.floor(now / 1000));
    if (best) {
      const sent = await mail.sendAccessLink({ email: email, plan: best.plan, paidAt: best.paidAt, next: body.next }, fetchOverride || undefined);
      if (!sent.sent) console.warn('access link not sent', sent.reason);
    }
  } catch (e) {
    console.warn('access link lookup failed');
    recent.delete(email);
    return reply(200, { ok: false, configured: true, reason: 'lookup' });
  }
  return reply(200, generic);
};

exports._test = {
  bestCourse: bestCourse,
  setFetch: function (f) { fetchOverride = f; },
  reset: function () { recent.clear(); }
};
