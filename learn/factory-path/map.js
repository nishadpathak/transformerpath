(function () {
  'use strict';
  const tracker = window.TPFactoryProgress;
  const summary = document.getElementById('factory-progress');
  if (!tracker || !summary) return;
  try {
    // A blocked localStorage must not make a free lesson inaccessible.
    if (!window.localStorage) return;
    window.localStorage.getItem(tracker.key);
  } catch (_) {
    return;
  }
  const status = document.getElementById('factory-progress-status');
  const bar = document.getElementById('factory-progress-value');
  const reset = document.getElementById('factory-reset');
  const next = document.getElementById('factory-next');
  function show() {
    const done = tracker.read();
    for (const station of ['insulation', 'fat']) {
      document.getElementById('progress-' + station).hidden = !done.includes(station);
    }
    status.textContent = done.length === 2 ? 'Both practice stations complete.' : done.length + ' of 2 practice stations complete.';
    bar.value = done.length;
    reset.disabled = done.length === 0;
    const nextStation = done.includes('insulation') && !done.includes('fat') ? 'fat' : 'insulation';
    next.setAttribute('href', '#station-' + nextStation);
    next.textContent = done.length === 2 ? 'Revisit the practice stations ↓' :
      (nextStation === 'fat' ? 'Continue to the FAT case ↓' : 'Find the first practice station ↓');
  }
  reset.addEventListener('click', function () {
    if (!tracker.reset()) { status.textContent = 'This browser did not allow progress to be reset.'; return; }
    show();
    next.focus();
  });
  window.addEventListener('storage', function (event) { if (event.key === tracker.key || event.key === null) show(); });
  window.addEventListener('pageshow', show);
  summary.hidden = false;
  show();
})();
