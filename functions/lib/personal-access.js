/* TransformerPath — personal access links (signed, expiring, email-bound).
 *
 * A personal link lets a known buyer unlock Learning on a new device (e.g.
 * their phone) without depending on the browser used at checkout. The link
 * carries the token in the URL *fragment* (/learn.html#access=<token>) so it
 * is never sent to a server, logged, or leaked via Referer. The page POSTs
 * {token, email} to /.netlify/functions/personal-access, which verifies the
 * signature server-side and only then grants entitlement.
 *
 * Token = base64url(payload).base64url(hmac-sha256), payload:
 *   { v, plan, exp, jti, sub }  sub = sha256(lowercased email) hex
 * The email itself is not in the token; redeeming requires typing the bound
 * email, so a forwarded link alone is not enough.
 *
 * Env (Netlify site settings — never commit values):
 *   TP_PERSONAL_ACCESS_SECRET        required, long random string
 *   TP_PERSONAL_ACCESS_REVOKED_JTIS  optional comma list of revoked jti ids
 *   TP_PERSONAL_ACCESS_MIN_VERSION   optional; raise to rotate out every
 *                                    link issued below that version
 * Rotating TP_PERSONAL_ACCESS_SECRET revokes every outstanding link at once.
 * Fail-closed: no secret / bad signature / expired / revoked / wrong email
 * => not entitled, with a generic reason to the client.
 */
'use strict';
const crypto = require('crypto');

const PLANS = { learning: 'learner', learner: 'learner', professional: 'professional', enterprise: 'enterprise', team: 'enterprise' };

function secret() { return (process.env.TP_PERSONAL_ACCESS_SECRET || '').trim(); }
function b64u(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64uDecode(s) { return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }
function emailHash(email) {
  return crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex');
}
function sign(payloadB64) {
  const s = secret();
  if (!s) return null;
  return b64u(crypto.createHmac('sha256', s).update(payloadB64).digest());
}
function timingEq(a, b) {
  const ba = Buffer.from(String(a || '')), bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

/** Issue a token. Returns {token, jti, exp, plan} or null when unconfigured/invalid. */
function issue(opts) {
  const o = opts || {};
  if (!secret()) return null;
  const plan = PLANS[String(o.plan || 'learning').toLowerCase()];
  const email = String(o.email || '').trim().toLowerCase();
  if (!plan || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  const exp = o.expiresAt
    ? Math.floor(new Date(o.expiresAt).getTime() / 1000)
    : Math.floor(Date.now() / 1000) + (o.ttlSeconds == null ? 365 * 24 * 3600 : Number(o.ttlSeconds));
  if (!exp || exp <= Math.floor(Date.now() / 1000)) return null;
  const payload = {
    v: Number(o.version) || 1,
    plan,
    exp,
    jti: o.jti || crypto.randomBytes(12).toString('hex'),
    sub: emailHash(email),
  };
  const body = b64u(JSON.stringify(payload));
  const sig = sign(body);
  return sig ? { token: body + '.' + sig, jti: payload.jti, exp, plan, version: payload.v } : null;
}

/** Verify token + bound email. Never throws. */
function verify(token, email) {
  if (!secret()) return { valid: false, reason: 'not_configured' };
  if (!token || String(token).indexOf('.') < 0) return { valid: false, reason: 'missing' };
  const dot = String(token).lastIndexOf('.');
  const body = String(token).slice(0, dot), sig = String(token).slice(dot + 1);
  const expect = sign(body);
  if (!expect || !timingEq(sig, expect)) return { valid: false, reason: 'bad_signature' };
  let d;
  try { d = JSON.parse(b64uDecode(body)); } catch (e) { return { valid: false, reason: 'bad_payload' }; }
  const now = Math.floor(Date.now() / 1000);
  if (!d || !d.exp || d.exp < now) return { valid: false, reason: d && d.exp ? 'expired' : 'no_expiry' };
  const minV = Number(process.env.TP_PERSONAL_ACCESS_MIN_VERSION) || 1;
  if ((Number(d.v) || 0) < minV) return { valid: false, reason: 'rotated' };
  const revoked = String(process.env.TP_PERSONAL_ACCESS_REVOKED_JTIS || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  if (d.jti && revoked.indexOf(d.jti) !== -1) return { valid: false, reason: 'revoked' };
  if (!PLANS[String(d.plan || '').toLowerCase()]) return { valid: false, reason: 'unknown_plan' };
  if (!email || !timingEq(emailHash(email), d.sub || '')) return { valid: false, reason: 'email_mismatch' };
  return { valid: true, plan: PLANS[String(d.plan).toLowerCase()], exp: d.exp, jti: d.jti, version: d.v };
}

function configured() { return !!secret(); }

module.exports = { issue, verify, configured, emailHash, PLANS };
