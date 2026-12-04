'use strict';

const answers = [
  ['hold', 'Correct. The sheet serial must be reconciled before it can support this unit.', 'Compare R-02’s serial with the unit nameplate. A mismatch alone does not prove failure.'],
  ['row', 'Correct. +0.20% is within the exercise limit for this row only.', 'Check the tap, ratio basis and the scope of one reported reading.'],
  ['missing', 'Correct. Ask for the documented temperature and comparison/correction basis.', 'A reported pass or a single resistance value cannot substitute for the required basis.'],
];

const moreAnswers = {
  "shipment-hold": [
    "hold",
    "Correct. The missing calibration record and unclosed NC-07 prevent the package from supporting shipment approval under this fictional contract. Neither establishes an electrical failure. Supplier quality must provide traceable evidence; the buyer’s authorized administrator decides release in writing.",
    "Check who can authorize shipment and which records the purchase spec requires."
  ],
  "witness-plan": [
    "reschedule",
    "Correct. Propose moving the 09:00 hold point into the attendance window, or obtain the inspection lead’s prior written clearance. Attend the 11:00 witness activity and collect its certified record. Request the 15:00 certified sheets by serial. These rules come from this case’s signed plan.",
    "The hold point and witness point are not interchangeable under this plan."
  ],
  "sfra-baseline": [
    "compare",
    "Correct. The oil and bushing configurations differ and the receiving tap position is undocumented. Request any original matching transport-configuration baseline and setup records, including tap and terminal configuration, for the owner’s technical reviewer. If unavailable, escalate for an agreed comparison plan. These plots alone support neither damage nor a clean bill of health.",
    "A matching serial is necessary but does not resolve configuration and tap differences."
  ]
};

document.querySelectorAll('[data-check]').forEach((group) => {
  const key = group.dataset.check;
  const answer = /^\d+$/.test(key) ? answers[Number(key)] : Object.hasOwn(moreAnswers, key) ? moreAnswers[key] : null;
  if (!answer) return;
  const [correct, success, retry] = answer;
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
