(function () {
  'use strict';
  const root = document.querySelector('[data-factory-case]');
  if (!root) return;
  const {factoryCase: station} = root.dataset;
  const groups = Array.from(root.querySelectorAll('[data-case-question]'));
  const works = Array.from(root.querySelectorAll('[data-case-answer]'));
  const actions = root.querySelector('[data-case-actions]');
  const status = root.querySelector('[data-case-status]');
  const check = root.querySelector('[data-case-check]');
  const reset = root.querySelector('[data-case-reset]');
  if (!actions || !status || !check || !reset || groups.length !== 3 || works.length !== groups.length) return;
  const rows = groups.map((group, i) => {
    const inputs = Array.from(group.querySelectorAll('input[type=radio]'));
    const feedback = group.querySelector('[data-case-feedback]');
    const reason = works[i].querySelector('span');
    const answer = works[i].dataset.caseAnswer;
    return feedback && reason && inputs.length === 3 && inputs.some(input => input.value === answer) ?
      {group, inputs, feedback, answer, reason} : null;
  });
  if (rows.some(row => !row)) return;
  for (const row of rows) {
    row.group.setAttribute('aria-describedby', row.feedback.id);
    row.group.addEventListener('change', function () { row.feedback.textContent = ''; status.textContent = ''; });
    row.group.hidden = false;
  }
  actions.hidden = false;
  check.addEventListener('click', function () {
    let correct = 0, firstMissing = null;
    for (const row of rows) {
      const choice = row.inputs.find(input => input.checked);
      if (!choice && !firstMissing) firstMissing = row.inputs[0];
      if (choice && choice.value === row.answer) {
        correct++;
        row.feedback.textContent = 'Correct. ' + row.reason.textContent;
      } else {
        row.feedback.textContent = choice ? 'Not yet. Re-read this evidence or open the worked case.' : 'Choose a response.';
      }
    }
    if (correct === rows.length) {
      const saved = window.TPFactoryProgress && window.TPFactoryProgress.complete(station);
      status.textContent = 'All three decisions match the case. ' +
        (saved ? 'Practice marked complete on this device.' : 'Your browser could not save progress.');
    } else {
      status.textContent = correct + ' of ' + rows.length + ' decisions match. Check each card and try again.';
      if (firstMissing) firstMissing.focus();
    }
  });
  reset.addEventListener('click', function () {
    for (const row of rows) {
      row.inputs.forEach(input => { input.checked = false; });
      row.feedback.textContent = '';
    }
    status.textContent = 'Selections cleared. Saved practice progress is unchanged.';
    rows[0].inputs[0].focus();
  });
})();
