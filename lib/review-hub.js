'use strict';
/* lib/review-hub.js — TransformerPath Review: quarterly / year-in-review
 * curation, event-coverage desk and media formats, computed only from the
 * real Intel register (data/intel-news.json) and events register
 * (data/events.json). Adapted from the Energy Connects media model
 * (daily news + newsletter + quarterly review + event show dailies +
 * studio interviews + labelled partner content), scaled honestly to what
 * TransformerPath actually operates: no invented episodes, guests,
 * attendance, circulation or on-ground reporting. */

function itemDate(item) {
  const d = item && (item.date_iso || item.publication_date);
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null;
}

function quarterKey(dateIso) {
  if (!dateIso) return null;
  const month = Number(dateIso.slice(5, 7));
  return dateIso.slice(0, 4) + '-Q' + (Math.floor((month - 1) / 3) + 1);
}

/* Counts for the review edition. Future-dated and undated items are
 * reported separately, never silently folded into a quarter. */
function summariseIntel(items, asOf) {
  const byQuarter = {};
  const byRegion = {};
  const byEvidence = {};
  let dated = 0;
  let undated = 0;
  let futureDated = 0;
  for (const item of items || []) {
    const region = item.region || 'Not stated';
    byRegion[region] = (byRegion[region] || 0) + 1;
    const grade = item.evidence_grade || 'Not graded';
    byEvidence[grade] = (byEvidence[grade] || 0) + 1;
    const date = itemDate(item);
    if (!date) { undated += 1; continue; }
    if (asOf && date > asOf) { futureDated += 1; continue; }
    dated += 1;
    const q = quarterKey(date);
    byQuarter[q] = (byQuarter[q] || 0) + 1;
  }
  return { total: (items || []).length, dated, undated, futureDated, byQuarter, byRegion, byEvidence };
}

/* Editor's selection, rule disclosed on the page: the most recent dated,
 * non-future Intel item from each region, newest first. A selection rule,
 * not an endorsement of any company named. */
function editorsSelection(items, asOf, limit) {
  const bestByRegion = new Map();
  for (const item of items || []) {
    const date = itemDate(item);
    if (!date || (asOf && date > asOf)) continue;
    const region = item.region || 'Not stated';
    const current = bestByRegion.get(region);
    if (!current || date > current.date) {
      bestByRegion.set(region, {
        title: item.title,
        region,
        date,
        evidenceGrade: item.evidence_grade || 'Not graded',
        source: item.src || null,
        url: item.url || null,
      });
    }
  }
  return [...bestByRegion.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit || 8);
}

/* Event-coverage desk queue: next upcoming editions with a recorded start
 * date. Projected/TBA editions keep their recorded status label. */
function coverageQueue(events, asOf, limit) {
  return (events || [])
    .filter((e) => e && typeof e.start === 'string' && e.start >= asOf)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit || 6)
    .map((e) => ({
      name: e.name,
      start: e.start,
      end: e.end || null,
      city: e.city || null,
      country: e.country || null,
      dateStatus: e.date_status || 'Not stated',
      slug: e.id || null,
    }));
}

const FORMATS = [
  { name: 'Daily Intel', status: 'Live', detail: 'Twice-daily sourced tender, award and factory intelligence with evidence grades.', href: '/intel.html' },
  { name: 'Daily Brief newsletter', status: 'Founding list — not sending yet', detail: 'Email edition in preparation; joining the founding list does not start a subscription charge and no issue has been sent.', href: '/subscribe.html' },
  { name: 'Quarterly Review', status: 'First edition on this page', detail: 'A curated quarter / year-to-date selection from the Intel register, with the selection rule disclosed.', href: '/review.html' },
  { name: 'Event coverage desk', status: 'Sourced roundups', detail: 'Preview, in-event roundup and post-event summary from organiser and primary sources. TransformerPath does not claim on-ground reporting unless an item says so.', href: '/events.html' },
  { name: 'Conversations', status: 'No episodes published yet', detail: 'Interview format for manufacturers, utilities, EPCs and engineers. No guest, host or episode is claimed until one is recorded and published.', href: 'mailto:hello@transformerpath.com?subject=TransformerPath%20Conversations%20guest%20nomination' },
  { name: 'Partner content', status: 'Labelled, by enquiry', detail: 'Sponsored material is labelled as such. Payment buys visibility, never ranking, evidence grades or editorial conclusions.', href: '/sponsor.html' },
];

module.exports = { itemDate, quarterKey, summariseIntel, editorsSelection, coverageQueue, FORMATS };
