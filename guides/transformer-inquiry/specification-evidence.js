/* Private browser-tab worksheet: no form submit, storage, upload or telemetry. */
(function () {
  'use strict';
  function reviewNotes(fields) {
    var notes = [];
    var site = fields['site-frequency'];
    var offer = fields['offer-frequency'];
    if ('site-frequency' in fields && (!site || !offer)) {
      notes.push('Frequency not recorded on both sides. Verify the site basis and exact nameplate.');
    } else if (site === 'other' || offer === 'other') {
      notes.push('Other or variable frequency: confirm the exact written rating and intended duty.');
    } else if ((site === '50' || site === '60') && (offer === '50' || offer === '60') && site !== offer) {
      notes.push('Frequency differs between site and offer. Keep this as an unresolved exception.');
    }
    if (fields.direction === 'reverse') {
      notes.push('Reverse feed proposed. Record written OEM applicability and the responsible engineer’s review.');
    } else if (fields.direction === 'unclear') {
      notes.push('Source direction is unclear. Request the intended connection and exact-model documentation.');
    }
    if (fields['criterion-sound'] && fields['offer-sound'] && fields['criterion-sound'] !== fields['offer-sound']) {
      notes.push('Sound measurement quantities differ. Obtain an acoustic review before comparing them.');
    } else if ('criterion-sound' in fields && (!fields['criterion-sound'] || !fields['offer-sound'])) {
      notes.push('Sound basis incomplete. Record both the required and offered measurement quantities and conditions.');
    }
    return notes;
  }

  // Unit tests import only this pure flagging function. No electrical model or approval logic.
  if (typeof module !== 'undefined' && module.exports) module.exports = { reviewNotes: reviewNotes };

  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-tp-spec-record]').forEach(function (record) {
    var view = record.querySelector('[data-spec-notice]');
    var action = record.querySelector('[data-spec-actions]');
    var print = record.querySelector('[data-spec-print]');
    if (!view || !action || !print) return;
    var notes = [];
    function update() {
      var fields = {};
      record.querySelectorAll('[data-spec-role]').forEach(function (el) {
        fields[el.getAttribute('data-spec-role')] = el.value;
      });
      notes = reviewNotes(fields);
      var nextText = notes.join(' ');
      if (view.textContent !== nextText) view.textContent = nextText;
      view.hidden = !notes.length;
    }
    function add(parent, tag, text) {
      var element = document.createElement(tag);
      element.textContent = text;
      parent.appendChild(element);
      return element;
    }
    var printRoot = null;
    function clean() {
      document.body.classList.remove('tp-spec-print');
      if (printRoot) printRoot.remove();
      printRoot = null;
    }
    function printRecord() {
      clean();
      update();
      printRoot = document.createElement('article');
      printRoot.className = 'tp-spec-print-root';
      add(printRoot, 'h1', record.getAttribute('data-tp-spec-record'));
      add(printRoot, 'p', 'TransformerPath · working evidence record only. A blank or a matching value is not design approval.');
      if (notes.length) {
        add(printRoot, 'h2', 'Unresolved review prompts');
        notes.forEach(function (note) { add(printRoot, 'p', note); });
      }
      record.querySelectorAll('[data-spec-group]').forEach(function (group) {
        add(printRoot, 'h2', group.getAttribute('data-spec-group'));
        var list = document.createElement('dl');
        group.querySelectorAll('[data-spec-field]').forEach(function (el) {
          var value = el.value.trim();
          var option = el.tagName === 'SELECT' && el.options[el.selectedIndex];
          add(list, 'dt', el.getAttribute('data-spec-field'));
          add(list, 'dd', value && option ? option.textContent : value || 'Not recorded');
        });
        printRoot.appendChild(list);
      });
      document.body.appendChild(printRoot);
      document.body.classList.add('tp-spec-print');
      window.addEventListener('afterprint', clean, { once: true });
      window.print();
    }
    // Re-evaluate flags only when an applicable selector changes.
    record.addEventListener('change', update);
    print.addEventListener('click', printRecord);
    action.hidden = false;
    update();
  });
}());
