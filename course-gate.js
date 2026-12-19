/* TransformerPath course gate — premium learning content, tier-aware.
   Include on any page that is part of the paid learning tier:
     <script src="course-gate.js"></script>

   Access model: same localStorage key as the Design Engineer Track / Learn
   paywalls (tp-course-access), 12-month expiry.

   SECURITY MODEL (updated): access is granted ONLY after a paid Stripe
   Checkout Session is verified by the server-side /.netlify/functions/
   verify-access function. The client no longer trusts ?key=, ?unlocked= or
   ?session_id= on their own — anyone could forge those. Instead, when the
   page loads with ?session_id={CHECKOUT_SESSION_ID} (the Stripe Payment Link
   "after payment" redirect), we ask the server to confirm that session is
   paid and return the tier; only then do we store access.

   NOTE: Stripe Dashboard must set the env secret STRIPE_SECRET_KEY and each
   Payment Link's "after payment" redirect must point at
     https://transformerpath.com/pricing.html?session_id={CHECKOUT_SESSION_ID}&unlocked=<tier>
   Until then verification is unavailable and no new access is granted
   (existing stored access keeps working — it is not revoked).

   Tiers: 'learner' < 'professional' < 'enterprise'. Any paid tier unlocks
   everything this script gates; tier only matters for sections that check a
   minimum via TP_ACCESS.hasTier(). A grant never downgrades or shortens an
   existing higher/longer one. */
(function () {
  var KEY = 'tp-course-access';
  var RANK = { learner: 1, professional: 2, enterprise: 3 };
  var TWELVE_MONTHS = 365 * 24 * 3600 * 1000;

  function readAccess() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }

  function grant(tier, isCreator) {
    var now = Date.now();
    var existing = readAccess();
    var newExpiry = now + TWELVE_MONTHS;
    var tier2 = RANK[tier] ? tier : 'learner';
    if (existing && existing.expiry > now) {
      if (RANK[existing.tier] > RANK[tier2]) tier2 = existing.tier;
      if (existing.expiry > newExpiry) newExpiry = existing.expiry;
    }
    var record = { expiry: newExpiry, paid_at: (existing && existing.paid_at) || new Date().toISOString(), tier: tier2 };
    if (isCreator || (existing && existing.isCreator)) record.isCreator = true;
    try { localStorage.setItem(KEY, JSON.stringify(record)); } catch (e) {}
    return record;
  }

  function currentAccess() {
    var a = readAccess();
    if (a && a.expiry > Date.now()) return a;
    return null;
  }

  // ── Server-side verification ──────────────────────────────────────────
  // POST {session_id} -> /.netlify/functions/verify-access -> {valid, tier, configured}
  function verifySession(sessionId) {
    return fetch('/.netlify/functions/verify-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    }).then(function (r) { return r.json(); }).catch(function () {
      return { valid: false, configured: true, reason: 'network_error' };
    });
  }

  // Exposed so pages can do finer-grained, tier-specific gating if needed.
  window.TP_ACCESS = {
    get: currentAccess,
    hasAnyAccess: function () { return !!currentAccess(); },
    hasTier: function (min) {
      var a = currentAccess();
      if (!a) return false;
      var need = RANK[min] || RANK.learner;
      return (RANK[a.tier] || RANK.learner) >= need;
    },
    // Async: verify a Stripe session on the server; grant on success.
    verify: function (sessionId, cb) {
      verifySession(sessionId).then(function (res) {
        if (res && res.valid) {
          grant(res.tier || 'learner', false);
          // Persist the server-issued entitlement token (SameSite=Lax, Secure on
          // https, path=/, 12-month) so gated content delivery can verify it.
          if (res.entitlement_token) {
            try {
              var e = new Date(); e.setFullYear(e.getFullYear() + 1);
              document.cookie = 'tp_ent=' + encodeURIComponent(res.entitlement_token) + '; expires=' + e.toUTCString() + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
            } catch (x) {}
          }
        }
        if (typeof cb === 'function') cb(res);
        return res;
      });
    },
  };

  var params = new URLSearchParams(location.search);
  var sessionId = params.get('session_id');

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) { resolve(); return; }
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('script')); };
      document.head.appendChild(s);
    });
  }

  function studentBadge() {
    function read() {
      if (!window.TP || !TP.whenReady || !TP.getStudentAccess) return Promise.resolve(false);
      return TP.whenReady().then(function (state) {
        if (!state || !state.configured || !TP.user) return false;
        return TP.getStudentAccess().then(function (access) { return !!(access && access.student_badge === true); }, function () { return false; });
      }, function () { return false; });
    }
    if (window.TP && TP.whenReady) return read();
    return loadScript('supabase-config.js').then(function () { return loadScript('supabase.js'); }).then(read, function () { return false; });
  }

  // If we already have valid access, the page stays open immediately.
  if (currentAccess()) return;

  // Otherwise, if this is a Stripe return with a session, verify on the server
  // first and only grant when it is confirmed paid. ?unlocked= is NOT trusted:
  // it is used only by analytics for purchase tracking, never for access.
  if (sessionId) {
    verifySession(sessionId).then(function (res) {
      if (res && res.valid) {
        grant(res.tier || 'learner', false);
        // Clean the query string so refresh doesn't re-verify, then reload.
        history.replaceState({}, '', location.pathname + (location.hash || ''));
        location.reload();
      } else {
        showGate();
      }
    });
    return;
  }

  // Free-teaser pages (e.g. calculator.html) stay usable; soft upsell instead of lock.
  var freeTeaser = document.documentElement.getAttribute('data-tp-free-teaser') === '1'
    || (document.currentScript && document.currentScript.getAttribute('data-free-teaser') === '1')
    || !!(window.TP_COURSE_GATE && window.TP_COURSE_GATE.freeTeaser);

  if (freeTeaser) {
    studentBadge().then(function (badge) { if (!badge) showTeaserBanner(); });
    return;
  }

  // A student badge opens the page without writing a paid localStorage grant.
  studentBadge().then(function (badge) { if (!badge) showGate(); });

  function showGate() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', lock);
    } else {
      lock();
    }
  }

  function showTeaserBanner() {
    function inject() {
      if (!document.body || document.getElementById('tp-free-teaser')) return;
      var b = document.createElement('div');
      b.id = 'tp-free-teaser';
      b.setAttribute('role', 'region');
      b.setAttribute('aria-label', 'Free calculator preview');
      b.setAttribute('style',
        'position:sticky;top:0;z-index:9000;background:linear-gradient(90deg,#0d1b2e,#14304f);' +
        'color:#e8edf4;border-bottom:1px solid #1e3a5c;padding:10px 16px;font-size:.88rem;' +
        'display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;' +
        'font-family:"Segoe UI",system-ui,-apple-system,sans-serif');
      b.innerHTML =
        '<span style="max-width:640px;line-height:1.45;text-align:center">' +
        '<b style="color:#f5a623">Free preview</b> — run a first-pass design here. ' +
        'Yearly Access unlocks the full Design Engineer Track, design course and academy tools.' +
        '</span>' +
        '<a href="pricing.html" style="background:#f5a623;color:#0d1b2e;font-weight:800;' +
        'padding:8px 16px;border-radius:8px;text-decoration:none;white-space:nowrap">See plans →</a>' +
        '<button type="button" aria-label="Dismiss" style="background:transparent;border:1px solid #3a516e;' +
        'color:#9fb0c4;border-radius:8px;padding:6px 10px;cursor:pointer">Dismiss</button>';
      b.querySelector('button').addEventListener('click', function () { b.remove(); });
      document.body.insertBefore(b, document.body.firstChild);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
    else inject();
  }

  // Remember this page so unlocking on this device returns here.
  function rememberPage() {
    var p = location.pathname + (/^#[A-Za-z0-9\-_]+$/.test(location.hash) ? location.hash : '');
    if (!/^\/(?!\/)[A-Za-z0-9\-_\/.]*(#[A-Za-z0-9\-_]+)?$/.test(p)) return;
    try {
      // Never over a fresh lesson that an access link named.
      var cur = String(localStorage.getItem('tp-access-return') || '').split('|');
      if (cur[2] === 'link' && Date.now() - (Number(cur[1]) || 0) < 2 * 3600 * 1000) return;
      localStorage.setItem('tp-access-return', p + '|' + Date.now());
    } catch (e) {}
  }

  function lock() {
    if (!document.body) return;
    rememberPage();
    document.documentElement.style.overflow = 'hidden';
    var d = document.createElement('div');
    d.id = 'tp-gate';
    d.setAttribute('style',
      'position:fixed;inset:0;z-index:99999;background:#0d1b2e;color:#fff;' +
      'display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;' +
      'font-family:"Segoe UI",system-ui,-apple-system,sans-serif');
    d.innerHTML =
      '<div style="max-width:520px">' +
      '<div style="font-size:3rem;margin-bottom:10px">🔒</div>' +
      '<h1 style="font-size:1.6rem;margin:0 0 10px">Premium learning content</h1>' +
      '<p style="color:#b8c4d4;font-size:.98rem;line-height:1.6;margin:0 0 22px">' +
      'The TransformerPath courses, 3D models, formulas and design calculators are part of ' +
      '<b style="color:#fff">Yearly Access</b> — three plans from $199/year, everything included.</p>' +
      '<div style="border:1px solid #2c3e57;border-radius:10px;padding:14px 16px;margin:0 0 20px;text-align:left">' +
      '<p style="margin:0 0 6px;font-weight:800;color:#fff">Already paid? Get back in first</p>' +
      '<p style="color:#b8c4d4;font-size:.9rem;line-height:1.55;margin:0 0 10px">Access is stored in the browser you paid in, so this device may not be unlocked yet. ' +
      'Open your personal access link (emailed to your purchase email) on this device, or ask for a new one. ' +
      'It goes only to the email you paid with, you come back to this page once it is unlocked, and you do not pay twice.</p>' +
      '<a href="learn.html#access-help" style="display:inline-block;border:1px solid #f5a623;color:#f5a623;font-weight:800;padding:10px 18px;border-radius:10px;text-decoration:none">Get my access link</a></div>' +
      '<a href="pricing.html" style="display:inline-block;background:#f5a623;color:#0d1b2e;' +
      'font-weight:800;padding:14px 34px;border-radius:10px;text-decoration:none;font-size:1.05rem">See Plans — from $199/year →</a>' +
      '<p style="margin:22px 0 0"><a href="learn.html" style="color:#f5a623;text-decoration:none;font-weight:600">← Back to Learn</a>' +
      '<span style="color:#44536b"> · </span>' +
      '<a href="engineer-track.html" style="color:#f5a623;text-decoration:none;font-weight:600">See the full program →</a></p>' +
      '</div>';
    document.body.appendChild(d);
  }
})();
