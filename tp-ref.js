/* First-party Partner Network referral capture.
 *
 * A visit with ?ref=CODE stores the code for 90 days in localStorage and a
 * first-party cookie. Checkout buttons and Stripe Payment Links then carry
 * the code as client_reference_id, or as partner_ref on the checkout gate.
 * Existing listing slugs and lead ids stay in front of the partner suffix.
 */
(function (root) {
  var KEY = 'tp_partner_ref';
  var COOKIE = 'tp_partner_ref';
  var MAX_AGE = 90 * 24 * 60 * 60;
  var CODE_RE = /^TP[A-Z0-9]{6,14}$/;

  function clean(value) {
    var raw = String(value || '').trim().toUpperCase();
    return CODE_RE.test(raw) ? raw : '';
  }

  function readCookie() {
    try {
      var parts = String(document.cookie || '').split(';');
      for (var i = 0; i < parts.length; i++) {
        var row = parts[i].replace(/^\s+/, '');
        if (row.indexOf(COOKIE + '=') === 0) {
          return clean(decodeURIComponent(row.slice(COOKIE.length + 1)));
        }
      }
    } catch (e) {}
    return '';
  }

  function writeCookie(code) {
    try {
      document.cookie = COOKIE + '=' + encodeURIComponent(code) +
        '; Max-Age=' + MAX_AGE + '; Path=/; SameSite=Lax';
    } catch (e) {}
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return '';
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.code || !parsed.exp) return '';
      if (Date.now() > Number(parsed.exp)) {
        localStorage.removeItem(KEY);
        return '';
      }
      return clean(parsed.code);
    } catch (e) {
      return '';
    }
  }

  function writeStore(code) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        code: code,
        exp: Date.now() + MAX_AGE * 1000
      }));
    } catch (e) {}
  }

  function current() {
    return readStore() || readCookie();
  }

  function remember(code) {
    var cleaned = clean(code);
    if (!cleaned) return '';
    writeStore(cleaned);
    writeCookie(cleaned);
    return cleaned;
  }

  function fromQuery() {
    try {
      var q = new URLSearchParams(location.search);
      return clean(q.get('ref'));
    } catch (e) {
      return '';
    }
  }

  function capture() {
    var incoming = fromQuery();
    if (incoming) return remember(incoming);
    var stored = current();
    if (stored) remember(stored);
    return stored;
  }

  function attachToUrl(url, code) {
    var href = String(url || '');
    var partner = clean(code || current());
    if (!partner || !href) return href;
    if (!/buy\.stripe\.com|checkout\.stripe\.com|\/checkout\/?/i.test(href)) return href;
    try {
      var parsed = new URL(href, location.origin);
      var existing = parsed.searchParams.get('client_reference_id') || '';
      existing = existing.replace(/~ref_TP[A-Z0-9]{6,14}$/i, '');
      if (!existing) parsed.searchParams.set('client_reference_id', 'ref_' + partner);
      else parsed.searchParams.set('client_reference_id', existing + '~ref_' + partner);
      if (/\/checkout\/?/i.test(parsed.pathname)) parsed.searchParams.set('partner_ref', partner);
      return parsed.toString();
    } catch (e) {
      return href;
    }
  }

  function decorate(doc) {
    var code = current();
    if (!code || !doc || !doc.querySelectorAll) return;
    var nodes = doc.querySelectorAll('a[href*="buy.stripe.com"], a[href*="/checkout"]');
    Array.prototype.forEach.call(nodes, function (anchor) {
      var href = anchor.getAttribute('href');
      if (!href) return;
      anchor.setAttribute('href', attachToUrl(href, code));
    });
  }

  function partnerRef() {
    return current();
  }

  var api = {
    clean: clean,
    capture: capture,
    current: current,
    remember: remember,
    attachToUrl: attachToUrl,
    decorate: decorate,
    partnerRef: partnerRef,
    KEY: KEY,
    COOKIE: COOKIE,
    MAX_AGE: MAX_AGE
  };

  if (typeof module === 'object' && module && module.exports) module.exports = api;
  root.tpPartnerRef = api;

  if (typeof document !== 'undefined' && document.querySelectorAll) {
    capture();
    var run = function () { decorate(document); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
