/* tp-affiliate.js — lazy Travelpayouts loader and prefilled flight links.
   The Emerald script is not on the page until a .tp-aff block is near the
   viewport or the visitor uses it, and only after cookie consent. Hotel forms
   are plain HTML and do not wait for this file. */
(function () {
  'use strict';
  if (window.__TP_AFF__) return;
  window.__TP_AFF__ = true;

  function consentOk() {
    try { return localStorage.getItem('tp-cookie-consent') === 'accepted'; } catch (e) { return false; }
  }

  var emeraldStarted = false;
  function loadEmerald() {
    if (emeraldStarted || !consentOk()) return;
    if (document.querySelector('script[data-tp-emerald]')) { emeraldStarted = true; return; }
    var host = document.querySelector('.tp-aff[data-tp-emerald]');
    var src = host && host.getAttribute('data-tp-emerald');
    if (!src) return;
    emeraldStarted = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.setAttribute('data-tp-emerald', '1');
    s.setAttribute('data-cmp-ab', '2');
    document.head.appendChild(s);
  }

  function ddmm(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + m[2] : '';
  }

  function flightHref(box) {
    var originEl = box.querySelector('[data-tp-origin]');
    var origin = originEl ? String(originEl.value || '').trim().toUpperCase() : '';
    var dest = String(box.getAttribute('data-tp-dest') || '').toUpperCase();
    var marker = box.getAttribute('data-tp-marker') || '';
    var sub = box.getAttribute('data-tp-sub') || '';
    if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(dest) || !marker) return '';
    var depart = (box.querySelector('[data-tp-depart]') || {}).value || '';
    var ret = (box.querySelector('[data-tp-return]') || {}).value || '';
    var a = ddmm(depart);
    var b = ddmm(ret);
    if (!a || !b || origin === dest || ret < depart) return '';
    var cabinEl = box.querySelector('[data-tp-cabin]');
    var cabin = cabinEl && cabinEl.value === 'c' ? 'c' : '';
    var params = origin + a + dest + b + cabin + '1';
    return 'https://www.aviasales.com/?params=' + params +
      '&marker=' + encodeURIComponent(marker + '.' + sub) +
      '&sub_id=' + encodeURIComponent(sub);
  }

  function nearAd(el) {
    function hasAd(node) {
      if (!node) return false;
      if (node.classList && node.classList.contains('tp-ad')) return true;
      if (node.matches && node.matches('ins.adsbygoogle')) return true;
      return !!(node.querySelector && node.querySelector('ins.adsbygoogle, .tp-ad'));
    }
    return hasAd(el.previousElementSibling) || hasAd(el.nextElementSibling);
  }

  function loadWidget(el) {
    if (!el || el.id !== 'tp-travel' || el.getAttribute('data-tp-widget-armed') === '1') return;
    var mount = el.querySelector('[data-tp-widget-mount]');
    if (nearAd(el)) {
      if (mount) { mount.hidden = true; mount.style.minHeight = '0'; }
      return;
    }
    var src = el.getAttribute('data-tp-widget') || '';
    if (!/^https:\/\//.test(src) || !consentOk()) return;
    el.setAttribute('data-tp-widget-armed', '1');
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.setAttribute('data-tp-widget', '1');
    (mount || el).appendChild(s);
  }

  function arm(el) {
    if (!el || el.getAttribute('data-tp-armed') === '1') return;
    el.setAttribute('data-tp-armed', '1');
    loadEmerald();
    loadWidget(el);
  }

  // Restore the original internal link whenever an itinerary changes.
  // The link's server-rendered href, recorded the first time it is seen so
  // cards the events calendar inserts later keep their own fallback too.
  function fallbackFor(link) {
    var fb = link.getAttribute('data-tp-fallback');
    if (!fb) {
      fb = link.getAttribute('href') || '#tp-travel';
      link.setAttribute('data-tp-fallback', fb);
    }
    return fb;
  }
  // Internal means same site: a hash, a root-relative path or a relative
  // path such as events/x/#tp-travel or ../x/#tp-travel. Only an absolute
  // or protocol-relative address to another host is a partner link.
  function isInternal(href) {
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return true;
    try { return new URL(href, location.href).origin === location.origin; } catch (e) { return false; }
  }
  // Point the link at its fallback. An internal page opens in the same tab
  // without affiliate markup; an outbound partner fallback (Kiwi, when there
  // is no event page) keeps its sponsored rel and click tracking.
  function useFallback(link) {
    var fb = fallbackFor(link);
    link.setAttribute('href', fb);
    if (isInternal(fb)) {
      link.target = '_self';
      link.removeAttribute('rel');
      link.removeAttribute('data-track');
    } else {
      link.target = '_blank';
      link.rel = 'noopener sponsored nofollow';
      link.setAttribute('data-track', 'affiliate_click');
    }
    return fb;
  }

  function prepareFlight(box) {
    if (!box || box.getAttribute('data-tp-prepared') === '1') return;
    var link = box.querySelector('[data-tp-flight-go]');
    var origin = box.querySelector('[data-tp-origin]');
    if (!link || !origin) return;
    box.setAttribute('data-tp-prepared', '1');
    var fallback = fallbackFor(link);
    var label = link.textContent;
    var detail = fallback.charAt(0) === '#';
    function refresh() {
      var href = flightHref(box);
      if (href) {
        link.setAttribute('href', href);
        link.target = '_blank';
        link.rel = 'noopener sponsored nofollow';
        link.setAttribute('data-track', 'affiliate_click');
      } else {
        useFallback(link);
      }
      if (detail) {
        link.textContent = label.split(', ')[0];
        box.querySelectorAll('input').forEach(function (field) { field.setCustomValidity(''); });
      }
    }
    box.addEventListener('input', refresh);
    box.addEventListener('change', refresh);
    origin.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        link.click();
      }
    });
    refresh();
  }

  function showFlightError(box) {
    var origin = box.querySelector('[data-tp-origin]');
    var depart = box.querySelector('[data-tp-depart]');
    var back = box.querySelector('[data-tp-return]');
    if (!origin || !depart || !back) return;
    var code = origin.value.trim().toUpperCase();
    var field = origin;
    var message = 'Enter a three-letter departure airport code, such as DXB.';
    if (code === box.getAttribute('data-tp-dest')) {
      message = 'Choose a different departure airport.';
    } else if (/^[A-Z]{3}$/.test(code)) {
      field = depart.value ? back : depart;
      message = !field.value ? 'Choose a travel date.' : 'Return on or after departure.';
    }
    field.setCustomValidity(message);
    field.reportValidity();
  }

  function addTravelShare() {
    var title = document.querySelector('#tp-travel .tp-aff-title');
    var canonical = document.querySelector('link[rel="canonical"]');
    if (!title || !canonical || !/^\/events\//.test(canonical.pathname)) return;
    var url = canonical.href.split(/[?#]/)[0] + '#tp-travel';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-outline btn-sm';
    button.textContent = navigator.share ? 'Share event travel page' : 'Copy event travel link';
    button.style.margin = '8px 0';
    var status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.style.overflowWrap = 'anywhere';
    function copy() {
      function manual() { status.textContent = ' Copy this link ' + url; }
      if (!navigator.clipboard || !navigator.clipboard.writeText) return manual();
      navigator.clipboard.writeText(url).then(function () {
        status.textContent = ' Link copied';
      }, manual);
    }
    button.addEventListener('click', function () {
      status.textContent = '';
      if (!navigator.share) return copy();
      navigator.share({ title: document.title, url: url }).catch(function (err) {
        if (err.name !== 'AbortError') copy();
      });
    });
    title.after(button, status);
  }

  function bind() {
    var nodes = document.querySelectorAll('.tp-aff');
    if (!nodes.length) return;
    document.querySelectorAll('[data-tp-flight]').forEach(prepareFlight);
    addTravelShare();
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) arm(en.target);
        });
      }, { rootMargin: '200px 0px' });
      nodes.forEach(function (n) { io.observe(n); });
    } else {
      nodes.forEach(arm);
    }
    document.addEventListener('pointerdown', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.tp-aff') : null;
      if (t) arm(t);
    }, true);
    document.addEventListener('focusin', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.tp-aff') : null;
      if (t) arm(t);
      // Cards added after load get the same live route handling.
      var f = e.target && e.target.closest ? e.target.closest('[data-tp-flight]') : null;
      if (f) prepareFlight(f);
    }, true);
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('[data-tp-flight-go]') : null;
      if (!a) return;
      var box = a.closest('[data-tp-flight]');
      if (!box) return;
      var href = flightHref(box);
      if (!href) {
        // Recheck even when the browser restored fields without input events.
        if (useFallback(a).charAt(0) === '#') {
          e.preventDefault();
          showFlightError(box);
        }
        return;
      }
      a.target = '_blank';
      a.setAttribute('data-track', 'affiliate_click');
      a.href = href;
      a.rel = 'noopener sponsored nofollow';
    }, true);
    window.addEventListener('tp-consent-changed', function (ev) {
      if (!ev || !ev.detail || ev.detail.consent !== 'accepted') return;
      document.querySelectorAll('.tp-aff[data-tp-armed]').forEach(loadWidget);
      if (document.querySelector('.tp-aff[data-tp-armed]')) loadEmerald();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
