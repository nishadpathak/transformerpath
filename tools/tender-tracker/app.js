'use strict';
(function () {
  var T = window.TPTenderTracker;
  var state = { records: [], filtered: [], asOf: null };
  var WKEY = 'tp-tender-watchlist-v1', VKEY = 'tp-tender-views-v1';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? 'not stated' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function filters() {
    return { country: $('f-country').value, region: $('f-region').value, scope: $('f-scope').value,
      status: $('f-status').value, type: $('f-type').value, keyword: $('f-keyword').value.trim() };
  }
  function render() {
    var today = new Date().toISOString().slice(0, 10);
    state.filtered = T.filterRecords(state.records, filters(), today);
    var watch = load(WKEY, []);
    $('count').textContent = state.filtered.length + ' records (deadline order, unstated deadlines last)';
    $('records').innerHTML = state.filtered.slice(0, 100).map(function (r) {
      var starred = watch.some(function (w) { return w.record_id === r.record_id; });
      return '<div class="rec"><strong>' + esc(r.title) + '</strong> ' +
        '<span class="badge ' + esc(r.transformer_scope_grade) + '">' + esc(r.transformer_scope_grade) + ' scope</span> ' +
        '<span class="badge">' + esc(r.status.replace(/_/g, ' ')) + '</span>' +
        '<div class="meta">' + esc(r.scope_rationale) + '</div>' +
        '<div class="meta">Buyer: ' + esc(r.buyer_or_utility) + (r.awardee ? ' · Awardee: ' + esc(r.awardee) : '') +
        ' · ' + esc(r.country) + ' · Type: ' + esc(r.transformer_type) +
        ' · Rating: ' + (r.mva_rating === null ? 'not stated' : esc(r.mva_rating) + ' MVA') +
        ' · Voltage: ' + esc(r.voltage_rating_kv) + ' · Units: ' + (r.unit_count === null ? 'not stated' : esc(r.unit_count)) +
        ' · Value: ' + esc(r.estimated_value) + '</div>' +
        '<div class="meta">Bid deadline: ' + esc(r.bid_deadline_at) + ' · Expected award: ' + esc(r.expected_award_date) +
        ' · Source date: ' + esc(r.source_date) + ' · Source checked: ' + esc(r.source_checked_date) +
        ' · Source: ' + esc(r.source) + '</div>' +
        '<div>' + (r.source_urls[0] ? '<a href="' + esc(r.source_urls[0]) + '" rel="noopener">Primary source</a> · ' : '') +
        '<a href="/rfq.html">Post RFQ</a> · <a href="/markets.html">Country hubs</a> · ' +
        '<button type="button" data-watch="' + esc(r.record_id) + '">' + (starred ? '★ Watching' : '☆ Watch') + '</button></div></div>';
    }).join('') || '<p>No records match. Widen the filters — empty combinations are not invented.</p>';
    document.querySelectorAll('[data-watch]').forEach(function (b) {
      b.addEventListener('click', function () { toggleWatch(b.getAttribute('data-watch')); });
    });
    renderWatch(); renderViews();
  }
  function toggleWatch(id) {
    var watch = load(WKEY, []);
    if (watch.some(function (w) { return w.record_id === id; })) watch = watch.filter(function (w) { return w.record_id !== id; });
    else watch.push({ watchlist_id: 'wl_' + id, user_id: null, record_id: id, notes: null, created_at: new Date().toISOString() });
    save(WKEY, watch); render();
  }
  function renderWatch() {
    var watch = load(WKEY, []);
    $('watchlist').innerHTML = watch.length ? watch.map(function (w) {
      var r = state.records.find(function (x) { return x.record_id === w.record_id; });
      if (!r) return '';
      return '<div class="rec"><strong>' + esc(r.title) + '</strong><div class="meta">Deadline: ' + esc(r.bid_deadline_at) +
        ' · Scope: ' + esc(r.transformer_scope_grade) + ' · Watched since ' + esc(w.created_at.slice(0, 10)) + '</div>' +
        '<label>Note<input data-note="' + esc(w.record_id) + '" value="' + esc(w.notes || '') + '" placeholder="e.g. check insulation & OLTC scope"></label></div>';
    }).join('') : '<p>No watched records yet.</p>';
    document.querySelectorAll('[data-note]').forEach(function (i) {
      i.addEventListener('change', function () {
        var watch2 = load(WKEY, []);
        watch2.forEach(function (w) { if (w.record_id === i.getAttribute('data-note')) w.notes = i.value || null; });
        save(WKEY, watch2);
      });
    });
  }
  function renderViews() {
    var views = load(VKEY, []);
    $('views').innerHTML = views.length ? '<p>Saved views: ' + views.map(function (v, i) {
      return '<button type="button" data-view="' + i + '">' + esc(v.name) + '</button>';
    }).join(' ') + '</p>' : '';
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = load(VKEY, [])[Number(b.getAttribute('data-view'))];
        if (!v) return;
        $('f-country').value = v.filters.country || ''; $('f-region').value = v.filters.region || '';
        $('f-scope').value = v.filters.scope || ''; $('f-status').value = v.filters.status || '';
        $('f-type').value = v.filters.type || ''; $('f-keyword').value = v.filters.keyword || '';
        render();
      });
    });
  }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
  $('apply').addEventListener('click', render);
  $('save-view').addEventListener('click', function () {
    var f = filters();
    var name = [f.country, f.region, f.scope, f.status, f.type, f.keyword].filter(Boolean).join(' · ') || 'All records';
    var views = load(VKEY, []); views.push({ name: name, filters: f, created_at: new Date().toISOString() });
    save(VKEY, views); renderViews();
  });
  $('export').addEventListener('click', function () {
    download('transformerpath-tenders-filtered-as-of-' + state.asOf + '.csv', T.toCsv(state.filtered.slice(0, 25), state.asOf));
  });
  $('export-watch').addEventListener('click', function () {
    var ids = load(WKEY, []).map(function (w) { return w.record_id; });
    download('transformerpath-tenders-watchlist-as-of-' + state.asOf + '.csv',
      T.toCsv(state.records.filter(function (r) { return ids.indexOf(r.record_id) >= 0; }), state.asOf));
  });
  Promise.all([
    fetch('/data/tenders.json').then(function (r) { return r.json(); }),
    fetch('/data/awards.json').then(function (r) { return r.json(); })
  ]).then(function (docs) {
    var p = T.pipeline(docs[0], docs[1]);
    state.records = p.records; state.asOf = p.as_of;
    var counts = {};
    p.records.forEach(function (r) { counts[r.transformer_scope_grade] = (counts[r.transformer_scope_grade] || 0) + 1; });
    $('summary').innerHTML = '<strong>' + p.records.length + ' publishable records</strong> as of ' + esc(p.as_of) +
      ' (register snapshot, not a live feed): ' + (counts.confirmed || 0) + ' confirmed, ' +
      (counts.inferred || 0) + ' inferred, ' + (counts.unknown || 0) + ' unknown scope.';
    $('qa').textContent = 'Pipeline this load: ' + p.stages.ingested + ' ingested → ' + p.stages.after_dedupe +
      ' after dedupe (' + p.stages.duplicates_merged + ' award merges) → ' + p.stages.publishable +
      ' publishable; QA queue ' + p.qa.queue.length + ' items (' + p.qa.summary.errors + ' blocking, ' +
      p.qa.summary.review + ' human-review, ' + p.qa.summary.warnings + ' warnings).';
    [['f-country', 'country'], ['f-region', 'region']].forEach(function (pair) {
      var vals = Array.from(new Set(p.records.map(function (r) { return r[pair[1]]; }).filter(Boolean))).sort();
      vals.forEach(function (v) {
        var o = document.createElement('option'); o.value = v; o.textContent = v; $(pair[0]).appendChild(o);
      });
    });
    render();
  }).catch(function () {
    $('summary').textContent = 'Could not load the tender register. Use the tender board instead.';
  });
})();
