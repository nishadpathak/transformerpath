'use strict';

const answers = [
  ['hold', 'Correct. The sheet serial must be reconciled before it can support this unit.', 'Compare R-02’s serial with the unit nameplate. A mismatch alone does not prove failure.'],
  ['row', 'Correct. +0.20% is within the exercise limit for this row only.', 'Check the tap, ratio basis and the scope of one reported reading.'],
  ['missing', 'Correct. Ask for the documented temperature and comparison/correction basis.', 'A reported pass or a single resistance value cannot substitute for the required basis.'],
];

document.querySelectorAll('[data-check]').forEach((group) => {
  const [correct, success, retry] = answers[Number(group.dataset.check)];
  const select = group.querySelector('select');
  const feedback = group.querySelector('[role="status"]');
  group.querySelector('button').addEventListener('click', () => {
    feedback.textContent = !select.value ? 'Choose an answer first.' :
      select.value === correct ? success : retry;
  });
  select.addEventListener('change', () => { feedback.textContent = ''; });
  group.hidden = false;
});

const print = document.getElementById('print-sheet');
if (print) {
  print.hidden = false;
  print.addEventListener('click', () => window.print());
}
