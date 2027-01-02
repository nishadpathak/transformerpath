/* Labelled Sponsored slots for guides, calculators and Daily Intel.
 *
 * Slots stay hidden until data/sponsored-slots.json names a real sponsor
 * for that page. Empty or missing data never invents a placement. Outbound
 * sponsor links use rel="sponsored nofollow".
 */
(function (root) {
  var ALLOWED = /(?:^|\/)(?:guides\/|calculator\.html|intel\.html|subscribe\.html|intel\/)/i;

  function allowedPath(pathname) {
    var path = String(pathname || '');
    if (path === '/calculator.html' || path === 'calculator.html') return true;
    if (path === '/intel.html' || path === 'intel.html') return true;
    if (path === '/subscribe.html' || path === 'subscribe.html' || path === '/subscribe' || path === 'subscribe') return true;
    if (path.indexOf('/guides/') === 0 || path.indexOf('guides/') === 0) return true;
    if (path.indexOf('/intel/') === 0 || path.indexOf('intel/') === 0) return true;
    return ALLOWED.test(path);
  }

  function normalizeSlotPath(pathname) {
    var path = String(pathname || '').trim();
    path = path.replace(/\/index\.html$/i, '');
    path = path.replace(/\.html$/i, '');
    path = path.replace(/\/+$/, '');
    return path;
  }

  function sameSlotPath(left, right) {
    return normalizeSlotPath(left) === normalizeSlotPath(right);
  }

  function slotHtml(sponsor) {
    var name = String(sponsor && sponsor.name || '').trim();
    var href = String(sponsor && sponsor.url || '').trim();
    var text = String(sponsor && sponsor.text || '').trim();
    if (!name || !href || !/^https:\/\//i.test(href)) return '';
    return '<aside class="tp-sponsored-slot" data-tp-sponsored-slot="live" aria-label="Sponsored placement">' +
      '<p class="tp-sponsored-kicker">Sponsored</p>' +
      '<p class="tp-sponsored-name"></p>' +
      (text ? '<p class="tp-sponsored-copy"></p>' : '') +
      '<p class="tp-sponsored-link"><a rel="sponsored nofollow" target="_blank"></a></p>' +
      '</aside>';
  }

  function ensureChild(aside, selector, tag, className) {
    var el = aside.querySelector(selector);
    if (el) return el;
    el = aside.ownerDocument.createElement(tag);
    if (className) el.className = className;
    aside.appendChild(el);
    return el;
  }

  function fill(aside, sponsor) {
    var name = String(sponsor.name || '').trim();
    var href = String(sponsor.url || '').trim();
    var text = String(sponsor.text || '').trim();
    if (!name || !href || !/^https:\/\//i.test(href)) return;
    aside.hidden = false;
    aside.removeAttribute('hidden');
    aside.setAttribute('data-tp-sponsored-slot', 'live');
    var nameEl = ensureChild(aside, '.tp-sponsored-name', 'p', 'tp-sponsored-name');
    var copyEl = text ? ensureChild(aside, '.tp-sponsored-copy', 'p', 'tp-sponsored-copy') : aside.querySelector('.tp-sponsored-copy');
    var linkWrap = ensureChild(aside, '.tp-sponsored-link', 'p', 'tp-sponsored-link');
    var link = linkWrap.querySelector('a') || aside.querySelector('a');
    if (!link) {
      link = aside.ownerDocument.createElement('a');
      linkWrap.appendChild(link);
    }
    nameEl.textContent = name;
    if (copyEl) copyEl.textContent = text;
    link.href = href;
    link.rel = 'sponsored nofollow';
    link.target = '_blank';
    link.textContent = name;
  }

  function ensureStyle(doc) {
    if (!doc || doc.getElementById('tp-sponsored-css')) return;
    var style = doc.createElement('style');
    style.id = 'tp-sponsored-css';
    style.textContent =
      '.tp-sponsored-slot{margin:28px 0;padding:14px 16px;border:1px dashed var(--border,#c5d0dc);' +
      'border-radius:12px;background:var(--card,#f7f4ee)}' +
      '.tp-sponsored-kicker{margin:0 0 6px;font-size:.68rem;font-weight:800;letter-spacing:.08em;' +
      'text-transform:uppercase;color:var(--muted,#5b6b7c)}' +
      '.tp-sponsored-name{margin:0 0 6px;font-weight:800}' +
      '.tp-sponsored-copy{margin:0 0 8px;color:var(--text,#243140)}';
    (doc.head || doc.documentElement).appendChild(style);
  }

  function mount(doc, sponsors) {
    if (!doc || !allowedPath((typeof location !== 'undefined' && location.pathname) || '')) return;
    ensureStyle(doc);
    var list = Array.isArray(sponsors) ? sponsors : [];
    var path = (typeof location !== 'undefined' && location.pathname) || '';
    var match = null;
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      if (!row || !row.path) continue;
      if (sameSlotPath(path, row.path)) { match = row; break; }
    }
    var slots = doc.querySelectorAll('[data-tp-sponsored-slot]');
    if (!slots.length) {
      var host = doc.querySelector('main') || doc.querySelector('#main') || doc.body;
      if (!host) return;
      var empty = doc.createElement('aside');
      empty.className = 'tp-sponsored-slot';
      empty.setAttribute('data-tp-sponsored-slot', 'empty');
      empty.hidden = true;
      empty.innerHTML = '<p class="tp-sponsored-kicker">Sponsored</p>';
      host.appendChild(empty);
      slots = doc.querySelectorAll('[data-tp-sponsored-slot]');
    }
    Array.prototype.forEach.call(slots, function (slot) {
      if (!match) {
        slot.hidden = true;
        slot.setAttribute('hidden', '');
        slot.setAttribute('data-tp-sponsored-slot', 'empty');
        return;
      }
      fill(slot, match);
    });
  }

  function boot() {
    if (typeof fetch !== 'function') {
      mount(document, []);
      return;
    }
    fetch('/data/sponsored-slots.json', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : { slots: [] }; })
      .then(function (doc) { mount(document, doc && doc.slots); })
      .catch(function () { mount(document, []); });
  }

  var api = { allowedPath: allowedPath, mount: mount, slotHtml: slotHtml, normalizeSlotPath: normalizeSlotPath, sameSlotPath: sameSlotPath };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  root.tpSponsored = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
