#!/usr/bin/env node
/* tests/system-design-freshness-cache.test.js — freshness monitoring +
 * cache-header audit.
 *
 * Freshness: threshold boundaries, missing/future signals, alert payload,
 * CLI exit codes, and disk collection against a synthetic repo (never the
 * wall clock or the live corpus, so the test cannot rot as data ages).
 * Cache: netlify.toml and _headers must carry identical Cache-Control
 * policy, HTML/freshness clocks revalidate, Intel/Tenders/data JSON get a
 * short TTL, and immutable is confined to content-hash-stamped CSS/JS.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const monitor = require('../lib/freshness-monitor');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}
const ROOT = path.join(__dirname, '..');
const NOW = '2026-12-13T12:00:00Z';

function signals(intel, tenders, source) {
  return {
    intel: { label: 'Intel content', latest_at: intel },
    tenders: { label: 'Tender verification', latest_at: tenders },
    source_check: { label: 'Source check', latest_at: source }
  };
}
function byId(report, id) { return report.checks.find((c) => c.id === id); }

console.log('=== FRESHNESS MONITOR ===');
// Boundaries: age == warnDays is ok, warnDays+1 warns, == criticalDays
// still warns, criticalDays+1 is critical. Intel/source: 2/7, tenders: 7/14.
let r = monitor.evaluateFreshness(signals('2026-12-11', '2026-12-06', '2026-12-11'), { now: NOW });
check('age at warn threshold is ok (intel 2d, tenders 7d, source 2d)',
  r.status === 'ok' && r.exit_code === 0 && r.alerts.length === 0, JSON.stringify(r.summary));
check('ages are whole UTC days', byId(r, 'intel').age_days === 2 && byId(r, 'tenders').age_days === 7);

r = monitor.evaluateFreshness(signals('2026-12-10', '2026-12-05', '2026-12-10'), { now: NOW });
check('age past warn threshold warns with exit 1',
  r.status === 'warn' && r.exit_code === 1 && r.alerts.length === 3);
check('alert payload carries severity, age, threshold and action',
  r.schema === 'tp.freshness-alert.v1' &&
  r.alerts.every((a) => a.severity === 'warn' && a.age_days > a.threshold_days && a.action && a.message));

r = monitor.evaluateFreshness(signals('2026-12-06', '2026-11-29', '2026-12-06'), { now: NOW });
check('age at critical threshold still warns (intel/source 7d, tenders 14d)',
  r.status === 'warn' && r.checks.every((c) => c.status === 'warn'));

r = monitor.evaluateFreshness(signals('2026-12-05', '2026-11-28', '2026-12-13'), { now: NOW });
check('age past critical threshold is critical with exit 2',
  r.status === 'critical' && r.exit_code === 2 &&
  byId(r, 'intel').status === 'critical' && byId(r, 'tenders').status === 'critical' &&
  byId(r, 'source_check').status === 'ok');
check('summary counts severities', r.summary.critical === 2 && r.summary.ok === 1 && r.summary.warn === 0);

r = monitor.evaluateFreshness(signals(null, 'not-a-date', '2026-12-31'), { now: NOW });
check('missing, unparseable and future dates are critical, never ok',
  r.status === 'critical' && r.checks.every((c) => c.status === 'critical') &&
  byId(r, 'intel').reason === 'no_validated_date' &&
  byId(r, 'source_check').reason === 'future_date_rejected');
check('impossible calendar date is rejected', monitor.dayIso('2026-02-31') === null);

r = monitor.evaluateFreshness(signals('2026-12-01', '2026-12-13', '2026-12-13'),
  { now: NOW, thresholds: { intel: { warnDays: 30, criticalDays: 60 } } });
check('threshold overrides apply per check', byId(r, 'intel').status === 'ok' && r.status === 'ok');
let threw = false;
try { monitor.evaluateFreshness(signals(null, null, null), { thresholds: { intel: { warnDays: 9, criticalDays: 1 } } }); }
catch (e) { threw = true; }
check('criticalDays < warnDays is rejected', threw);

// ── Disk collection on a synthetic repo ────────────────────────────────────
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-freshness-'));
fs.mkdirSync(path.join(tmp, 'data'));
function writeJson(rel, obj) { fs.writeFileSync(path.join(tmp, rel), JSON.stringify(obj)); }
writeJson('data/intel-feed-ui.json', { honesty: { latest_source_iso: '2026-12-10' }, posts: [] });
writeJson('data/intel.json', { refresh_meta: { newest_validated_content_date: '2026-12-09' } });
// A future candidate date must not mint freshness; its check stamp counts.
writeJson('data/gcc-discovery-candidates.json', {
  candidates: [{ dates: { publication_date: '2026-12-31', source_checked_at: '2026-12-11' } }]
});
writeJson('data/gcc-adapter-report.json', { generated_at: '2026-12-10T00:00:00Z' });
writeJson('data/tenders.json', {
  updated: '2026-12-13',
  tenders: [
    { last_verified: '2026-12-01', publication_date: '2026-11-20' },
    { last_verified: '2026-12-06', publication_date: '2026-12-03' }
  ]
});
writeJson('data/gcc-source-registry.json', {
  sources: [{ source_id: 'a', last_checked: '2026-12-11' }, { source_id: 'b', last_checked: null }]
});
writeJson('data/source-registry.json', {
  sources: [{ source_id: 'c', last_checked_at: '2026-12-08' }, { source_id: 'd', last_checked_at: null }]
});
writeJson('data/freshness.json', { latest_source_checked_at: '2026-12-11' });

const collected = monitor.monitorFreshness({ root: tmp, now: NOW });
check('collect: intel uses newest validated content date, not the future candidate',
  byId(collected, 'intel').latest_at === '2026-12-10' && byId(collected, 'intel').status === 'warn');
check('collect: tenders use newest last_verified, build stamp not counted',
  byId(collected, 'tenders').latest_at === '2026-12-06' &&
  byId(collected, 'tenders').detail.latest_publication_date === '2026-12-03' &&
  byId(collected, 'tenders').detail.dataset_updated === '2026-12-13');
check('collect: source check spans both registries with coverage reported',
  byId(collected, 'source_check').latest_at === '2026-12-11' &&
  byId(collected, 'source_check').detail.sources_checked === 2 &&
  byId(collected, 'source_check').detail.sources_never_checked === 2);

const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-freshness-empty-'));
const missing = monitor.monitorFreshness({ root: empty, now: NOW });
check('collect: missing datasets are critical, not a crash or a pass',
  missing.status === 'critical' && missing.exit_code === 2 &&
  byId(missing, 'tenders').error.includes('missing'));

// ── CLI exit codes ─────────────────────────────────────────────────────────
function cli(args) {
  return spawnSync(process.execPath, [path.join(ROOT, 'scripts/check-freshness.js')].concat(args),
    { cwd: ROOT, encoding: 'utf8' });
}
let run = cli(['--root', tmp, '--now', NOW, '--json']);
let payload = null;
try { payload = JSON.parse(run.stdout); } catch (e) { /* checked below */ }
check('CLI --json emits the alert payload and exits 1 on warn',
  run.status === 1 && payload && payload.schema === 'tp.freshness-alert.v1' && payload.status === 'warn',
  'exit=' + run.status);
run = cli(['--root', tmp, '--now', '2026-12-11T12:00:00Z']);
check('CLI exits 0 when every clock is within threshold', run.status === 0, run.stdout + run.stderr);
run = cli(['--root', empty, '--now', NOW]);
check('CLI exits 2 on critical and prints alerts', run.status === 2 && run.stdout.includes('ALERT critical'));
run = cli(['--bogus']);
check('CLI exits 3 on bad arguments', run.status === 3);
run = cli(['--root', path.join(tmp, 'does-not-exist')]);
check('CLI exits 3 on an unreadable root', run.status === 3);
run = cli(['--root', tmp, '--now', NOW, '--intel-warn', '30', '--intel-critical', '60']);
check('CLI threshold flags can clear a warn', run.status === 0, run.stdout);

console.log('=== CACHE HEADERS ===');
function tomlCacheRules() {
  const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  const rules = [];
  const re = /for = "([^"]+)"\s*\n\s*\[headers\.values\]([\s\S]*?)(?=\n\[\[|\n# |$)/g;
  let m;
  while ((m = re.exec(toml))) {
    const cc = /Cache-Control = "([^"]+)"/.exec(m[2]);
    if (cc) rules.push({ pattern: m[1], value: cc[1] });
  }
  return rules;
}
function headersFileCacheRules() {
  const text = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
  const rules = [];
  let current = null;
  text.split('\n').forEach((line) => {
    if (/^\//.test(line)) current = line.trim();
    const cc = /^\s+Cache-Control:\s*(.+)$/.exec(line);
    if (cc && current) rules.push({ pattern: current, value: cc[1].trim() });
  });
  return rules;
}
const tomlRules = tomlCacheRules();
const fileRules = headersFileCacheRules();
const toMap = (rules) => Object.fromEntries(rules.map((r) => [r.pattern, r.value]));
check('netlify.toml and _headers carry identical Cache-Control policy',
  JSON.stringify(toMap(tomlRules)) === JSON.stringify(toMap(fileRules)),
  'toml=' + tomlRules.length + ' _headers=' + fileRules.length);
const policy = toMap(tomlRules);
const REVALIDATE = 'public, max-age=0, must-revalidate';
check('HTML revalidates (root, top-level and nested)',
  policy['/'] === REVALIDATE && policy['/*.html'] === REVALIDATE && policy['/**/*.html'] === REVALIDATE);
check('Intel and Tenders HTML get a 5-minute TTL',
  ['/intel.html', '/tenders.html', '/tenders/*'].every((p) => policy[p] === 'public, max-age=300, stale-while-revalidate=60'));
check('data JSON gets a short TTL, freshness clocks revalidate',
  policy['/data/*.json'] === 'public, max-age=300, stale-while-revalidate=3600' &&
  ['/data/freshness.json', '/data/intel-status.json', '/data/site-stats.json', '/data/build-provenance.json', '/build.json']
    .every((p) => policy[p] === REVALIDATE));
check('service worker and manifest revalidate',
  policy['/sw.js'] === REVALIDATE && policy['/manifest.webmanifest'] === REVALIDATE);
const immutable = tomlRules.filter((r) => r.value.includes('immutable')).map((r) => r.pattern).sort();
check('immutable is confined to hash-stamped CSS/JS asset paths',
  JSON.stringify(immutable) === JSON.stringify(
    ['/**/*.css', '/**/*.js', '/*.css', '/*.js', '/js/*', '/vendor/*', '/viz/*'].sort()),
  immutable.join(','));
check('unhashed images/fonts are week-long, never immutable',
  ['/**/*.png', '/**/*.jpg', '/**/*.svg', '/**/*.woff2']
    .every((p) => policy[p] === 'public, max-age=604800, stale-while-revalidate=86400'));
function orderOf(rules, pattern) { return rules.findIndex((r) => r.pattern === pattern); }
check('specific overrides come after general rules (toml and _headers)',
  [tomlRules, fileRules].every((rules) =>
    orderOf(rules, '/sw.js') > orderOf(rules, '/**/*.js') &&
    orderOf(rules, '/data/freshness.json') > orderOf(rules, '/data/*.json') &&
    orderOf(rules, '/intel.html') > orderOf(rules, '/*.html') &&
    orderOf(rules, '/manifest.webmanifest') > orderOf(rules, '/**/*.js')));
const stamper = fs.readFileSync(path.join(ROOT, 'scripts/stamp-static-cache.js'), 'utf8');
check('immutable precondition holds: stamper content-hashes CSS/JS, skips sw.js',
  stamper.includes("createHash('sha256')") && stamper.includes('?v=') &&
  stamper.includes("path.basename(abs) === 'sw.js'"));

fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(empty, { recursive: true, force: true });

if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
console.log('All freshness + cache checks passed');
