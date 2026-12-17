/* POST /api/auth/google-sync — server-verified Google identity + revision merge.
 *
 * Identity is established ONLY here: either a fresh Google ID token
 * verified by google-id-token.js (RS256 signature vs Google certs,
 * aud, iss, exp, email_verified) or the existing HMAC-signed HttpOnly
 * tp_session cookie from /api/auth/google. Client-decoded claims are
 * never read. On success the same session cookie is (re)issued.
 *
 * Revisions sent by the client are untrusted input: whitelisted,
 * length-capped, deduped and capped via lib/google-sync.js. There is
 * no server revision database, so the merged set is returned for the
 * browser to keep (storage: 'browser'); account persistence of designs
 * is the Supabase saved-designs path. studentBadgeEligible is a hint
 * computed from the verified email — the badge itself is set by
 * SQL/Supabase, not by this endpoint. */
'use strict';

const envLib = require('./google-auth-env');
const session = require('./session-cookie');
const tokens = require('./google-id-token');
const sync = require('../../lib/google-sync');

const MAX_BODY_BYTES = 64 * 1024;

function header(event, name) {
  const headers = (event && event.headers) || {};
  const want = name.toLowerCase();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === want) return headers[keys[i]];
  }
  return '';
}

function rawBody(event) {
  if (!event || event.body == null) return '';
  if (event.isBase64Encoded) return Buffer.from(event.body, 'base64').toString('utf8');
  return String(event.body);
}

function json(status, body, extra) {
  return {
    statusCode: status,
    headers: Object.assign({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }, extra || {}),
    body: JSON.stringify(body)
  };
}

async function googleSync(event, options) {
  const opts = options || {};
  const env = opts.env || process.env;
  if (!event || event.httpMethod !== 'POST') return json(405, { ok: false, error: 'method' });
  if (!envLib.buttonEnabled(env)) return json(503, { ok: false, configured: false });
  const raw = rawBody(event);
  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'too_large' });
  }
  let body;
  try {
    body = JSON.parse(raw || '');
  } catch (e) {
    return json(400, { ok: false, error: 'bad_json' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json(400, { ok: false, error: 'bad_json' });
  }
  const now = typeof opts.now === 'number' ? opts.now : Date.now();
  const secret = envLib.secretOf(env);

  /* Identity: fresh credential wins; otherwise the session cookie. */
  let profile = null;
  const credential = body.credential || body.idToken;
  if (credential !== undefined && credential !== null && credential !== '') {
    if (typeof credential !== 'string' || credential.length < 20 || credential.length > 8192) {
      return json(400, { ok: false, error: 'bad_credential' });
    }
    const verify = opts.verifyIdToken || tokens.verifyGoogleIdToken;
    const verified = await verify(credential, {
      clientId: envLib.clientIdOf(env),
      now: now,
      keys: opts.keys,
      fetchImpl: opts.fetchImpl
    });
    if (!verified || !verified.ok) {
      return json(401, { ok: false, error: (verified && verified.reason) || 'invalid_token' });
    }
    profile = verified.profile;
  } else {
    const rawCookie = session.readCookie(header(event, 'cookie'), session.COOKIE_NAME);
    profile = session.readSession(rawCookie, secret, now);
    if (!profile) return json(401, { ok: false, error: 'not_signed_in' });
  }

  const role = sync.normalizeRole(body.role);
  const incoming = Array.isArray(body.localRevisions) ? body.localRevisions : [];
  const revisions = sync.mergeLocalRevisionsIntoAccount([], incoming, { synced: true });

  const cookie = session.signSession(profile, secret, now);
  if (!cookie) return json(401, { ok: false, error: 'profile' });
  return json(200, {
    ok: true,
    signedIn: true,
    name: profile.name || '',
    email: profile.email,
    picture: profile.picture || '',
    role: role,
    /* Hint only, from the verified email. Badge is set server-side
     * in SQL/Supabase; a client can never grant it. */
    studentBadgeEligible: role === 'student' && sync.isAcademicEmail(profile.email),
    revisions: revisions,
    storage: 'browser',
    notice: sync.NOTICE
  }, {
    'Set-Cookie': session.cookieHeader(cookie, session.MAX_AGE)
  });
}

module.exports = { googleSync: googleSync, MAX_BODY_BYTES: MAX_BODY_BYTES };
