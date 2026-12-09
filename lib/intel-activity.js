'use strict';
const { isOfficialProcurementUrl } = require('./tender-sources');
/* An intel row is not "active" once its own submission deadline has passed,
 * or when the record itself says the bid is closed. Keyword matches in the
 * headline do not override that.
 */
function closedReason(it, today) {
  if (!it) return '';
  const close = String(it.tender_close_date || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(close) && close < today) {
    return 'Submission deadline ' + close + ' has passed. Not an open tender.';
  }
  if (it.is_active === false && it.closed_reason) return String(it.closed_reason);
  return '';
}

function itemIsActive(it, today) {
  if (closedReason(it, today)) return false;
  if (it && it.is_active) return true;
  const text = ((it && it.title) || '') + ' ' + ((it && it.snippet) || '');
  return /under construction|active|commissioning|tender|tenders|pipeline|awarded|wins|contract|approved|rfq/i.test(text);
}

// Match exact, verified official notice URLs only. One notice can cover
// multiple lots; never label the whole notice closed if a matched lot is
// still open or its status is not known.
function closedTenderSources(rows, now = new Date()) {
  const grouped = new Map();
  const today = now.toISOString().slice(0, 10);
  for (const t of rows || []) {
    if (!t.source_verified || !isOfficialProcurementUrl(t.official_procurement_url)) continue;
    const url = t.official_procurement_url;
    const closeAt = String(t.close_at || '');
    const day = String(t.deadline || '');
    const exact = /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(closeAt) ? Date.parse(closeAt) : NaN;
    const datePassed = Number.isFinite(exact) ? exact <= now.getTime()
      : (/^\d{4}-\d{2}-\d{2}$/.test(day) && day < today);
    const closed = ['CLOSED', 'OPEN', 'CLOSING_SOON', 'UNDATED'].includes(t.status)
      && (Number.isFinite(exact) || /^\d{4}-\d{2}-\d{2}$/.test(day) ? datePassed : t.status === 'CLOSED');
    grouped.set(url, closed && grouped.get(url) !== false);
  }
  return new Set([...grouped].filter(([, closed]) => closed).map(([url]) => url));
}

module.exports = { closedReason, itemIsActive, closedTenderSources };
