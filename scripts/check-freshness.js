#!/usr/bin/env node
/* scripts/check-freshness.js — CLI over lib/freshness-monitor.js.
 *
 * Reports the age of the latest Intel content, tender verification and
 * source check against stale thresholds, and emits an alert payload a
 * scheduler/notifier can consume verbatim (--json).
 *
 * Usage:
 *   node scripts/check-freshness.js [--json] [--now <ISO>] [--root <dir>]
 *     [--intel-warn <days>] [--intel-critical <days>]
 *     [--tenders-warn <days>] [--tenders-critical <days>]
 *     [--source-check-warn <days>] [--source-check-critical <days>]
 *
 * Exit codes:
 *   0  all checks within warn thresholds
 *   1  at least one check past its warn threshold (none critical)
 *   2  at least one check critical: past critical threshold, missing,
 *      unparseable or future-dated
 *   3  operational error (bad arguments / unreadable root) — the monitor
 *      itself could not run, which must not look like "fresh" or "stale"
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { monitorFreshness } = require('../lib/freshness-monitor');

const THRESHOLD_FLAGS = {
  '--intel-warn': ['intel', 'warnDays'],
  '--intel-critical': ['intel', 'criticalDays'],
  '--tenders-warn': ['tenders', 'warnDays'],
  '--tenders-critical': ['tenders', 'criticalDays'],
  '--source-check-warn': ['source_check', 'warnDays'],
  '--source-check-critical': ['source_check', 'criticalDays']
};

function parseArgs(argv) {
  const args = { json: false, now: null, root: path.join(__dirname, '..'), thresholds: {} };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--now') args.now = argv[++i];
    else if (a === '--root') args.root = argv[++i];
    else if (THRESHOLD_FLAGS[a]) {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value) || value < 0) throw new Error(a + ' needs a non-negative number of days');
      const target = THRESHOLD_FLAGS[a];
      args.thresholds[target[0]] = args.thresholds[target[0]] || {};
      args.thresholds[target[0]][target[1]] = value;
    } else {
      throw new Error('unknown argument: ' + a);
    }
  }
  if (args.now && isNaN(new Date(args.now).getTime())) throw new Error('--now is not a valid date: ' + args.now);
  if (!args.root) throw new Error('--root needs a directory');
  return args;
}

function printHuman(report) {
  console.log('Freshness monitor — ' + report.status.toUpperCase() + ' (' + report.generated_at + ')');
  report.checks.forEach(function (c) {
    const age = c.age_days == null ? 'age unknown' : c.age_days + 'd old';
    console.log(
      '  [' + c.status.toUpperCase() + '] ' + c.label + ': latest ' +
      (c.latest_at || 'none') + ', ' + age +
      ' (warn >' + c.thresholds.warn_days + 'd, critical >' + c.thresholds.critical_days + 'd)' +
      (c.error ? ' — ' + c.error : '')
    );
    const d = c.detail || {};
    if (c.id === 'tenders') {
      console.log('         tenders=' + d.tenders_total +
        ' latest_publication=' + (d.latest_publication_date || 'none') +
        ' dataset_updated=' + (d.dataset_updated || 'none') + ' (build stamp, not counted)');
    }
    if (c.id === 'source_check') {
      console.log('         sources checked ' + d.sources_checked + '/' + d.sources_total +
        ' (' + d.sources_never_checked + ' never checked; coverage is reported, not gated)');
    }
  });
  report.alerts.forEach(function (a) {
    console.log('  ALERT ' + a.severity + ' ' + a.check_id + ': ' + a.message);
    console.log('        action: ' + a.action);
  });
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv);
    if (args.help) {
      console.log('Usage: node scripts/check-freshness.js [--json] [--now <ISO>] [--root <dir>] [--<check>-warn <days>] [--<check>-critical <days>]');
      console.log('Exit codes: 0 ok, 1 warn, 2 critical, 3 operational error');
      return 0;
    }
    if (!fs.existsSync(args.root) || !fs.statSync(args.root).isDirectory()) {
      throw new Error('root is not a directory: ' + args.root);
    }
    const report = monitorFreshness({
      root: args.root,
      now: args.now || undefined,
      thresholds: args.thresholds
    });
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else printHuman(report);
    return report.exit_code;
  } catch (e) {
    console.error('check-freshness: ' + e.message);
    return 3;
  }
}

if (require.main === module) process.exit(main());

module.exports = { parseArgs: parseArgs };
