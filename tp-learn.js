/* TransformerPath Learn — phone install card, design-first path, progress,
 * resume, paid ad-free mode and personal access-link redemption.
 *
 * Loaded (deferred) on Learn/course pages only — build-dist stamps it via
 * adsense-inject.js. Everything here is progressive enhancement over the
 * static copy in learn.html; with JS off the path links and access help
 * still read correctly.
 *
 * Paid state = unexpired localStorage 'tp-course-access' (same key as
 * course-gate.js) or the server-issued tp_ent cookie. Paid users get no
 * AdSense slot, no install/consent popups and no promo banners on Learn
 * pages; the ad slot script itself also checks before loading AdSense.
 *
 * Progress is local to this browser (localStorage 'tp-learn-progress-v1'):
 * visited course pages, design-path steps opened, and the last lesson, so
 * "Resume" returns to where the learner left off instead of page one.
 * Track, academy, and hub landing pages never overwrite that saved lesson.
 * Only a real lesson or module page (including a section anchor on it) does.
 */
(function () {
  'use strict';

  var ACCESS_KEY = 'tp-course-access';
  var PROGRESS_KEY = 'tp-learn-progress-v1';

  var DESIGN_PATH = [
    { id: 'flux', label: 'Flux & core', href: '/learn.html#design-chapter-3', also: ['/learn/volume-0/module-1/'] },
    { id: 'sizing', label: 'Sizing & windings', href: '/learn.html#design-chapter-4', also: ['/calculator.html'] },
    { id: 'losses', label: 'Losses & impedance', href: '/learn.html#design-chapter-10', also: ['/learn/volume-9/module-1/'] },
    { id: 'cooling', label: 'Cooling & temperature rise', href: '/learn.html#design-chapter-6', also: ['/learn/volume-8/module-1/'] },
    { id: 'short-circuit', label: 'Short-circuit strength', href: '/learn/volume-10/module-1/', also: [] },
  ];

  /* ── pure helpers (unit-tested in Node) ─────────────────────────── */
  function isPaidRecord(record, now) {
    return !!(record && Number(record.expiry) > (now || Date.now()));
  }
  function stepForLocation(pathname, hash) {
    var path = String(pathname || '').split('?')[0].split('#')[0];
    var here = path + (hash || '');
    function bare(href) {
      var value = String(href || '');
      var cut = value.indexOf('#');
      return { path: cut < 0 ? value : value.slice(0, cut), hash: cut < 0 ? '' : value.slice(cut) };
    }
    function same(a, b) {
      if (a === b) return true;
      if (!a || !b) return false;
      if (a.charAt(a.length - 1) === '/') a = a.slice(0, -1);
      if (b.charAt(b.length - 1) === '/') b = b.slice(0, -1);
      return a === b && a !== '';
    }
    for (var i = 0; i < DESIGN_PATH.length; i++) {
      var s = DESIGN_PATH[i];
      if (s.href === here) return s.id;
      var target = bare(s.href);
      if (!target.hash && same(target.path, path)) return s.id;
      var also = s.also || [];
      for (var j = 0; j < also.length; j++) {
        if (same(bare(also[j]).path, path)) return s.id;
      }
    }
    return null;
  }
  function computeProgress(progress) {
    var done = (progress && progress.steps) || {};
    var count = DESIGN_PATH.filter(function (s) { return !!done[s.id]; }).length;
    return { done: count, total: DESIGN_PATH.length, pct: Math.round((count / DESIGN_PATH.length) * 100) };
  }
  function nextStep(progress) {
    var done = (progress && progress.steps) || {};
    for (var i = 0; i < DESIGN_PATH.length; i++) if (!done[DESIGN_PATH[i].id]) return DESIGN_PATH[i];
    return null;
  }
  function normalizePathname(pathname) {
    var p = String(pathname || '').split('?')[0].split('#')[0];
    if (!p) return '';
    if (p.charAt(0) !== '/') p = '/' + p;
    if (p.length > 11 && p.slice(-11) === '/index.html') p = p.slice(0, -10);
    return p;
  }
  function isLandingPage(pathname) {
    var p = normalizePathname(pathname);
    return p === '/learn.html' || p === '/learn' || p === '/learn/'
      || p === '/engineer-track.html' || p === '/engineer-track' || p === '/engineer-track/'
      || p === '/academy.html' || p === '/academy' || p === '/academy/';
  }
  function isLessonPage(pathname) {
    var p = normalizePathname(pathname);
    if (!p || isLandingPage(p)) return false;
    return p.indexOf('/learn/') === 0 || p.indexOf('/engineer-track/') === 0;
  }
  function sectionHash(hash) {
    var h = String(hash || '');
    if (!h || h === '#') return '';
    if (h.charAt(0) !== '#') h = '#' + h;
    if (h === '#access-help' || h.indexOf('#access=') === 0) return '';
    return h;
  }
  function resumePath(pathname, hash) {
    var p = normalizePathname(pathname);
    if (!isLessonPage(p)) return '';
    return p + sectionHash(hash);
  }
  function shouldSaveResume(pathname, hash) {
    return !!resumePath(pathname, hash);
  }
  function splitHref(href) {
    var value = String(href || '');
    var cut = value.indexOf('#');
    if (cut < 0) return { pathname: normalizePathname(value), hash: '' };
    return { pathname: normalizePathname(value.slice(0, cut)), hash: value.slice(cut) };
  }
  function lessonRecord(path, title) {
    var parts = splitHref(path);
    var saved = resumePath(parts.pathname, parts.hash);
    if (!saved) return null;
    return { href: saved, label: title || 'your last lesson' };
  }
  function mostRecentLesson(progress) {
    var visited = (progress && progress.visited) || {};
    var best = null;
    Object.keys(visited).forEach(function (key) {
      var item = visited[key] || {};
      var candidate = lessonRecord(item.path || key, item.title);
      if (!candidate) return;
      var at = Number(item.at) || 0;
      if (!best || at >= best.at) best = { href: candidate.href, label: candidate.label, at: at };
    });
    return best;
  }
  function hasSavedLesson(progress) {
    var last = progress && progress.last;
    if (last && lessonRecord(last.path, last.title)) return true;
    return !!mostRecentLesson(progress);
  }
  function resumeTarget(progress) {
    var last = progress && progress.last;
    if (last && last.path) {
      var direct = lessonRecord(last.path, last.title);
      if (direct) return { href: direct.href, label: direct.label };
    }
    var recent = mostRecentLesson(progress);
    if (recent) return { href: recent.href, label: recent.label };
    var n = nextStep(progress);
    return n ? { href: n.href, label: n.label } : { href: '/learn/design/module-1/', label: 'How a transformer works' };
  }
  function destinationForStep(step) {
    if (!step) return null;
    var href = step.href;
    var direct = splitHref(href);
    if (!isLessonPage(direct.pathname)) {
      var also = step.also || [];
      for (var i = 0; i < also.length; i++) {
        var parts = splitHref(also[i]);
        if (isLessonPage(parts.pathname)) { href = also[i]; break; }
      }
    }
    return { id: step.id, label: step.label, href: href };
  }
  function stepIndex(id) {
    for (var i = 0; i < DESIGN_PATH.length; i++) if (DESIGN_PATH[i].id === id) return i;
    return -1;
  }
  function stepFromHref(href) {
    var parts = splitHref(href);
    return stepForLocation(parts.pathname, parts.hash);
  }
  function nextLesson(pathname, hash, progress) {
    var id = stepForLocation(pathname || '', hash || '');
    var onStep = !!id;
    if (!id && hasSavedLesson(progress)) id = stepFromHref(resumeTarget(progress).href);
    var idx = stepIndex(id);
    if (idx >= 0 && idx < DESIGN_PATH.length - 1) return destinationForStep(DESIGN_PATH[idx + 1]);
    if (idx === DESIGN_PATH.length - 1 || onStep) return null;
    var fresh = nextStep(progress);
    return fresh ? destinationForStep(fresh) : null;
  }
  function applyVisit(progress, pathname, hash, title, now) {
    var p = {
      steps: Object.assign({}, (progress && progress.steps) || {}),
      visited: Object.assign({}, (progress && progress.visited) || {}),
      last: (progress && progress.last) ? Object.assign({}, progress.last) : null,
    };
    var path = normalizePathname(pathname);
    var at = now || Date.now();
    var saved = resumePath(path, hash);
    p.visited[path] = { title: title || '', at: at };
    if (saved) {
      p.visited[path].path = saved;
      p.last = { path: saved, title: title || '', at: at };
    }
    var step = stepForLocation(path, hash || '');
    if (step) p.steps[step] = at;
    return p;
  }
  function tokenFromHash(hash) {
    var m = /(?:^#|&)access=([A-Za-z0-9._-]+)/.exec(hash || '');
    return m ? m[1] : null;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DESIGN_PATH: DESIGN_PATH, isPaidRecord: isPaidRecord,
      stepForLocation: stepForLocation, computeProgress: computeProgress,
      nextStep: nextStep, resumeTarget: resumeTarget, tokenFromHash: tokenFromHash,
      isLandingPage: isLandingPage, isLessonPage: isLessonPage,
      shouldSaveResume: shouldSaveResume, resumePath: resumePath,
      applyVisit: applyVisit, nextLesson: nextLesson,
    };
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  /* ── browser state ──────────────────────────────────────────────── */
  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function isPaid() {
    if (isPaidRecord(readJSON(ACCESS_KEY))) return true;
    return /(?:^|;\s*)tp_ent=[^;]+/.test(document.cookie || '');
  }
  function readProgress() {
    var p = readJSON(PROGRESS_KEY);
    return (p && typeof p === 'object') ? p : { steps: {}, visited: {}, last: null };
  }
  function saveProgress(p) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function isCoursePage() {
    var p = location.pathname;
    return p === '/learn.html' || p === '/engineer-track.html' || p === '/academy.html'
      || p === '/construction-guide.html' || p.indexOf('/learn/') === 0 || p.indexOf('/engineer-track/') === 0;
  }

  /* ── paid ad-free: strip ads/popups/clutter, keep them stripped ─── */
  function stripClutter() {
    var sel = '.tp-ad, ins.adsbygoogle, #tpInstall, #tpIosHint, #tp-consent, .yearend-2026, #tp-free-teaser';
    document.querySelectorAll(sel).forEach(function (n) { n.remove(); });
    document.body && document.body.style && (document.body.style.paddingBottom = '');
  }
  function paidAdFree() {
    if (!isPaid() || !isCoursePage()) return;
    document.documentElement.classList.add('tp-paid-learn');
    var style = document.createElement('style');
    style.textContent = '.tp-paid-learn .tp-ad,.tp-paid-learn ins.adsbygoogle,.tp-paid-learn #tpInstall,'
      + '.tp-paid-learn #tpIosHint,.tp-paid-learn #tp-consent,.tp-paid-learn .yearend-2026{display:none !important}';
    document.head.appendChild(style);
    stripClutter();
    if (window.MutationObserver) {
      new MutationObserver(stripClutter).observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  /* ── progress + resume ──────────────────────────────────────────── */
  function recordVisit() {
    if (!isCoursePage()) return;
    var title = (document.title || '').replace(/\s*\|\s*TransformerPath\s*$/, '');
    saveProgress(applyVisit(readProgress(), location.pathname, location.hash, title, Date.now()));
  }
  function recordStepClicks() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('[data-tp-step]');
      if (!a) return;
      var p = readProgress();
      p.steps[a.getAttribute('data-tp-step')] = Date.now();
      saveProgress(p);
    });
    window.addEventListener('hashchange', refreshAfterMove);
  }
  function showNextAnchor(anchor, step, withArrow) {
    if (!anchor) return;
    if (!step) {
      anchor.hidden = true;
      anchor.style.setProperty('display', 'none', 'important');
      return;
    }
    anchor.hidden = false;
    anchor.style.removeProperty('display');
    anchor.href = step.href;
    anchor.setAttribute('data-tp-next-lesson', step.id);
    anchor.textContent = 'Next lesson: ' + step.label + (withArrow ? ' →' : '');
  }
  function paintNextLessons() {
    var step = nextLesson(location.pathname, location.hash, readProgress());
    var nodes = document.querySelectorAll('[data-tp-next-lesson]');
    Array.prototype.forEach.call(nodes, function (anchor) {
      showNextAnchor(anchor, step, anchor.id !== 'tp-nav-next');
    });
  }
  function refreshAfterMove() {
    recordVisit();
    var stored = readProgress();
    var resume = resumeTarget(stored);
    var upcoming = nextLesson(location.pathname, location.hash, stored);
    var prog = computeProgress(stored);
    var resumeLink = document.getElementById('tp-nav-resume');
    if (resumeLink) {
      resumeLink.href = resume.href;
      resumeLink.textContent = 'Resume: ' + resume.label;
    }
    var navNext = document.getElementById('tp-nav-next');
    if (upcoming && !navNext && resumeLink && resumeLink.parentNode) {
      navNext = document.createElement('a');
      navNext.id = 'tp-nav-next';
      navNext.style.cssText = 'color:#f5a623;font-weight:700;text-decoration:none';
      resumeLink.parentNode.insertBefore(navNext, resumeLink.nextSibling);
    }
    showNextAnchor(navNext, upcoming, false);
    var status = document.getElementById('tp-nav-progress');
    if (status) status.textContent = 'Design path ' + prog.done + '/' + prog.total + ' (' + prog.pct + '%)';
    renderPath();
    placeNextLessons();
    paintNextLessons();
  }

  /* ── slim course navigation + progress, on every course page ────── */
  function courseNav() {
    if (!isCoursePage() || document.getElementById('tp-course-nav')) return;
    var stored = readProgress();
    var prog = computeProgress(stored);
    var resume = resumeTarget(stored);
    var upcoming = nextLesson(location.pathname, location.hash, stored);
    var nav = document.createElement('nav');
    nav.id = 'tp-course-nav';
    nav.setAttribute('aria-label', 'Course');
    nav.setAttribute('style',
      'position:sticky;top:0;z-index:8000;background:#0d1b2e;color:#e8edf4;border-bottom:1px solid #1e3a5c;'
      + 'padding:8px 14px;font-size:.86rem;display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;'
      + 'font-family:"Segoe UI",system-ui,-apple-system,sans-serif');
    function esc(value) {
      return String(value || '').replace(/[&<>"]/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
      });
    }
    nav.innerHTML =
      '<a href="/learn.html#design-path" style="color:#f5a623;font-weight:700;text-decoration:none">Design path</a>'
      + '<a id="tp-nav-resume" href="' + esc(resume.href) + '" style="color:#e8edf4;text-decoration:none">Resume: ' + esc(resume.label) + '</a>'
      + (upcoming
        ? '<a id="tp-nav-next" data-tp-next-lesson="' + esc(upcoming.id) + '" href="' + esc(upcoming.href) + '" style="color:#f5a623;font-weight:700;text-decoration:none">Next lesson: ' + esc(upcoming.label) + '</a>'
        : '')
      + '<a href="/engineer-track.html" style="color:#e8edf4;text-decoration:none">Engineer Track</a>'
      + '<a href="/academy.html" style="color:#e8edf4;text-decoration:none">Tools</a>'
      + '<a href="/learn.html#access-help" style="color:#e8edf4;text-decoration:none">Access help</a>'
      + '<span id="tp-nav-progress" role="status" style="margin-left:auto;color:#9fb0c4">Design path ' + prog.done + '/' + prog.total
      + ' (' + prog.pct + '%)</span>';
    document.body.insertBefore(nav, document.body.firstChild);
  }

  /* ── phone install card (honest web app, no app-store claim) ────── */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    var btn = document.getElementById('tp-install-btn');
    if (btn) btn.hidden = false;
  });
  function installCard() {
    var host = document.getElementById('tp-install-card');
    if (!host) return;
    var ua = navigator.userAgent || '';
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || navigator.standalone === true;
    var note = host.querySelector('[data-install-note]');
    var btn = host.querySelector('#tp-install-btn');
    if (standalone) {
      if (note) note.textContent = 'You are using the installed web app. Your progress and access stay on this device.';
      if (btn) btn.hidden = true;
      return;
    }
    if (/iPhone|iPad/.test(ua)) {
      if (note) note.textContent = /CriOS|FxiOS|EdgiOS/.test(ua)
        ? 'On iPhone, open transformerpath.com/learn.html in Safari, tap Share, then "Add to Home Screen".'
        : 'On iPhone: tap Share, then "Add to Home Screen". TransformerPath Learn then opens like an app — it is a web app, not an App Store download.';
      if (btn) btn.hidden = true;
    } else if (/Android/.test(ua)) {
      if (note) note.textContent = 'On Android: tap Install below if shown, or use the browser menu (⋮) → "Add to Home screen" / "Install app". It is a web app, not a Play Store download.';
      if (btn && deferredInstall) btn.hidden = false;
    } else if (note) {
      note.textContent = 'On your phone, open this page and use "Add to Home Screen" (iPhone Safari: Share menu; Android Chrome: ⋮ menu). It is a web app, not an app-store download.';
    }
    if (btn) btn.addEventListener('click', function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall = null;
      btn.hidden = true;
    });
  }

  /* ── design path + resume rendering on learn.html ───────────────── */
  function renderPath() {
    var list = document.getElementById('tp-design-path');
    if (!list) return;
    var p = readProgress();
    list.querySelectorAll('[data-tp-step]').forEach(function (a) {
      var done = !!p.steps[a.getAttribute('data-tp-step')];
      a.setAttribute('aria-current', done ? 'false' : 'step');
      var tick = a.querySelector('[data-step-state]');
      if (tick) tick.textContent = done ? '✓ opened' : 'not opened yet';
    });
    var prog = computeProgress(p);
    var bar = document.getElementById('tp-path-progress');
    if (bar) {
      bar.setAttribute('aria-valuenow', String(prog.pct));
      var fill = bar.querySelector('[data-progress-fill]');
      if (fill) fill.style.width = prog.pct + '%';
      var label = document.getElementById('tp-path-progress-label');
      if (label) label.textContent = 'Design path progress on this device: ' + prog.done + ' of ' + prog.total + ' steps opened (' + prog.pct + '%).';
    }
    var resume = resumeTarget(p);
    var r = document.getElementById('tp-resume');
    if (r) {
      r.href = resume.href;
      r.textContent = (hasSavedLesson(p) ? 'Resume where you left off: ' : 'Continue the design path: ') + resume.label + ' →';
    }
    showNextAnchor(document.getElementById('tp-next-lesson'), nextLesson(location.pathname, location.hash, p), true);
    var paidNote = document.getElementById('tp-paid-note');
    if (paidNote && isPaid()) {
      paidNote.hidden = false;
      paidNote.textContent = 'Paid access is active in this browser — Learn pages are ad-free here.';
    }
  }

  /* ── personal access-link redemption ────────────────────────────── */
  var pendingToken = tokenFromHash(location.hash);
  if (pendingToken) {
    // Strip the token from the address bar/history immediately; keep it in memory.
    try { history.replaceState({}, '', location.pathname + location.search + '#access-help'); } catch (e) {}
  }
  function grantAccess(res) {
    var existing = readJSON(ACCESS_KEY);
    var record = {
      expiry: res.expiry,
      paid_at: (existing && existing.paid_at) || new Date().toISOString(),
      tier: res.tier || 'learner',
    };
    if (existing && isPaidRecord(existing) && existing.expiry > record.expiry) record.expiry = existing.expiry;
    try { localStorage.setItem(ACCESS_KEY, JSON.stringify(record)); } catch (e) {}
    if (res.entitlement_token) {
      try {
        document.cookie = 'tp_ent=' + encodeURIComponent(res.entitlement_token)
          + '; expires=' + new Date(record.expiry).toUTCString() + '; path=/; SameSite=Lax'
          + (location.protocol === 'https:' ? '; Secure' : '');
      } catch (e) {}
    }
  }
  function redeemForm() {
    var form = document.getElementById('tp-access-form');
    if (!form) return;
    var status = document.getElementById('tp-access-status');
    var tokenInput = form.querySelector('[name="token"]');
    if (pendingToken && tokenInput) {
      tokenInput.value = pendingToken;
      tokenInput.closest('label').hidden = true;
      if (status) status.textContent = 'Personal access link detected. Enter the email it was sent to, then tap Unlock.';
      var help = document.getElementById('access-help');
      if (help) help.scrollIntoView();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.querySelector('[name="email"]').value.trim();
      var raw = (tokenInput && tokenInput.value.trim()) || '';
      var token = tokenFromHash(raw.indexOf('#') >= 0 ? raw.slice(raw.indexOf('#')) : '#' + raw) || raw;
      if (status) status.textContent = 'Checking your link…';
      fetch('/.netlify/functions/personal-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token, email: email }),
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && res.valid) {
          grantAccess(res);
          pendingToken = null;
          if (status) status.textContent = 'Access unlocked on this device. Learn is now ad-free here — reloading…';
          setTimeout(function () { location.reload(); }, 600);
        } else if (status) {
          status.textContent = 'That link and email did not match, or the link has expired. Check the email it was sent to, or email hello@transformerpath.com from your purchase email and we will re-issue it.';
        }
      }).catch(function () {
        if (status) status.textContent = 'Could not check the link just now. Try again, or email hello@transformerpath.com from your purchase email.';
      });
    });
  }

  function nextLessonAnchor(step) {
    var a = document.createElement('a');
    a.className = 'btn btn-amber';
    a.href = step.href;
    a.setAttribute('data-tp-next-lesson', step.id);
    a.textContent = 'Next lesson: ' + step.label + ' →';
    a.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;max-width:100%;margin-top:14px;background:#f5a623;color:#0d1b2e;font-weight:800;padding:12px 18px;border-radius:10px;text-decoration:none;min-height:44px;white-space:normal;text-align:center;scroll-margin-top:72px';
    return a;
  }
  function placeNextLessons() {
    var step = nextLesson(location.pathname, location.hash, readProgress());
    var blocks = document.querySelectorAll('[data-self-check], #design-module-1-quiz, #quizContainer');
    Array.prototype.forEach.call(blocks, function (node) {
      var sib = node.nextElementSibling;
      var existing = sib && sib.querySelector && sib.querySelector('[data-tp-next-lesson]');
      if (existing) {
        showNextAnchor(existing, step, true);
        return;
      }
      if (!step || !node.parentNode) return;
      var wrap = document.createElement('p');
      wrap.style.margin = '14px 0 0';
      wrap.appendChild(nextLessonAnchor(step));
      node.parentNode.insertBefore(wrap, node.nextSibling);
    });
    if (!isLessonPage(location.pathname)) return;
    var inMain = document.querySelector('main [data-tp-next-lesson]');
    if (inMain) {
      showNextAnchor(inMain, step, true);
      return;
    }
    if (!step) return;
    var main = document.querySelector('main');
    if (!main) return;
    var end = document.createElement('p');
    end.style.margin = '22px 0 0';
    end.appendChild(nextLessonAnchor(step));
    main.appendChild(end);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  paidAdFree();
  ready(function () {
    paidAdFree();
    recordVisit();
    recordStepClicks();
    courseNav();
    installCard();
    renderPath();
    placeNextLessons();
    redeemForm();
  });
})();
