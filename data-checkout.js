/* CSV pay controls. The Payment Link is not in this file.
 * A click reads data/csv-pay-plans.json and only then leaves the page.
 */
(function () {
  var host = typeof globalThis !== 'undefined' ? globalThis : this;

  function pageWindow() {
    if (host.window && host.window.location) return host.window;
    if (host.location) return host;
    return null;
  }

  function pageDocument() {
    return host.document || null;
  }

  function pageFetch() {
    var win = pageWindow();
    if (win && typeof win.fetch === 'function') return win.fetch.bind(win);
    if (typeof host.fetch === 'function') return host.fetch.bind(host);
    return null;
  }

  function go(url) {
    var win = pageWindow();
    if (!url || !win || !win.location) return '';
    if (typeof win.location.assign === 'function') win.location.assign(url);
    else win.location.href = url;
    return url;
  }

  function onClick(event) {
    var node = event && event.target && event.target.closest
      ? event.target.closest('[data-csv-product]')
      : null;
    if (!node) return;
    if (event.preventDefault) event.preventDefault();
    var product = node.getAttribute('data-csv-product') || '';
    var card = node.closest && node.closest('.csv-card');
    var status = card && card.querySelector ? card.querySelector('.csv-checkout-status') : null;
    function say(message) { if (status) status.textContent = message; }
    var failure = 'Checkout could not open. Please try again. If you already paid, do not pay again; contact hello@transformerpath.com.';
    var fetchPlan = pageFetch();
    if (!fetchPlan) { say(failure); return; }
    say('Opening checkout…');
    return Promise.resolve().then(function () {
      return fetchPlan('/data/csv-pay-plans.json', { credentials: 'same-origin' });
    }).then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (doc) {
        var plans = doc && doc.plans && typeof doc.plans === 'object' ? doc.plans : {};
        if (!Object.prototype.hasOwnProperty.call(plans, product) || !plans[product]) { say(failure); return; }
        if (!go('/checkout/?product=' + encodeURIComponent(product))) say(failure);
      })
      .catch(function () { say(failure); });
  }

  function boot() {
    var document = pageDocument();
    if (!document || !document.addEventListener) return;
    var root = document.documentElement;
    if (root && root.getAttribute && root.getAttribute('data-csv-pay-bound') === '1') return;
    if (root && root.setAttribute) root.setAttribute('data-csv-pay-bound', '1');
    document.addEventListener('click', onClick);
  }

  var document = pageDocument();
  if (document) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  if (typeof module === 'object' && module && module.exports) {
    module.exports = { onClick: onClick, go: go };
  }
})();
