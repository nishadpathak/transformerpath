#!/usr/bin/env node
/* Keeps the 12 Dec 2026 health-check fixes from coming undone:
 * - the Account link ships hidden and only shows when sign-in is configured;
 * - the Jobs empty state says what to do next, not just "0 live openings.";
 * - /webinars lands on the webinars section of Events;
 * - a project target date that has passed never reads "Expected". */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

for (const f of ['_partials/header.html', '_partials/header-standalone.html']) {
  assert.ok(/<a href="\/workspace\.html" data-tp-account hidden>Account<\/a>/.test(read(f)), f + ': Account link ships hidden');
}
const nav = read('tp-nav.js');
assert.ok(/acct\.removeAttribute\('hidden'\)/.test(nav) && /cfg && cfg\.url && cfg\.anon/.test(nav), 'tp-nav shows Account only when sign-in is configured');

const ssr = read('build_ssr.js');
assert.ok(!/'<p class="jobs-empty">0 live openings\.<\/p>'/.test(ssr), 'Jobs empty state is more than a bare zero');
assert.ok(/No vacancy has passed the check right now/.test(ssr), 'Jobs empty state explains itself');
assert.ok(/class="event-group" id="\$\{kind\}s"/.test(ssr), 'event group headings carry an anchor id');

for (const [f, re] of [['_redirects', /^\/webinars\s+\/events\.html#webinars\s+301/m], ['netlify.toml', /from = "\/webinars"\n\s*to = "\/events\.html#webinars"/]]) {
  assert.ok(re.test(read(f)), f + ': /webinars goes to the webinars section');
}

const proj = require('vm');
const src = read('build-projects.js');
assert.ok(/Target \(passed\)/.test(src) && /Original target/.test(src), 'projects label passed and historical targets');
const fnSrc = src.slice(src.indexOf('const BUILD_DAY'), src.indexOf('function page('));
const ctx = { Date, String, Number };
proj.createContext(ctx);
proj.runInContext(fnSrc.replace('const BUILD_DAY = new Date().toISOString().slice(0, 10);', 'const BUILD_DAY = "2026-12-19";') + ';this.targetLabel=targetLabel;this.targetText=targetText;', ctx);
assert.strictEqual(ctx.targetLabel({ expected: 'Q3 2026', status: 'construction' }), 'Target (passed)');
assert.ok(/status under review/.test(ctx.targetText({ expected: '2025', status: 'planned' })));
assert.strictEqual(ctx.targetLabel({ expected: '2028', status: 'planned' }), 'Expected');
assert.strictEqual(ctx.targetLabel({ expected: '2022', status: 'energised' }), 'Original target');
assert.strictEqual(ctx.targetLabel({ expected: 'early 2030s', status: 'planned' }), 'Expected');
console.log('review fixes (12 Dec 2026): PASS');
