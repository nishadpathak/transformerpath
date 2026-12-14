#!/usr/bin/env node
/* scripts/run-tests.js — reproducible local test gate (engineering E1/E2).
 *
 * Discovers every tests/*.js file (the repo has 240, only ~half wired into
 * individual CI workflows) and runs them with a per-test timeout.
 *
 * Usage:
 *   node scripts/run-tests.js              # run all, compare to baseline
 *   node scripts/run-tests.js --list       # list discovered tests
 *   node scripts/run-tests.js --only intel # substring filter
 *   node scripts/run-tests.js --jobs 4     # parallel workers (default 1)
 *   node scripts/run-tests.js --timeout 60 # per-test seconds (default 120)
 *   node scripts/run-tests.js --update-baseline
 *
 * Baseline: tests/known-failures.json lists tests that fail on a clean
 * checkout today, each with a reason. The gate passes when failures match
 * the baseline exactly: a NEW failure fails the gate, and a baseline test
 * that starts passing also fails the gate (so the baseline gets cleaned up
 * instead of rotting). Browser tests (*.browser.js) need a browser harness
 * and are excluded unless --browser is passed.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TESTS_DIR = path.join(ROOT, 'tests');
const BASELINE_PATH = path.join(TESTS_DIR, 'known-failures.json');

function parseArgs(argv) {
  const args = { jobs: 1, timeout: 120, only: null, list: false, browser: false, updateBaseline: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') args.list = true;
    else if (a === '--browser') args.browser = true;
    else if (a === '--update-baseline') args.updateBaseline = true;
    else if (a === '--only') args.only = argv[++i];
    else if (a === '--jobs') args.jobs = Math.max(1, parseInt(argv[++i], 10) || 1);
    else if (a === '--timeout') args.timeout = Math.max(1, parseInt(argv[++i], 10) || 120);
    else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  return args;
}

function discover(args) {
  return fs.readdirSync(TESTS_DIR)
    .filter((f) => f.endsWith('.js'))
    .filter((f) => args.browser || !f.endsWith('.browser.js'))
    .filter((f) => !args.only || f.includes(args.only))
    .sort();
}

function loadBaseline() {
  if (!fs.existsSync(BASELINE_PATH)) return {};
  return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
}

function runOne(file, timeoutSec) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [path.join(TESTS_DIR, file)], {
      cwd: ROOT,
      env: { ...process.env, TP_TEST_RUNNER: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutSec * 1000);
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ file, ok: false, ms: Date.now() - started, tail: String(err) });
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      const tail = out.trim().split('\n').slice(-5).join('\n');
      resolve({
        file,
        ok: code === 0,
        ms: Date.now() - started,
        tail: signal ? `killed (${signal}, timeout ${timeoutSec}s)\n${tail}` : tail,
      });
    });
  });
}

async function runAll(files, args) {
  const results = [];
  let index = 0;
  async function worker() {
    while (index < files.length) {
      const file = files[index++];
      const result = await runOne(file, args.timeout);
      results.push(result);
      console.log(`${result.ok ? 'PASS' : 'FAIL'} ${file} (${(result.ms / 1000).toFixed(1)}s)`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(args.jobs, files.length) }, worker));
  return results.sort((a, b) => a.file.localeCompare(b.file));
}

async function main() {
  const args = parseArgs(process.argv);
  const files = discover(args);
  if (args.list) {
    files.forEach((f) => console.log(f));
    console.log(`${files.length} tests discovered`);
    return;
  }
  const results = await runAll(files, args);
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);

  if (args.updateBaseline) {
    const baseline = {};
    for (const r of failed) baseline[r.file] = 'fails on clean checkout; see runner output';
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 2) + '\n');
    console.log(`baseline written: ${failed.length} known failures`);
    return;
  }

  // Baseline comparison only makes sense for a full run.
  if (args.only) {
    if (failed.length) { failed.forEach((r) => console.log(`\n--- ${r.file}\n${r.tail}`)); process.exit(1); }
    return;
  }
  const baseline = loadBaseline();
  const newFailures = failed.filter((r) => !(r.file in baseline));
  const fixed = Object.keys(baseline).filter((f) => files.includes(f) && !failed.some((r) => r.file === f));
  for (const r of newFailures) console.log(`\nNEW FAILURE ${r.file}\n${r.tail}`);
  for (const f of fixed) console.log(`\nBASELINE STALE ${f} now passes — remove it from tests/known-failures.json`);
  if (newFailures.length || fixed.length) process.exit(1);
  console.log(`gate green: failures match baseline (${failed.length} known)`);
}

main().catch((err) => { console.error(err); process.exit(2); });
