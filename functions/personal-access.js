// Netlify function: redeem a personal access link (see lib/personal-access.js).
//
// POST {token, email} -> verifies the HMAC signature, expiry, revocation and
// the bound email on the server; on success returns the tier, the access
// expiry (the link's expiry — never extended by redeeming) and a signed
// entitlement token for gated content delivery. GET is a config probe only
// and never grants. Fail-closed and generic: the client learns only
// valid / not valid, never which check failed.
'use strict';
const personal = require('./lib/personal-access');

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function reply(statusCode, obj) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(obj) };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'GET') {
    return reply(200, { configured: personal.configured() });
  }
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  if (!personal.configured()) {
    return reply(200, { valid: false, configured: false, reason: 'not_configured' });
  }
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Invalid JSON' }); }
  const token = String(body.token || '').trim();
  const email = String(body.email || '').trim();
  if (!token || !email || token.length > 2048) return reply(200, { valid: false, configured: true });

  const res = personal.verify(token, email);
  if (!res.valid) return reply(200, { valid: false, configured: true });

  // Entitlement for server-gated content; ttl capped at the link expiry so
  // redeeming late never extends paid access beyond what was bought.
  const ttl = Math.max(0, res.exp - Math.floor(Date.now() / 1000));
  let entitlementToken = null;
  try { entitlementToken = require('./lib/entitlement').issue(res.plan, ttl); } catch (e) { /* local grant still applies */ }
  return reply(200, {
    valid: true,
    configured: true,
    tier: res.plan,
    expiry: res.exp * 1000,
    entitlement_token: entitlementToken,
  });
};
