(function () {
  'use strict';
  const cases = {
    drawing: {
      answer: 'hold',
      yes: 'Correct in this case: check construction, 599 mm usable width and the required direction separately.',
      no: 'Recheck the drawing. Nominal thickness and a dielectric summary do not resolve construction, usable width or direction.'
    },
    cleanliness: {
      answer: 'scope',
      yes: 'Correct in this case: start after the last accepted check and include traced downstream pieces.',
      no: 'A cleanup is evidence of the current surface condition. Review the entire unclosed interval and the kit traveller.'
    },
    lab: {
      answer: 'basis',
      yes: 'Correct in this case: use the right sample and recover the conditioning and method basis before comparing.',
      no: 'A unit conversion does not change the material tested, and a lower number alone cannot fix missing comparison conditions.'
    },
    'greener-bid': {
      answer: 'hold',
      yes: 'Correct in this case: compare only the stated duty point. Confirm carbon boundaries and insulation approval separately.',
      no: 'Compare both loss components at the same load. One operating point cannot establish whole-life carbon or insulation suitability.'
    }
  };
  if (typeof module === 'object' && module.exports) module.exports = cases;
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-choice]').forEach(function (fieldset) {
    const caseData = cases[fieldset.dataset.choice];
    if (!caseData) return;
    const result = fieldset.querySelector('[data-result]');
    fieldset.hidden = false;
    fieldset.addEventListener('change', function () { result.textContent = ''; });
    fieldset.querySelector('[data-check]').addEventListener('click', function () {
      const selected = fieldset.querySelector('input:checked');
      result.textContent = !selected ? 'Choose one response first.' : (selected.value === caseData.answer ? caseData.yes : caseData.no);
    });
  });
  const button = document.getElementById('print-cases');
  if (button) {
    button.hidden = false;
    button.addEventListener('click', function () {
      const closed = Array.from(document.querySelectorAll('.case details:not([open])'));
      closed.forEach(function (item) { item.open = true; });
      try { window.print(); } finally { closed.forEach(function (item) { item.open = false; }); }
    });
  }
}());
