/* Browser-only self-check for TP Learn readings.
 * Answers stay on this page. Nothing is sent, stored, or certified.
 */
(function () {
  'use strict';

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (!attrs) return node;
    Object.keys(attrs).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  document.querySelectorAll('[data-self-check]').forEach(function (root, blockIndex) {
    var raw = root.querySelector('script[type="application/json"]');
    if (!raw) return;
    var data;
    try { data = JSON.parse(raw.textContent); } catch (err) { return; }
    var questions = data.questions || [];
    if (!questions.length) return;

    var form = el('form', { class: 'check-form' });
    questions.forEach(function (q, qi) {
      var field = el('fieldset', { class: 'check-q' });
      var legend = el('legend');
      legend.textContent = q.q;
      field.appendChild(legend);
      (q.options || []).forEach(function (opt, oi) {
        var id = 'tp-check-' + blockIndex + '-' + qi + '-' + oi;
        var label = el('label', { for: id });
        var input = el('input', {
          type: 'radio',
          name: 'tp-q-' + blockIndex + '-' + qi,
          id: id,
          value: String(oi)
        });
        var text = el('span');
        text.textContent = opt;
        label.appendChild(input);
        label.appendChild(text);
        field.appendChild(label);
      });
      var why = el('p', {
        class: 'check-why',
        id: 'tp-why-' + blockIndex + '-' + qi
      });
      why.hidden = true;
      field.appendChild(why);
      form.appendChild(field);
    });

    var button = el('button', { type: 'submit', class: 'button primary' });
    button.textContent = 'Check answers';
    var status = el('p', { class: 'check-status', role: 'status' });
    status.setAttribute('aria-live', 'polite');
    form.appendChild(button);
    form.appendChild(status);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var correct = 0;
      var unanswered = 0;
      questions.forEach(function (q, qi) {
        var picked = form.querySelector('input[name="tp-q-' + blockIndex + '-' + qi + '"]:checked');
        var why = document.getElementById('tp-why-' + blockIndex + '-' + qi);
        if (!picked) {
          unanswered += 1;
          why.hidden = true;
          why.textContent = '';
          return;
        }
        var ok = Number(picked.value) === q.answer;
        if (ok) correct += 1;
        why.hidden = false;
        why.className = 'check-why ' + (ok ? 'is-correct' : 'is-wrong');
        why.textContent = (ok ? 'Correct. ' : 'Not this one. ') + (q.why || '');
      });
      if (unanswered) {
        status.textContent = 'Choose an answer for each question, then check again. Nothing is submitted.';
        return;
      }
      status.textContent = correct + ' of ' + questions.length + ' match this reading. The result stays in this browser. It is not a grade or a certificate.';
    });

    root.appendChild(form);
  });
})();
