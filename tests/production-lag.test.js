'use strict';
/* Production lag check: a matching live SHA passes, a fresh mismatch stays
 * inside the publish window, and an old mismatch fails. Lag is measured
 * from the first unpublished main commit, not from the newest main commit. */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { evaluate, unpublishedSince } = require('../scripts/check-production-lag');

const now = Date.parse('2026-12-31T12:00:00Z');

const matched = evaluate({
  liveSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
  mainSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
  behindSince: '2026-12-31T11:30:59Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(matched.ok, true);
assert.strictEqual(matched.matched, true);

const fresh = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  behindSince: '2026-12-31T11:00:00Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(fresh.ok, true);
assert.strictEqual(fresh.matched, false);
assert.match(fresh.reason, /publish window/);

const stale = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  behindSince: '2026-12-30T07:50:58Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(stale.ok, false);
assert.strictEqual(stale.matched, false);
assert.match(stale.reason, /lags main/);

/* A newer main commit inside the window must not hide an older stall. */
const hidden = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  behindSince: '2026-12-30T07:50:58Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(hidden.ok, false);

const unknown = evaluate({
  liveSha: '686d4fb227aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  mainSha: '04d88d3a37bbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  behindSince: '',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(unknown.ok, false);
assert.match(unknown.reason, /unknown/);

const missing = evaluate({
  liveSha: '',
  mainSha: '896e6382671038681ecaed5cb6299a44b3b58b72',
  behindSince: '2026-12-31T11:30:59Z',
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(missing.ok, false);

const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-lag-'));
function run(args, env) {
  return execFileSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    env: Object.assign({}, process.env, env || {}, {
      GIT_AUTHOR_NAME: 'lag',
      GIT_AUTHOR_EMAIL: 'lag@example.com',
      GIT_COMMITTER_NAME: 'lag',
      GIT_COMMITTER_EMAIL: 'lag@example.com'
    })
  }).trim();
}
run(['init']);
run(['config', 'user.name', 'lag']);
run(['config', 'user.email', 'lag@example.com']);
fs.writeFileSync(path.join(repo, 'a.txt'), 'one\n');
run(['add', 'a.txt']);
run(['commit', '-m', 'live'], {
  GIT_AUTHOR_DATE: '2026-12-30T07:00:00Z',
  GIT_COMMITTER_DATE: '2026-12-30T07:00:00Z'
});
const liveSha = run(['rev-parse', 'HEAD']);
fs.writeFileSync(path.join(repo, 'a.txt'), 'two\n');
run(['add', 'a.txt']);
run(['commit', '-m', 'first unpublished'], {
  GIT_AUTHOR_DATE: '2026-12-30T08:00:00Z',
  GIT_COMMITTER_DATE: '2026-12-30T08:00:00Z'
});
fs.writeFileSync(path.join(repo, 'a.txt'), 'three\n');
run(['add', 'a.txt']);
run(['commit', '-m', 'newer main'], {
  GIT_AUTHOR_DATE: '2026-12-31T11:30:00Z',
  GIT_COMMITTER_DATE: '2026-12-31T11:30:00Z'
});
const mainSha = run(['rev-parse', 'HEAD']);
const since = unpublishedSince(repo, liveSha, mainSha);
assert.strictEqual(Date.parse(since), Date.parse('2026-12-30T08:00:00Z'));
const fromHistory = evaluate({
  liveSha: liveSha,
  mainSha: mainSha,
  behindSince: since,
  maxLagHours: 2,
  nowMs: now
});
assert.strictEqual(fromHistory.ok, false);
assert.match(fromHistory.reason, /lags main/);

const workflow = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'production-lag.yml'), 'utf8');
assert.match(workflow, /set -euo pipefail/);
assert.match(workflow, /steps\.lag\.outcome == 'failure'/);
assert.match(workflow, /steps\.lag\.outputs\.matched == 'true'/);
assert.match(workflow, /github\.paginate/);
assert.match(workflow, /cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
assert.doesNotMatch(workflow, /failure\(\)/);

console.log('production-lag.test.js PASS');
