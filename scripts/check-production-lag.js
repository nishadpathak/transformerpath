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

/* When production first fell behind: the oldest main commit that is not
 * already contained in the live commit. A later main commit must not
 * restart the publish window. */
function unpublishedSince(repo, liveSha, mainSha) {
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
  let first = '';
  try {
    first = git(repo, ['rev-list', '--reverse', base + '..' + main]).split('\n').filter(Boolean)[0] || '';
  } catch (e) {
    return '';
  }
  if (!first) return '';
  try {
    return git(repo, ['log', '-1', '--format=%cI', first]);
  } catch (e) {
    return '';
  }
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
  const behindSince = unpublishedSince(repo, liveSha, mainSha);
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

module.exports = { evaluate: evaluate, unpublishedSince: unpublishedSince, shasMatch: shasMatch };

if (require.main === module) {
  main().catch(function (err) {
    console.error(err);
    writeOutput(false);
    process.exitCode = 1;
  });
}
