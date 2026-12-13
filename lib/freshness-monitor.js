#!/usr/bin/env node
/* lib/freshness-monitor.js — freshness monitoring for the three clocks that
 * decide whether TransformerPath is actually current, as opposed to merely
 * rebuilt:
 *
 *   intel        newest validated CONTENT date (lib/intel-status.js clock).
 *                Never build time, never a future event/tender-close date —
 *                data/intel.json contains date_iso values in the future.
 *   tenders      newest last_verified across data/tenders.json (when a
 *                tender was last checked against its source), with the
 *                newest publication_date reported alongside. The file's
 *                updated/generated_at build stamp is reported, never counted.
 *   source_check newest last_checked / last_checked_at across the source
 *                registries. Coverage (checked vs never-checked) is reported
 *                but does not set severity: the registries legitimately hold
 *                BLOCKED_AUTH / NEEDS_ADAPTER sources that cannot be probed.
 *
 * Severity is age in whole UTC calendar days against per-check thresholds:
 *   age <= warnDays            ok
 *   warnDays < age <= critical warn
 *   age > criticalDays         critical
 * Missing, unparseable or future-dated signals are critical, never ok:
 * a monitor that cannot see its clock must alert, not pass.
 *
 * Pure evaluation (evaluateFreshness) is separated from disk collection
 * (collectSignals / monitorFreshness) so thresholds are unit-testable with
 * an injected clock. CLI: scripts/check-freshness.js.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { computeIntelStatus } = require('./intel-status');

const DAY_MS = 86400000;

/* Rationale: Intel is a twice-daily programme, so >2d without a newer
 * sourced item is already a missed cycle and >7d matches the existing
 * REFRESH DELAYED -> coverage-delayed boundary in lib/intel-freshness.js.
 * Source probes run with the same cadence. Tender verification is a
 * maintained (not daily) surface: warn after a week, critical after two. */
const DEFAULT_THRESHOLDS = {
  intel: { warnDays: 2, criticalDays: 7 },
  tenders: { warnDays: 7, criticalDays: 14 },
  source_check: { warnDays: 2, criticalDays: 7 }
};

const ACTIONS = {
  intel: 'Run the next Intel cycle / check why no newer sourced item published; do not rebuild to mint freshness.',
  tenders: 'Re-verify open tenders against their official sources and refresh last_verified.',
  source_check: 'Probe the registered sources (or record why they are blocked) so last_checked advances.'
};

function dayIso(value) {
  if (!value) return null;
  const s = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + 'T00:00:00Z');
  if (isNaN(t)) return null;
  // Reject impossible dates Date.parse would roll over (e.g. 2026-02-31).
  return new Date(t).toISOString().slice(0, 10) === s ? s : null;
}

function ageDays(latestIso, now) {
  const today = now.toISOString().slice(0, 10);
  return Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(latestIso + 'T00:00:00Z')) / DAY_MS);
}

function newestDay(values) {
  let best = null;
  (values || []).forEach(function (v) {
    const d = dayIso(v);
    if (d && (!best || d > best)) best = d;
  });
  return best;
}

function mergeThresholds(overrides) {
  const out = {};
  Object.keys(DEFAULT_THRESHOLDS).forEach(function (id) {
    out[id] = Object.assign({}, DEFAULT_THRESHOLDS[id], (overrides && overrides[id]) || {});
    ['warnDays', 'criticalDays'].forEach(function (k) {
      if (!Number.isFinite(out[id][k]) || out[id][k] < 0) {
        throw new Error('invalid threshold ' + id + '.' + k + ': ' + out[id][k]);
      }
    });
    if (out[id].criticalDays < out[id].warnDays) {
      throw new Error('invalid thresholds for ' + id + ': criticalDays < warnDays');
    }
  });
  return out;
}

/**
 * Evaluate already-collected signals.
 * @param {object} signals {intel:{latest_at,source,detail}, tenders:{...},
 *   source_check:{...}} — latest_at is a YYYY-MM-DD day or null.
 * @param {object} [opts] {now: Date|string, thresholds: per-check overrides}
 * @returns alert payload (also the CLI --json output shape).
 */
function evaluateFreshness(signals, opts) {
  opts = opts || {};
  const now = opts.now ? new Date(opts.now) : new Date();
  if (isNaN(now.getTime())) throw new Error('invalid now: ' + opts.now);
  const thresholds = mergeThresholds(opts.thresholds);
  signals = signals || {};

  const checks = Object.keys(DEFAULT_THRESHOLDS).map(function (id) {
    const signal = signals[id] || {};
    const latest = dayIso(signal.latest_at);
    const t = thresholds[id];
    let status = 'ok';
    let reason = 'within_threshold';
    let age = null;
    if (!latest) {
      status = 'critical';
      reason = signal.error ? 'signal_unavailable' : 'no_validated_date';
    } else {
      age = ageDays(latest, now);
      if (age < 0) { status = 'critical'; reason = 'future_date_rejected'; }
      else if (age > t.criticalDays) { status = 'critical'; reason = 'age_exceeds_critical'; }
      else if (age > t.warnDays) { status = 'warn'; reason = 'age_exceeds_warn'; }
    }
    return {
      id: id,
      label: signal.label || id,
      status: status,
      reason: reason,
      latest_at: latest,
      age_days: age,
      thresholds: { warn_days: t.warnDays, critical_days: t.criticalDays },
      source: signal.source || null,
      detail: signal.detail || {},
      error: signal.error || null
    };
  });

  const alerts = checks.filter(function (c) { return c.status !== 'ok'; }).map(function (c) {
    const limit = c.status === 'critical' ? c.thresholds.critical_days : c.thresholds.warn_days;
    return {
      severity: c.status,
      check_id: c.id,
      message: c.latest_at
        ? c.label + ' latest is ' + c.latest_at + ' (' + c.age_days + 'd old, ' +
          c.status + ' threshold ' + limit + 'd)'
        : c.label + ' has no validated date (' + c.reason + ')',
      latest_at: c.latest_at,
      age_days: c.age_days,
      threshold_days: limit,
      reason: c.reason,
      action: ACTIONS[c.id]
    };
  });

  const status = checks.some(function (c) { return c.status === 'critical'; }) ? 'critical'
    : checks.some(function (c) { return c.status === 'warn'; }) ? 'warn' : 'ok';

  return {
    schema: 'tp.freshness-alert.v1',
    generated_at: now.toISOString(),
    status: status,
    exit_code: status === 'critical' ? 2 : status === 'warn' ? 1 : 0,
    checks: checks,
    alerts: alerts,
    summary: {
      ok: checks.filter(function (c) { return c.status === 'ok'; }).length,
      warn: checks.filter(function (c) { return c.status === 'warn'; }).length,
      critical: checks.filter(function (c) { return c.status === 'critical'; }).length
    }
  };
}

function readJsonFile(root, rel) {
  const abs = path.join(root, rel);
  try {
    return { data: JSON.parse(fs.readFileSync(abs, 'utf8')), error: null };
  } catch (e) {
    return { data: null, error: rel + ': ' + (e.code === 'ENOENT' ? 'missing' : e.message) };
  }
}

/** Collect the three signals from a repo root. Never throws on bad data:
 *  an unreadable dataset becomes a critical signal, not a crashed monitor. */
function collectSignals(root, opts) {
  opts = opts || {};
  const now = opts.now ? new Date(opts.now) : new Date();

  const feed = readJsonFile(root, 'data/intel-feed-ui.json');
  const intel = readJsonFile(root, 'data/intel.json');
  const gcc = readJsonFile(root, 'data/gcc-discovery-candidates.json');
  const adapters = readJsonFile(root, 'data/gcc-adapter-report.json');
  const intelStatus = computeIntelStatus({
    now: now,
    feed: feed.data || {},
    intel: intel.data || {},
    gcc: gcc.data || {},
    adapters: adapters.data || {}
  });

  const tendersFile = readJsonFile(root, 'data/tenders.json');
  const tenderRows = tendersFile.data && Array.isArray(tendersFile.data.tenders)
    ? tendersFile.data.tenders : [];

  const registries = [
    { rel: 'data/gcc-source-registry.json', checkedKeys: ['last_checked', 'last_checked_at'] },
    { rel: 'data/source-registry.json', checkedKeys: ['last_checked_at', 'last_checked'] }
  ];
  const checkDays = [];
  let sourcesTotal = 0;
  let sourcesChecked = 0;
  const registryErrors = [];
  registries.forEach(function (reg) {
    const file = readJsonFile(root, reg.rel);
    if (file.error) { registryErrors.push(file.error); return; }
    const rows = Array.isArray(file.data.sources) ? file.data.sources : [];
    rows.forEach(function (row) {
      sourcesTotal++;
      const day = newestDay(reg.checkedKeys.map(function (k) { return row && row[k]; }));
      if (day) { sourcesChecked++; checkDays.push(day); }
    });
  });
  // The canonical freshness/intel-status stamps are source-check evidence too.
  const freshnessFile = readJsonFile(root, 'data/freshness.json');
  if (freshnessFile.data && freshnessFile.data.latest_source_checked_at) {
    checkDays.push(freshnessFile.data.latest_source_checked_at);
  }
  if (intelStatus.latest_source_checked_at) checkDays.push(intelStatus.latest_source_checked_at);

  return {
    intel: {
      label: 'Intel content',
      latest_at: intelStatus.latest_source_iso,
      source: 'lib/intel-status.js over data/intel-feed-ui.json + data/intel.json + GCC candidates',
      detail: { public_status: intelStatus.status, public_status_reason: intelStatus.reason },
      error: (!intelStatus.latest_source_iso && (feed.error || intel.error))
        ? [feed.error, intel.error].filter(Boolean).join('; ') : null
    },
    tenders: {
      label: 'Tender verification',
      latest_at: newestDay(tenderRows.map(function (t) { return t && t.last_verified; })),
      source: 'data/tenders.json tenders[].last_verified',
      detail: {
        tenders_total: tenderRows.length,
        latest_publication_date: newestDay(tenderRows.map(function (t) {
          return t && (t.publication_date || t.date_found);
        })),
        // Build stamp, reported for context only; it never sets severity.
        dataset_updated: tendersFile.data ? (tendersFile.data.updated || null) : null
      },
      error: tendersFile.error
    },
    source_check: {
      label: 'Source check',
      latest_at: newestDay(checkDays),
      source: 'data/gcc-source-registry.json + data/source-registry.json last_checked*',
      detail: {
        sources_total: sourcesTotal,
        sources_checked: sourcesChecked,
        sources_never_checked: sourcesTotal - sourcesChecked
      },
      error: registryErrors.length && !checkDays.length ? registryErrors.join('; ') : null
    }
  };
}

function monitorFreshness(opts) {
  opts = opts || {};
  const root = opts.root || path.join(__dirname, '..');
  const signals = opts.signals || collectSignals(root, opts);
  return evaluateFreshness(signals, opts);
}

module.exports = {
  DEFAULT_THRESHOLDS: DEFAULT_THRESHOLDS,
  dayIso: dayIso,
  ageDays: ageDays,
  newestDay: newestDay,
  evaluateFreshness: evaluateFreshness,
  collectSignals: collectSignals,
  monitorFreshness: monitorFreshness
};
