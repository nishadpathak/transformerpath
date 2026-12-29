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
   * Chapters 2–27 are Learning-plan lessons. The five-step design path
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
    { n: 27, id: 'ch-27', label: 'Commissioning & Site Acceptance', href: '/learn/design/chapter-27/' },
  ];

  /* Three further parts after each chapter page, in reading order.
   * Chapter 1 stays the single free lesson. */
  var PART_ROWS = [
    '2|decisions|ch-2-decisions|Specification decisions',
    '2|practice|ch-2-practice|Specification arithmetic',
    '2|review|ch-2-review|Specification review',
    '3|decisions|ch-3-decisions|Core flux decisions',
    '3|practice|ch-3-practice|Core area arithmetic',
    '3|review|ch-3-review|Core review',
    '4|decisions|ch-4-decisions|Current-density decisions',
    '4|practice|ch-4-practice|Conductor arithmetic',
    '4|review|ch-4-review|Winding review',
    '5|decisions|ch-5-decisions|Insulation decisions',
    '5|practice|ch-5-practice|Stress arithmetic',
    '5|review|ch-5-review|Insulation review',
    '6|decisions|ch-6-decisions|Cooling-stage decisions',
    '6|practice|ch-6-practice|Heat arithmetic',
    '6|review|ch-6-review|Cooling review',
    '7|decisions|ch-7-decisions|Tank decisions',
    '7|practice|ch-7-practice|Oil-volume arithmetic',
    '7|review|ch-7-review|Tank review',
    '8|decisions|ch-8-decisions|Dry-type decisions',
    '8|practice|ch-8-practice|Dry-type arithmetic',
    '8|review|ch-8-review|Dry-type review',
    '9|decisions|ch-9-decisions|Design-sheet decisions',
    '9|practice|ch-9-practice|1000 kVA arithmetic',
    '9|review|ch-9-review|Design-sheet review',
    '10|decisions|ch-10-decisions|Loss-split decisions',
    '10|practice|ch-10-practice|Regulation arithmetic',
    '10|review|ch-10-review|Loss review',
    '11|decisions|ch-11-decisions|Test-list decisions',
    '11|practice|ch-11-practice|Reading arithmetic',
    '11|review|ch-11-review|Test review',
    '12|decisions|ch-12-decisions|Standard-family decisions',
    '12|practice|ch-12-practice|Edition arithmetic',
    '12|review|ch-12-review|Standards review',
    '13|decisions|ch-13-decisions|Vector-group decisions',
    '13|practice|ch-13-practice|Phasor arithmetic',
    '13|review|ch-13-review|Vector review',
    '14|decisions|ch-14-decisions|Inrush decisions',
    '14|practice|ch-14-practice|Inrush arithmetic',
    '14|review|ch-14-review|Inrush review',
    '15|decisions|ch-15-decisions|Special-type decisions',
    '15|practice|ch-15-practice|Special-type arithmetic',
    '15|review|ch-15-review|Special-type review',
    '16|decisions|ch-16-decisions|Site decisions',
    '16|practice|ch-16-practice|Life arithmetic',
    '16|review|ch-16-review|Site review',
    '17|decisions|ch-17-decisions|Protection decisions',
    '17|practice|ch-17-practice|Current-transformer arithmetic',
    '17|review|ch-17-review|Protection review',
    '18|decisions|ch-18-decisions|Tender decisions',
    '18|practice|ch-18-practice|Loss-evaluation arithmetic',
    '18|review|ch-18-review|Tender review',
    '19|decisions|ch-19-decisions|Glossary decisions',
    '19|practice|ch-19-practice|Self-check arithmetic',
    '19|review|ch-19-review|Glossary review',
    '20|decisions|ch-20-decisions|Service decisions',
    '20|practice|ch-20-practice|Oil-sample arithmetic',
    '20|review|ch-20-review|Service review',
    '21|decisions|ch-21-decisions|Bushing-grading decisions',
    '21|practice|ch-21-practice|Layer-voltage arithmetic',
    '21|review|ch-21-review|Bushing review',
    '22|decisions|ch-22-decisions|Tap-changer decisions',
    '22|practice|ch-22-practice|Tap-step arithmetic',
    '22|review|ch-22-review|Tap-changer review',
    '23|decisions|ch-23-decisions|Impulse decisions',
    '23|practice|ch-23-practice|Alpha arithmetic',
    '23|review|ch-23-review|Impulse review',
    '24|decisions|ch-24-decisions|Containment decisions',
    '24|practice|ch-24-practice|Clearance arithmetic',
    '24|review|ch-24-review|Fire review',
    '25|decisions|ch-25-decisions|500 MVA decisions',
    '25|practice|ch-25-practice|500 MVA arithmetic',
    '25|review|ch-25-review|500 MVA review',
    '26|decisions|ch-26-decisions|Appendix decisions',
    '26|practice|ch-26-practice|Omitted-data arithmetic',
    '26|review|ch-26-review|Appendix review',
    '27|decisions|ch-27-decisions|Commissioning decisions',
    '27|practice|ch-27-practice|Site-test arithmetic',
    '27|review|ch-27-review|Acceptance review'
  ];

  var PAID_CURRICULUM_LEAD = 'All 26 chapters are open in this browser. Open a lesson from its card. Chapter 1 is also free without a plan.';

  /* ── pure helpers (unit-tested in Node) ─────────────────────────── */
  function isPaidRecord(record, now) {
    return !!(record && Number(record.expiry) > (now || Date.now()));
  }
  var TIER_RANK = { learner: 1, professional: 2, enterprise: 3 };
  /* Redeeming a link never downgrades a browser that already holds a
   * higher tier or a longer term (e.g. Pro bought here, Learning link
   * redeemed here later). */
  function mergeAccessRecord(existing, res, now) {
    var at = now || Date.now();
    var record = {
      expiry: Number(res && res.expiry) || 0,
      paid_at: (existing && existing.paid_at) || new Date(at).toISOString(),
      tier: (res && TIER_RANK[res.tier]) ? res.tier : 'learner',
    };
    if (existing && isPaidRecord(existing, at)) {
      if (existing.expiry > record.expiry) record.expiry = existing.expiry;
      if ((TIER_RANK[existing.tier] || 0) > TIER_RANK[record.tier]) record.tier = existing.tier;
      if (existing.isCreator) record.isCreator = true;
    }
    return record;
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
  function stripSlash(p) {
    var a = String(p || '');
    if (a.length > 1 && a.charAt(a.length - 1) === '/') a = a.slice(0, -1);
    return a;
  }
  function lessonList() {
    var list = [];
    var parts = PART_ROWS.map(function (row) {
      var bits = row.split('|');
      return { n: Number(bits[0]), slug: bits[1], id: bits[2], label: bits[3] };
    });
    for (var c = 0; c < DESIGN_CHAPTERS.length; c++) {
      var ch = DESIGN_CHAPTERS[c];
      list.push({ n: ch.n, slug: '', id: ch.id, label: ch.label, href: ch.href, part: 1 });
      var partNo = 2;
      for (var p = 0; p < parts.length; p++) {
        if (parts[p].n !== ch.n) continue;
        list.push({
          n: ch.n,
          slug: parts[p].slug,
          id: parts[p].id,
          label: parts[p].label,
          href: '/learn/design/chapter-' + ch.n + '/' + parts[p].slug + '/',
          part: partNo
        });
        partNo += 1;
      }
    }
    return list;
  }
  function lessonIndex(pathname) {
    var path = stripSlash(normalizePathname(pathname));
    var list = lessonList();
    for (var i = 0; i < list.length; i++) {
      if (stripSlash(normalizePathname(list[i].href)) === path) return i;
    }
    return -1;
  }
  function lessonDest(lesson) {
    return lesson ? { id: lesson.id, label: lesson.label, href: lesson.href, n: lesson.n, slug: lesson.slug, part: lesson.part } : null;
  }
  function chapterForLocation(pathname) {
    var idx = lessonIndex(pathname);
    if (idx >= 0) return DESIGN_CHAPTERS[lessonList()[idx].n - 1];
    return null;
  }
  function chapterDest(ch) {
    return ch ? { id: ch.id, label: ch.label, href: ch.href, n: ch.n } : null;
  }
  function chapterNeedsGate(pathname) {
    var path = stripSlash(normalizePathname(pathname));
    if (path === '/learn/design/sheet') return true;
    var ch = chapterForLocation(pathname);
    return !!(ch && ch.n >= 2 && ch.n <= 26);
  }
  /* A locked chapter is not a lesson the reader finished. Recording it
   * would make Next skip a chapter they only saw the gate for. */
  function shouldRecordVisit(pathname, paid) {
    return !(chapterNeedsGate(pathname) && !paid);
  }
  function chapterOpened(progress, n) {
    var visited = (progress && progress.visited) || {};
    var list = lessonList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].n !== n) continue;
      var key = normalizePathname(list[i].href);
      if (visited[key] || visited[stripSlash(key)]) return true;
    }
    return false;
  }
  function nextUnreadChapter(progress) {
    var visited = (progress && progress.visited) || {};
    var list = lessonList();
    for (var i = 0; i < list.length; i++) {
      var key = normalizePathname(list[i].href);
      if (!visited[key] && !visited[stripSlash(key)]) return lessonDest(list[i]);
    }
    return null;
  }
  function previousLesson(pathname) {
    var list = lessonList();
    var idx = lessonIndex(pathname);
    if (idx > 0) return lessonDest(list[idx - 1]);
    return null;
  }
  function nextLesson(pathname, hash, progress) {
    var list = lessonList();
    var idx = lessonIndex(pathname);
    if (idx >= 0) {
      if (idx < list.length - 1) return lessonDest(list[idx + 1]);
      return null;
    }
    if (stripSlash(normalizePathname(pathname)) === '/learn/design/sheet') return null;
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
  /* A same-site page to reopen after unlocking: a path with an optional
   * section anchor, never another site, a scheme or a parent directory. */
  function safeReturn(value) {
    var v = String(value || '').trim();
    if (!v || v.length > 200 || v.indexOf('..') !== -1) return '';
    return /^\/(?!\/)[A-Za-z0-9\-_\/.]*(#[A-Za-z0-9\-_]+)?$/.test(v) ? v : '';
  }
  function nextFromHash(hash) {
    var m = /(?:^#|&)next=([^&]+)/.exec(hash || '');
    if (!m) return '';
    try { return safeReturn(decodeURIComponent(m[1])); } catch (e) { return ''; }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DESIGN_PATH: DESIGN_PATH, DESIGN_CHAPTERS: DESIGN_CHAPTERS,
      PAID_CURRICULUM_LEAD: PAID_CURRICULUM_LEAD,
      isPaidRecord: isPaidRecord, mergeAccessRecord: mergeAccessRecord,
      stepForLocation: stepForLocation, computeProgress: computeProgress,
      nextStep: nextStep, resumeTarget: resumeTarget, tokenFromHash: tokenFromHash,
      nextFromHash: nextFromHash, safeReturn: safeReturn,
      isLandingPage: isLandingPage, isLessonPage: isLessonPage,
      shouldSaveResume: shouldSaveResume, resumePath: resumePath,
      applyVisit: applyVisit, nextLesson: nextLesson, previousLesson: previousLesson,
      chapterForLocation: chapterForLocation, chapterNeedsGate: chapterNeedsGate,
      shouldRecordVisit: shouldRecordVisit, chapterOpened: chapterOpened,
      nextUnreadChapter: nextUnreadChapter, lessonList: lessonList,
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
    if (locked) rememberGatedPage();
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
      + '<a href="/book/" style="color:#f5a623;font-weight:700;text-decoration:none">Book contents</a>'
      + '<button type="button" id="tp-nav-bookmark" aria-pressed="false" style="background:none;border:1px solid #1e3a5c;border-radius:8px;color:#e8edf4;min-height:36px;cursor:pointer">☆ Bookmark</button>'
      + '<button type="button" id="tp-nav-font" aria-label="Reading size" style="background:none;border:1px solid #1e3a5c;border-radius:8px;color:#e8edf4;min-height:36px;cursor:pointer">A+</button>'
      + '<a href="/engineer-track.html" style="color:#e8edf4;text-decoration:none">Engineer Track</a>'
      + '<a href="/academy.html" style="color:#e8edf4;text-decoration:none">Tools</a>'
      + '<a href="/learn.html#access-help" style="color:#e8edf4;text-decoration:none">Access help</a>'
      + '<span id="tp-nav-progress" role="status" style="margin-left:auto;color:#9fb0c4">Design path ' + prog.done + '/' + prog.total
      + ' (' + prog.pct + '%)</span>';
    document.body.insertBefore(nav, document.body.firstChild);
    var bar=document.createElement('div');bar.id='tp-read-progress';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Reading progress');
    bar.style.cssText='position:fixed;top:0;left:0;height:4px;background:#f5a623;width:0;z-index:9000';
    document.body.appendChild(bar);
    function onScroll(){var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;bar.style.width=(max>0?Math.min(100,window.scrollY/max*100):0)+'%';}
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
    var marks=readJSON('tp-book-bookmarks-v1')||{};var ch=chapterForLocation(location.pathname);
    var bm=document.getElementById('tp-nav-bookmark');
    if(bm&&ch){var paint=function(){bm.textContent=marks[ch.n]?'★ Bookmarked':'☆ Bookmark';bm.setAttribute('aria-pressed',!!marks[ch.n]);};paint();
      bm.addEventListener('click',function(){marks[ch.n]=!marks[ch.n];try{localStorage.setItem('tp-book-bookmarks-v1',JSON.stringify(marks));}catch(e){}paint();});}
    else if(bm){bm.hidden=true;}
    var fontBtn=document.getElementById('tp-nav-font');var scale=parseFloat(localStorage.getItem('tp-book-font')||'1')||1;
    function applyFont(){var main=document.querySelector('main');if(main)main.style.fontSize=(scale*100)+'%';}
    applyFont();
    if(fontBtn)fontBtn.addEventListener('click',function(){scale=scale>=1.3?0.9:scale+0.1;try{localStorage.setItem('tp-book-font',scale);}catch(e){}applyFont();});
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

  /* ── personal access-link redemption ────────────────────────────── */
  var RETURN_KEY = 'tp-access-return';
  var pendingToken = tokenFromHash(location.hash);
  var pendingNext = nextFromHash(location.hash);
  var RETURN_TTL = 2 * 3600 * 1000;
  /* Stored as "path|time" (or "path|time|link" when an access link named
   * the lesson) so an old lock screen cannot redirect a later, unrelated
   * unlock; anything older than two hours is ignored. */
  function saveReturn(path, fromLink) {
    try { localStorage.setItem(RETURN_KEY, path + '|' + Date.now() + (fromLink ? '|link' : '')); } catch (e) {}
  }
  function readReturn() {
    try {
      var raw = String(localStorage.getItem(RETURN_KEY) || '');
      if (!raw) return null;
      var parts = raw.split('|');
      var at = Number(parts[1]) || 0;
      if (!at || Date.now() - at >= RETURN_TTL) { localStorage.removeItem(RETURN_KEY); return null; }
      var path = safeReturn(parts[0]);
      return path ? { path: path, link: parts[2] === 'link' } : null;
    } catch (e) { return null; }
  }
  if (pendingNext) saveReturn(pendingNext, true);
  /* The lesson to reopen once this device is unlocked: the one named in the
   * access link, or the paid page this browser was turned away from. */
  function accessReturn() {
    var saved = readReturn();
    return pendingNext || (saved ? saved.path : '');
  }
  /* A locked page is remembered, but never over the lesson an access link
   * named, and an anchor the return check rejects falls back to the page. */
  function rememberGatedPage() {
    var current = readReturn();
    if (current && current.link) return;
    var path = location.pathname;
    var here = safeReturn(path + sectionHash(location.hash)) || safeReturn(path);
    if (here) saveReturn(here, false);
  }
  if (pendingToken) {
    // Strip the token from the address bar/history immediately; keep it in memory.
    try { history.replaceState({}, '', location.pathname + location.search + '#access-help'); } catch (e) {}
  }
  /* Returns true only when the grant is readable back from storage.
   * Private browsing / blocked storage would otherwise show "unlocked",
   * redirect to the lesson, and lock again with no explanation. */
  function grantAccess(res) {
    var record = mergeAccessRecord(readJSON(ACCESS_KEY), res);
    try { localStorage.setItem(ACCESS_KEY, JSON.stringify(record)); } catch (e) {}
    if (res.entitlement_token) {
      try {
        document.cookie = 'tp_ent=' + encodeURIComponent(res.entitlement_token)
          + '; expires=' + new Date(record.expiry).toUTCString() + '; path=/; SameSite=Lax'
          + (location.protocol === 'https:' ? '; Secure' : '');
      } catch (e) {}
    }
    return isPaidRecord(readJSON(ACCESS_KEY))
      || /(?:^|;\s*)tp_ent=[^;]+/.test(document.cookie || '');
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
          if (!grantAccess(res)) {
            if (status) status.textContent = 'Your link is valid, but this browser would not save the unlock (private browsing or blocked storage can cause this). Open this page in a normal browser window and tap Unlock again, or use Paid Learn access help below.';
            return;
          }
          pendingToken = null;
          var back = accessReturn();
          try { localStorage.removeItem(RETURN_KEY); } catch (e) {}
          if (status) status.textContent = back
            ? 'Access unlocked on this device. Taking you back to your lesson…'
            : 'Access unlocked on this device. Learn is now ad-free here — reloading…';
          setTimeout(function () {
            if (back) location.href = back;
            else location.reload();
          }, 600);
        } else if (status) {
          status.textContent = (res && res.configured === false)
            ? 'Access links are not switched on just now. Use Paid Learn access help below and we will unlock you.'
            : 'That link and email did not match, or the link has expired. Check the email it was sent to, or use Paid Learn access help below and we will re-issue it.';
        }
      }).catch(function () {
        if (status) status.textContent = 'Could not check the link just now. Try again, or use Paid Learn access help below.';
      });
    });
  }

  function supportForm() {
    var form = document.getElementById('tp-learn-support');
    if (!form) return;
    var status = document.getElementById('tp-learn-support-status');
    var lesson = form.querySelector('[name="lesson"]');
    if (lesson) lesson.value = accessReturn() || '';
    if (/[?&]support=sent/.test(location.search) && status) status.textContent = 'Sent to Learn access support. We will reply to the email you paid with.';
    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) return;
      e.preventDefault();
      if (status) status.textContent = 'Sending…';
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      }).then(function (r) {
        if (!r.ok) throw new Error('send');
        form.reset();
        if (status) status.textContent = 'Sent to Learn access support. We will reply to the email you paid with.';
      }).catch(function () {
        if (status) status.textContent = 'Could not send just now. Try again in a minute.';
      });
    });
  }

  function resendForm() {
    var form = document.getElementById('tp-access-resend');
    if (!form) return;
    var status = document.getElementById('tp-access-resend-status');
    /* Say so up front when self-serve mail is not switched on, instead of
     * promising a link and only explaining after the buyer submits. */
    fetch('/.netlify/functions/access-link', { method: 'GET' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.configured !== false) return;
        Array.prototype.forEach.call(form.querySelectorAll('input, button'), function (el) { el.disabled = true; });
        if (status) status.textContent = 'Self-serve links are not switched on yet. Use Paid Learn access help below and we will send one to the email you paid with.';
      }).catch(function () {});
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.querySelector('[name="email"]').value.trim();
      if (status) status.textContent = 'Sending…';
      fetch('/.netlify/functions/access-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, next: accessReturn() }),
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!status) return;
        if (res && res.ok) {
          status.textContent = 'If that email bought Learning in the last 12 months, a new access link is on its way to it. Open it on this device. Check spam if it has not arrived in a few minutes.';
        } else if (res && res.configured === false) {
          status.textContent = 'Self-serve links are not switched on yet. Use Paid Learn access help below and we will send one.';
        } else {
          status.textContent = 'Could not send just now. Try again in a minute, or use Paid Learn access help below.';
        }
      }).catch(function () {
        if (status) status.textContent = 'Could not send just now. Try again in a minute, or use Paid Learn access help below.';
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
    redeemForm();
    resendForm();
    supportForm();
  });
})();
