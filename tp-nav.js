/* ============================================================================
   TransformerPath — navigation behaviour
   ----------------------------------------------------------------------------
   Small jobs, no framework:
     1. the hamburger panel below 1024px
     2. the single "More" menu, with Escape and outside-click to close
     3. marking the current page so you can see where you are
     4. announcing filter result counts to assistive technology

   Everything degrades: if this file fails to load, every primary destination is
   still a plain <a href> and remains clickable. Only More and the hamburger
   depend on JS.
   ========================================================================== */
(function () {
  'use strict';

  /* Keep a copy of form submissions (tp-form-store.js). */
  if (document.head && document.querySelector && !document.querySelector('script[src="/tp-form-store.js"]')) {
    var formStore = document.createElement('script');
    formStore.src = '/tp-form-store.js';
    document.head.appendChild(formStore);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  /* Greeting banner for holidays and national days, driven by
     data/greetings.json. One line per occasion: "from" (and optional "to")
     is MM-DD for a date that repeats every year, or YYYY-MM-DD for a moving
     festival, which needs a new line each year. Dates follow the visitor's
     own calendar day. Occasions sharing a day are all shown. The close button
     hides that day's greeting for this visitor. Preview any day with
     ?greet=YYYY-MM-DD. */
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function onDay(g, ymd) {
    var from = g.from || '';
    var to = g.to || from;
    var day = from.length === 10 ? ymd : ymd.slice(5);
    if (from <= to) return day >= from && day <= to;
    return day >= from || day <= to; /* e.g. 31 December to 8 January */
  }

  /* Countries sharing a greeting on one day go on one line:
     "... to our readers in Guatemala and Costa Rica." */
  function merge(rows) {
    var out = [], seen = {};
    rows.forEach(function (g) {
      var m = g.country && /^(.*) in (.+)\.$/.exec(g.text);
      if (!m) { out.push(g); return; }
      var k = m[1] + '|' + (g.local || '');
      if (!seen[k]) {
        seen[k] = { head: m[1], places: [], local: g.local, lang: g.lang };
        out.push(seen[k]);
      }
      var row = seen[k], p = row.places;
      p.push(m[2]);
      row.text = row.head + ' in ' + (p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0]) + '.';
    });
    return out;
  }

  ready(function () {
    if (!window.fetch) return;
    var now = new Date();
    var ymd = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    var preview = /[?&]greet=(\d{4}-\d{2}-\d{2})/.exec(location.search);
    if (preview) ymd = preview[1];
    fetch('/data/greetings.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) { show(list.filter(function (g) { return onDay(g, ymd); }), ymd); })
      .catch(function () {});

    function show(today, ymd) {
      if (!today.length || document.getElementById('tp-greeting')) return;
      /* One key per occasion and season, so a multi-day greeting stays closed,
         including New Year across the year boundary. */
      var year = Number(ymd.slice(0, 4));
      var key = 'tp-greet:' + today.map(function (g) {
        var wraps = (g.to || g.from) < g.from;
        return g.id + '-' + (wraps && ymd.slice(5) <= g.to ? year - 1 : year);
      }).join(',');
      try {
        if (!preview) {
          if (localStorage.getItem(key) === 'closed') return;
          if (key === 'tp-greet:new-year-2026' && localStorage.getItem('tp-ny2027') === 'closed') return;
        }
      } catch (e) {}
      var main = document.querySelector('main') || document.body;
      var box = document.createElement('div');
      box.id = 'tp-greeting';
      box.setAttribute('role', 'note');
      box.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:center;background:#f5a623;color:#0d1b2e;padding:10px 14px;font-size:.95rem;font-weight:700;line-height:1.35;text-align:center';
      var text = document.createElement('div');
      merge(today).forEach(function (g) {
        var line = document.createElement('div');
        if (g.local) {
          var local = document.createElement('bdi');
          local.lang = g.lang || '';
          local.textContent = g.local;
          line.appendChild(local);
          line.appendChild(document.createTextNode(' \u00b7 '));
        }
        line.appendChild(document.createTextNode(g.text));
        text.appendChild(line);
      });
      var close = document.createElement('button');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close greeting');
      close.textContent = '\u00d7';
      close.style.cssText = 'background:none;border:0;color:inherit;font-size:1.4rem;line-height:1;cursor:pointer;padding:0 4px;min-width:32px;min-height:32px';
      close.addEventListener('click', function () {
        box.remove();
        try { localStorage.setItem(key, 'closed'); } catch (e) {}
      });
      box.appendChild(text);
      box.appendChild(close);
      if (main === document.body) main.insertBefore(box, main.firstChild);
      else main.parentNode.insertBefore(box, main);
    }
  });

  ready(function () {
    var nav = document.querySelector('.tpnav');
    var burger = document.querySelector('.menu-toggle');
    var more = document.querySelector('.tpnav-more');
    var moreBtn = more && more.querySelector('.tpnav-more-btn');
    var dropdowns = document.querySelectorAll('.tpnav-dropdown');

    /* ── Hamburger ─────────────────────────────────────────────────────── */
    if (nav && burger) {
      burger.addEventListener('click', function (e) {
        e.preventDefault();
        var open = nav.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      /* A link tap should close the panel, not leave it covering the page. */
      nav.addEventListener('click', function (e) {
        if (e.target.tagName === 'A' && !e.target.classList.contains('tpnav-dropdown-btn') && nav.classList.contains('open')) {
          nav.classList.remove('open');
          burger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    /* ── Dropdown: Directories (with hover grace & click/touch toggle) ─── */
    dropdowns.forEach(function (dd) {
      var btn = dd.querySelector('.tpnav-dropdown-btn');
      var panel = dd.querySelector('.tpnav-dropdown-panel');
      var closeTimer = null;

      function openDropdown() {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        dd.classList.add('open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }

      function closeDropdown(immediate) {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        if (immediate) {
          dd.classList.remove('open');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        } else {
          closeTimer = setTimeout(function () {
            dd.classList.remove('open');
            if (btn) btn.setAttribute('aria-expanded', 'false');
          }, 220);
        }
      }

      // Mouse hover with grace period
      dd.addEventListener('mouseenter', openDropdown);
      dd.addEventListener('mouseleave', function () { closeDropdown(false); });

      // Click / Touch toggle
      if (btn) {
        btn.addEventListener('click', function (e) {
          var isMobile = window.innerWidth < 1024;
          if (isMobile) {
            e.preventDefault();
            e.stopPropagation();
            var isOpen = dd.classList.toggle('open');
            btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          } else {
            // On desktop, clicking opens if not open
            if (!dd.classList.contains('open')) {
              e.preventDefault();
              openDropdown();
            }
          }
        });
      }

      // Keyboard navigation
      dd.addEventListener('focusout', function (e) {
        if (!dd.contains(e.relatedTarget)) {
          closeDropdown(true);
        }
      });
    });

    /* ── More ──────────────────────────────────────────────────────────── */
    function closeMore() {
      if (!more || !more.classList.contains('open')) return;
      more.classList.remove('open');
      if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    }

    if (more && moreBtn) {
      var moreTimer = null;

      function openMore() {
        if (moreTimer) { clearTimeout(moreTimer); moreTimer = null; }
        more.classList.add('open');
        moreBtn.setAttribute('aria-expanded', 'true');
        var panel = more.querySelector('.tpnav-more-panel');
        if (panel) {
          panel.style.right = '0';
          panel.style.left = 'auto';
          var r = panel.getBoundingClientRect();
          if (r.left < 8) { panel.style.right = 'auto'; panel.style.left = '0'; }
        }
      }

      function scheduleCloseMore() {
        if (moreTimer) { clearTimeout(moreTimer); moreTimer = null; }
        moreTimer = setTimeout(function () {
          closeMore();
        }, 220);
      }

      more.addEventListener('mouseenter', openMore);
      more.addEventListener('mouseleave', scheduleCloseMore);

      moreBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var open = more.classList.toggle('open');
        moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
          var panel = more.querySelector('.tpnav-more-panel');
          if (panel) {
            panel.style.right = '0';
            panel.style.left = 'auto';
            var r = panel.getBoundingClientRect();
            if (r.left < 8) { panel.style.right = 'auto'; panel.style.left = '0'; }
          }
        }
      });

      /* Leaving the menu by keyboard should close it too. */
      more.addEventListener('focusout', function (e) {
        if (!more.contains(e.relatedTarget)) closeMore();
      });
    }

    /* ── Global click & Escape to close all open dropdowns ─────────────── */
    document.addEventListener('click', function (e) {
      dropdowns.forEach(function (dd) {
        if (!dd.contains(e.target)) {
          dd.classList.remove('open');
          var btn = dd.querySelector('.tpnav-dropdown-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
      if (more && !more.contains(e.target)) closeMore();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        dropdowns.forEach(function (dd) {
          dd.classList.remove('open');
          var btn = dd.querySelector('.tpnav-dropdown-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
        closeMore();
        if (nav && nav.classList.contains('open') && burger) {
          nav.classList.remove('open');
          burger.setAttribute('aria-expanded', 'false');
          burger.focus();
        }
      }
    });

    /* ── Mark the current page ─────────────────────────────────────────── */
    if (nav) {
      function pageKey(pathname) {
        var key = pathname.replace(/\/+$/, '').replace(/\.html$/i, '');
        return key === '/index' ? '' : key;
      }
      var here = pageKey(location.pathname);
      var links = nav.querySelectorAll('a[href]');
      for (var i = 0; i < links.length; i++) {
        var href = links[i].getAttribute('href');
        if (!href || /^[#?]/.test(href)) continue;
        var target = links[i];
        if (target.origin === location.origin && pageKey(target.pathname) === here) {
          links[i].setAttribute('aria-current', 'page');
        }
      }
    }

    /* ── Filter result counts announce themselves ────────────────────────
       Directory/filter hubs update a count line in place; without a live
       region screen-reader users hear nothing when results change. Mark the
       known count elements (and any [data-result-count]) as polite status
       regions. Done here, once, instead of in every generated hub page. */
    var countEls = document.querySelectorAll(
      '#count, #vndVisibleCount, #accCounts, #kh-count, #parts-result-count,' +
      ' [data-result-count], .result-count, .results-count'
    );
    countEls.forEach(function (el) {
      if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
      if (!el.hasAttribute('role')) el.setAttribute('role', 'status');
      if (!el.hasAttribute('aria-atomic')) el.setAttribute('aria-atomic', 'true');
    });

    /* Company profiles mount structured claims without a full page rebuild. */
    if (document.querySelector('.claim-listing-row') && !document.querySelector('[data-profile-claims]')) {
      var claimsScript = document.createElement('script');
      claimsScript.src = '/lib/profile-claims.js';
      document.body.appendChild(claimsScript);
    }

    /* ── Account label reflects sign-in state when accounts are on ─────── */
    var acct = document.querySelector('[data-tp-account]');
    if (acct) {
      var showAccount = function () {
        try {
          var cfg = window.TP_SUPABASE;
          /* The link ships hidden. Show it only when sign-in is configured, so
             visitors never land on a page that says accounts are not open. */
          if (cfg && cfg.url && cfg.anon) acct.removeAttribute('hidden');
          else acct.style.display = 'none';
        } catch (e) { /* never let this break the header */ }
      };
      /* Most pages do not load the account settings themselves, so fetch them
         here; without this the header has no way to reach sign-in. */
      if (window.TP_SUPABASE) showAccount();
      else {
        var cfgScript = document.createElement('script');
        cfgScript.src = '/supabase-config.js';
        cfgScript.onload = showAccount;
        document.body.appendChild(cfgScript);
      }
    }
  });
})();

/* One path across the TransformerPath sites, plus the Daily Brief founding list
   on the homepage, Daily Intel and part pages. */
(function () {
  'use strict';
  function run() {
    var nav = document.getElementById('mainNav') || document.querySelector('.nav-links');
    if (nav && !nav.querySelector('[data-tp-eco]')) {
      var utils = nav.querySelector('.tpnav-utils');
      [['https://sourcing.transformerpath.com/', 'Sourcing'], ['https://services.transformerpath.com/', 'Services']].forEach(function (l) {
        var a = document.createElement('a');
        a.href = l[0]; a.textContent = l[1]; a.setAttribute('data-tp-eco', '1');
        if (utils && utils.parentNode === nav) nav.insertBefore(a, utils); else nav.appendChild(a);
      });
    }

    var footer = document.querySelector('footer');
    if (!footer || document.getElementById('tp-path')) return;
    var path = document.createElement('nav');
    path.id = 'tp-path';
    path.setAttribute('aria-label', 'From search to service');
    path.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:8px 18px;padding:16px;font-weight:700;font-size:.92rem;border-top:1px solid var(--border,rgba(127,127,127,.3))';
    path.innerHTML = '<a href="/directory.html">1. Find suppliers</a><span aria-hidden="true">&rarr;</span>' +
      '<a href="https://sourcing.transformerpath.com/#request">2. Request a quote</a><span aria-hidden="true">&rarr;</span>' +
      '<a href="https://services.transformerpath.com/">3. Get service help</a>';
    footer.parentNode.insertBefore(path, footer);

    var p = location.pathname;
    if (!/^\/(index(\.html)?|intel(\.html)?|find-a-part(\.html)?|parts(\/.*)?)?$/.test(p)) return;
    var box = document.createElement('section');
    box.id = 'tp-brief';
    box.style.cssText = 'max-width:640px;margin:28px auto;padding:20px;border:1px solid var(--border,rgba(127,127,127,.3));border-radius:12px;box-sizing:border-box;width:calc(100% - 32px)';
    var field = 'display:block;width:100%;box-sizing:border-box;margin:0 0 10px;padding:11px 12px;font:inherit;font-size:16px;border-radius:8px;border:1px solid #8a94a6';
    box.innerHTML = '<h2 style="margin:0 0 6px;font-size:1.2rem">Join the Daily Brief founding list</h2>' +
      '<p style="margin:0 0 12px;font-size:.9rem">A daily email of transformer tenders, grid updates and market intelligence. It has not launched yet, so no emails arrive until it does.</p>' +
      '<form name="subscribe"><input type="hidden" name="form-name" value="subscribe"><p hidden><input name="bot-field"></p>' +
      '<input type="email" name="email" required placeholder="Work email" aria-label="Work email" style="' + field + '">' +
      '<input type="text" name="company" placeholder="Company (optional)" aria-label="Company (optional)" style="' + field + '">' +
      '<select name="interest" aria-label="Interest area (optional)" style="' + field + '"><option value="">Interest area (optional)</option><option value="Manufacturing">Manufacturing &amp; OEMs</option><option value="Utilities">Utilities &amp; Grid</option><option value="EPC">EPC &amp; Engineering</option><option value="Supply">Supply Chain &amp; Materials</option><option value="Market">Market Intelligence</option><option value="Other">Other</option></select>' +
      '<button type="submit" class="btn btn-amber" style="width:100%">Join the founding list</button>' +
      '<p data-msg role="status" style="margin:10px 0 0;font-size:.85rem">Ask to be removed at any time: hello@transformerpath.com</p></form>';
    path.parentNode.insertBefore(box, path);
    var form = box.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button'), msg = form.querySelector('[data-msg]');
      btn.disabled = true;
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() })
        .then(function (r) { if (!r.ok) throw new Error('failed'); msg.textContent = 'You are on the founding list. No confirmation email is sent yet.'; })
        .catch(function () { btn.disabled = false; msg.textContent = 'That did not send. Try again, or email hello@transformerpath.com.'; });
    });
  }
  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

/* Automated site assistant (tp-chat.js): prepared answers and quote requests. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('tp-chat-js')) return;
  var s = document.createElement('script');
  s.id = 'tp-chat-js';
  s.src = '/tp-chat.js?v=1';
  s.defer = true;
  (document.head || document.documentElement).appendChild(s);
})();
