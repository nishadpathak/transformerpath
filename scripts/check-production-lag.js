#!/usr/bin/env node
/* Compare live production provenance with the main HEAD commit.
 *
 * Release Guardian only checks that the live site is reachable. A failed
 * Netlify production build can leave an older commit published for many
 * hours while that check still passes. This script fails when production
 * is serving a different commit than main and the first unpublished main
 * commit is older than the lag budget. A newer main commit does not reset
 * that clock.
 *
 * Usage:
 *   node scripts/check-production-lag.js --live https://transformerpath.com \
 *     --main-sha <sha> [--repo .] [--max-lag-hours 2]
 */
'use strict';

const https = require('https');
const http = require('http');
const { URL } = require('url');
const { execFileSync } = require('child_process');
const fs = require('fs');

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

function get(url) {
  return new Promise(function (resolve, reject) {
    const u = new URL(url);
    const lib = u.protocol === 'http:' ? http : https;
    const req = lib.get({
      hostname: u.hostname,
      path: u.pathname + u.search,
      headers: { 'user-agent': 'transformerpath-production-lag/1', accept: 'application/json' },
      timeout: 20000
    }, function (res) {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', function (c) { body += c; });
      res.on('end', function () { resolve({ status: res.statusCode, body: body }); });
    });
    req.on('timeout', function () { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}

function normalizeSha(value) {
  return String(value || '').trim().toLowerCase();
}

function shasMatch(liveSha, mainSha) {
  const live = normalizeSha(liveSha);
  const main = normalizeSha(mainSha);
  if (!live || !main) return false;
  return live === main || live.indexOf(main) === 0 || main.indexOf(live) === 0;
}

function git(repo, args) {
  return execFileSync('git', ['-C', repo].concat(args), {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
}

function containsCommit(repo, tip, sha) {
  if (!tip || !sha) return false;
  try {
    git(repo, ['merge-base', '--is-ancestor', sha, tip]);
    return true;
  } catch (e) {
    return false;
  }
}

/* First mainline commit that production is not yet serving. Side-branch
 * commits are ignored: their committer dates can predate the merge that
 * actually moved main. */
function firstUnpublishedCommit(repo, liveSha, mainSha) {
  const live = normalizeSha(liveSha);
  const main = normalizeSha(mainSha);
  if (!live || !main || shasMatch(live, main)) return '';
  try {
    git(repo, ['cat-file', '-e', live + '^{commit}']);
  } catch (e) {
    return '';
  }
  let base = '';
  try {
    base = git(repo, ['merge-base', live, main]);
  } catch (e) {
    return '';
  }
  if (!base) return '';
  try {
    return git(repo, ['rev-list', '--first-parent', '--reverse', base + '..' + main]).split('\n').filter(Boolean)[0] || '';
  } catch (e) {
    return '';
  }
}

function committerDate(repo, sha) {
  if (!sha) return '';
  try {
    return git(repo, ['log', '-1', '--format=%cI', sha]);
  } catch (e) {
    return '';
  }
}

/* When that mainline commit reached main. Committer date is the wrong
 * clock: a commit can be created hours before it is pushed or merged. */
function landingTimeFromActivity(events, repo, commitSha) {
  const rows = (events || []).slice().sort(function (a, b) {
    return Date.parse(a.timestamp) - Date.parse(b.timestamp);
  });
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || {};
    if (!row.after || !row.timestamp) continue;
    if (!containsCommit(repo, row.after, commitSha)) continue;
    if (row.before && containsCommit(repo, row.before, commitSha)) continue;
    return row.timestamp;
  }
  return '';
}

async function listMainActivity() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const slug = process.env.GITHUB_REPOSITORY || '';
  if (!token || !slug) return null;
  const events = [];
  for (let page = 1; page <= 10; page++) {
    const url = 'https://api.github.com/repos/' + slug + '/activity?ref=refs/heads/main&per_page=100&page=' + page;
    const res = await new Promise(function (resolve, reject) {
      const req = https.get(url, {
        headers: {
          'user-agent': 'transformerpath-production-lag/1',
          accept: 'application/vnd.github+json',
          authorization: 'Bearer ' + token
        },
        timeout: 20000
      }, function (response) {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', function (c) { body += c; });
        response.on('end', function () { resolve({ status: response.statusCode, body: body }); });
      });
      req.on('timeout', function () { req.destroy(new Error('timeout')); });
      req.on('error', reject);
    });
    if (res.status !== 200) throw new Error('main activity HTTP ' + res.status);
    const batch = JSON.parse(res.body);
    if (!Array.isArray(batch) || !batch.length) break;
    events.push.apply(events, batch);
    if (batch.length < 100) break;
  }
  return events;
}

async function unpublishedSince(repo, liveSha, mainSha) {
  const first = firstUnpublishedCommit(repo, liveSha, mainSha);
  if (!first) return '';
  const committed = committerDate(repo, first);
  let events = null;
  try {
    events = await listMainActivity();
  } catch (e) {
    events = null;
  }
  if (events) {
    const landed = landingTimeFromActivity(events, repo, first);
    if (landed) return landed;
    /* Activity was readable but did not show the landing. An old committer
     * date must not expire the publish window before main actually moved. */
    return '';
  }
  return committed;
}

function evaluate(input) {
  const liveSha = normalizeSha(input.liveSha);
  const mainSha = normalizeSha(input.mainSha);
  const maxLagHours = Number(input.maxLagHours);
  const now = Number(input.nowMs);
  const behindAt = Date.parse(input.behindSince);
  if (!liveSha) {
    return { ok: false, matched: false, reason: 'live build_commit missing', lagHours: null };
  }
  if (!mainSha) {
    return { ok: false, matched: false, reason: 'main sha missing', lagHours: null };
  }
  if (shasMatch(liveSha, mainSha)) {
    return { ok: true, matched: true, reason: 'live commit matches main', lagHours: 0 };
  }
  if (!Number.isFinite(behindAt)) {
    return {
      ok: false,
      matched: false,
      reason: 'production differs from main and the first unpublished commit time is unknown',
      lagHours: null
    };
  }
  const lagHours = (now - behindAt) / 3600000;
  if (lagHours <= maxLagHours) {
    return {
      ok: true,
      matched: false,
      reason: 'main is newer than live, still inside the ' + maxLagHours + 'h publish window',
      lagHours: lagHours
    };
  }
  return {
    ok: false,
    matched: false,
    reason: 'production lags main by ' + lagHours.toFixed(2) + 'h',
    lagHours: lagHours
  };
}

function writeOutput(matched) {
  const dest = process.env.GITHUB_OUTPUT;
  if (!dest) return;
  fs.appendFileSync(dest, 'matched=' + (matched ? 'true' : 'false') + '\n');
}

async function main() {
  const liveBase = String(arg('--live', 'https://transformerpath.com')).replace(/\/$/, '');
  const mainSha = arg('--main-sha', process.env.MAIN_SHA || '');
  const repo = arg('--repo', process.env.GITHUB_WORKSPACE || '.');
  const maxLagHours = Number(arg('--max-lag-hours', process.env.MAX_LAG_HOURS || '2'));
  const provUrl = liveBase + '/data/build-provenance.json?lag=' + Date.now();
  let liveSha = '';
  let liveAt = '';
  try {
    const res = await get(provUrl);
    if (res.status !== 200) {
      console.error('FAIL live provenance HTTP ' + res.status);
      writeOutput(false);
      process.exitCode = 1;
      return;
    }
    const doc = JSON.parse(res.body);
    liveSha = doc.build_commit || doc.git_head || '';
    liveAt = doc.build_at || doc.stamped_at || '';
  } catch (err) {
    console.error('FAIL live provenance unreadable: ' + err.message);
    writeOutput(false);
    process.exitCode = 1;
    return;
  }
  const behindSince = await unpublishedSince(repo, liveSha, mainSha);
  const result = evaluate({
    liveSha: liveSha,
    mainSha: mainSha,
    behindSince: behindSince,
    maxLagHours: maxLagHours,
    nowMs: Date.now()
  });
  const line = [
    result.ok ? 'PASS' : 'FAIL',
    result.matched ? 'MATCH' : 'MISMATCH',
    result.reason,
    'live=' + (liveSha || 'missing'),
    'live_at=' + (liveAt || 'missing'),
    'main=' + (mainSha || 'missing'),
    'behind_since=' + (behindSince || 'unknown')
  ].join(' ');
  console.log(line);
  writeOutput(result.matched);
  if (!result.ok) process.exitCode = 1;
}

module.exports = {
  evaluate: evaluate,
  unpublishedSince: unpublishedSince,
  firstUnpublishedCommit: firstUnpublishedCommit,
  landingTimeFromActivity: landingTimeFromActivity,
  shasMatch: shasMatch
};

if (require.main === module) {
  main().catch(function (err) {
    console.error(err);
    writeOutput(false);
    process.exitCode = 1;
  });
}
