/* Email a paid Learning buyer their personal access link.
 *
 * Used by the Stripe webhook right after a course checkout and by the
 * self-serve "email me my link" form (functions/access-link.js). The link is
 * bound to the purchase email (functions/lib/personal-access.js) and expires
 * with the 12-month term, so it only ever goes to that same address.
 *
 * Env (names only): TP_PERSONAL_ACCESS_SECRET, RESEND_API_KEY, RESEND_FROM,
 * SITE_URL. With any of the first three missing nothing is sent and the caller gets
 * {sent:false, reason:'not_configured'}; it never throws.
 */
'use strict';
const personal = require('./personal-access');

const TERM_SECONDS = 365 * 24 * 3600;
const PLAN_LABEL = { learner: 'Learning', professional: 'Engineering Pro', enterprise: 'Engineering Team' };

function origin() {
  return (process.env.SITE_URL || 'https://transformerpath.com').trim().replace(/\/$/, '');
}
function resendKey() { return (process.env.RESEND_API_KEY || '').trim(); }
function resendFrom() { return (process.env.RESEND_FROM || '').trim(); }

/* Only a same-site page path, optionally with a section anchor. */
function safeNext(next) {
  const v = String(next || '').trim();
  if (!v || v.length > 200) return '';
  if (!/^\/(?!\/)[A-Za-z0-9\-_\/.]*(#[A-Za-z0-9\-_]+)?$/.test(v)) return '';
  if (v.indexOf('..') !== -1) return '';
  return v;
}

/* A real sender is required: Resend's test address only reaches the
 * account owner, so without RESEND_FROM nothing is switched on. */
function configured() {
  return personal.configured() && !!resendKey() && !!resendFrom();
}

function linkFor(token, next) {
  const n = safeNext(next);
  return origin() + '/learn.html#access=' + token + (n ? '&next=' + encodeURIComponent(n) : '');
}

function message(email, plan, link, expiresAt) {
  const label = PLAN_LABEL[plan] || 'Learning';
  const until = new Date(expiresAt * 1000).toISOString().slice(0, 10);
  return {
    from: resendFrom(),
    to: [email],
    subject: 'Your TransformerPath ' + label + ' access link',
    text: [
      'Here is your personal access link for TransformerPath ' + label + '.',
      '',
      'Open it on any phone or browser where you want to learn, then confirm this email address. Access on that device lasts until ' + until + '.',
      '',
      link,
      '',
      'The link only works together with this email address. Keep it to yourself; if it is forwarded, reply to this email and we will issue a new one.',
      '',
      'Lost the link later? Use "Email me my access link" at ' + origin() + '/learn.html#access-help',
      '',
      'TransformerPath Team'
    ].join('\n')
  };
}

/* Issue and send. paidAt is the purchase time in epoch seconds; the link
 * expires 12 months after it, so a resend never extends the term. */
async function sendAccessLink(opts, fetchImpl) {
  const o = opts || {};
  const email = String(o.email || '').trim().toLowerCase();
  if (!configured()) return { sent: false, reason: 'not_configured' };
  const expiresAt = Math.floor(Number(o.paidAt) || Date.now() / 1000) + TERM_SECONDS;
  if (expiresAt <= Math.floor(Date.now() / 1000)) return { sent: false, reason: 'expired' };
  const issued = personal.issue({ email: email, plan: o.plan || 'learning', expiresAt: new Date(expiresAt * 1000) });
  if (!issued) return { sent: false, reason: 'not_issued' };
  const msg = message(email, issued.plan, linkFor(issued.token, o.next), issued.exp);
  const fetcher = fetchImpl || fetch;
  try {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + resendKey() },
      body: JSON.stringify(msg)
    });
    if (!res || !res.ok) return { sent: false, reason: 'provider_error' };
  } catch (e) {
    return { sent: false, reason: 'network_error' };
  }
  return { sent: true, plan: issued.plan, exp: issued.exp };
}

module.exports = { sendAccessLink, safeNext, linkFor, message, configured, TERM_SECONDS };
