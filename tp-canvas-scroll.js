/**
 * Page scroll stays the default on 3D canvases and maps.
 * Wheel / trackpad scroll is not cancelled. Zoom runs only for ctrl/cmd+wheel
 * (browsers also set ctrlKey for a trackpad pinch) or a two-finger touch.
 * One-finger touch scrolls the page via touch-action: pan-y.
 */
(function (root) {
  "use strict";
  if (root.TPCanvasScroll) return;

  var HINT_TEXT = "Ctrl + scroll to zoom";

  function wheelCaptures(event) {
    return !!(event && (event.ctrlKey || event.metaKey));
  }

  /**
   * @returns {boolean} true when the event was captured for zoom
   */
  function handleWheel(event, onZoom) {
    if (!wheelCaptures(event)) return false;
    if (event.preventDefault) event.preventDefault();
    if (typeof onZoom === "function") onZoom(event);
    return true;
  }

  function pixelsFromDelta(delta, mode, pageSize) {
    var n = Number(delta) || 0;
    if (mode === 1) return n * 16;
    if (mode === 2) return n * (pageSize || 800);
    return n;
  }

  function relayWheelToParent(event) {
    if (!event || !root.parent || root.parent === root) return;
    try {
      root.parent.postMessage({
        type: "tp-canvas-scroll",
        deltaX: event.deltaX || 0,
        deltaY: event.deltaY || 0,
        deltaMode: event.deltaMode || 0
      }, "*");
    } catch (err) {}
  }

  function bindWheel(el, onZoom) {
    if (!el || !el.addEventListener) return function () {};
    function listener(event) {
      if (handleWheel(event, onZoom)) return;
      relayWheelToParent(event);
    }
    el.addEventListener("wheel", listener, { passive: false });
    return function () { el.removeEventListener("wheel", listener); };
  }

  function setPanY(el) {
    if (el && el.style) el.style.touchAction = "pan-y";
  }

  function measureTouches(touches) {
    var a = touches[0];
    var b = touches[1];
    var dx = b.clientX - a.clientX;
    var dy = b.clientY - a.clientY;
    return {
      dist: Math.hypot(dx, dy) || 1,
      angle: Math.atan2(dy, dx)
    };
  }

  function angleDelta(next, prev) {
    var d = next - prev;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function bindTwoFinger(el, onGesture) {
    if (!el || !el.addEventListener) return;
    var prev = null;
    el.addEventListener("touchstart", function (e) {
      prev = e.touches && e.touches.length === 2 ? measureTouches(e.touches) : null;
    }, { passive: true });
    el.addEventListener("touchmove", function (e) {
      if (!e.touches || e.touches.length !== 2 || !prev) return;
      if (e.cancelable && e.preventDefault) e.preventDefault();
      var now = measureTouches(e.touches);
      if (typeof onGesture === "function") {
        onGesture({
          zoom: prev.dist / now.dist,
          dAngle: angleDelta(now.angle, prev.angle)
        });
      }
      prev = now;
    }, { passive: false });
    function end(e) {
      if (!e.touches || e.touches.length < 2) prev = null;
    }
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
  }

  function bindZoomHint(host) {
    if (!host || !root.document || host.querySelector(".tp-zoom-hint")) return;
    var hint = root.document.createElement("p");
    hint.className = "tp-zoom-hint";
    hint.textContent = HINT_TEXT;
    hint.hidden = true;
    hint.setAttribute("role", "status");
    hint.style.cssText = "position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:8;margin:0;pointer-events:none;background:rgba(7,17,28,.82);color:#e8edf4;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:6px 12px;font:600 .78rem/1.2 system-ui,sans-serif;white-space:nowrap;";
    var pos = "";
    try { pos = root.getComputedStyle(host).position; } catch (err) {}
    if (!pos || pos === "static") host.style.position = "relative";
    host.appendChild(hint);
    var shown = false;
    var timer = 0;
    function reveal() {
      if (shown) return;
      shown = true;
      hint.hidden = false;
      timer = root.setTimeout(function () { hint.hidden = true; }, 2800);
    }
    host.addEventListener("pointerenter", reveal);
    host.addEventListener("mouseenter", reveal);
    return function () {
      if (timer) root.clearTimeout(timer);
    };
  }

  function installParentScrollRelay() {
    if (root.__tpCanvasScrollRelay || !root.addEventListener || !root.document) return;
    root.__tpCanvasScrollRelay = true;
    root.addEventListener("message", function (ev) {
      var data = ev && ev.data;
      if (!data || data.type !== "tp-canvas-scroll") return;
      if (ev.origin && root.location && ev.origin !== "null" && ev.origin !== root.location.origin) return;
      var frames = root.document.querySelectorAll("iframe");
      var fromChild = false;
      for (var i = 0; i < frames.length; i++) {
        try {
          if (frames[i].contentWindow === ev.source) fromChild = true;
        } catch (err) {}
      }
      if (!fromChild) return;
      var mode = data.deltaMode || 0;
      var page = root.innerHeight || 800;
      root.scrollBy(
        pixelsFromDelta(data.deltaX, mode, page),
        pixelsFromDelta(data.deltaY, mode, page)
      );
    });
  }

  root.TPCanvasScroll = {
    HINT_TEXT: HINT_TEXT,
    wheelCaptures: wheelCaptures,
    handleWheel: handleWheel,
    pixelsFromDelta: pixelsFromDelta,
    relayWheelToParent: relayWheelToParent,
    bindWheel: bindWheel,
    setPanY: setPanY,
    bindTwoFinger: bindTwoFinger,
    bindZoomHint: bindZoomHint,
    installParentScrollRelay: installParentScrollRelay
  };
})(typeof window !== "undefined" ? window : globalThis);

/* Phones: the parts panel used to cover the model. Keep it closed behind a
 * "Controls" button, and pull the camera back so the model fits a tall screen. */
(function () {
  if (typeof document === 'undefined' || !window.matchMedia) return;
  var mq = window.matchMedia('(max-width: 760px)');
  var cams = [];
  var T = window.THREE;
  if (T && T.PerspectiveCamera) {
    var update = T.PerspectiveCamera.prototype.updateProjectionMatrix;
    T.PerspectiveCamera.prototype.updateProjectionMatrix = function () {
      update.call(this);
      if (!mq.matches || !document.getElementById('panel')) return;
      if (cams.indexOf(this) < 0) cams.push(this);
      var e = this.projectionMatrix.elements;
      var k = Math.max(0.6, Math.min(1, this.aspect * 1.35));
      e[0] *= k; e[5] *= k;
      if (document.body.classList.contains('tp3d-open')) e[9] -= 0.38;
      var inv = this.projectionMatrixInverse.copy(this.projectionMatrix);
      if (inv.invert) inv.invert(); else inv.getInverse(this.projectionMatrix);
    };
  }
  function init() {
    var panel = document.getElementById('panel');
    if (!panel || !document.querySelector('canvas') && !document.getElementById('c3d')) return;
    var css = document.createElement('style');
    css.textContent = '.tp3d-toggle{display:none}@media(max-width:760px){' +
      '#panel,#help{display:none!important}' +
      'body.tp3d-open #panel{display:block!important;left:8px!important;right:8px!important;width:auto!important;top:auto!important;bottom:calc(var(--tp3d-b,8px) + 48px)!important;max-height:36vh!important;z-index:30}' +
      '.tp3d-toggle{display:block;position:fixed;left:10px;bottom:var(--tp3d-b,10px);z-index:31;padding:11px 16px;border:0;border-radius:999px;background:#f5a623;color:#0a1624;font:700 14px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.4)}' +
      '#three-d-hub{bottom:calc(var(--tp3d-b,10px) + 52px)!important}body.tp3d-open #three-d-hub{display:none}}';
    document.head.appendChild(css);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tp3d-toggle'; b.textContent = 'Controls';
    b.setAttribute('aria-controls', 'panel'); b.setAttribute('aria-expanded', 'false');
    function refresh() { cams.forEach(function (c) { c.updateProjectionMatrix(); }); }
    b.addEventListener('click', function () {
      var open = document.body.classList.toggle('tp3d-open');
      b.textContent = open ? 'Close controls' : 'Controls';
      b.setAttribute('aria-expanded', String(open));
      refresh();
    });
    document.body.appendChild(b);
    /* sit above the cookie banner while it is showing */
    function lift() {
      var h = 0;
      [].some.call(document.querySelectorAll('button'), function (x) {
        if (x.textContent.trim() !== 'Essential only') return false;
        for (var n = x; n && n !== document.body; n = n.parentElement) {
          if (getComputedStyle(n).position === 'fixed') { h = n.offsetHeight; return true; }
        }
        return false;
      });
      document.documentElement.style.setProperty('--tp3d-b', (h + 10) + 'px');
    }
    lift(); setTimeout(lift, 1500);
    document.addEventListener('click', function () { setTimeout(lift, 100); });
    /* a dozen or more labels bury the model on a phone: start with them off */
    var lab = document.getElementById('bLabels');
    if (mq.matches && lab && lab.classList.contains('on') && panel.querySelectorAll('input[type=checkbox]').length > 8) lab.click();
    refresh();
  }
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();

/* De-crowd callouts: keep a readable set, hide ones that would touch. The
 * hidden parts can still be clicked, and zooming in brings labels back. */
(function () {
  if (typeof document === 'undefined' || !window.requestAnimationFrame) return;
  var frame = 0;
  function tick() {
    window.requestAnimationFrame(tick);
    if (frame++ % 3) return;
    var els = document.querySelectorAll('.lbl, .tp3d-lbl');
    var max = window.innerWidth <= 760 ? 6 : 10, kept = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.style.display === 'none') continue;
      var r = el.getBoundingClientRect();
      var hit = kept.length >= max || kept.some(function (k) {
        return r.left < k.right + 14 && r.right > k.left - 14 && r.top < k.bottom + 16 && r.bottom > k.top - 16;
      });
      el.style.visibility = hit ? 'hidden' : '';
      if (!hit) kept.push(r);
    }
  }
  window.requestAnimationFrame(tick);
})();

/* The 3D pages' title bar and mode buttons sat underneath the site header, so
 * the buttons could not be clicked. Keep the bar (and the panel) below it. */
(function () {
  if (typeof document === 'undefined') return;
  function place() {
    var bar = document.getElementById('topbar'), head = document.querySelector('body > header');
    if (!bar || !head || getComputedStyle(bar).position !== 'absolute') return;
    bar.style.top = '';
    var sw = document.getElementById('modeswitch'), narrow = window.innerWidth <= 760;
    if (sw) {
      bar.style.flexWrap = narrow ? 'wrap' : '';
      bar.style.height = narrow ? 'auto' : '';
      bar.style.padding = narrow ? '8px 10px' : '';
      sw.style.marginLeft = narrow ? '0' : '';
    }
    var gap = head.getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
    var panel = document.getElementById('panel');
    if (panel) { panel.style.top = ''; panel.style.maxHeight = ''; }
    if (gap <= 2) return;
    bar.style.top = (bar.offsetTop + gap) + 'px';
    if (panel && window.innerWidth > 760) {
      var top = bar.offsetTop + bar.offsetHeight + 6;
      panel.style.top = top + 'px';
      panel.style.maxHeight = 'calc(100% - ' + (top + 16) + 'px)';
    }
  }
  function later() { setTimeout(place, 100); }
  window.addEventListener('load', function () { place(); setTimeout(place, 1200); setTimeout(place, 4000); });
  window.addEventListener('resize', later);
  document.addEventListener('click', later);
})();
