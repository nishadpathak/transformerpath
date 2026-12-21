/* Saved tender searches for /tenders.html.
 *
 * Filters live in this browser (localStorage) and in the page address.
 * Email alerts post only to the existing Intel watchlist function.
 * That function accepts the portal presets below and no other feed.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TP_TENDER_SEARCHES = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEY = 'tp_tender_saved_searches';
  var MAX = 20;
  /* Must match the allow-list in functions/watchlist-subscribe.js. */
  var PRESETS = ['DEWA', 'Etimad', 'MEWRE', 'KAHRAMAA', 'Nama', 'OETC'];
  var ALERT_ENDPOINT = '/.netlify/functions/watchlist-subscribe';
  var DEFAULT_PRESETS = ['DEWA', 'Etimad', 'MEWRE'];

  var CLASSES = [
    { id: '', label: 'Any voltage or MVA' },
    { id: 'kv-lt-100', label: 'Under 100 kV' },
    { id: 'kv-100-219', label: '100-219 kV' },
    { id: 'kv-220-499', label: '220-499 kV' },
    { id: 'kv-500-up', label: '500 kV and above' },
    { id: 'hvdc', label: 'HVDC' },
    { id: 'mva-to-10', label: 'Up to 10 MVA' },
    { id: 'mva-10-100', label: 'Over 10 and under 100 MVA' },
    { id: 'mva-100-up', label: '100 MVA and above' }
  ];
  var CLASS_IDS = {};
  CLASSES.forEach(function (row) { if (row.id) CLASS_IDS[row.id] = row.label; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function clip(value) {
    return String(value == null ? '' : value).trim().slice(0, 80);
  }

  function normalize(filters) {
    var src = filters || {};
    var view = clip(src.view);
    if (view !== 'pipeline' && view !== 'expired') view = '';
    var scopeRaw = clip(src.scope).toLowerCase();
    var scope = (scopeRaw === 'confirmed' || scopeRaw === 'inferred' || scopeRaw === 'unknown') ? scopeRaw : '';
    var classId = clip(src['class'] || src.classId || '');
    var sortRaw = clip(src.sort);
    var sort = (sortRaw === 'deadline-asc' || sortRaw === 'deadline-desc') ? sortRaw : '';
    if (!CLASS_IDS[classId]) classId = '';
    return {
      region: clip(src.region),
      country: clip(src.country),
      product: clip(src.product),
      category: clip(src.category),
      keyword: clip(src.keyword),
      'class': classId,
      scope: scope,
      sort: sort,
      view: view
    };
  }

  function hasSignal(filters) {
    var f = normalize(filters);
    return !!(f.region || f.country || f.product || f.category || f.keyword || f['class'] || f.scope || f.sort);
  }

  function toQuery(filters) {
    var f = normalize(filters);
    var keys = ['region', 'country', 'product', 'category', 'class', 'keyword', 'scope', 'sort', 'view'];
    var parts = [];
    keys.forEach(function (key) {
      var value = f[key];
      if (!value) return;
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    });
    return parts.join('&');
  }

  function fromQuery(search) {
    var params;
    var raw = String(search || '').replace(/^\?/, '');
    try {
      params = new URLSearchParams(raw);
    } catch (e) {
      params = null;
    }
    if (!params) return normalize({});
    return normalize({
      region: params.get('region'),
      country: params.get('country'),
      product: params.get('product'),
      category: params.get('category'),
      keyword: params.get('keyword'),
      'class': params.get('class'),
      scope: params.get('scope'),
      sort: params.get('sort'),
      view: params.get('view')
    });
  }

  function hash(s) {
    var h = 0;
    var i;
    for (i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h).toString(36);
  }

  function labelOf(filters) {
    var f = normalize(filters);
    var parts = [];
    if (f.region) parts.push(f.region);
    if (f.country) parts.push(f.country);
    if (f['class']) parts.push(CLASS_IDS[f['class']]);
    if (f.product) parts.push(f.product);
    if (f.category) parts.push(f.category);
    if (f.keyword) parts.push(f.keyword);
    if (f.scope) parts.push(f.scope + ' scope');
    if (f.sort) parts.push(f.sort === 'deadline-asc' ? 'deadline soonest' : 'deadline latest');
    if (f.view) parts.push(f.view);
    return parts.join(' · ');
  }

  function readList(store) {
    try {
      var parsed = JSON.parse(store.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeList(store, list) {
    try { store.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function save(store, filters) {
    if (!hasSignal(filters)) return { ok: false, reason: 'empty', list: readList(store) };
    var f = normalize(filters);
    var query = toQuery(f);
    var id = 's-' + hash(query);
    var list = readList(store).filter(function (item) { return item && item.id !== id; });
    if (list.length >= MAX) return { ok: false, reason: 'full', list: readList(store) };
    var item = {
      id: id,
      label: labelOf(f),
      query: query,
      filters: f,
      saved_at: new Date().toISOString()
    };
    list.unshift(item);
    writeList(store, list);
    return { ok: true, item: item, list: list };
  }

  function remove(store, id) {
    var list = readList(store).filter(function (item) { return item && item.id !== id; });
    writeList(store, list);
    return list;
  }

  function maxUnit(text, unit) {
    var re = new RegExp('([\\d./±+\\-–\\s]{1,48}?)\\s*' + unit, 'gi');
    var max = null;
    var match;
    while ((match = re.exec(String(text || '')))) {
      var nums = match[1].match(/\d+(?:\.\d+)?/g) || [];
      nums.forEach(function (n) {
        var value = parseFloat(n);
        if (!isNaN(value) && (max == null || value > max)) max = value;
      });
    }
    return max;
  }

  function classHit(text, classId) {
    if (!classId) return true;
    var blob = String(text || '');
    if (classId === 'hvdc') return /hvdc/i.test(blob);
    var kv = maxUnit(blob, 'kv');
    var mva = maxUnit(blob, 'mva');
    if (classId === 'kv-lt-100') return kv != null && kv < 100;
    if (classId === 'kv-100-219') return kv != null && kv >= 100 && kv < 220;
    if (classId === 'kv-220-499') return kv != null && kv >= 220 && kv < 500;
    if (classId === 'kv-500-up') return kv != null && kv >= 500;
    if (classId === 'mva-to-10') return mva != null && mva <= 10;
    if (classId === 'mva-10-100') return mva != null && mva > 10 && mva < 100;
    if (classId === 'mva-100-up') return mva != null && mva >= 100;
    return false;
  }

  function elementText(el) {
    if (!el) return '';
    function attr(name) {
      if (typeof el.getAttribute === 'function') return el.getAttribute(name) || '';
      return el[name] || '';
    }
    return [attr('data-voltage'), attr('data-rating'), attr('data-title')].join(' ');
  }

  function matchesClass(el, classId) {
    return classHit(elementText(el), classId);
  }

  function classOptionsHtml() {
    return CLASSES.map(function (row) {
      return '<option value="' + esc(row.id) + '">' + esc(row.label) + '</option>';
    }).join('');
  }

  function alertPayload(email, presets) {
    var chosen = (Array.isArray(presets) ? presets : []).map(function (p) { return String(p || '').trim(); }).filter(function (p) {
      return PRESETS.indexOf(p) >= 0;
    });
    if (!chosen.length) chosen = DEFAULT_PRESETS.slice();
    return {
      email: String(email || '').trim().toLowerCase(),
      presets: chosen,
      keywords: chosen.join(',')
    };
  }

  function boardHtml() {
    var presets = PRESETS.map(function (name) {
      return '<label><input type="checkbox" name="preset" value="' + esc(name) + '"> ' + esc(name) + '</label>';
    }).join('');
    return '<section id="tp-saved-searches" class="tender-cta" data-tender-cta="1" aria-labelledby="tp-saved-searches-title">' +
      '<h2 id="tp-saved-searches-title" class="tender-cta-title">Saved tender searches</h2>' +
      '<p>Save a region, country, voltage or MVA class, equipment type, and keyword in this browser. One click restores those filters. The address keeps the same filters, so the link can be shared. Email alerts use the existing Intel watchlist signup for the portal presets below. There is no separate tender-alert server.</p>' +
      '<div class="tp-saved-actions">' +
      '<button type="button" class="btn btn-amber btn-sm" id="tp-save-search">Save this search</button>' +
      '<button type="button" class="btn btn-outline btn-sm" id="tp-copy-search">Copy filter link</button>' +
      '<span id="tp-save-status" role="status"></span>' +
      '</div>' +
      '<div id="tp-saved-list"></div>' +
      '<form id="tp-tender-alert-form" data-track-form="tender_saved_search_alert">' +
      '<p class="tender-cta-title">Email alerts for portal presets</p>' +
      '<div class="tp-portal-presets">' + presets + '</div>' +
      '<label for="tp-tender-alert-email">Email me matches</label>' +
      '<input id="tp-tender-alert-email" name="email" type="email" required placeholder="you@company.com" autocomplete="email">' +
      '<button type="submit" class="btn btn-amber btn-sm">Enable email alerts</button>' +
      '</form>' +
      '<p id="tp-tender-alert-status" role="status">Alerts use the sources you watch. If you do not choose any, the defaults are DEWA, Etimad and MEWRE.</p>' +
      '</section>';
  }

  function syncAddress(filters) {
    if (typeof location === 'undefined' || typeof history === 'undefined' || !history.replaceState) return;
    var query = toQuery(filters);
    var next = location.pathname + (query ? '?' + query : '') + (location.hash || '');
    var current = location.pathname + location.search + (location.hash || '');
    if (next === current) return;
    history.replaceState(null, '', next);
  }

  function mount(opts) {
    if (typeof document === 'undefined') return;
    var read = opts && opts.read;
    var write = opts && opts.write;
    var store = (typeof localStorage !== 'undefined') ? localStorage : null;
    var listEl = document.getElementById('tp-saved-list');
    var saveBtn = document.getElementById('tp-save-search');
    var copyBtn = document.getElementById('tp-copy-search');
    var saveStatus = document.getElementById('tp-save-status');
    var form = document.getElementById('tp-tender-alert-form');
    if (!store || !listEl) return;

    function render() {
      var list = readList(store);
      if (!list.length) {
        listEl.innerHTML = '<p class="tp-saved-empty">No saved searches in this browser yet.</p>';
        return;
      }
      listEl.innerHTML = list.map(function (item) {
        return '<div class="tp-saved-row"><span>' + esc(item.label || 'Saved search') + '</span>' +
          '<span class="tp-saved-actions">' +
          '<button type="button" class="btn btn-outline btn-sm" data-restore="' + esc(item.id) + '">Restore</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-remove="' + esc(item.id) + '">Remove</button>' +
          '</span></div>';
      }).join('');
      listEl.querySelectorAll('[data-restore]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-restore');
          var item = readList(store).filter(function (row) { return row.id === id; })[0];
          if (item && write) write(item.filters || fromQuery(item.query));
        });
      });
      listEl.querySelectorAll('[data-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          remove(store, btn.getAttribute('data-remove'));
          render();
        });
      });
    }

    if (saveBtn && !saveBtn.getAttribute('data-bound')) {
      saveBtn.setAttribute('data-bound', '1');
      saveBtn.addEventListener('click', function () {
        var result = save(store, read ? read() : {});
        if (saveStatus) {
          if (result.ok) saveStatus.textContent = 'Saved in this browser.';
          else if (result.reason === 'full') saveStatus.textContent = 'This browser already holds ' + MAX + ' searches. Remove one first.';
          else saveStatus.textContent = 'Choose a region, country, class, equipment type, keyword, or scope grade first.';
        }
        render();
      });
    }
    if (copyBtn && !copyBtn.getAttribute('data-bound')) {
      copyBtn.setAttribute('data-bound', '1');
      copyBtn.addEventListener('click', function () {
        if (read) syncAddress(read());
        var href = (typeof location !== 'undefined') ? location.href : '';
        var done = function (ok) {
          if (saveStatus) saveStatus.textContent = ok ? 'Filter link copied.' : 'Copy the address in the browser bar.';
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(href).then(function () { done(true); }, function () { done(false); });
        } else done(false);
      });
    }
    if (form && !form.getAttribute('data-bound')) {
      form.setAttribute('data-bound', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var emailEl = document.getElementById('tp-tender-alert-email');
        var status = document.getElementById('tp-tender-alert-status');
        var email = emailEl && emailEl.value ? emailEl.value.trim() : '';
        var selected = [];
        form.querySelectorAll('input[name="preset"]:checked').forEach(function (box) {
          selected.push(box.value);
        });
        var body = alertPayload(email, selected);
        if (status) status.textContent = 'Sending…';
        fetch(ALERT_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (res) {
          if (!status) return;
          if (res && res.emailed_user) status.textContent = 'Confirmation emailed. Digests follow the portal presets on the Intel watchlist.';
          else if (res && res.ok && res.reason === 'not_configured') status.textContent = 'Saved for the desk (email delivery is not configured on this deploy).';
          else if (res && res.ok) status.textContent = 'Registered. Check your inbox if email is configured.';
          else status.textContent = (res && res.error) || 'Could not subscribe. Try again.';
        }).catch(function () {
          if (status) status.textContent = 'Network error. Try again.';
        });
      });
    }
    render();
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    MAX: MAX,
    PRESETS: PRESETS,
    DEFAULT_PRESETS: DEFAULT_PRESETS,
    ALERT_ENDPOINT: ALERT_ENDPOINT,
    CLASSES: CLASSES,
    normalize: normalize,
    hasSignal: hasSignal,
    toQuery: toQuery,
    fromQuery: fromQuery,
    labelOf: labelOf,
    save: save,
    remove: remove,
    readList: readList,
    classHit: classHit,
    matchesClass: matchesClass,
    classOptionsHtml: classOptionsHtml,
    alertPayload: alertPayload,
    boardHtml: boardHtml,
    syncAddress: syncAddress,
    mount: mount
  };
});
