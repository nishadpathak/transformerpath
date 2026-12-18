'use strict';
(function () {
  var R = window.TPRFQReadiness;
  var KEY = 'tp-rfq-readiness-draft-v1';
  var ids = R.FIELDS.map(function (f) { return f[0]; });
  function collect() {
    var out = {};
    ids.forEach(function (k) { var el = document.getElementById('f-' + k); out[k] = el ? el.value : ''; });
    return out;
  }
  function fill(vals) {
    ids.forEach(function (k) { var el = document.getElementById('f-' + k); if (el) el.value = (vals && vals[k]) || ''; });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function list(title, items) {
    if (!items.length) return '<h3>' + title + '</h3><p>None flagged.</p>';
    return '<h3>' + title + ' (' + items.length + ')</h3><ul>' + items.map(function (i) {
      return '<li><strong>' + esc(i.label) + ':</strong> ' + esc(i.message) +
        (i.guide ? ' <a href="' + i.guide + '">Guide</a>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function run() {
    var b = R.brief(collect());
    var a = b.assessment;
    var badge = { 'Ready to Quote': 'Ready to Quote — Core Specs Stated',
      'Needs Key Clarifications': 'Needs Key Clarifications — Gaps Flagged',
      'Early Scope / Inferred': 'Inferred / Early Scope — Confirm Ratings First' }[a.status] || a.status;
    document.getElementById('status').textContent =
      badge + ' · ' + a.completeness.filled + '/' + a.completeness.total + ' fields stated';
    document.getElementById('findings').innerHTML =
      list('Blockers', a.blockers) + list('Conflicts to resolve', a.conflicts) + list('Gaps / warnings', a.warnings);
    document.getElementById('brief').textContent = b.text;
    return b;
  }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  }
  document.getElementById('assess').addEventListener('click', run);
  document.getElementById('export-md').addEventListener('click', function () { download('rfq-readiness-brief.md', run().text, 'text/markdown'); });
  document.getElementById('export-csv').addEventListener('click', function () { download('rfq-readiness-brief.csv', R.briefCsv(collect()), 'text/csv'); });
  document.getElementById('export-json').addEventListener('click', function () { download('rfq-readiness-brief.json', R.briefJson(collect()), 'application/json'); });
  document.getElementById('copy').addEventListener('click', function () {
    var t = run().text;
    if (navigator.clipboard) navigator.clipboard.writeText(t);
  });
  document.getElementById('save').addEventListener('click', function () {
    try { localStorage.setItem(KEY, JSON.stringify(collect())); } catch (e) { /* private mode */ }
    run();
  });
  document.getElementById('load').addEventListener('click', function () {
    try { fill(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { fill({}); }
    run();
  });
  document.getElementById('clear').addEventListener('click', function () { fill({}); run(); });
  document.getElementById('example').addEventListener('click', function () {
    // Illustrative entered values only — the checker adds nothing of its own.
    fill({ role: 'Power Transformer', scopeMode: 'New unit', scopeGrade: 'Confirmed',
      rating: '50 MVA', hvKv: '132', lvKv: '33', frequencyHz: '50', phases: '3-phase', unitCount: '2',
      tapChanger: 'OLTC (On-Load Tap-Changer)', vectorGroup: 'YNd11', paralleling: 'No', coolingCode: 'ONAN/ONAF',
      standards: 'IEC 60076 series', tests: 'Routine tests per IEC 60076-1; type tests to agree',
      country: 'Saudi Arabia' });
    run();
  });
  ids.forEach(function (k) {
    var el = document.getElementById('f-' + k);
    if (el) el.addEventListener('change', run);
  });
  run();
})();
