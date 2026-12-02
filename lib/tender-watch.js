/* Watch snapshots are built only from dated metadata and official source
 * links already published by the tender builder. No fetching or inference. */
'use strict';

const { parseDeadline, publishedDeadline } = require('./deadline');
const { isOfficialProcurementUrl } = require('./tender-sources');

function officialUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.username || u.password || !isOfficialProcurementUrl(u.href)) return '';
    return u.href;
  } catch (e) { return ''; }
}

function day(value) {
  const str = String(value || '').slice(0, 10);
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(str)) return '';
  const date = new Date(str + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === str ? str : '';
}

function key(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

// Only known notice-detail addresses are a fallback. A portal home page,
// programme announcement, newspaper story or search is not an identifier.
function portalReference(source) {
  const url = new URL(source);
  const hosts = {
    'ted.europa.eu': /\/(?:notice\/-\/detail)\/(\d{1,8}-20\d{2})\/?$/,
    'projects.worldbank.org': /\/procurement-detail\/(OP\d+)\/?$/i,
    'bidplus.gem.gov.in': /\/showbidDocument\/(\d+)\/?$/
  };
  const pattern = hosts[url.hostname];
  const match = pattern ? pattern.exec(url.pathname) : null;
  return match ? url.hostname + ':' + match[1].toLowerCase() : '';
}

function snapshot(row, slug) {
  if (!row.source_verified) return null;
  const source = officialUrl(row.official_procurement_url);
  if (!source || !slug) return null;
  const reference = String(row.official_reference || row.procurement_id || '').trim();
  const buyer = key(row.buyer || row.utility);
  const country = key(row.country);
  const preferred = reference && buyer && country
    ? ['reference', key(reference), buyer, country]
    : (portalReference(source) ? ['notice', portalReference(source)] : null);
  if (!preferred) return null;
  // The tender builder also has expected delivery/project dates. Only a
  // sourced bid deadline field is eligible for a watch comparison.
  const deadline = row.close_at || parseDeadline(row.deadline_raw)
    ? publishedDeadline(row) : '';
  const events = [];
  let namedAward = '';
  let awardSource = '';
  const seen = new Set();
  for (const evt of (Array.isArray(row.status_events) ? row.status_events : [])) {
    if (!evt) continue;
    const type = key(evt.type);
    const date = day(evt.date);
    const url = officialUrl(evt.source_url);
    if (!date || !url) continue;
    if (['award', 'awarded', 'contract_award'].includes(type) && row.status === 'AWARDED' && row.awardee) {
      namedAward = String(row.awardee).trim();
      awardSource = url;
    }
    if (!['addendum', 'amendment', 'corrigendum'].includes(type)) continue;
    const ref = String(evt.reference || evt.id || '').trim();
    if (url === source && !ref) continue;
    const id = ref ? 'ref:' + key(ref) : 'url:' + url;
    if (seen.has(id)) continue;
    seen.add(id);
    events.push({ id, date, url, ref });
  }
  // The derived TED award rows name the award notice in award_basis. A
  // curated solicitation may overwrite the URL, so require the same notice
  // number still be present in the source-backed basis.
  const tedNotice = /^ted\.europa\.eu:(\d{1,8}-20\d{2})$/.exec(portalReference(source));
  const basis = key(row.award_basis);
  if (!namedAward && row.status === 'AWARDED' && row.awardee && tedNotice &&
      basis.indexOf('award notice ' + tedNotice[1]) !== -1) {
    namedAward = String(row.awardee).trim();
    awardSource = source;
  }
  return {
    id: 'tender:' + JSON.stringify(preferred),
    title: String(row.title),
    href: '/tenders/' + slug + '/',
    region: String(row.region || ''),
    reference: reference || portalReference(source).split(':').pop(),
    source,
    deadline,
    phase: row.status === 'CLOSED' ? 'Recorded deadline has passed' : String(row.statusLabel || ''),
    // Only explicitly named awardees on official source records are compared.
    awardee: namedAward,
    awardSource,
    // Generated timestamps are not evidence of recent verification.
    observedDay: (row.date_found ? day(row.last_verified) || day(row.date_found) : '') || day(row.captured_at) || day(row.publication_date),
    events
  };
}

function snapshots(rows, slugify) {
  const items = rows.map((row) => [row, snapshot(row, slugify(row.title))]);
  const count = new Map();
  items.forEach(([, item]) => {
    if (item) count.set(item.id, (count.get(item.id) || 0) + 1);
  });
  return new Map(items.filter(([, item]) => item && count.get(item.id) === 1));
}

module.exports = { snapshots };
