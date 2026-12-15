#!/usr/bin/env node
/* Cliff Learn-mobile + paid ad-free + personal access link regression.
 * Covers: design-first path/progress/resume helpers, paid detection, the
 * AdSense slot's paid guard, tp-learn stamping on course pages only, the
 * learn.html install/path/access-help surfaces, and the signed, expiring,
 * email-bound, revocable personal access token + redeem function. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let problems = [];
function ok(cond, msg) {
  console.log((cond ? '  ok — ' : '  ✗ ') + msg);
  if (!cond) problems.push(msg);
}

/* ── tp-learn pure helpers ─────────────────────────────────────────── */
const learn = require('../tp-learn.js');
ok(learn.DESIGN_PATH.map((s) => s.id).join(',') === 'flux,sizing,losses,cooling,short-circuit',
  'design path order is flux → sizing → losses → cooling → short-circuit');
ok(learn.stepForLocation('/learn/volume-9/module-1/', '') === 'losses', 'losses module maps to losses step');
ok(learn.stepForLocation('/learn.html', '#design-chapter-6') === 'cooling', 'cooling chapter maps to cooling step');
ok(learn.isPaidRecord({ expiry: Date.now() + 1000 }), 'unexpired access record is paid');
ok(!learn.isPaidRecord({ expiry: Date.now() - 1000 }), 'expired access record is not paid');
ok(!learn.isPaidRecord(null), 'missing access record is not paid');
const prog = { steps: { flux: 1, sizing: 1 }, last: { path: '/learn/volume-9/module-1/', title: 'Losses' } };
ok(learn.computeProgress(prog).pct === 40, 'progress is 2/5 = 40%');
ok(learn.nextStep(prog).id === 'losses', 'next step after flux+sizing is losses');
ok(learn.resumeTarget(prog).href === '/learn/volume-9/module-1/', 'resume returns to last lesson, not page one');
ok(learn.resumeTarget({ steps: {}, last: null }).href === '/learn.html#design-chapter-3',
  'fresh learner resumes at the first design step');
ok(learn.tokenFromHash('#access=abc.DEF-123') === 'abc.DEF-123', 'token parsed from fragment');
ok(learn.tokenFromHash('#design-path') === null, 'ordinary anchor is not a token');

/* ── learn.html surfaces ───────────────────────────────────────────── */
const learnHtml = fs.readFileSync(path.join(ROOT, 'learn.html'), 'utf8');
for (const needle of ['id="design-path"', 'id="tp-install-card"', 'id="access-help"', 'id="tp-access-form"',
  'data-tp-step="short-circuit"', 'Add to Home Screen', 'web app', 'hello@transformerpath.com',
  'Paid access lives in your paying browser', 'id="tp-resume"', 'id="tp-path-progress"']) {
  ok(learnHtml.includes(needle), 'learn.html contains ' + needle);
}
ok(!/App Store download(?![^.]*not)/.test(learnHtml.replace('not an App Store download', '')),
  'no app-store claim');

/* ── stamping + ad slot paid guard ─────────────────────────────────── */
const inject = require('../adsense-inject');
const PAGE = '<!DOCTYPE html><html><head><title>T</title></head><body><h1>T</h1><p>x</p></body></html>';
ok(inject.stampHtml(PAGE, 'learn/volume-9/module-1/index.html').includes('/tp-learn.js'),
  'course module pages get tp-learn.js');
ok(inject.stampHtml(PAGE, 'learn.html').includes('/tp-learn.js'), 'learn.html gets tp-learn.js');
ok(!inject.stampHtml(PAGE, 'index.html').includes('/tp-learn.js'), 'homepage does not get tp-learn.js');
ok(inject.isCoursePage('academy.html') && !inject.isCoursePage('manufacturers.html'),
  'course-page classification');
const learnStamped = inject.stampHtml(PAGE, 'learn.html');
ok(learnStamped.includes('tp-course-access') && learnStamped.includes('paidOk'),
  'ad slot checks paid state before loading AdSense');
const tpLearnSrc = fs.readFileSync(path.join(ROOT, 'tp-learn.js'), 'utf8');
ok(tpLearnSrc.includes("'.tp-ad, ins.adsbygoogle") && tpLearnSrc.includes('tp-paid-learn'),
  'tp-learn strips ads/popups for paid users');
const consentSrc = fs.readFileSync(path.join(ROOT, 'consent.js'), 'utf8');
ok(consentSrc.includes('Paid Learn is popup-free'), 'consent banner suppressed for paid Learn');
const gateSrc = fs.readFileSync(path.join(ROOT, 'course-gate.js'), 'utf8');
ok(gateSrc.includes('personal access link') && gateSrc.includes('learn.html#access-help'),
  'course gate explains recovery route');

/* ── personal access token ─────────────────────────────────────────── */
process.env.TP_PERSONAL_ACCESS_SECRET = 'test-personal-access-secret';
process.env.ENTITLEMENT_SECRET = 'test-entitlement-secret';
delete process.env.TP_PERSONAL_ACCESS_REVOKED_JTIS;
delete process.env.TP_PERSONAL_ACCESS_MIN_VERSION;
const personal = require('../functions/lib/personal-access');
const issued = personal.issue({ email: 'Buyer@Example.com', plan: 'learning', ttlSeconds: 3600 });
ok(!!issued && issued.plan === 'learner', 'issue returns a learner token');
ok(personal.verify(issued.token, 'buyer@example.com').valid, 'verify accepts bound email (case-insensitive)');
ok(!personal.verify(issued.token, 'other@example.com').valid, 'verify rejects a different email');
ok(!personal.verify(issued.token, '').valid, 'verify requires the email');
const tampered = issued.token.slice(0, -2) + 'zz';
ok(!personal.verify(tampered, 'buyer@example.com').valid, 'tampered signature rejected');
const expired = personal.issue({ email: 'buyer@example.com', plan: 'learning', expiresAt: new Date(Date.now() + 60e3) });
const realNow = Date.now;
Date.now = () => realNow() + 120e3;
ok(!personal.verify(expired.token, 'buyer@example.com').valid, 'expired link rejected');
Date.now = realNow;
process.env.TP_PERSONAL_ACCESS_REVOKED_JTIS = issued.jti;
ok(personal.verify(issued.token, 'buyer@example.com').reason === 'revoked', 'revoked jti rejected');
delete process.env.TP_PERSONAL_ACCESS_REVOKED_JTIS;
process.env.TP_PERSONAL_ACCESS_MIN_VERSION = '2';
ok(personal.verify(issued.token, 'buyer@example.com').reason === 'rotated', 'older version rotated out');
delete process.env.TP_PERSONAL_ACCESS_MIN_VERSION;
ok(!personal.issue({ email: 'not-an-email', plan: 'learning' }), 'invalid email cannot be issued');
ok(!personal.issue({ email: 'a@b.co', plan: 'free' }), 'unknown plan cannot be issued');

/* ── redeem function ───────────────────────────────────────────────── */
(async () => {
  const fn = require('../functions/personal-access');
  const probe = await fn.handler({ httpMethod: 'GET' });
  ok(JSON.parse(probe.body).configured === true, 'GET is a config probe');
  const good = await fn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ token: issued.token, email: 'buyer@example.com' }),
  });
  const goodBody = JSON.parse(good.body);
  ok(goodBody.valid === true && goodBody.tier === 'learner' && goodBody.expiry > Date.now(),
    'redeem grants learner tier with expiry');
  ok(!!goodBody.entitlement_token, 'redeem issues a server entitlement token');
  const ent = require('../functions/lib/entitlement');
  ok(ent.verify(goodBody.entitlement_token).valid, 'entitlement token verifies server-side');
  const bad = await fn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ token: issued.token, email: 'wrong@example.com' }),
  });
  ok(JSON.parse(bad.body).valid === false, 'redeem with wrong email fails closed, generically');
  ok((bad.headers || {})['Cache-Control'] === 'no-store', 'redeem responses are no-store');

  delete process.env.TP_PERSONAL_ACCESS_SECRET;
  const unconfigured = await fn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ token: issued.token, email: 'buyer@example.com' }),
  });
  ok(JSON.parse(unconfigured.body).configured === false, 'no secret → not configured, no grant');

  if (problems.length) {
    console.error('\ncliff-learn-access: ' + problems.length + ' problem(s)');
    process.exit(1);
  }
  console.log('\ncliff-learn-access: all checks passed');
})();
