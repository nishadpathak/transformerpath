/* Shared tender deadline parser.
 *
 * A bare year is not 1 January. `new Date("2026")` is 1 Jan 2026 UTC, which
 * closed year-only rows (Bahrain Sitra) on the next day. A year with no month
 * and no day is an imprecise deadline: it stays open through 31 December of
 * that year, and the public label says the exact date was not stated.
 *
 * A real calendar day (YYYY-MM-DD) is unchanged.
 */
'use strict';

function parseDeadline(text) {
  if (!text) return '';
  const s = String(text);
  const full = s.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:\b|T)/);
  if (full) {
    const day = full[1] + '-' + full[2] + '-' + full[3];
    if (day === '2037-12-31') return '';
    return day;
  }
  const yearMonth = s.match(/\b(20\d{2})-(\d{2})\b/);
  if (yearMonth) return yearMonth[1] + '-' + yearMonth[2];
  const year = s.match(/\b(20\d{2})\b/);
  if (year) return year[1];
  return '';
}

function isYearOnly(deadline) {
  return /^20\d{2}$/.test(String(deadline || ''));
}

function deadlineLabel(deadline) {
  if (!deadline) return '';
  if (isYearOnly(deadline)) return 'Deadline: ' + deadline + ' (exact date not stated)';
  return String(deadline);
}

function asTime(now) {
  if (now == null) return Date.now();
  if (now instanceof Date) return now.getTime();
  const t = new Date(now).getTime();
  return Number.isNaN(t) ? Date.now() : t;
}

/* A calendar day is still open through 23:59:59.999 UTC on that day.
 * new Date("2026-10-16") is midnight at the start of the day, which closed
 * a notice due later that day (Mondragon, 16 Oct 2026 23:59 UTC+2) at 00:00 UTC.
 * A year with no month stays open through 31 December, same end-of-day rule. */
/* An offset instant is the close time the portal published, for example
 * 2026-11-28T11:00:00+05:30. A date with no clock still ends at 23:59:59.999 UTC.
 * That day-end rule is only for records that do not name an instant. */
function parseCloseInstant(text) {
  if (text == null || text === '') return '';
  const s = String(text).trim();
  const match = s.match(/(20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))/);
  if (!match) return '';
  const instant = match[1];
  return Number.isNaN(Date.parse(instant)) ? '' : instant;
}

// Exact portal time wins. A day without a clock keeps the board's UTC
// end-of-day rule; a year or year-month cannot be an actionable deadline.
function publishedDeadline(row) {
  const close = parseCloseInstant(row.close_at || row.deadline_raw || '');
  if (close) return close;
  const day = String(row.deadline || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day === '2037-12-31') return '';
  const d = new Date(day + 'T00:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === day ? day : '';
}

function deadlineInstant(deadline) {
  if (!deadline) return null;
  const instant = parseCloseInstant(deadline);
  if (instant && /T/.test(String(deadline))) return Date.parse(instant);
  if (isYearOnly(deadline)) {
    return Date.UTC(Number(deadline), 11, 31, 23, 59, 59, 999);
  }
  const full = String(deadline).match(/^(20\d{2})-(\d{2})-(\d{2})$/);
  if (full) {
    return Date.UTC(Number(full[1]), Number(full[2]) - 1, Number(full[3]), 23, 59, 59, 999);
  }
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

function isPast(deadline, now) {
  const end = deadlineInstant(deadline);
  if (end == null) return false;
  return parseCloseInstant(deadline) ? end <= asTime(now) : end < asTime(now);
}

function isNearDeadline(deadline, now) {
  const end = deadlineInstant(deadline);
  if (end == null) return false;
  const days = (end - asTime(now)) / 86400000;
  return days >= 0 && days <= 14;
}

function classifyOpenDeadline(deadline, now) {
  if (isPast(deadline, now)) return 'CLOSED';
  if (isNearDeadline(deadline, now)) return 'CLOSING_SOON';
  return 'OPEN';
}

module.exports = {
  parseDeadline,
  parseCloseInstant,
  publishedDeadline,
  isYearOnly,
  deadlineLabel,
  deadlineInstant,
  isPast,
  isNearDeadline,
  classifyOpenDeadline
};
