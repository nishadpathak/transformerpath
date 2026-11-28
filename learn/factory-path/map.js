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
  const stations = ['materials', 'winding', 'insulation', 'tank', 'fat', 'handover'];
  const labels = {materials: 'Try the Materials Desk ↓', winding: 'Continue to the Core & Windings Bench ↓', insulation: 'Continue to the Insulation Lab ↓', tank: 'Continue to the Pre-Tank Review ↓', fat: 'Continue to the FAT case ↓', handover: 'Continue to the Handover Evidence Desk ↓'};
  function show() {
    const done = tracker.read();
    for (const station of stations) {
      document.getElementById('progress-' + station).hidden = !done.includes(station);
    }
    status.textContent = done.length === stations.length ? 'All six practice stations complete.' : done.length + ' of ' + stations.length + ' practice stations complete.';
    bar.value = done.length;
    reset.disabled = done.length === 0;
    const nextStation = stations.find(function (station) { return !done.includes(station); });
    next.setAttribute('href', '#station-' + (nextStation || stations[0]));
    next.textContent = nextStation ? labels[nextStation] : 'Revisit the practice stations ↓';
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
