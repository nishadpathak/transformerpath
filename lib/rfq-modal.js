'use strict';
/* RFQ modal: from a 3D view to a structured inquiry brief. Stated values
 * are echoed verbatim; unstated fields stay "To confirm" — never guessed.
 * The modal does not submit anything: it copies a dated brief and routes
 * to the RFQ Readiness Checker / free RFQ Board. Informational drafting
 * aid only — not a product certification or formal engineering sign-off. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TpRfqModal = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var FIELDS = [
    ['subsystem', 'Subsystem / scope focus'],
    ['rating', 'Rated power (MVA or kVA)'],
    ['hvKv', 'Primary voltage (kV)'],
    ['lvKv', 'Secondary voltage (kV)'],
    ['quantity', 'Unit quantity'],
    ['tapChanger', 'Tap changer (OLTC / off-circuit)'],
    ['vectorGroup', 'Vector group & phase displacement'],
    ['impedancePct', 'Short-circuit impedance (%)'],
    ['cooling', 'Cooling code & temperature-rise basis (IEC / IEEE-ANSI)'],
    ['tests', 'Routine / type / special / site test scope'],
    ['delivery', 'Target delivery window'],
    ['country', 'Country / site context']
  ];
  var NON_CERTIFICATION = 'Inquiry-drafting checklist based on established practice and referenced IEC/IEEE designations — not a product certification, regulatory approval, or formal/stamped engineering sign-off. TransformerPath is a directory/intelligence platform, not a transformer factory or buyer; no quote is promised.';

  function buildBrief(values, dateLabel) {
    values = values || {};
    var lines = ['Transformer inquiry brief — drafted ' + (dateLabel || 'To confirm')];
    var gaps = [];
    FIELDS.forEach(function (f) {
      var v = values[f[0]] == null ? '' : String(values[f[0]]).trim();
      if (v) lines.push('- ' + f[1] + ': ' + v);
      else { lines.push('- ' + f[1] + ': To confirm'); gaps.push(f[1]); }
    });
    lines.push(gaps.length
      ? 'To confirm before quoting: ' + gaps.join('; ') + '.'
      : 'All modal fields stated — verify against tender documents and the governing standard edition.');
    lines.push(NON_CERTIFICATION);
    return { text: lines.join('\n'), gaps: gaps, ready: gaps.length === 0 };
  }

  function init(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc || doc.querySelector('[data-rfq-modal]')) return null;
    var overlay = doc.createElement('div');
    overlay.setAttribute('data-rfq-modal', '');
    overlay.hidden = true;
    overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(5,12,22,.72);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px 12px';
    var box = doc.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'rfq-modal-title');
    box.style.cssText = 'background:#0f1f33;color:#e8edf4;border:1px solid #1e3a5c;border-radius:14px;max-width:640px;width:100%;padding:20px;font-family:system-ui,sans-serif;line-height:1.55';
    var title = doc.createElement('h2');
    title.id = 'rfq-modal-title';
    title.textContent = 'Build an RFQ brief from this 3D view';
    box.appendChild(title);
    var intro = doc.createElement('p');
    intro.textContent = 'Enter only what is stated. Anything left blank stays "To confirm" in the brief — never guessed. This modal does not submit or send anything.';
    box.appendChild(intro);
    var inputs = {};
    FIELDS.forEach(function (f) {
      var label = doc.createElement('label');
      label.style.cssText = 'display:block;margin:10px 0 2px;font-size:.85rem';
      label.textContent = f[1];
      var input = doc.createElement('input');
      input.type = 'text';
      input.placeholder = 'To confirm';
      input.setAttribute('data-rfq-field', f[0]);
      input.style.cssText = 'width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #334155;background:#0a1624;color:#e8edf4';
      label.appendChild(input);
      box.appendChild(label);
      inputs[f[0]] = input;
    });
    var out = doc.createElement('pre');
    out.setAttribute('aria-live', 'polite');
    out.style.cssText = 'white-space:pre-wrap;background:#0a1624;border:1px solid #1e3a5c;border-radius:8px;padding:12px;font-size:.85rem';
    out.textContent = 'Your dated brief will appear here.';
    box.appendChild(out);
    var status = doc.createElement('p');
    status.setAttribute('aria-live', 'polite');
    box.appendChild(status);
    function collect() {
      var v = {};
      FIELDS.forEach(function (f) { v[f[0]] = inputs[f[0]].value; });
      return v;
    }
    function refresh() {
      var today = new Date().toISOString().slice(0, 10);
      var brief = buildBrief(collect(), today);
      out.textContent = brief.text;
      return brief;
    }
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener('input', refresh); });
    function button(text, fn) {
      var b = doc.createElement('button');
      b.type = 'button'; b.textContent = text;
      b.style.cssText = 'margin:8px 8px 0 0;padding:9px 14px;border-radius:8px;border:1px solid #f5a623;background:transparent;color:#f5a623;cursor:pointer;font-weight:600';
      b.addEventListener('click', fn);
      box.appendChild(b);
      return b;
    }
    button('Copy brief', function () {
      var brief = refresh();
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(brief.text).then(function () {
          status.textContent = 'Brief copied. Paste it into the RFQ Readiness Checker or RFQ Board.';
        }, function () { status.textContent = 'Copy failed — select the brief text manually.'; });
      } else status.textContent = 'Select the brief text above to copy it manually.';
    });
    [['Open RFQ Readiness Checker', '/tools/rfq-readiness/'],
     ['Post to free RFQ Board', '/rfq.html'],
     ['Read "Write the inquiry" guide', '/guides/transformer-inquiry/']].forEach(function (l) {
      var a = doc.createElement('a');
      a.href = l[1]; a.textContent = l[0];
      a.style.cssText = 'display:inline-block;margin:8px 12px 0 0;color:#f5a623;font-weight:600';
      box.appendChild(a);
    });
    var lastFocus = null;
    function close() {
      overlay.hidden = true;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    button('Close', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) close();
    });
    overlay.appendChild(box);
    doc.body.appendChild(overlay);
    var openers = doc.querySelectorAll('[data-rfq-modal-open]');
    Array.prototype.forEach.call(openers, function (btn) {
      btn.addEventListener('click', function () {
        lastFocus = btn;
        var preset = btn.getAttribute('data-rfq-subsystem');
        if (preset && !inputs.subsystem.value) inputs.subsystem.value = preset;
        refresh();
        overlay.hidden = false;
        inputs.rating.focus();
      });
    });
    return overlay;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(document); });
    } else init(document);
  }
  return { FIELDS: FIELDS, NON_CERTIFICATION: NON_CERTIFICATION, buildBrief: buildBrief, init: init };
});
