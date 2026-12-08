/* intel-feed-ui.js — X-speed timeline + Reuters desks for TransformerPath Intel.
 * Fetches compact data/intel-feed-ui.json. Never invents dates. Relative
 * "2m ago" / "Live now" are forbidden — source calendar dates only.
 * Content-age tiers: FRESH (0-7d), RECENT (8-30d), ACTIVE PIPELINE, REFERENCE.
 */
(function () {
  'use strict';
  var PAGE = 16;
  var feed = null;
  var tab = 'latest';
  var shown = 0;
  var userRegion = 'Global';
  var scopeFilter = '';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Keep in step with lib/x-share.js. Official intent URL only — no SDK. */
  function intelCanonical(id) {
    return 'https://transformerpath.com/intel.html?utm_source=x&utm_medium=social&utm_campaign=intel_share#p-' + String(id || '');
  }

  function xPostHref(title, pageUrl) {
    var text = String(title || '').replace(/\s+/g, ' ').trim();
    if (text.length > 200) {
      var cut = text.slice(0, 200);
      var trimmed = cut.replace(/\s+\S*$/, '');
      text = trimmed || cut;
    }
    return 'https://x.com/intent/post?text=' + encodeURIComponent(text) +
      '&url=' + encodeURIComponent(pageUrl) +
      '&via=transformerpath';
  }

  function matches(p) {
    if (tab === 'latest') {
      if (p.desk === 'reference') return false;
      if (p.ageTier === 'FRESH' || p.ageTier === 'RECENT') return true;
      return p.isActive && (p.desk === 'news' || p.desk === 'grid' || p.desk === 'awards');
    }
    if (tab === 'tenders') return p.desk === 'tenders';
    if (tab === 'awards') return p.desk === 'awards';
    if (tab === 'capacity' || tab === 'factories') return p.desk === 'capacity' || p.desk === 'factories';
    if (tab === 'materials' || tab === 'metals') return p.desk === 'materials' || p.desk === 'metals';
    if (tab === 'pipeline') return p.desk === 'pipeline';
    if (tab === 'tech') return p.desk === 'tech';
    if (tab === 'reference') return p.desk === 'reference' || p.historicalReference;
    if (tab === 'foryou') {
      if (userRegion === 'Global') return p.desk === 'news' || p.desk === 'grid';
      var r = userRegion;
      var compatible = {
        USA: ['North America'], India: ['India', 'South Asia'],
        'South America': ['Latin America', 'Latin America & the Caribbean'],
        Asia: ['Asia', 'Asia-Pacific', 'China', 'East Asia', 'Southeast Asia', 'Central Asia']
      };
      return ([r].concat(compatible[r] || []).indexOf(p.region) !== -1) && (p.desk === 'news' || p.desk === 'grid' || p.desk === 'tenders' || p.desk === 'awards');
    }
    return true;
  }

  function matchesScope(p) {
    if (!scopeFilter) return true;
    return String(p.equipment_scope || '') === scopeFilter;
  }

  function ageBadgeHtml(ageTier, isActive, isRef) {
    if (isRef || ageTier === 'HISTORICAL') return '<span class="age-badge age-ref" style="background:rgba(159,176,196,.15);color:#9fb0c4;border:1px solid rgba(159,176,196,.35);font-size:.65rem;font-weight:800;padding:2px 7px;border-radius:4px;letter-spacing:.5px">HISTORICAL REFERENCE</span>';
    if (ageTier === 'FRESH') return '<span class="age-badge age-fresh" style="background:rgba(74,222,128,.15);color:#4ade80;border:1px solid rgba(74,222,128,.35);font-size:.65rem;font-weight:800;padding:2px 7px;border-radius:4px;letter-spacing:.5px">FRESH</span>';
    if (ageTier === 'RECENT') return '<span class="age-badge age-recent" style="background:rgba(96,165,250,.15);color:#60a5fa;border:1px solid rgba(96,165,250,.35);font-size:.65rem;font-weight:800;padding:2px 7px;border-radius:4px;letter-spacing:.5px">RECENT</span>';
    if (isActive) return '<span class="age-badge age-active" style="background:rgba(232,196,106,.15);color:#e8c46a;border:1px solid rgba(232,196,106,.35);font-size:.65rem;font-weight:800;padding:2px 7px;border-radius:4px;letter-spacing:.5px">ACTIVE PIPELINE</span>';
    return '<span class="age-badge age-ref" style="background:rgba(159,176,196,.15);color:#9fb0c4;border:1px solid rgba(159,176,196,.35);font-size:.65rem;font-weight:800;padding:2px 7px;border-radius:4px;letter-spacing:.5px">BACKGROUND</span>';
  }

  function card(p) {
    var href = p.url || ('intel.html#p-' + p.id);
    var date = p.date ? esc(p.date) : 'Date not stated';
    var cls = p.cls ? '<span class="cls-badge cls-' + esc(p.cls) + '">' + esc(p.cls) + '</span>' : '';
    var evidence = (p.evidenceGrade && p.evidenceGrade !== 'CONFIRMED' && p.evidenceGrade !== p.cls)
      ? '<span class="cls-badge cls-' + esc(p.evidenceGrade) + '" title="Supported evidence — not yet fully verified. No live portal adapter has confirmed this item.">' + esc(p.evidenceGrade) + '</span>'
      : '';
    var scopeBadge = p.scopeBadge
      ? '<span class="scope-badge" data-equipment-scope="' + esc(p.equipment_scope) + '">' + esc(p.scopeBadge) + '</span>'
      : '';
    var evidenceNote = p.evidenceNote
      ? '<p class="intel-evidence-note" style="font-size:.76rem;color:#f0c14a;margin:6px 0 0">' + esc(p.evidenceNote) + '</p>'
      : '';
    var prov = (window.TPProvenance && p.provenance) ? TPProvenance.intelBadge(p) : '';
    var age = ageBadgeHtml(p.ageTier, p.isActive, p.historicalReference);
    var relevance = p.currentRelevance ? '<div class="intel-relevance" style="font-size:.76rem;color:var(--muted);margin-top:6px;padding-top:4px;border-top:1px dashed var(--border)"><b>Current Relevance:</b> ' + esc(p.currentRelevance) + '</div>' : '';

    return '<article class="intel-post" id="p-' + esc(p.id) + '" data-desk="' + esc(p.desk) + '" data-region="' + esc(p.region) + '" data-age="' + esc(p.ageTier || '') + '" data-scope="' + esc(p.equipment_scope || '') + '" data-transformer-scope="' + (p.transformer_scope_confirmed ? 'confirmed' : 'not-confirmed') + '">' +
      '<div class="intel-avatar" aria-hidden="true">TP</div>' +
      '<div class="intel-body">' +
      '<div class="intel-byline"><strong>TransformerPath</strong><span class="intel-handle">@intel</span>' +
      '<span class="intel-date" title="Source date — not the page-build clock">' + date + '</span> ' + age + '</div>' +
      '<h3 class="intel-headline"><a href="' + esc(href) + '"' + (p.url ? ' target="_blank" rel="noopener"' : '') + '>' + esc(p.headline) + '</a></h3>' +
      (p.soWhat ? '<p class="intel-sowhat">' + esc(p.soWhat) + '</p>' : '') +
      evidenceNote +
      (p.buyer ? '<p class="intel-buyer">Who buys: ' + esc(p.buyer) + '</p>' : '') +
      relevance +
      '<div class="intel-meta">' + [cls, evidence, scopeBadge, prov].filter(Boolean).join(' ') +
      '<span class="intel-region">' + esc(p.region) + '</span>' +
      (p.country ? '<span class="intel-country" title="Country or market named in the report">' + esc(p.country) + '</span>' : '') +
      (p.value ? '<span class="val">' + esc(p.value) + '</span>' : '') +
      '<span class="src">' + esc(p.sourceName || p.src) + '</span></div>' +
      '<div class="intel-actions">' +
      (/^\/tenders\/[a-z0-9-]+\/$/.test(p.tenderRecordHref || '') ? '<a href="' + esc(p.tenderRecordHref) + '">View tender record</a>' : '') +
      '<a class="tp-x-post" href="' + esc(xPostHref(p.headline, intelCanonical(p.id))) + '" target="_blank" rel="noopener">Post on X</a>' +
      '<a class="tp-li-share-inline" data-linkedin-share data-url="' + esc(href) + '" href="' + esc('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(href)) + '" rel="noopener">LinkedIn</a>' +
      '<button type="button" class="intel-copy" data-copy="https://transformerpath.com/intel.html#p-' + esc(p.id) + '">Copy link</button>' +
      (p.region && p.region !== 'Region not stated' ? '<button type="button" class="follow-btn" data-follow-type="region" data-follow-subject="' + esc(p.region) + '" data-follow-label="' + esc(p.region) + '">Follow ' + esc(p.region) + '</button>' : '') +
      '</div></div></article>';
  }

  function list() {
    if (!feed) return [];
    return feed.posts.filter(function (p) { return matches(p) && matchesScope(p); });
  }

  function paint(reset) {
    var host = $('intel-timeline');
    if (!host) return;
    var items = list();
    if (reset) shown = Math.min(PAGE, items.length);
    var slice = items.slice(0, shown);
    var more = items.length > shown;
    var empty = !slice.length ? '<p class="intel-empty">No sourced posts on this desk yet. TransformerPath is the only poster — items appear when the daily desk files them.</p>' : '';
    var honesty = '';
    var statusLabel = window.__TP_INTEL_STATUS && window.__TP_INTEL_STATUS.latest_source_date;
    var feedLabel = feed && feed.honesty && feed.honesty.latest_source_date;
    var label = statusLabel || feedLabel;
    if (label) {
      honesty = '<p class="intel-honesty">Latest sourced item: <b>' + esc(label) + '</b> · dates are on the source, not this visit.</p>';
    }
    host.innerHTML = honesty + empty + slice.map(card).join('') +
      (more ? '<button type="button" class="intel-more" id="intelMore">Show more · ' + (items.length - shown) + ' remaining</button>' : '');
    var btn = $('intelMore');
    if (btn) btn.onclick = function () { shown += PAGE; paint(false); };
    host.querySelectorAll('.intel-copy').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-copy');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied'; }).catch(function () {});
        }
      };
    });
    if (window.TP && window.TP.ready) { /* follow-button.js will upgrade .follow-btn */ }
  }

  function setTab(next) {
    tab = next;
    document.querySelectorAll('.intel-tab').forEach(function (t) {
      var on = t.getAttribute('data-feed') === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var timeline = $('intel-timeline');
    var morePanels = document.querySelectorAll('.intel-legacy-panel');
    if (timeline) timeline.classList.add('active');
    morePanels.forEach(function (p) { p.classList.remove('active'); });
    paint(true);
    if (history.replaceState) history.replaceState(null, '', '#' + tab);
  }

  function bindTabs() {
    document.querySelectorAll('.intel-tab').forEach(function (t) {
      t.addEventListener('click', function () { setTab(t.getAttribute('data-feed')); });
    });
    document.querySelectorAll('.intel-more-desk').forEach(function (t) {
      t.addEventListener('click', function () {
        var panel = t.getAttribute('data-panel');
        document.querySelectorAll('.intel-tab').forEach(function (x) {
          x.classList.remove('active');
          x.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
        var el = document.getElementById('panel-' + panel);
        if (el) el.classList.add('active');
        var tl = $('intel-timeline');
        if (tl) tl.classList.remove('active');
      });
    });
  }

  function detectRegion() {
    try {
      var cached = localStorage.getItem('tp-user-region');
      if (cached) { userRegion = cached; return; }
    } catch (e) { /* ignore */ }
    if (typeof USER_REGION === 'string' && USER_REGION) userRegion = USER_REGION;
  }

  function load() {
    detectRegion();
    bindTabs();
    var hash = (location.hash || '').replace('#', '');
    if (hash && /^(latest|tenders|awards|capacity|factories|materials|metals|pipeline|tech|reference|foryou)$/.test(hash)) tab = hash;
    fetch('data/intel-status.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (st) {
      window.__TP_INTEL_STATUS = st;
      if (feed) paint(false);
    }).catch(function () {});
    fetch('data/intel-feed-ui.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      feed = d;
      setTab(tab);
    }).catch(function () {
      var host = $('intel-timeline');
      if (host && !host.querySelector('.intel-post')) {
        host.insertAdjacentHTML('beforeend', '<p class="intel-empty">Feed JSON unavailable — SSR cards above are the curated first page.</p>');
      }
    });
    var sel = $('region-select');
    if (sel) sel.addEventListener('change', function () {
      userRegion = sel.value || 'Global';
      if (tab === 'foryou') paint(true);
    });
    var scopeSel = $('scope-select');
    if (scopeSel) scopeSel.addEventListener('change', function () {
      scopeFilter = scopeSel.value || '';
      paint(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
