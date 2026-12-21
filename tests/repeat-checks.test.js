'use strict';
/* Each repeat-failure check must fail on the bad case and pass on the good
 * one. Run: node tests/repeat-checks.test.js */
const assert = require('assert');
const C = require('../lib/repeat-checks');
const NOW = Date.UTC(2026, 11, 18, 12);

// 1. Expired tender labelled NEW
const row = (attrs, inner) => '<div class="t-row" data-title="Lot A" ' + attrs + '><a class="t-title" href="x">Lot A</a>' + inner + '</div>';
assert.deepStrictEqual(C.tenderNewBadges(row('data-expired="0" data-deadline="2027-01-29T12:00:00+01:00"', '<span class="new-badge">NEW</span>'), NOW), []);
assert.strictEqual(C.tenderNewBadges(row('data-expired="1" data-deadline=""', '<span class="new-badge">NEW</span>'), NOW).length, 1, 'expired flag');
assert.strictEqual(C.tenderNewBadges(row('data-expired="0" data-deadline="2026-12-11"', '<span class="new-badge">NEW</span>'), NOW).length, 1, 'past deadline');
assert.strictEqual(C.tenderNewBadges(row('data-expired="0" data-deadline=""', '<span class="new-badge">NEW</span><span class="st st-closed">Expired</span>'), NOW).length, 1, 'shows Expired');
assert.deepStrictEqual(C.tenderNewBadges(row('data-expired="1" data-deadline="2026-12-11"', '<span class="st st-closed">Expired</span>'), NOW), [], 'expired without NEW is fine');
assert.deepStrictEqual(C.tenderNewBadges(row('data-expired="0" data-deadline="2026-12-18"', '<span class="new-badge">NEW</span>'), NOW), [], 'closes later today');

// 2. Paid learner sent to checkout with no recovery
const hub = '<div id="access-help"><div id="learn-support"><form name="learn-access-support"></form></div></div>';
const base = { 'learn.html': hub };
const gateOk = '<div id="tp-chapter-gate"><div class="gate-card"><a href="/learn.html#access-help">Get my access link</a><a href="/checkout/?product=learning">Buy</a></div></div>';
const gateLate = '<div id="tp-chapter-gate"><div class="gate-card"><a href="/checkout/?product=learning">Buy</a><a href="/learn.html#access-help">Access help</a></div></div>';
const gateBad = '<div id="tp-chapter-gate"><div class="gate-card"><a href="/checkout/?product=learning">Buy</a></div></div><p><a href="/learn.html#access-help">help</a></p>';
assert.deepStrictEqual(C.learnLockRecovery(Object.assign({ 'learn/a/index.html': gateOk }, base)), []);
assert.strictEqual(C.learnLockRecovery(Object.assign({ 'learn/a/index.html': gateBad }, base)).length, 1, 'a help link outside the gate does not count');
assert.ok(/before access recovery/.test(C.learnLockRecovery(Object.assign({ 'learn/a/index.html': gateLate }, base))[0] || ''), 'recovery must come before the unlock button');
assert.strictEqual(C.learnLockRecovery(Object.assign({ 'x.html': '<div class="et-locked-panel"><a href="/pricing.html">Plans</a></div>' }, base)).length, 1, 'locked panel');
assert.strictEqual(C.learnLockRecovery(Object.assign({ 'x.html': '<div id="lesson-cta"><a href="/checkout/?product=learning">Upgrade</a></div>' }, base)).length, 1, 'lesson CTA');
assert.deepStrictEqual(C.learnLockRecovery(Object.assign({ 'x.html': '<div id="lesson-cta"><a href="/learn.html#learn-support">Support</a> <a href="/pricing.html">Plans</a></div>' }, base)), [], 'support link counts');
assert.ok(C.learnLockRecovery({ 'learn.html': '<div></div>' }).length >= 2, 'hub needs access help and support');
assert.ok(C.learnLockRecovery({ 'learn.html': '<div id="access-help"><div id="learn-support"><form name="learn-access-support"></form><a href="/pricing.html">Plans</a></div></div>' }).some((e) => /support, not sales/.test(e)), 'support block sells nothing');
const lockOk = 'x\n  function lock() {\n    d.innerHTML = \'<a href="learn.html#access-help">Help</a><a href="pricing.html">Plans</a>\';\n  }\n';
const lockLate = 'x\n  function lock() {\n    d.innerHTML = \'<a href="pricing.html">Plans</a><a href="learn.html#access-help">Help</a>\';\n  }\n';
const lockBad = 'x\n  function lock() {\n    d.innerHTML = \'<a href="pricing.html">Plans</a>\';\n  }\n';
assert.deepStrictEqual(C.learnLockRecovery(Object.assign({ 'course-gate.js': lockOk }, base)), []);
assert.strictEqual(C.learnLockRecovery(Object.assign({ 'course-gate.js': lockBad }, base)).length, 1, 'course gate lock');
assert.ok(/before access recovery/.test(C.learnLockRecovery(Object.assign({ 'course-gate.js': lockLate }, base))[0] || ''), 'course gate shows recovery first');
assert.strictEqual(C.learnLockRecovery(Object.assign({ 'functions/learn-lesson.js': "unlock: '/checkout/?product=learning'" }, base)).length, 1, 'locked API answer');
assert.deepStrictEqual(C.learnLockRecovery(Object.assign({ 'functions/learn-lesson.js': "unlock: '/checkout/?product=learning',\n access_help: '/learn.html#access-help'" }, base)), []);

// 3. Event travel links from a previous venue
const editions = [
  { id: 'expo-2027', series_slug: 'expo', city: 'Riyadh', start: '2027-03-02', end: '2027-03-04' },
  { id: 'expo-2026', series_slug: 'expo', city: 'Jeddah', start: '2026-03-03', end: '2026-03-05' },
];
const iataFor = (c) => ({ Riyadh: 'RUH', Jeddah: 'JED' })[c] || '';
const hotel = (city, iata, a, b) => '<div class="tp-travel-hotel" id="tp-travel-hotel" hidden data-city="' + city + '" data-iata="' + iata + '" data-check-in="' + a + '" data-check-out="' + b + '" data-tp-sub="s"></div>';
const flight = (iata, a, b) => '<div class="tp-aff-flight" data-tp-flight="1" data-tp-dest="' + iata + '" data-tp-sub="s"><input type="hidden" data-tp-depart value="' + a + '"><input type="hidden" data-tp-return value="' + b + '"></div>';
const run = (pages, links) => C.eventTravel({ editions, pages, links: links || {}, iataFor });
assert.deepStrictEqual(run({ 'expo-2027': flight('RUH', '2027-03-01', '2027-03-05') + hotel('Riyadh', 'RUH', '2027-03-02', '2027-03-04') }), []);
assert.ok(run({ 'expo-2027': hotel('Jeddah', 'JED', '2027-03-02', '2027-03-04') }).length >= 2, 'previous venue in hotel search');
assert.strictEqual(run({ 'expo-2027': flight('JED', '2027-03-01', '2027-03-05') }).length, 1, 'previous airport');
assert.strictEqual(run({ 'expo-2027': hotel('Riyadh', 'RUH', '2026-03-03', '2026-03-05') }).length, 1, 'previous dates');
const hubBox = (id, iata) => '<section class="tp-aff tp-aff-hub">' + flight(iata, '2027-03-01', '2027-03-05') + '<a href="../' + id + '/#tp-travel">Full</a></section>';
assert.deepStrictEqual(run({ expo: hubBox('expo-2027', 'RUH') }), []);
assert.strictEqual(run({ expo: hubBox('expo-2027', 'JED') }).length, 1, 'hub flights to previous airport');
assert.strictEqual(run({ expo: hubBox('other-2027', 'RUH') }).length, 1, 'hub names an unknown edition');
assert.deepStrictEqual(run({}, { 'expo-2027': { city: 'Riyadh, Saudi Arabia', start: '2027-03-02', end: '2027-03-04' } }), []);
assert.strictEqual(run({}, { 'expo-2027': { city: 'Jeddah, Saudi Arabia', start: '2027-03-02', end: '2027-03-04' } }).length, 1, 'transfer and car links for the previous city');
assert.strictEqual(run({}, { 'expo-2025': { city: 'Riyadh', start: '2025-03-02', end: '2025-03-04' } }).length, 1, 'links for an edition that no longer exists');
console.log('repeat-checks: PASS (expired NEW tender, paid learner sent to checkout, stale event travel)');
