'use strict';
/* Countdown + deadline chips for event edition pages.
 *
 * Presentation only, over fields the record already carries. The countdown
 * renders solely for CONFIRMED editions that have not ended — a projected
 * or TBA date never gets an "in N days" chip, because the house rule is
 * that unconfirmed dates never look firm. The deadline chip renders the
 * earliest deadline still in the future; a deadline whose date has passed
 * is stale data, not urgency, and is skipped.
 *
 * The countdown span carries data-rel / data-rel-end, the same attributes
 * the events hub's client-side refresher recomputes, so if that refresher
 * is ever loaded on edition pages the label stays honest between deploys.
 */
const { fmtDay } = require('./event-display');

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function iso(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }

function daysBetween(fromIso, toIso) {
  if (!iso(fromIso) || !iso(toIso)) return null;
  const a = Date.parse(fromIso + 'T00:00:00Z');
  const b = Date.parse(toIso + 'T00:00:00Z');
  if (isNaN(a) || isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

/* 'Live now' / 'Today' / 'Tomorrow' / 'In N days' — or '' when the edition
 * is past, cancelled, or its dates are not CONFIRMED. */
function countdownText(ev, today) {
  if (!ev || String(ev.date_status || '').toUpperCase() !== 'CONFIRMED') return '';
  const start = ev.start || ev.s || '';
  const end = ev.end || ev.e || start;
  if (!iso(start) || !iso(end)) return '';
  if (end < today) return '';
  if (start <= today && today <= end) return 'Live now';
  const n = daysBetween(today, start);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n > 1) return 'In ' + n + ' days';
  return '';
}

function countdownChip(ev, today) {
  const text = countdownText(ev, today);
  if (!text) return '';
  const start = ev.start || ev.s || '';
  const end = ev.end || ev.e || start;
  return '<span class="ev-countdown" data-rel="' + esc(start) + '" data-rel-end="' + esc(end) + '"' +
    ' style="display:inline-block;background:#fee2e2;color:#b91c1c;font-size:.78rem;font-weight:800;' +
    'text-transform:uppercase;letter-spacing:.5px;padding:4px 12px;border-radius:999px;margin-left:8px">' +
    esc(text) + '</span>';
}

/* Deadline kinds as stored in data/events.json. Mirrors deadlineLabel()
 * in build-events.js, extended with the kinds the 2026-12-26 fill uses. */
const DEADLINE_LABELS = {
  call_for_papers: 'Call for papers closes',
  abstract: 'Abstract deadline',
  early_bird: 'Early-bird ends',
  registration_close: 'Registration closes',
  registration_opens: 'Registration opens',
  'Registration opens': 'Registration opens'
};
function deadlineLabel(kind) {
  if (DEADLINE_LABELS[kind]) return DEADLINE_LABELS[kind];
  const k = String(kind || '').replace(/_/g, ' ').trim();
  return k ? k.charAt(0).toUpperCase() + k.slice(1) : 'Deadline';
}

/* Earliest deadline dated today or later. Returns {kind, date, days} or null. */
function nextDeadline(ev, today) {
  const rows = (Array.isArray(ev && ev.deadlines) ? ev.deadlines : [])
    .filter((d) => d && iso(d.date) && d.date >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (!rows.length) return null;
  const d = rows[0];
  return { kind: d.kind || '', date: d.date, days: daysBetween(today, d.date), note: d.note || '' };
}

function deadlineChip(ev, today) {
  const d = nextDeadline(ev, today);
  if (!d) return '';
  const when = d.days === 0 ? 'today' : (fmtDay(d.date) || d.date);
  const rel = d.days != null && d.days > 0 && d.days <= 60 ? ' \u00b7 in ' + d.days + ' day' + (d.days === 1 ? '' : 's') : '';
  return '<span class="ev-deadline-chip" style="display:inline-block;background:rgba(245,166,35,.16);' +
    'border:1px solid var(--accent);color:var(--ink);font-size:.82rem;font-weight:700;' +
    'padding:4px 12px;border-radius:999px;margin-left:8px">' +
    esc(deadlineLabel(d.kind)) + ' ' + esc(when) + esc(rel) + '</span>';
}

/* Both chips, for the edition page header (after the status badge line). */
function chipsHtml(ev, today) {
  const bits = countdownChip(ev, today) + deadlineChip(ev, today);
  if (!bits) return '';
  return '<p class="ev-chips" style="margin:10px 0 0">' + bits + '</p>';
}

module.exports = { daysBetween, countdownText, countdownChip, deadlineLabel, nextDeadline, deadlineChip, chipsHtml };
