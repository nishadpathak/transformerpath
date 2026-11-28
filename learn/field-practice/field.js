(() => {
  'use strict';
  const root = document.querySelector('main[data-path]');
  if (!root || !['installation', 'repair'].includes(root.dataset.path)) return;
  const cards = Array.from(root.querySelectorAll('[data-stop]'));
  const ids = new Set(cards.map((card) => card.dataset.stop));
  const key = 'tpFieldPractice:v1:' + root.dataset.path;
  const progress = root.querySelector('progress');
  const tally = root.querySelector('[data-tally]');
  const storageNote = root.querySelector('[data-storage]');
  const reset = root.querySelector('[data-reset]');
  let complete = new Set();

  function cannotSave() {
    storageNote.textContent = 'Device storage is unavailable. Progress lasts until you leave or reload this page.';
  }

  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) complete = new Set(saved.filter((id) => ids.has(id)));
  } catch {
    cannotSave();
  }

  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify([...complete]));
    } catch {
      cannotSave();
    }
  }

  function render() {
    progress.value = complete.size;
    tally.textContent = complete.size + ' of ' + cards.length + ' stations completed' +
      (complete.size === cards.length ? '. Path complete!' : '.');
    reset.disabled = complete.size === 0;
    root.querySelectorAll('[data-mark]').forEach((mark) => {
      mark.hidden = !complete.has(mark.dataset.mark);
    });
    cards.forEach((card) => {
      card.querySelector('[data-advance]').hidden = !complete.has(card.dataset.stop);
    });
  }

  cards.forEach((card) => {
    const form = card.querySelector('[data-decision]');
    const status = card.querySelector('[data-feedback]');
    const answer = card.querySelector('[data-worked]').dataset.answer;
    const explanations = new Map(Array.from(card.querySelectorAll('[data-response]'),
      (item) => [item.dataset.response, item.textContent]));
    const inputs = Array.from(form.querySelectorAll('input[type=radio]'));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const choice = inputs.find((input) => input.checked);
      if (!choice || !explanations.has(choice.value)) {
        status.dataset.result = 'retry';
        status.textContent = 'Pick a response first.';
        inputs[0].focus();
        return;
      }
      const matched = choice.value === answer;
      status.dataset.result = matched ? 'correct' : 'retry';
      status.textContent = (matched ? '' : 'Try again. ') + explanations.get(choice.value);
      if (matched && !complete.has(card.dataset.stop)) {
        complete.add(card.dataset.stop);
        persist();
        render();
      }
    });
    form.addEventListener('change', () => {
      status.textContent = '';
      delete status.dataset.result;
    });
    form.hidden = false;
  });

  reset.addEventListener('click', () => {
    complete.clear();
    persist();
    cards.forEach((card) => {
      card.querySelector('form').reset();
      const status = card.querySelector('[data-feedback]');
      status.textContent = '';
      delete status.dataset.result;
    });
    render();
    root.querySelector('#route-title').setAttribute('tabindex', '-1');
    root.querySelector('#route-title').focus();
  });

  root.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const section = document.getElementById(link.hash.slice(1));
      const heading = section?.querySelector('h2[tabindex]');
      if (!heading) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      section.scrollIntoView();
      heading.focus({preventScroll: true});
    });
  });

  root.querySelector('[data-progress]').hidden = false;
  render();
})();
