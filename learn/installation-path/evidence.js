(function () {
  'use strict';
  const page = document.documentElement;
  let printout;
  function forgetPrintout() {
    if (printout) printout.remove();
    printout = null;
    page.removeAttribute('data-printing-tp-evidence');
  }
  function word(parent, tag, content) {
    const node = document.createElement(tag);
    node.textContent = content;
    parent.appendChild(node);
    return node;
  }
  function printRecord(record, fields) {
    forgetPrintout();
    printout = document.createElement('article');
    printout.className = 'tp-evidence-printout';
    word(printout, 'h1', record.querySelector('[data-evidence-title]').textContent);
    word(printout, 'p', 'TransformerPath · Private evidence worksheet');
    word(printout, 'p', record.querySelector('[data-evidence-caution]').textContent);
    const rows = document.createElement('dl');
    printout.appendChild(rows);
    fields.forEach(field => {
      const group = document.createElement('div');
      rows.appendChild(group);
      word(group, 'dt', field.closest('label').querySelector('span').textContent);
      word(group, 'dd', field.value.trim());
    });
    document.body.appendChild(printout);
    page.setAttribute('data-printing-tp-evidence', '');
    try { window.print(); }
    finally { forgetPrintout(); }
  }
  window.addEventListener('afterprint', forgetPrintout);
  document.querySelectorAll('[data-evidence-record]').forEach(record => {
    const fields = Array.from(record.querySelectorAll('[data-evidence-value]'));
    const actions = record.querySelector('[data-evidence-actions]');
    actions.querySelector('[data-evidence-print]').addEventListener('click', () => printRecord(record, fields));
    actions.querySelector('[data-evidence-clear]').addEventListener('click', () => {
      fields.forEach(field => { field.value = ''; });
      fields[0].focus();
    });
    actions.hidden = false;
    // Direct links to a named worksheet open its fields without changing other sheets.
    function openLinkedSheet() {
      if (location.hash.slice(1) === record.id) record.querySelector('details').open = true;
    }
    openLinkedSheet();
    window.addEventListener('hashchange', openLinkedSheet);
  });
}());
