/* Crawlable accessory index links. The interactive list still replaces
 * #accList in the browser. These anchors are in the first HTML. */
'use strict';

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function accessoryCrawlLinks(suppliers) {
  const links = (suppliers || []).filter(function (row) {
    if (/^(Inactive|Unverified)$/i.test(row.verification_status || '')) return false;
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.public_slug || '');
  }).map(function (row) {
    return '<a href="/accessories/' + row.public_slug + '/">' + esc(row.name) + '</a>';
  });
  return '<nav class="acc-crawl" aria-label="Accessory suppliers">' + links.join(' ') + '</nav>';
}

module.exports = { accessoryCrawlLinks: accessoryCrawlLinks };
