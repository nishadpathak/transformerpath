#!/usr/bin/env node
/* Paid Learn recovery on a fresh device, end to end with a TP-controlled
 * test link (no real buyer secret, no spend): empty browser storage is
 * locked, a valid personal link + bound email unlocks it until the link's
 * own expiry, and every failure mode fails closed with an honest message.
 * Also pins: a final-second redeem never mints a 12-month entitlement,
 * redeeming never downgrades a higher tier, blocked storage is reported
 * instead of redirecting into the lock again, and the resend form says up
 * front when self-serve mail is not switched on. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

process.env.TP_PERSONAL_ACCESS_SECRET = 'fresh-device-test-secret';
process.env.ENTITLEMENT_SECRET = 'fresh-device-entitlement-secret';
delete process.env.TP_PERSONAL_ACCESS_REVOKED_JTIS;
delete process.env.TP_PERSONAL_ACCESS_MIN_VERSION;

const learn = require('../tp-learn.js');
const personal = require('../functions/lib/personal-access');
const entitlement = require('../functions/lib/entitlement');

(async () => {
  /* Fresh device: no stored access, paid chapters stay locked. */
  const storage = new Map();
  const readAccess = () => {
    try { return JSON.parse(storage.get('tp-course-access') || 'null'); } catch (e) { return null; }
  };
  assert.strictEqual(learn.isPaidRecord(readAccess()), false, 'fresh browser is not paid');
  assert.strictEqual(learn.chapterNeedsGate('/learn/design/chapter-2/'), true, 'chapter 2 needs the gate');
  assert.strictEqual(learn.chapterNeedsGate('/learn/design/module-1/'), false, 'chapter 1 stays free');

  /* A TP-controlled test link, bound to a test purchase email. */
  const issued = personal.issue({ email: 'Buyer@Example.com', plan: 'learning', ttlSeconds: 3600 });
  assert.ok(issued && issued.token, 'test link issued');
  const hash = '#access=' + issued.token + '&next=' + encodeURIComponent('/learn/design/chapter-2/');
  assert.strictEqual(learn.tokenFromHash(hash), issued.token, 'token survives the emailed fragment');
  assert.strictEqual(learn.nextFromHash(hash), '/learn/design/chapter-2/', 'return lesson survives the fragment');

  /* Redeem through the real function handler, as the fresh phone would. */
  const fn = require('../functions/personal-access');
  const redeem = async (token, email) => JSON.parse((await fn.handler({
    httpMethod: 'POST', body: JSON.stringify({ token, email }),
  })).body);

  const wrong = await redeem(issued.token, 'someone-else@example.com');
  assert.strictEqual(wrong.valid, false, 'wrong email does not unlock');
  assert.strictEqual(learn.isPaidRecord(readAccess()), false, 'still locked after wrong email');

  const good = await redeem(issued.token, 'buyer@example.com');
  assert.strictEqual(good.valid, true, 'bound email unlocks (case-insensitive)');
  assert.strictEqual(good.tier, 'learner');
  assert.strictEqual(good.expiry, issued.exp * 1000, 'grant ends at the link expiry, never extended');
  assert.ok(entitlement.verify(good.entitlement_token).valid, 'entitlement token verifies server-side');
  assert.ok(entitlement.verify(good.entitlement_token).exp <= issued.exp, 'entitlement ends with the link');

  /* The grant the page writes is what the chapter gate reads. */
  const record = learn.mergeAccessRecord(readAccess(), good);
  storage.set('tp-course-access', JSON.stringify(record));
  assert.strictEqual(learn.isPaidRecord(readAccess()), true, 'unlocked browser passes the chapter check');
  assert.strictEqual(readAccess().expiry, issued.exp * 1000);

  /* Redeeming never downgrades a higher tier or shortens a longer term. */
  const pro = { expiry: Date.now() + 300 * 86400e3, paid_at: '2026-01-01T00:00:00.000Z', tier: 'professional' };
  const merged = learn.mergeAccessRecord(pro, good);
  assert.strictEqual(merged.tier, 'professional', 'higher tier kept');
  assert.strictEqual(merged.expiry, pro.expiry, 'longer term kept');

  /* Expired and tampered links fail closed. */
  const short = personal.issue({ email: 'buyer@example.com', plan: 'learning', ttlSeconds: 60 });
  const realNow = Date.now;
  Date.now = () => realNow() + 120e3;
  assert.strictEqual((await redeem(short.token, 'buyer@example.com')).valid, false, 'expired link rejected');
  Date.now = realNow;
  assert.strictEqual((await redeem(issued.token.slice(0, -2) + 'zz', 'buyer@example.com')).valid, false,
    'tampered link rejected');
  assert.strictEqual((await redeem('', '')).valid, false, 'empty redeem rejected');
  assert.strictEqual((await redeem('x'.repeat(3000), 'buyer@example.com')).valid, false, 'oversized token rejected');

  /* Final-second redeem: an explicit 0 ttl is not a fresh 12 months. */
  const zero = entitlement.issue('learner', 0);
  assert.ok(entitlement.verify(zero).exp <= Math.floor(Date.now() / 1000), 'ttl 0 mints no extra term');
  assert.strictEqual(personal.issue({ email: 'buyer@example.com', plan: 'learning', ttlSeconds: 0 }), null,
    'a 0-ttl personal link is not issued as a 12-month link');

  /* Honest error states in the page script. */
  const tpLearn = read('tp-learn.js');
  assert.ok(tpLearn.includes('would not save the unlock'), 'blocked storage is explained, not redirected into the lock');
  assert.ok(tpLearn.includes("res.configured === false"), 'unconfigured redeem/resend is distinguished from a bad link');
  assert.ok(tpLearn.includes("fetch('/.netlify/functions/access-link', { method: 'GET' })"),
    'resend form probes configuration before promising a link');
  assert.ok(tpLearn.includes('Self-serve links are not switched on yet'), 'resend form says so up front');

  const page = read('learn.html');
  for (const needle of ['id="access-help"', 'id="tp-access-resend"', 'id="tp-access-form"',
    'Paid access lives in your paying browser', 'hello@transformerpath.com']) {
    assert.ok(page.includes(needle), 'learn.html has ' + needle);
  }

  console.log('learn-recovery-fresh-device PASS');
})().catch((e) => { console.error(e); process.exit(1); });
