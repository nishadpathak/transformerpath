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

  /* Full design course, chapter order. Chapter 1 is the free module.
   * Chapters 2–26 are Learning-plan lessons. The five-step design path
   * above stays a separate practice route. */
  var DESIGN_CHAPTERS = [
    { n: 1, id: 'ch-1', label: 'Fundamentals', href: '/learn/design/module-1/' },
    { n: 2, id: 'ch-2', label: 'Classification & Specification', href: '/learn/design/chapter-2/' },
    { n: 3, id: 'ch-3', label: 'Core Design & CRGO', href: '/learn/design/chapter-3/' },
    { n: 4, id: 'ch-4', label: 'Windings & Current Density', href: '/learn/design/chapter-4/' },
    { n: 5, id: 'ch-5', label: 'Insulation System', href: '/learn/design/chapter-5/' },
    { n: 6, id: 'ch-6', label: 'Thermal & Cooling Design', href: '/learn/design/chapter-6/' },
    { n: 7, id: 'ch-7', label: 'Tank & Accessories', href: '/learn/design/chapter-7/' },
    { n: 8, id: 'ch-8', label: 'Dry-Type & Cast Resin', href: '/learn/design/chapter-8/' },
    { n: 9, id: 'ch-9', label: 'Worked Design Example', href: '/learn/design/chapter-9/' },
    { n: 10, id: 'ch-10', label: 'Losses, Impedance & Efficiency', href: '/learn/design/chapter-10/' },
    { n: 11, id: 'ch-11', label: 'Testing & Type Tests', href: '/learn/design/chapter-11/' },
    { n: 12, id: 'ch-12', label: 'Standards', href: '/learn/design/chapter-12/' },
    { n: 13, id: 'ch-13', label: 'Vector Groups', href: '/learn/design/chapter-13/' },
    { n: 14, id: 'ch-14', label: 'Inrush', href: '/learn/design/chapter-14/' },
    { n: 15, id: 'ch-15', label: 'Special Types', href: '/learn/design/chapter-15/' },
    { n: 16, id: 'ch-16', label: 'Site & Life', href: '/learn/design/chapter-16/' },
    { n: 17, id: 'ch-17', label: 'Protection', href: '/learn/design/chapter-17/' },
    { n: 18, id: 'ch-18', label: 'Procurement & Tendering', href: '/learn/design/chapter-18/' },
    { n: 19, id: 'ch-19', label: 'Glossary & Self-Test', href: '/learn/design/chapter-19/' },
    { n: 20, id: 'ch-20', label: 'After-Sales & Service', href: '/learn/design/chapter-20/' },
    { n: 21, id: 'ch-21', label: 'Bushings', href: '/learn/design/chapter-21/' },
    { n: 22, id: 'ch-22', label: 'Tap-Changers', href: '/learn/design/chapter-22/' },
    { n: 23, id: 'ch-23', label: 'Impulse & Stress Control', href: '/learn/design/chapter-23/' },
    { n: 24, id: 'ch-24', label: 'Fire, Containment & Environment', href: '/learn/design/chapter-24/' },
    { n: 25, id: 'ch-25', label: 'Worked 500 MVA Design', href: '/learn/design/chapter-25/' },
    { n: 26, id: 'ch-26', label: 'Engineering Data Appendix', href: '/learn/design/chapter-26/' },
  ];

  var PAID_CURRICULUM_LEAD = 'All 26 chapters are open in this browser. Open a lesson from its card. Chapter 1 is also free without a plan.';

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
  function resumePath(pathname, hash, search) {
    var p = normalizePathname(pathname);
    if (!isLessonPage(p)) return '';
    if (p === '/learn/design/chapter.html' && /[?&]chapter=[a-z-]+/.test(search || '')) {
      return p + search;
    }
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
    var q = String(path || '').indexOf('?');
    var search = q < 0 ? '' : String(path).slice(q).split('#')[0];
    var saved = resumePath(parts.pathname, parts.hash, search);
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
  /* Design-curriculum chapters 2-6 are read in the chapter reader;
   * chapter 1 is the free module page. Progress key is shared with
   * learn/design/chapter.html ('tp-chapter-progress-v1'). */
  var CHAPTERS = [
    { n: 2, id: 'classification', label: 'Classification & Specification' },
    { n: 3, id: 'core', label: 'Core Design & CRGO' },
    { n: 4, id: 'windings', label: 'Windings & Current Density' },
    { n: 5, id: 'insulation', label: 'Insulation System' },
    { n: 6, id: 'cooling', label: 'Thermal & Cooling Design' },
  ];
  function chapterHref(ch) { return '/learn/design/chapter.html?chapter=' + ch.id; }
  function chapterContinueTarget(progress) {
    var done = (progress && progress.done) || {};
    var last = progress && progress.last;
    var i, ch;
    if (last && !done[last]) {
      for (i = 0; i < CHAPTERS.length; i++) {
        if (CHAPTERS[i].id === last) {
          ch = CHAPTERS[i];
          return { href: chapterHref(ch), label: 'Resume Chapter ' + ch.n + ': ' + ch.label };
        }
      }
    }
    for (i = 0; i < CHAPTERS.length; i++) {
      if (!done[CHAPTERS[i].id]) {
        ch = CHAPTERS[i];
        return { href: chapterHref(ch), label: 'Continue: Chapter ' + ch.n + ': ' + ch.label };
      }
    }
    return { href: '/learn/design/chapter-7/', label: 'Continue: Chapter 7: Tank & Accessories' };
  }
  function resumePathForLocation(pathname, search, hash) {
    if (pathname === '/learn/design/chapter.html' && /[?&]chapter=[a-z-]+/.test(search || '')) {
      return pathname + search;
    }
    var h = /^#(flux|sizing|losses|cooling|short-circuit|exercises)$/.test(hash || '') ? hash : '';
    return pathname + h;
  }
  var LANDING_PATHS = ['/learn.html', '/engineer-track.html', '/academy.html'];
  function isLandingPath(path) {
    var clean = String(path || '').split('#')[0];
    return LANDING_PATHS.indexOf(clean) !== -1;
  }
  function scrollKey(pathname) { return 'tp-learn-scroll:' + pathname; }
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
  function stripSlash(p) {
    var a = String(p || '');
    if (a.length > 1 && a.charAt(a.length - 1) === '/') a = a.slice(0, -1);
    return a;
  }
  function chapterForLocation(pathname) {
    var path = stripSlash(normalizePathname(pathname));
    for (var i = 0; i < DESIGN_CHAPTERS.length; i++) {
      if (stripSlash(normalizePathname(DESIGN_CHAPTERS[i].href)) === path) return DESIGN_CHAPTERS[i];
    }
    return null;
  }
  function chapterDest(ch) {
    return ch ? { id: ch.id, label: ch.label, href: ch.href, n: ch.n } : null;
  }
  function chapterNeedsGate(pathname) {
    var ch = chapterForLocation(pathname);
    return !!(ch && ch.n >= 2 && ch.n <= 26);
  }
  /* A locked chapter is not a lesson the reader finished. Recording it
   * would make Next skip a chapter they only saw the gate for. */
  function shouldRecordVisit(pathname, paid) {
    return !(chapterNeedsGate(pathname) && !paid);
  }
  function chapterOpened(progress, n) {
    var ch = DESIGN_CHAPTERS[n - 1];
    if (!ch) return false;
    var visited = (progress && progress.visited) || {};
    var key = normalizePathname(ch.href);
    return !!(visited[key] || visited[stripSlash(key)]);
  }
  function nextUnreadChapter(progress) {
    var visited = (progress && progress.visited) || {};
    for (var i = 0; i < DESIGN_CHAPTERS.length; i++) {
      var key = normalizePathname(DESIGN_CHAPTERS[i].href);
      if (!visited[key] && !visited[stripSlash(key)]) return chapterDest(DESIGN_CHAPTERS[i]);
    }
    return null;
  }
  function previousLesson(pathname) {
    var ch = chapterForLocation(pathname);
    if (!ch || ch.n <= 1) return null;
    return chapterDest(DESIGN_CHAPTERS[ch.n - 2]);
  }
  function nextLesson(pathname, hash, progress) {
    var ch = chapterForLocation(pathname);
    if (ch) {
      if (ch.n < DESIGN_CHAPTERS.length) return chapterDest(DESIGN_CHAPTERS[ch.n]);
      return null;
    }
    var id = stepForLocation(pathname || '', hash || '');
    var onStep = !!id;
    if (!id && hasSavedLesson(progress)) id = stepFromHref(resumeTarget(progress).href);
    var idx = stepIndex(id);
    if (idx >= 0 && idx < DESIGN_PATH.length - 1) return destinationForStep(DESIGN_PATH[idx + 1]);
    if (onStep && idx === DESIGN_PATH.length - 1) return null;
    if (idx === DESIGN_PATH.length - 1) return nextUnreadChapter(progress);
    var fresh = nextStep(progress);
    if (fresh) return destinationForStep(fresh);
    if (!onStep) return nextUnreadChapter(progress);
    return null;
  }
  function applyVisit(progress, pathname, hash, title, now, search) {
    var p = {
      steps: Object.assign({}, (progress && progress.steps) || {}),
      visited: Object.assign({}, (progress && progress.visited) || {}),
      last: (progress && progress.last) ? Object.assign({}, progress.last) : null,
    };
    var path = normalizePathname(pathname);
    var at = now || Date.now();
    var saved = resumePath(path, hash, search);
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
      DESIGN_PATH: DESIGN_PATH, DESIGN_CHAPTERS: DESIGN_CHAPTERS,
      PAID_CURRICULUM_LEAD: PAID_CURRICULUM_LEAD,
      isPaidRecord: isPaidRecord,
      stepForLocation: stepForLocation, computeProgress: computeProgress,
      nextStep: nextStep, resumeTarget: resumeTarget, tokenFromHash: tokenFromHash,
      isLandingPage: isLandingPage, isLessonPage: isLessonPage,
      shouldSaveResume: shouldSaveResume, resumePath: resumePath,
      applyVisit: applyVisit, nextLesson: nextLesson, previousLesson: previousLesson,
      chapterForLocation: chapterForLocation, chapterNeedsGate: chapterNeedsGate,
      shouldRecordVisit: shouldRecordVisit, chapterOpened: chapterOpened,
      nextUnreadChapter: nextUnreadChapter,
      isLandingPath: isLandingPath, scrollKey: scrollKey,
      CHAPTERS: CHAPTERS, chapterHref: chapterHref, chapterContinueTarget: chapterContinueTarget,
      resumePathForLocation: resumePathForLocation,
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
    if (!shouldRecordVisit(location.pathname, isPaid())) return;
    var title = (document.title || '').replace(/\s*\|\s*TransformerPath\s*$/, '');
    saveProgress(applyVisit(readProgress(), location.pathname, location.hash, title, Date.now(), location.search));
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
  function showPrevAnchor(anchor, step) {
    if (!anchor) return;
    if (!step) {
      anchor.hidden = true;
      anchor.style.setProperty('display', 'none', 'important');
      return;
    }
    anchor.hidden = false;
    anchor.style.removeProperty('display');
    anchor.href = step.href;
    anchor.setAttribute('data-tp-prev-lesson', step.id);
    anchor.textContent = 'Previous lesson: ' + step.label;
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
  function paintChapterTicks() {
    var progress = readProgress();
    for (var i = 0; i < DESIGN_CHAPTERS.length; i++) {
      var ch = DESIGN_CHAPTERS[i];
      var card = document.getElementById('design-chapter-' + ch.n);
      if (!card) continue;
      var tick = card.querySelector('[data-chapter-state]');
      if (!tick) {
        var heading = card.querySelector('h3');
        if (!heading) continue;
        tick = document.createElement('span');
        tick.setAttribute('data-chapter-state', '');
        tick.style.cssText = 'display:block;margin-top:4px;color:#1e9e5a;font-size:.75rem;font-weight:800';
        heading.appendChild(tick);
      }
      tick.textContent = chapterOpened(progress, ch.n) ? 'Opened on this device' : '';
    }
  }
  function paintCurriculum() {
    paintChapterTicks();
    var lead = document.getElementById('design-curriculum-lead');
    if (!lead || !isPaid()) return;
    lead.textContent = PAID_CURRICULUM_LEAD;
    Array.prototype.forEach.call(document.querySelectorAll('[data-chapter-lock]'), function (el) {
      el.hidden = true;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-chapter-lesson]'), function (el) {
      el.hidden = false;
    });
    var feat = document.querySelector('#featured a.btn');
    if (!feat) return;
    var match = /#design-chapter-(\d+)/.exec(feat.getAttribute('href') || '');
    if (!match) return;
    var ch = DESIGN_CHAPTERS[Number(match[1]) - 1];
    if (!ch) return;
    feat.href = ch.href;
    feat.textContent = 'Open chapter ' + ch.n + ' →';
  }
  function syncChapterGate() {
    if (!chapterNeedsGate(location.pathname)) return;
    var locked = !isPaid();
    if (locked) document.documentElement.setAttribute('data-chapter-locked', '1');
    else document.documentElement.removeAttribute('data-chapter-locked');
    var gate = document.getElementById('tp-chapter-gate');
    if (gate) gate.hidden = !locked;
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
    showPrevAnchor(document.getElementById('tp-nav-prev'), previousLesson(location.pathname));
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
      + (previousLesson(location.pathname)
        ? '<a id="tp-nav-prev" data-tp-prev-lesson="' + esc(previousLesson(location.pathname).id) + '" href="' + esc(previousLesson(location.pathname).href) + '" style="color:#e8edf4;text-decoration:none">Previous lesson: ' + esc(previousLesson(location.pathname).label) + '</a>'
        : '<a id="tp-nav-prev" hidden style="color:#e8edf4;text-decoration:none"></a>')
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
    paintCurriculum();
    var paidNote = document.getElementById('tp-paid-note');
    if (paidNote && isPaid()) {
      paidNote.hidden = false;
      paidNote.textContent = 'Paid access is active in this browser — Learn pages are ad-free here.';
    }
  }

  /* ── curriculum Continue button (chapters 2-6 reader) ───────────── */
  function renderChapterContinue() {
    var btn = document.getElementById('tp-chapter-continue');
    if (!btn) return;
    var target = chapterContinueTarget(readJSON('tp-chapter-progress-v1'));
    btn.href = target.href;
    btn.textContent = target.label + ' \u2192';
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
      Array.prototype.forEach.call(document.querySelectorAll('[data-tp-prev-lesson]'), function (anchor) {
        showPrevAnchor(anchor, previousLesson(location.pathname));
      });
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
  syncChapterGate();
  paidAdFree();
  window.addEventListener('pageshow', function () { paintCurriculum(); });
  ready(function () {
    syncChapterGate();
    paidAdFree();
    recordVisit();
    recordStepClicks();
    courseNav();
    installCard();
    renderPath();
    placeNextLessons();
    renderChapterContinue();
    redeemForm();
  });
})();
