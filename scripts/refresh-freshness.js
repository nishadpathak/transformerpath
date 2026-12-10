#!/usr/bin/env node
/* scripts/refresh-freshness.js — daily date-driven freshness refresh.
 *
 * Recomputes everything that goes stale purely because the calendar moved,
 * from the canonical datasets (nothing is invented; see
 * lib/freshness-refresh.js for the honesty rules):
 *   1. data/events.json        past confirmed events -> lifecycle COMPLETED
 *   2. data/tenders.json       OPEN/CLOSING_SOON reclassified by deadline
 *                              (expired rows leave the open count), stats
 *                              block + updated stamp refreshed
 *   3. data/intel.json, data/intel-news.json, data/intel-categories.json
 *                              isNew cleared once an item is 7+ days old
 *   4. data/site-stats.json    date-sensitive counters recomputed, updated
 *                              set to the refresh day; data/config.json
 *                              counters mirror kept in lockstep; no-JS
 *                              [data-stat] fallbacks + "data as of" lines
 *                              stamped on the same pages build-site-stats.js
 *                              stamps, so a standalone run cannot leave the
 *                              HTML contradicting site-stats.json.
 *
 * Wiring: the Netlify build chain runs this before build-intel-news.js (so
 * cleared isNew flags are what gets injected) and therefore before
 * build-tenders.js / build-events.js / build-site-stats.js, which rebuild
 * their surfaces from the refreshed data. functions/daily-rebuild.js already
 * triggers that build daily at 06:00 UTC, so the published site rolls over
 * daily without a commit. What this does NOT do: commit refreshed data back
 * to git — that needs a scheduled CI job with workflow permission (see the
 * freshness-automation PR notes); until then a clean checkout drifts again
 * as dates pass, which tests/freshness-refresh.test.js detects as of
 * site-stats.updated.
 *
 * Usage:
 *   node scripts/refresh-freshness.js              # refresh as of today (Asia/Dubai)
 *   node scripts/refresh-freshness.js --dry-run    # report only
 *   node scripts/refresh-freshness.js --check      # exit 1 if a refresh is due
 *   node scripts/refresh-freshness.js --date 2026-12-10 [--now 2026-12-10T12:00:00Z]
 * Date may also come from TP_FRESHNESS_DATE. A future --date is refused for
 * writes: stamping counts "as of" a day that has not happened would be faking.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { platformToday } = require('../lib/event-status');
const freshness = require('../lib/freshness-refresh');
const stampAsOf = require('../lib/data-as-of').stampHtml;

const ROOT = path.join(__dirname, '..');
const STAT_HTML = ['index.html', 'directory.html', 'pricing.html', 'intel.html', 'intel-pro.html', 'tenders.html', 'awards.html'];

function parseArgs(argv) {
  const args = { date: process.env.TP_FRESHNESS_DATE || null, now: null, dryRun: false, check: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--check') { args.check = true; args.dryRun = true; }
    else if (a === '--date') args.date = argv[++i];
    else if (a === '--now') args.now = argv[++i];
    else { console.error('unknown argument: ' + a); process.exit(2); }
  }
  return args;
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}
/* Preserve each file's existing trailing-newline convention so a refresh
 * diff shows only the records that actually changed. */
function writeJson(rel, data, report) {
  const file = path.join(ROOT, rel);
  const before = fs.readFileSync(file, 'utf8');
  const after = JSON.stringify(data, null, 2) + (before.endsWith('\n') ? '\n' : '');
  if (after !== before) {
    report.filesChanged.push(rel);
    if (!report.dryRun) fs.writeFileSync(file, after);
  }
}

function main() {
  const args = parseArgs(process.argv);
  const today = args.date || platformToday();
  if (!freshness.isDay(today)) {
    console.error('refresh-freshness: --date must be a real YYYY-MM-DD day, got ' + today);
    process.exit(2);
  }
  if (!args.dryRun && today > platformToday()) {
    console.error('refresh-freshness: refusing to write counts as of future date ' + today);
    process.exit(2);
  }
  const nowMs = args.now ? Date.parse(args.now)
    : args.date ? Date.parse(today + 'T12:00:00Z')
    : Date.now();
  if (Number.isNaN(nowMs)) {
    console.error('refresh-freshness: --now must be an ISO instant, got ' + args.now);
    process.exit(2);
  }

  const report = { dryRun: args.dryRun, filesChanged: [] };

  // 1. Events lifecycle.
  const events = readJson('data/events.json');
  const evReport = freshness.rollPastEvents(events, today);
  if (evReport.changed.length) writeJson('data/events.json', events, report);

  // 2. Tender open/closing/closed by published deadline.
  const tenderDoc = readJson('data/tenders.json');
  const tenders = tenderDoc.tenders || [];
  const tReport = freshness.expireTenders(tenders, nowMs);
  if (tReport.changed.length) {
    tenderDoc.updated = today;
    tenderDoc.stats = Object.assign({}, tenderDoc.stats, {
      generated_at: new Date(nowMs).toISOString(),
      total: tenders.length,
      by_status: tenders.reduce((m, t) => { m[t.status] = (m[t.status] || 0) + 1; return m; }, {}),
    });
    writeJson('data/tenders.json', tenderDoc, report);
  }

  // 3. Stale intel isNew flags, in every committed copy of the feed.
  const intel = readJson('data/intel.json');
  let intelCleared = 0;
  Object.keys(intel).forEach((region) => {
    if (intel[region] && Array.isArray(intel[region].items)) {
      intelCleared += freshness.clearStaleIsNew(intel[region].items, today).cleared;
    }
  });
  if (intelCleared) writeJson('data/intel.json', intel, report);

  const intelNews = readJson('data/intel-news.json');
  const newsCleared = freshness.clearStaleIsNew(intelNews, today).cleared;
  if (newsCleared) writeJson('data/intel-news.json', intelNews, report);

  let categoriesCleared = 0;
  try {
    const categories = readJson('data/intel-categories.json');
    categoriesCleared = freshness.clearStaleIsNew(categories.items || [], today).cleared;
    if (categoriesCleared) writeJson('data/intel-categories.json', categories, report);
  } catch (e) { /* generated by build-intel-categories.js; absence is fine */ }

  // 4. Site-stats counters + config mirror + HTML fallbacks.
  const counts = freshness.recomputeCounts(events, tenders, today);
  const stats = readJson('data/site-stats.json');
  const countsChanged = Object.keys(counts).filter((k) => stats[k] !== counts[k]);
  Object.assign(stats, counts);
  const updatedChanged = stats.updated !== today;
  stats.updated = today;
  if (countsChanged.length || updatedChanged) writeJson('data/site-stats.json', stats, report);

  try {
    const cfg = readJson('data/config.json');
    cfg.counters = Object.assign({}, cfg.counters, {
      events: counts.events,
      upcomingEvents: counts.upcomingEvents,
      tenders: counts.tenders,
    });
    writeJson('data/config.json', cfg, report);
  } catch (e) { console.warn('refresh-freshness: could not sync config.counters: ' + e.message); }

  let htmlPatched = 0;
  STAT_HTML.forEach((rel) => {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) return;
    const before = fs.readFileSync(file, 'utf8');
    let html = before;
    Object.keys(counts).forEach((k) => {
      html = html.replace(
        new RegExp('(data-stat="' + k + '">)\\s*[\\d,]+(?!\\+)', 'g'),
        '$1' + String(counts[k])
      );
    });
    if (rel === 'index.html') {
      html = html.replace(
        /title="Explore \d+ upcoming industry conferences and exhibitions"/g,
        'title="Explore ' + counts.upcomingEvents + ' upcoming industry conferences and exhibitions"'
      );
      html = html.replace(
        /title="\d+ open tenders accepting bids right now"/g,
        'title="' + counts.openTenders + ' open tenders accepting bids right now"'
      );
    }
    html = stampAsOf(html, today);
    if (html !== before) {
      htmlPatched++;
      report.filesChanged.push(rel);
      if (!args.dryRun) fs.writeFileSync(file, html);
    }
  });

  const heldByReason = {};
  evReport.held.forEach((h) => {
    const k = h.lifecycle + '/' + (h.date_status || 'null') + ' -> ' + h.resolved;
    heldByReason[k] = (heldByReason[k] || 0) + 1;
  });
  console.log('refresh-freshness as of ' + today + (args.dryRun ? ' (dry run)' : '') + ':');
  console.log('  events rolled to COMPLETED: ' + evReport.changed.length +
    '; past but held (dates unconfirmed, not faked): ' + evReport.held.length +
    (evReport.held.length ? ' ' + JSON.stringify(heldByReason) : ''));
  console.log('  tenders reclassified: ' + tReport.changed.length +
    (tReport.changed.length ? ' (' + tReport.changed.map((c) => c.from + '->' + c.to).join(', ') + ')' : '') +
    '; open without a published deadline (held): ' + tReport.held.length);
  console.log('  isNew cleared: intel.json ' + intelCleared + ', intel-news.json ' + newsCleared +
    ', intel-categories.json ' + categoriesCleared);
  console.log('  counts: ' + JSON.stringify(counts) +
    (countsChanged.length ? ' (changed: ' + countsChanged.join(', ') + ')' : ' (unchanged)') +
    '; HTML fallbacks patched: ' + htmlPatched);
  console.log('  files ' + (args.dryRun ? 'that would change' : 'changed') + ': ' +
    (report.filesChanged.length ? report.filesChanged.join(', ') : 'none'));

  if (args.check && report.filesChanged.length) process.exit(1);
}

if (require.main === module) main();
