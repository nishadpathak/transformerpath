/* Builds a client-side, unsent email draft. No network calls or storage. */
(function () {
  'use strict';
  var form = document.getElementById('tp-shortlist-pilot-form');
  if (!form) return;
  var panel = document.getElementById('shortlist-draft');
  var text = document.getElementById('shortlist-text');
  var copy = document.getElementById('shortlist-copy');
  var exampleMarket = 'Example destination only';
  var revision = 0;
  var mail = document.getElementById('shortlist-mail');
  var status = document.getElementById('shortlist-status');
  var example = document.getElementById('shortlist-example-button');
  var isExample = false;
  var defaultMail = 'mailto:hello@transformerpath.com';
  function read(name) {
    return String(form.elements.namedItem(name).value || '').trim();
  }
  function clearDraft() {
    revision++;
    panel.hidden = true;
    mail.hidden = false;
    mail.href = defaultMail;
    text.value = '';
  }
  form.addEventListener('input', function () {
    if (panel.hidden) return;
    clearDraft();
    status.textContent = 'The request changed. Prepare a new draft.';
  });
  form.addEventListener('reset', function () {
    isExample = false;
    clearDraft();
    status.textContent = 'Form cleared. Nothing has been sent.';
  });
  if (example) {
    example.addEventListener('click', function () {
      if (['part', 'market', 'spec', 'quantity'].some(read)) {
        status.textContent = 'Your entries were kept. Clear the form first to try the example.';
        form.elements.namedItem('part').focus();
        return;
      }
      clearDraft();
      isExample = true;
      form.elements.namedItem('part').value = 'Porcelain oil-to-air transformer bushing';
      form.elements.namedItem('market').value = exampleMarket;
      form.elements.namedItem('spec').value = 'Illustrative: 36 kV equipment class, 630 A, for a liquid-filled transformer. Confirm the model drawing, interface and test evidence. Ask about EN 50180 if required by the project.';
      status.textContent = 'Practice example loaded. Use Clear form to start a real request.';
      form.elements.namedItem('part').focus();
    });
    example.hidden = false;
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!read('part') || !read('market') || !read('spec')) {
      status.textContent = 'Enter an equipment name, a delivery market and technical requirements.';
      return;
    }
    isExample = isExample || read('market') === exampleMarket;
    var body = [
      isExample ? 'Practice example only. Do not send.' : 'Please review this request for a TransformerPath supplier shortlist.', '',
      'Equipment or component: ' + read('part'),
      'Delivery market: ' + read('market'),
      'Technical requirements: ' + read('spec'),
      'Quantity and target date: ' + (read('quantity') || 'Not specified'), '',
      'Please confirm the scope, delivery time and price before starting.'
    ].join('\r\n');
    revision++;
    text.value = body;
    mail.hidden = isExample;
    mail.href = isExample ? defaultMail : defaultMail + '?subject=' +
      encodeURIComponent('Supplier shortlist pilot request') + '&body=' + encodeURIComponent(body);
    panel.hidden = false;
    status.textContent = isExample ? 'Practice draft ready. Clear the form to prepare a real request.' : 'Draft ready. Nothing has been sent.';
    text.focus();
  });
  function selectForManualCopy() {
    text.focus();
    text.select();
    text.setSelectionRange(0, text.value.length);
    status.textContent = 'Request text selected. Use Copy on your device, then paste it into a draft. Nothing has been sent.';
  }
  if (copy) copy.addEventListener('click', function () {
    if (panel.hidden || !text.value) return;
    var current = revision;
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      selectForManualCopy();
      return;
    }
    navigator.clipboard.writeText(text.value).then(function () {
      if (revision === current) status.textContent = isExample ? 'Practice text copied. Do not send it.' : 'Request text copied. Nothing has been sent.';
    }, function () {
      if (revision === current) selectForManualCopy();
    });
  });
  document.getElementById('shortlist-fields').disabled = false;
}());
