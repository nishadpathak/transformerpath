/* functions/watchlist-subscribe.js — register email alerts for GCC portal presets.
 *
 * POST JSON: { email, presets: ["DEWA","Etimad","MEWRE",...], keywords?: string }
 *
 * Persistence:
 *   1. Supabase table tp_intel_alert_subscriptions (if SUPABASE_* configured)
 *   2. Always emails confirmation to the subscriber + operator notify when RESEND_API_KEY set
 *
 * SQL: data/tp_intel_alert_subscriptions.sql (run in Supabase once).
 * Honest: without RESEND_API_KEY returns { sent:false, reason:'not_configured' }.
 * Without Supabase, signup is still emailed to NOTIFY_TO for manual / bootstrap.
 */
'use strict';
const sb = require('./lib/supabase-server');
const idempotency = require('../lib/idempotency');
const rateLimit = require('../lib/rate-limit');

const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const NOTIFY_TO = (process.env.NOTIFY_TO || 'hello@transformerpath.com').trim();
const RESEND_FROM = (process.env.RESEND_FROM || 'TransformerPath <onboarding@resend.dev>').trim();

const ALLOWED = new Set(['DEWA', 'Etimad', 'MEWRE', 'KAHRAMAA', 'Nama', 'OETC']);

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
}

function validEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());
}

async function sendMail(to, subject, text) {
  if (!RESEND_API_KEY) return { sent: false, reason: 'not_configured' };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + RESEND_API_KEY
    },
    body: JSON.stringify({ from: RESEND_FROM, to: [to], subject: subject, text: text })
  });
  if (!res.ok) {
    const t = await res.text();
    console.error('Resend error', res.status, t);
    return { sent: false, reason: 'provider_error' };
  }
  return { sent: true };
}

async function upsertSupabase(email, presets, keywords) {
  if (!sb.isConfigured()) return { stored: false, reason: 'supabase_not_configured' };
  try {
    const client = sb.client();
    const row = {
      email: email.toLowerCase(),
      presets: presets,
      keywords: keywords || presets.join(',').toLowerCase(),
      active: true,
      updated_at: new Date().toISOString()
    };
    const { error } = await client
      .from('tp_intel_alert_subscriptions')
      .upsert(row, { onConflict: 'email' });
    if (error) {
      console.error('supabase upsert', error.message);
      return { stored: false, reason: error.message };
    }
    return { stored: true };
  } catch (e) {
    console.error('supabase', e && e.message);
    return { stored: false, reason: String(e && e.message || e) };
  }
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors(), body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: cors(), body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let data;
  try { data = JSON.parse(event.body || '{}'); } catch (e) {
    return { statusCode: 400, headers: cors(), body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const email = String(data.email || '').trim().toLowerCase();
  if (!validEmail(email)) {
    return { statusCode: 400, headers: cors(), body: JSON.stringify({ error: 'Valid email required' }) };
  }

  let presets = Array.isArray(data.presets) ? data.presets : [];
  presets = presets.map(function (p) { return String(p || '').trim(); }).filter(function (p) {
    return ALLOWED.has(p);
  });
  if (!presets.length) {
    return { statusCode: 400, headers: cors(), body: JSON.stringify({ error: 'Select at least one portal preset' }) };
  }
  const keywords = String(data.keywords || presets.join(',')).slice(0, 400);

  /* Identical resubmission (double-click / retry) replays the recorded
   * outcome for 10 minutes instead of re-emailing subscriber + operator.
   * A changed preset/keyword set is a new intent and goes through. */
  const idem = idempotency.resolveKey(event, 'watchlist-subscribe', {
    email: email,
    presets: presets.slice().sort(),
    keywords: keywords
  });
  const replay = idempotency.seen(idem.key);
  if (replay) {
    return {
      statusCode: 200,
      headers: cors(),
      body: JSON.stringify(Object.assign({}, replay, { deduped: true }))
    };
  }

  const limit = rateLimit.check(event, 'watchlist-subscribe', { capacity: 10, refillPerMinute: 1 });
  if (!limit.allowed) return rateLimit.tooManyRequests(limit);
  /* Per-recipient cap as well, so rotating IPs cannot mail-bomb one inbox
   * with varying keywords that dodge the dedupe key. Key is hashed. */
  const emailLimit = rateLimit.checkKey(
    'watchlist-subscribe-email',
    idempotency.deterministicKey('watchlist-email', { email: email }),
    { capacity: 3, refillPerMinute: 0.2 }
  );
  if (!emailLimit.allowed) return rateLimit.tooManyRequests(emailLimit);

  const store = await upsertSupabase(email, presets, keywords);

  const confirmText =
    'TransformerPath Intel alerts\n\n' +
    'You asked for email alerts on: ' + presets.join(', ') + '\n' +
    'Keywords: ' + keywords + '\n\n' +
    'We email when CONFIRMED / SUPPORTED GCC transformer tenders match these portals. ' +
    'The Intel rebuild runs once daily at 06:00 UTC, and only when TP_BUILD_HOOK_URL is set.\n\n' +
    'Desk: https://transformerpath.com/intel.html#tp-watchlists\n' +
    'To stop alerts, reply to this email.\n';

  const userMail = await sendMail(email, 'TransformerPath — Intel alert confirmed (' + presets.join(', ') + ')', confirmText);
  const opMail = await sendMail(
    NOTIFY_TO,
    'Intel alert signup — ' + email,
    'New alert subscription\n\nEmail: ' + email + '\nPresets: ' + presets.join(', ') +
      '\nKeywords: ' + keywords + '\nSupabase stored: ' + store.stored +
      (store.reason ? ' (' + store.reason + ')' : '') + '\n'
  );

  const outcome = {
    ok: true,
    stored: store.stored,
    store_reason: store.reason || null,
    emailed_user: userMail.sent,
    emailed_operator: opMail.sent,
    reason: userMail.sent ? null : (userMail.reason || 'not_configured')
  };
  /* Record only a real effect; a total failure (nothing stored, nothing
   * emailed) stays retryable rather than deduped away for 10 minutes. */
  if (store.stored || userMail.sent) idempotency.record(idem.key, outcome);

  return {
    statusCode: 200,
    headers: cors(),
    body: JSON.stringify(outcome)
  };
};
