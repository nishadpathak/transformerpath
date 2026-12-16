#!/usr/bin/env node
/* Chapters 2-6 reader regression (Cliff paid-curriculum fix, 2026-12-16).
 * Covers: Ch.2/Ch.3 full gated text exists, Ch.2-6 quiz/exercise
 * supplements, fail-closed locked previews, entitlement via the
 * TP_PERSONAL_ACCESS_SECRET fallback + personal-link redemption, the
 * reader page wiring, learn.html Read/Continue links, and tp-learn
 * chapter-progress helpers. No network: function handlers run in-process. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let problems = [];
function ok(cond, msg) {
  console.log((cond ? '  ok — ' : '  ✗ ') + msg);
  if (!cond) problems.push(msg);
}

/* ── chapter payload: Ch.2 + Ch.3 full text, matching format ─────── */
const CH = require('../functions/lib/masterclass-chapters');
const { SUPPLEMENTS, withSupplement } = require('../functions/lib/masterclass-supplements');
const IDS = ['classification', 'core', 'windings', 'insulation', 'cooling'];
for (const id of IDS) {
  const ch = CH[id];
  ok(!!ch, id + ' chapter exists in gated payload');
  if (!ch) continue;
  ok(ch.title && ch.preview && Array.isArray(ch.objectives) && ch.objectives.length >= 5 && ch.teaser,
    id + ' has title/preview/objectives/teaser');
  ok(ch.html.includes('<section id="' + id + '">') && (ch.html.match(/<\/section>/g) || []).length === 1,
    id + ' html is a single section');
  const words = ch.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  ok(words >= 700, id + ' is a full chapter (' + words + ' words)');
}
for (const id of ['classification', 'core']) {
  const html = CH[id].html;
  ok(/stipulated/i.test(html), id + ' worked example labels stipulated assumptions');
  ok(/RFQ lines/.test(html) && /mc-go-deeper/.test(html), id + ' has RFQ lines + go-deeper');
  ok(!/\bPDH\b|\bCEU\b|continuing education credit/i.test(html), id + ' makes no PDH/CEU claim');
  ok(!/faculty|professor|instructor-led/i.test(html), id + ' names no instructor');
}
/* Verified arithmetic appears as computed (see chapter text). */
ok(CH.classification.html.includes('52.5 A') && CH.classification.html.includes('1,443 A')
  && CH.classification.html.includes('24.1 kA') && CH.classification.html.includes('818 kVA')
  && CH.classification.html.includes('982 kVA'), 'ch2 worked numbers match hand calculation');
ok(CH.core.html.includes('14.43 V/turn') && CH.core.html.includes('406 cm')
  && CH.core.html.includes('423 cm') && CH.core.html.includes('978 W')
  && CH.core.html.includes('1.76 T'), 'ch3 worked numbers match hand calculation');

/* ── quiz/exercise supplements for Ch.2-6 ────────────────────────── */
for (const id of IDS) {
  const supp = SUPPLEMENTS[id] || '';
  ok(/Quiz &amp; exercises/.test(supp), id + ' supplement has quiz & exercises');
  ok((supp.match(/<details>/g) || []).length >= 7, id + ' quiz answers are in details blocks');
  ok((supp.match(/Exercise [12]\./g) || []).length === 2, id + ' has two exercises');
  const out = withSupplement(id, CH[id].html);
  ok(out.indexOf('Quiz') > 0 && out.indexOf('Quiz') < out.indexOf('mc-go-deeper'),
    id + ' quiz sits before go-deeper');
  ok((out.match(/<\/section>/g) || []).length === 1, id + ' still a single section after supplement');
  ok(!/\bPDH\b|\bCEU\b/i.test(supp), id + ' quiz makes no PDH/CEU claim');
}

/* ── gated delivery + personal-secret entitlement fallback ───────── */
delete process.env.ENTITLEMENT_SECRET;
delete process.env.STRIPE_SECRET_KEY;
process.env.TP_PERSONAL_ACCESS_SECRET = 'chapter-test-personal-secret';
const ent = require('../functions/lib/entitlement');
const fn = require('../functions/masterclass-content.js');
const personal = require('../functions/lib/personal-access');
const redeem = require('../functions/personal-access.js');

(async () => {
  for (const id of IDS) {
    const locked = JSON.parse((await fn.handler({
      httpMethod: 'GET', queryStringParameters: { chapter: id }, headers: {},
    })).body);
    ok(locked.locked === true && !locked.html, id + ' locked without entitlement (fail-closed)');
    ok(!!locked.preview && Array.isArray(locked.objectives) && locked.plan && /199/.test(locked.plan.price),
      id + ' locked preview carries preview/objectives/pricing');
    ok(!JSON.stringify(locked).includes('Quiz &amp; exercises'), id + ' locked preview leaks no quiz');
  }

  /* Personal link -> redeem -> tp_ent cookie -> full chapter + quiz.
   * Only TP_PERSONAL_ACCESS_SECRET is configured, as in production. */
  const issued = personal.issue({ plan: 'learning', email: 'buyer@example.com' });
  ok(!!issued, 'personal access link issues with only TP_PERSONAL_ACCESS_SECRET set');
  const redeemed = JSON.parse((await redeem.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ token: issued.token, email: 'buyer@example.com' }),
  })).body);
  ok(redeemed.valid === true && !!redeemed.entitlement_token,
    'redeeming the personal link returns an entitlement token');
  for (const id of IDS) {
    const open = JSON.parse((await fn.handler({
      httpMethod: 'GET', queryStringParameters: { chapter: id },
      headers: { cookie: 'tp_ent=' + redeemed.entitlement_token },
    })).body);
    ok(open.ok === true && open.html && open.html.includes('Quiz &amp; exercises'),
      id + ' full chapter + quiz delivered via tp_ent cookie');
  }
  const wrongEmail = JSON.parse((await redeem.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ token: issued.token, email: 'other@example.com' }),
  })).body);
  ok(wrongEmail.valid === false && !wrongEmail.entitlement_token,
    'personal link stays bound to the purchase email');
  const direct = ent.issue('learning', 3600);
  ok(!!direct && ent.verify(direct).valid, 'entitlement fallback issues/verifies directly');

  /* ── reader page wiring ────────────────────────────────────────── */
  const reader = fs.readFileSync(path.join(ROOT, 'learn/design/chapter.html'), 'utf8');
  ok(reader.includes("/.netlify/functions/masterclass-content?chapter="), 'reader fetches gated function');
  ok(reader.includes("credentials: 'include'"), 'reader sends tp_ent cookie');
  ok(reader.includes('/pricing.html') && reader.includes('/learn.html#access-help')
    && reader.includes('hello@transformerpath.com'), 'locked view has pricing + personal-link help');
  ok(reader.includes('data-chapter-continue') && reader.includes('tp-chapter-progress-v1')
    && reader.includes('localStorage'), 'reader wires Continue + on-device progress/resume');
  ok(reader.includes('min-height:44px'), 'reader tap targets are at least 44px');
  ok(reader.includes('/learn/design/module-1/') && reader.includes('/learn/design/chapter-7/'),
    'reader prev/next spans chapters 1-6 and onward to chapter 7 lesson');
  ok(!/adsbygoogle|pagead2|adsense/i.test(reader), 'reader carries no ad markup');
  ok(!reader.includes('RFQ lines') && !reader.includes('978 W'),
    'reader static page leaks no paid chapter text');
  const inject = require('../adsense-inject');
  ok(inject.wantsAds('learn/design/chapter.html') === false, 'build stamps no ads on the reader');
  ok(inject.isCoursePage('learn/design/chapter.html') === true, 'reader gets tp-learn progress/nav');

  /* ── learn.html Read links + Continue button ───────────────────── */
  const learnHtml = fs.readFileSync(path.join(ROOT, 'learn.html'), 'utf8');
  for (const id of IDS) {
    ok(learnHtml.includes('/learn/design/chapter.html?chapter=' + id),
      'learn.html links to reader chapter=' + id);
  }
  ok(learnHtml.includes('id="tp-chapter-continue"'), 'learn.html has chapter Continue button');
  ok(learnHtml.includes('m.n>=2&&m.n<=6'), 'JS curriculum render adds Read links for chapters 2-6');
  ok(learnHtml.includes('data-chapter-lesson=') && learnHtml.includes('/learn/design/chapter-2/'),
    'main lesson links preserved alongside reader links');

  /* ── tp-learn chapter helpers ──────────────────────────────────── */
  const learn = require('../tp-learn.js');
  ok(learn.chapterContinueTarget(null).href === '/learn/design/chapter.html?chapter=classification',
    'fresh learner continues at chapter 2');
  ok(learn.chapterContinueTarget({ done: { classification: 1 }, last: 'core' }).href
    === '/learn/design/chapter.html?chapter=core', 'resume returns to last unfinished chapter');
  ok(learn.chapterContinueTarget({ done: { classification: 1, core: 1 }, last: 'core' }).href
    === '/learn/design/chapter.html?chapter=windings', 'finished chapter advances Continue');
  const allDone = { done: {}, last: 'cooling' };
  learn.CHAPTERS.forEach((c) => { allDone.done[c.id] = 1; });
  ok(learn.chapterContinueTarget(allDone).href === '/learn/design/chapter-7/',
    'all chapters done continues to chapter 7 lesson');
  ok(learn.resumePathForLocation('/learn/design/chapter.html', '?chapter=core', '')
    === '/learn/design/chapter.html?chapter=core', 'resume path keeps chapter query');
  ok(learn.resumePath('/learn/design/chapter.html', '', '?chapter=core')
    === '/learn/design/chapter.html?chapter=core', 'main resume keeps reader chapter query');
  const visitedReader = learn.applyVisit({ steps: {}, visited: {}, last: null },
    '/learn/design/chapter.html', '', 'Core', 7, '?chapter=core');
  ok(learn.resumeTarget(visitedReader).href === '/learn/design/chapter.html?chapter=core',
    'resume returns to the reader chapter last opened');

  console.log('\nLEARN CHAPTERS 2-6: ' + (problems.length ? problems.length + ' problem(s)' : 'PASS'));
  process.exitCode = problems.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
