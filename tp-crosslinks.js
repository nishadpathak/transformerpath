(function () {
  'use strict';
  var MANUFACTURERS = [
    ['Hitachi Energy India', '/manufacturers/hitachi-energy-india/'],
    ['Hitachi Energy Finland', '/manufacturers/hitachi-energy-finland/'],
    ['Hitachi Energy', '/manufacturers/hitachi-energy/'],
    ['Siemens Energy India', '/manufacturers/siemens-energy-india/'],
    ['Siemens Energy', '/manufacturers/siemens-energy/'],
    ['HD Hyundai Electric', '/manufacturers/hd-hyundai-electric/'],
    ['GE Vernova T&D India', '/manufacturers/ge-vernova-tandd-india/'],
    ['GE Vernova', '/manufacturers/ge-vernova/'],
    ['CG Power', '/manufacturers/cg-power/'],
    ['Transformers and Rectifiers (India)', '/manufacturers/transformers-and-rectifiers-india/'],
    ['Transformers & Rectifiers (India)', '/manufacturers/transformers-and-rectifiers-india/'],
    ['Transformers & Rectifiers', '/manufacturers/transformers-and-rectifiers-india/'],
    ['TARIL', '/manufacturers/transformers-and-rectifiers-india/'],
    ['Hyosung Heavy Industries', '/manufacturers/hyosung-heavy-industries/'],
    ['Virginia Transformer', '/manufacturers/virginia-transformer-corp/'],
    ['SGB-SMIT', '/manufacturers/sgb-smit-group/'],
    ['Schneider Electric', '/manufacturers/schneider-electric/'],
    ['Mitsubishi Electric', '/manufacturers/mitsubishi-electric/'],
    ['Wilson Power Solutions', '/manufacturers/wilson-power-solutions/'],
    ['SPX Transformer Solutions', '/manufacturers/spx-transformer-solutions/'],
    ['WEG', '/manufacturers/weg/']
  ];
  var CHAPTERS = [
    [/\bbushings?\b/i, '/learn/design/chapter-21/', 'Chapter 21 — Bushings'],
    [/\b(oltc|tap[- ]changers?)\b/i, '/learn/design/chapter-22/', 'Chapter 22 — Tap-Changers'],
    [/\b(hvdc|converter transformers?|autotransformers?)\b/i, '/learn/design/chapter-15/', 'Chapter 15 — Special Types'],
    [/\b(onan|onaf|cooling|temperature[- ]rise)\b/i, '/learn/design/chapter-6/', 'Chapter 6 — Thermal & Cooling Design'],
    [/\b(dga|dissolved[- ]gas|factory acceptance|\bfat\b|routine tests?)\b/i, '/learn/design/chapter-11/', 'Chapter 11 — Testing & Type Tests'],
    [/\b(crgo|core steel|electrical steel)\b/i, '/learn/design/chapter-3/', 'Chapter 3 — Core Design & CRGO'],
    [/\b(tender|procurement|award)\b/i, '/learn/design/chapter-18/', 'Chapter 18 — Procurement & Tendering'],
    [/\b(inrush|buchholz|protection relays?)\b/i, '/learn/design/chapter-17/', 'Chapter 17 — Protection']
  ];

  function esc(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function matchManufacturers(text) {
    var found = [];
    var seen = {};
    MANUFACTURERS.forEach(function (row) {
      if (new RegExp('\\b' + esc(row[0]) + '\\b', 'i').test(text) && !seen[row[1]]) {
        seen[row[1]] = true;
        found.push(row);
      }
    });
    return found.filter(function (row) {
      return !found.some(function (other) {
        return other[0].length > row[0].length && other[0].toLowerCase().indexOf(row[0].toLowerCase()) === 0;
      });
    });
  }
  function matchChapter(text) {
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i][0].test(text)) return CHAPTERS[i];
    }
    return [null, '/learn.html', 'Learning hub'];
  }
  function linkList(pairs) {
    return '<ul class="tp-crosslinks-list">' + pairs.map(function (p) {
      return '<li><a href="' + p[0] + '">' + p[1] + '</a></li>';
    }).join('') + '</ul>';
  }
  function box(title, pairs) {
    if (!pairs.length) return '';
    return '<nav class="tp-crosslinks" aria-label="' + title + '"><p class="tp-crosslinks-title">' +
      title + '</p>' + linkList(pairs) + '</nav>';
  }
  function ensureStyle() {
    if (document.getElementById('tp-crosslinks-style')) return;
    var s = document.createElement('style');
    s.id = 'tp-crosslinks-style';
    s.textContent = '.tp-crosslinks{margin:10px 0 0;padding:10px 12px;border:1px solid var(--border,#1e3a5c);border-radius:10px;background:rgba(245,166,35,.06)}.tp-crosslinks-title{margin:0 0 6px;font-size:.78rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--amber,#f5a623)}.tp-crosslinks-list{margin:0;padding:0 0 0 1.1rem}.tp-crosslinks-list a{color:var(--accent,#f5a623);font-weight:700}.tp-crosslinks-inline{display:flex;flex-wrap:wrap;gap:6px 10px;margin:8px 0 0;font-size:.8rem}.tp-crosslinks-inline a{color:var(--accent,#f5a623);font-weight:700}';
    document.head.appendChild(s);
  }

  function enhanceIntel() {
    var nodes = document.querySelectorAll('.intel-post, .region-block .card, .card');
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.querySelector('.tp-crosslinks-inline')) return;
      var text = (el.textContent || '').replace(/\s+/g, ' ');
      var makers = matchManufacturers(text);
      if (!makers.length) return;
      var chapter = matchChapter(text);
      var wrap = document.createElement('p');
      wrap.className = 'tp-crosslinks-inline';
      wrap.innerHTML = makers.slice(0, 2).map(function (m) {
        return '<a href="' + m[1] + '">' + m[0] + ' profile</a>';
      }).join('') + '<a href="' + chapter[1] + '">' + chapter[2] + '</a>';
      var body = el.querySelector('.intel-body, .card-snippet') || el;
      body.appendChild(wrap);
    });
  }

  function enhanceManufacturer() {
    var main = document.querySelector('main.c-wrap, main');
    if (!main || main.querySelector('.tp-crosslinks')) return;
    var h1 = main.querySelector('h1');
    var name = h1 ? h1.textContent.trim() : '';
    var chapter = matchChapter(name + ' ' + (main.textContent || '').slice(0, 1200));
    var pairs = [
      ['/intel.html', 'Daily Intel'],
      ['/intel-archive.html', 'Intel item archive']
    ];
    if (chapter[1] !== '/learn.html') pairs.push([chapter[1], chapter[2]]);
    pairs.push(['/learn.html', 'Learning hub']);
    var html = box('Related Daily Intel and Learn', pairs);
    main.insertAdjacentHTML('beforeend', html);
  }

  function enhanceLearn() {
    var main = document.querySelector('main');
    if (!main || main.querySelector('.tp-crosslinks')) return;
    var title = (document.querySelector('h1') || {}).textContent || document.title;
    var makers = matchManufacturers(document.body.textContent || '');
    var pairs = [
      ['/intel.html', 'Daily Intel'],
      ['/manufacturers.html', 'Manufacturer directory']
    ];
    makers.slice(0, 2).forEach(function (m) {
      pairs.push([m[1], m[0] + ' profile']);
    });
    var chapter = matchChapter(title);
    if (chapter[1] !== location.pathname && chapter[1] !== location.pathname.replace(/\/$/, '') + '/') {
      pairs.push([chapter[1], chapter[2]]);
    }
    main.insertAdjacentHTML('beforeend', box('Related Intel and manufacturers', pairs));
  }

  function boot() {
    var path = location.pathname.replace(/\/+$/, '') || '/';
    ensureStyle();
    if (path === '/intel.html' || path === '/intel' || /^\/intel-\d{4}-\d{2}-\d{2}(?:\.html)?$/.test(path) || /^\/intel\/\d{4}\/\d{2}\//.test(path + '/')) {
      enhanceIntel();
    } else if (/^\/manufacturers\/(?!country$|capability$)[^/]+$/.test(path)) {
      enhanceManufacturer();
    } else if (/^\/learn\/design\/(chapter-\d+|module-1)/.test(path) || path === '/learn.html' || path === '/academy.html') {
      enhanceLearn();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
