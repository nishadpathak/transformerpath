/* Google revision sync: identity verified server-side only.
 * Mocked RS256 keypair, no network, no secret printed. */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const sync = require('../lib/google-sync');
const session = require('../functions/lib/session-cookie');
const { googleSync } = require('../functions/lib/google-sync');

const CLIENT = '100000000000-publicclient.apps.googleusercontent.com';
const SECRET = 'not-a-real-session-secret';
const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const root = path.join(__dirname, '..');

const pair = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = pair.publicKey.export({ format: 'jwk' });
jwk.kid = 'test-kid'; jwk.alg = 'RS256'; jwk.use = 'sig';

let failed = 0;
const tasks = [];
function check(name, fn) {
  tasks.push(Promise.resolve().then(fn).then(function () {
    console.log('  PASS  ' + name);
  }).catch(function (e) {
    failed++;
    console.log('  FAIL  ' + name + '  -> ' + (e && e.message));
  }));
}
function signJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'test-kid' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createSign('RSA-SHA256').update(header + '.' + body).sign(pair.privateKey).toString('base64url');
  return header + '.' + body + '.' + sig;
}
function claims(over) {
  return Object.assign({
    iss: 'https://accounts.google.com', aud: CLIENT, sub: 'google-subject-1',
    email: 'student@university.edu', email_verified: true, name: 'Test Student',
    iat: Math.floor(NOW / 1000), exp: Math.floor(NOW / 1000) + 3600
  }, over || {});
}
function envBoth() { return { GOOGLE_CLIENT_ID: CLIENT, SESSION_SECRET: SECRET }; }
function event(body, headers) {
  return { httpMethod: 'POST', headers: headers || {}, body: JSON.stringify(body) };
}
const REV = {
  id: 'rev_1', designId: 'design_1', title: '63 MVA unit',
  savedAt: '2026-12-17T10:00:00.000Z', source: 'browser_local',
  specs: { ratedMVA: 63, hvKV: 132, coolingMode: 'ONAF' }
};

check('academic email parity, no .ac.com false positive', function () {
  assert.strictEqual(sync.isAcademicEmail('a@university.edu'), true);
  assert.strictEqual(sync.isAcademicEmail('a@dept.university.ac.uk'), true);
  assert.strictEqual(sync.isAcademicEmail('a@university.edu.au'), true);
  assert.strictEqual(sync.isAcademicEmail('a@shop.ac.com'), false);
  assert.strictEqual(sync.isAcademicEmail('a@evil-edu.com'), false);
  assert.strictEqual(sync.isAcademicEmail('a@example.com'), false);
  assert.strictEqual(sync.isAcademicEmail('not-an-email'), false);
});

check('sanitize whitelists fields, unstated stays To confirm', function () {
  const clean = sync.sanitizeRevision(Object.assign({}, REV, {
    email: 'spoof@example.com', studentBadge: true,
    specs: Object.assign({}, REV.specs, { impedancePct: 10, html: '<script>' })
  }));
  assert.strictEqual(clean.specs.ratedMVA, '63');
  assert.strictEqual(clean.specs.lvKV, 'To confirm');
  assert.strictEqual(clean.specs.standardsBasis, 'To confirm');
  assert.strictEqual('email' in clean, false);
  assert.strictEqual('studentBadge' in clean, false);
  assert.strictEqual('impedancePct' in clean.specs, false);
});

check('merge dedupes by id, caps, newest first', function () {
  const many = [];
  for (let i = 0; i < 30; i++) {
    many.push({ id: 'rev_' + i, savedAt: new Date(NOW - (i + 7200) * 1000).toISOString(), specs: {} });
  }
  const merged = sync.mergeLocalRevisionsIntoAccount([REV], [REV].concat(many));
  assert.strictEqual(merged.length, sync.REVISION_CAP);
  assert.strictEqual(merged.filter(function (r) { return r.id === 'rev_1'; }).length, 1);
  assert.strictEqual(merged[0].syncedToAccount, false);
});

check('local revision store round-trips, no account key', function () {
  const mem = {};
  const storage = {
    getItem: function (k) { return mem[k] || null; },
    setItem: function (k, v) { mem[k] = v; }
  };
  sync.saveLocalRevision(REV, storage);
  assert.strictEqual(sync.loadLocalRevisions(storage).length, 1);
  assert.deepStrictEqual(Object.keys(mem), ['tp_workspace_local_revisions_v1']);
});

check('valid credential syncs, sets HttpOnly cookie, badge hint server-side', async function () {
  const res = await googleSync(event({
    credential: signJwt(claims()), role: 'Student', localRevisions: [REV, REV]
  }), { env: envBoth(), now: NOW, keys: [jwk] });
  assert.strictEqual(res.statusCode, 200);
  const data = JSON.parse(res.body);
  assert.strictEqual(data.email, 'student@university.edu');
  assert.strictEqual(data.role, 'student');
  assert.strictEqual(data.studentBadgeEligible, true);
  assert.strictEqual(data.revisions.length, 1);
  assert.strictEqual(data.revisions[0].syncedToAccount, true);
  assert.strictEqual(data.storage, 'browser');
  assert.ok(/HttpOnly/.test(res.headers['Set-Cookie']));
});

check('forged, expired and unverified-email tokens are rejected', async function () {
  const forged = signJwt(claims()).split('.');
  forged[1] = Buffer.from(JSON.stringify(claims({ email: 'admin@university.edu' }))).toString('base64url');
  for (const token of [
    forged.join('.'),
    signJwt(claims({ exp: Math.floor(NOW / 1000) - 10 })),
    signJwt(claims({ email_verified: false })),
    signJwt(claims({ aud: '999-other.apps.googleusercontent.com' }))
  ]) {
    const res = await googleSync(event({ credential: token, role: 'student', localRevisions: [] }),
      { env: envBoth(), now: NOW, keys: [jwk] });
    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.headers['Set-Cookie'], undefined);
  }
});

check('session-cookie path syncs; no cookie and no credential is 401', async function () {
  const cookie = session.signSession(
    { sub: 'google-subject-1', email: 'reader@example.com', name: 'Test Reader' }, SECRET, NOW);
  const ok = await googleSync(
    event({ role: 'engineer', localRevisions: [REV] }, { cookie: 'tp_session=' + cookie }),
    { env: envBoth(), now: NOW, keys: [jwk] });
  assert.strictEqual(ok.statusCode, 200);
  assert.strictEqual(JSON.parse(ok.body).studentBadgeEligible, false);
  const anon = await googleSync(event({ role: 'engineer', localRevisions: [] }),
    { env: envBoth(), now: NOW, keys: [jwk] });
  assert.strictEqual(anon.statusCode, 401);
  const tampered = await googleSync(
    event({ localRevisions: [] }, { cookie: 'tp_session=' + cookie + 'x' }),
    { env: envBoth(), now: NOW, keys: [jwk] });
  assert.strictEqual(tampered.statusCode, 401);
});

check('unconfigured deploy, bad method, oversized body fail closed', async function () {
  assert.strictEqual((await googleSync(event({}), { env: {}, now: NOW })).statusCode, 503);
  assert.strictEqual((await googleSync({ httpMethod: 'GET', headers: {}, body: '' },
    { env: envBoth(), now: NOW })).statusCode, 405);
  const big = await googleSync(
    { httpMethod: 'POST', headers: {}, body: JSON.stringify({ localRevisions: ['x'.repeat(70000)] }) },
    { env: envBoth(), now: NOW });
  assert.strictEqual(big.statusCode, 413);
});

check('client never decodes JWT or stores identity', function () {
  const lib = fs.readFileSync(path.join(root, 'lib/google-sync.js'), 'utf8');
  assert.strictEqual(/decodeJwt|atob\(|tp_workspace_account/.test(lib), false);
  assert.ok(lib.indexOf('/api/auth/google-sync') !== -1);
  const ws = fs.readFileSync(path.join(root, 'workspace.html'), 'utf8');
  assert.ok(ws.indexOf('/lib/google-sync.js') !== -1);
  assert.ok(ws.indexOf('tpSyncRevisions') !== -1);
  const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
  assert.ok(toml.indexOf('from = "/api/auth/google-sync"') !== -1);
  assert.ok(toml.indexOf('tests/google-sync.test.js') !== -1);
  const dist = fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8');
  assert.ok(dist.indexOf("'lib/google-sync.js'") !== -1);
});

Promise.all(tasks).then(function () {
  if (failed) { console.log('google-sync FAIL (' + failed + ')'); process.exit(1); }
  console.log('google-sync PASS');
});
