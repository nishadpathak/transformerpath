(function () {
  'use strict';
  const actions = document.getElementById('desk-actions');
  const check = document.getElementById('desk-check');
  const reset = document.getElementById('desk-reset');
  const status = document.getElementById('desk-status');
  if (!actions || !check || !reset || !status) return;
  const options = [
    ['release', 'Release in this case'],
    ['trace', 'Hold: trace the lot'],
    ['design', 'Hold: review the change']
  ];
  const solution = {
    core: ['release', 'The approved material, package lot and certificate agree, and the case records the receiving check.', 'Recheck the approved code and compare the lot on the package and certificate. They agree.'],
    conductor: ['trace', 'Hold for traceability. The package says WC-284; the certificate says WC-248. The mismatch does not establish a defect.', 'The material matches the instruction, but the lot numbers differ. Hold until the lot evidence is reconciled.'],
    board: ['design', 'Hold the substitution for design and quality review. The lot is traceable, but SIM-BOARD-D is not approved for this case.', 'The lot numbers agree. Compare the approved material code with the material on the package before deciding.']
  };
  const rows = [];
  for (const name of Object.keys(solution)) {
    const group = document.querySelector('fieldset[data-question="' + name + '"]');
    if (!group) return;
    const inputs = [];
    for (const [value, labelText] of options) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio'; input.name = 'desk-' + name; input.value = value;
      label.append(input, document.createTextNode(labelText));
      group.append(label); inputs.push(input);
    }
    const feedback = document.createElement('p');
    feedback.id = 'desk-note-' + name; feedback.className = 'desk-feedback';
    group.append(feedback);
    group.setAttribute('aria-describedby', feedback.id);
    group.addEventListener('change', function () { feedback.textContent = ''; status.textContent = ''; });
    rows.push({name, group, inputs, feedback});
  }
  rows.forEach(row => { row.group.hidden = false; });
  actions.hidden = false;
  check.addEventListener('click', function () {
    let correct = 0, unselected = null;
    for (const row of rows) {
      const selected = row.inputs.find(input => input.checked);
      if (!selected) {
        if (!unselected) unselected = row.inputs[0];
        row.feedback.textContent = 'Choose one disposition.';
        continue;
      }
      const [answer, yes, tryAgain] = solution[row.name];
      const good = selected.value === answer;
      if (good) correct++;
      row.feedback.textContent = (good ? 'Correct. ' : 'Recheck. ') + (good ? yes : tryAgain);
    }
    if (correct === rows.length) {
      const saved = window.TPFactoryProgress && window.TPFactoryProgress.complete('materials');
      status.textContent = 'All three decisions match the case. ' + (saved ? 'Practice marked complete on this device.' : 'This browser did not save your progress.');
    } else {
      status.textContent = correct + ' of ' + rows.length + ' decisions match. ' +
        (unselected ? 'Choose a disposition for every delivery.' : 'Check the feedback next to each delivery and try again.');
      if (unselected) unselected.focus();
    }
  });
  reset.addEventListener('click', function () {
    for (const row of rows) {
      row.inputs.forEach(input => { input.checked = false; });
      row.feedback.textContent = '';
    }
    status.textContent = 'Selections cleared. Your saved practice progress is unchanged.';
    rows[0].inputs[0].focus();
  });
})();
