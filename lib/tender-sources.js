/* Official procurement hosts for Transformer Tenders.
 *
 * A row is shown as open only when its listed source is one of these portals.
 * Aggregator mirrors are never the listed source. This module does not fetch
 * pages and does not store bid documents.
 */
'use strict';

const AGGREGATOR_HOST = [
  'freetender',
  'tendershark',
  'tenderdekho',
  'biddetail',
  'tenderimpulse',
  'bidsfactory',
  'meed.com',
  'tendersontime'
];

function hostOf(url) {
  try { return new URL(String(url || '')).hostname.replace(/^www\./, '').toLowerCase(); }
  catch (e) { return ''; }
}

function endsWithHost(host, root) {
  return host === root || host.endsWith('.' + root);
}

function isAggregatorUrl(url) {
  const host = hostOf(url);
  if (!host) return false;
  return AGGREGATOR_HOST.some(function (name) { return host.indexOf(name) !== -1; });
}

function isComprasGovNotice(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.origin === 'https://cnetmobile.estaleiro.serpro.gov.br' && !parsed.username && !parsed.password &&
      parsed.pathname === '/comprasnet-web/public/compras/acompanhamento-compra' &&
      /^\?compra=\d{17}$/.test(parsed.search);
  } catch (e) { return false; }
}

function isNorthCarolinaNotice(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.username || parsed.password || parsed.protocol !== 'https:' || parsed.hash || parsed.port) return '';
    if (parsed.hostname === 'evp.nc.gov' && parsed.pathname === '/solicitations/details/' &&
        /^\?id=[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(parsed.search)) return 'North Carolina eVP';
    if (parsed.hostname === 'www.guc.com' && !parsed.search &&
        /^\/sites\/default\/files\/uploads\/bids\/\d{2}-\d+-rfb-[a-z0-9-]+\.pdf$/i.test(parsed.pathname)) return 'Greenville Utilities Commission';
  } catch (e) {}
  return '';
}

/* Accept only public goods-notice detail URLs from CHN Energy, not the
 * portal homepage, search pages, mirrors or similarly named hosts. */
function isChnEnergyTenderNotice(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.origin === 'https://www.chnenergybidding.com.cn' &&
      !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
      /^\/bidweb\/001\/001002\/001002001\/20\d{6}\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.html$/i.test(parsed.pathname);
  } catch (e) { return false; }
}

/* GeM BidPlus, CPPP eProcure, state NIC e-tender portals, POWERGRID, Etimad,
 * DEWA, Bahrain Tender Board, Oman Nama / tender board, South Africa National
 * Treasury eTenders, TED, the World Bank, ADB, and AfDB. */
function isOfficialProcurementUrl(url) {
  if (!url || isAggregatorUrl(url)) return false;
  const host = hostOf(url);
  if (!host) return false;
  if (host === 'bidplus.gem.gov.in' || host.endsWith('.bidplus.gem.gov.in')) return true;
  if (endsWithHost(host, 'eprocure.gov.in')) return true;
  if (endsWithHost(host, 'nic.in')) return true;
  if (endsWithHost(host, 'powergrid.in')) return true;
  if (endsWithHost(host, 'etimad.sa')) return true;
  if (endsWithHost(host, 'dewa.gov.ae')) return true;
  if (endsWithHost(host, 'tenderboard.gov.bh')) return true;
  if (endsWithHost(host, 'tenderboard.gov.om') || endsWithHost(host, 'nama.om')) return true;
  if (endsWithHost(host, 'etenders.gov.za')) return true;
  if (host === 'etenders.treasury.gov.za' || host.endsWith('.etenders.treasury.gov.za')) return true;
  if (endsWithHost(host, 'ted.europa.eu')) return true;
  if (endsWithHost(host, 'worldbank.org')) return true;
  if (endsWithHost(host, 'adb.org')) return true;
  if (endsWithHost(host, 'afdb.org')) return true;
  if (isComprasGovNotice(url) || isNorthCarolinaNotice(url) || isChnEnergyTenderNotice(url)) return true;
  return false;
}

function sourceLabel(url) {
  const host = hostOf(url);
  if (!host) return '';
  if (host.indexOf('bidplus.gem.gov.in') !== -1) return 'GeM BidPlus';
  if (endsWithHost(host, 'eprocure.gov.in')) return 'CPPP eProcure';
  if (endsWithHost(host, 'nic.in')) return 'NIC eProcurement';
  if (endsWithHost(host, 'powergrid.in')) return 'POWERGRID';
  if (endsWithHost(host, 'etimad.sa')) return 'Etimad';
  if (endsWithHost(host, 'dewa.gov.ae')) return 'DEWA';
  if (endsWithHost(host, 'tenderboard.gov.bh')) return 'Bahrain Tender Board';
  if (endsWithHost(host, 'tenderboard.gov.om') || endsWithHost(host, 'nama.om')) return 'Oman Tender Board';
  if (endsWithHost(host, 'etenders.gov.za') || host.indexOf('treasury.gov.za') !== -1) return 'National Treasury eTenders';
  if (endsWithHost(host, 'ted.europa.eu')) return 'TED';
  if (endsWithHost(host, 'worldbank.org')) return 'World Bank';
  if (endsWithHost(host, 'adb.org')) return 'ADB';
  if (endsWithHost(host, 'afdb.org')) return 'AfDB';
  if (isComprasGovNotice(url)) return 'Compras.gov.br';
  if (isChnEnergyTenderNotice(url)) return 'CHN Energy procurement portal';
  if (isNorthCarolinaNotice(url)) return isNorthCarolinaNotice(url);
  return host;
}

function portalZone(url, explicit) {
  if (explicit && /^[A-Za-z]+\/[A-Za-z0-9_+-]+$/.test(String(explicit))) return String(explicit);
  const host = hostOf(url);
  if (!host) return '';
  if (host.indexOf('bidplus.gem.gov.in') !== -1 || endsWithHost(host, 'eprocure.gov.in') || endsWithHost(host, 'nic.in') || endsWithHost(host, 'powergrid.in')) return 'Asia/Kolkata';
  if (endsWithHost(host, 'etimad.sa')) return 'Asia/Riyadh';
  if (endsWithHost(host, 'dewa.gov.ae')) return 'Asia/Dubai';
  if (endsWithHost(host, 'tenderboard.gov.bh')) return 'Asia/Bahrain';
  if (endsWithHost(host, 'tenderboard.gov.om') || endsWithHost(host, 'nama.om')) return 'Asia/Muscat';
  if (endsWithHost(host, 'etenders.gov.za') || host.indexOf('treasury.gov.za') !== -1) return 'Africa/Johannesburg';
  if (isComprasGovNotice(url)) return 'America/Sao_Paulo';
  if (isChnEnergyTenderNotice(url)) return 'Asia/Shanghai';
  if (isNorthCarolinaNotice(url)) return 'America/New_York';
  return '';
}

module.exports = {
  hostOf: hostOf,
  isAggregatorUrl: isAggregatorUrl,
  isOfficialProcurementUrl: isOfficialProcurementUrl,
  sourceLabel: sourceLabel,
  portalZone: portalZone
};
