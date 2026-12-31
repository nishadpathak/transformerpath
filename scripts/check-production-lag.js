#!/usr/bin/env node
/* Compare live production provenance with the main HEAD commit.
 *
 * Release Guardian only checks that the live site is reachable. A failed
 * Netlify production build can leave an older commit published for many
 * hours while that check still passes. This script fails when production
 * is serving a different commit than main and that main commit is older
 * than the lag budget.
 *
 * Usage:
 *   node scripts/check-production-lag.js --live https://transformerpath.com \
 *     --main-sha <sha> --main-at <iso> [--max-lag-hours 2]
 */
'use strict';

const https = require('https');
const http = require('http');
const { URL } = require('url');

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

function evaluate(input) {
  const liveSha = normalizeSha(input.liveSha);
  const mainSha = normalizeSha(input.mainSha);
  const maxLagHours = Number(input.maxLagHours);
  const now = Number(input.nowMs);
  const mainAt = Date.parse(input.mainAt);
  if (!liveSha) {
    return { ok: false, reason: 'live build_commit missing', lagHours: null };
  }
  if (!mainSha) {
    return { ok: false, reason: 'main sha missing', lagHours: null };
  }
  if (liveSha === mainSha || liveSha.indexOf(mainSha) === 0 || mainSha.indexOf(liveSha) === 0) {
    return { ok: true, reason: 'live commit matches main', lagHours: 0 };
  }
  if (!Number.isFinite(mainAt)) {
    return { ok: false, reason: 'main commit time missing', lagHours: null };
  }
  const lagHours = (now - mainAt) / 3600000;
  if (lagHours <= maxLagHours) {
    return {
      ok: true,
      reason: 'main is newer than live, still inside the ' + maxLagHours + 'h publish window',
      lagHours: lagHours
    };
  }
  return {
    ok: false,
    reason: 'production lags main by ' + lagHours.toFixed(2) + 'h',
    lagHours: lagHours
  };
}

async function main() {
  const liveBase = String(arg('--live', 'https://transformerpath.com')).replace(/\/$/, '');
  const mainSha = arg('--main-sha', process.env.MAIN_SHA || '');
  const mainAt = arg('--main-at', process.env.MAIN_AT || '');
  const maxLagHours = Number(arg('--max-lag-hours', process.env.MAX_LAG_HOURS || '2'));
  const provUrl = liveBase + '/data/build-provenance.json?lag=' + Date.now();
  let liveSha = '';
  let liveAt = '';
  try {
    const res = await get(provUrl);
    if (res.status !== 200) {
      console.error('FAIL live provenance HTTP ' + res.status);
      process.exitCode = 1;
      return;
    }
    const doc = JSON.parse(res.body);
    liveSha = doc.build_commit || doc.git_head || '';
    liveAt = doc.build_at || doc.stamped_at || '';
  } catch (err) {
    console.error('FAIL live provenance unreadable: ' + err.message);
    process.exitCode = 1;
    return;
  }
  const result = evaluate({
    liveSha: liveSha,
    mainSha: mainSha,
    mainAt: mainAt,
    maxLagHours: maxLagHours,
    nowMs: Date.now()
  });
  const line = [
    result.ok ? 'PASS' : 'FAIL',
    result.reason,
    'live=' + (liveSha || 'missing'),
    'live_at=' + (liveAt || 'missing'),
    'main=' + (mainSha || 'missing'),
    'main_at=' + (mainAt || 'missing')
  ].join(' ');
  console.log(line);
  if (!result.ok) process.exitCode = 1;
}

module.exports = { evaluate: evaluate };

if (require.main === module) {
  main().catch(function (err) {
    console.error(err);
    process.exitCode = 1;
  });
}
