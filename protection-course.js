(function () {
  'use strict';
  const status = document.getElementById('protection-course-status');
  const full = document.getElementById('protection-course-full');
  const upgrade = document.getElementById('protection-course-upgrade');
  const recovery = document.getElementById('protection-course-recovery');
  const outline = document.getElementById('protection-course-outline');
  if (!status || !full || !upgrade || !recovery || !outline) return;
  const limit = new AbortController();
  const timer = setTimeout(() => limit.abort(), 10000);
  const eventReady = window.TP && window.TP.whenReady && window.TP.authHeader
    ? Promise.race([
        Promise.resolve().then(() => window.TP.whenReady()).then(() => window.TP.authHeader()).catch(() => ({})),
        new Promise(resolve => setTimeout(() => resolve({}), 1600))
      ])
    : Promise.resolve({});
  eventReady.then(headers => fetch('/.netlify/functions/learn-lesson?id=transformer-protection-practice', {
    credentials: 'same-origin', cache: 'no-store', signal: limit.signal,
    headers: Object.assign({ Accept: 'application/json' }, headers || {})
  })).then(response => {
    if (!response.ok) throw new Error('Course availability could not be confirmed');
    return response.json();
  }).then(data => {
    if (data.ok && data.html && data.id === 'transformer-protection-practice') {
      full.innerHTML = data.html;
      full.hidden = false;
      outline.hidden = true;
      recovery.hidden = true;
      status.textContent = 'Learning access verified on this device.';
    } else if (data.locked) {
      status.textContent = 'Learning access was not detected on this device.';
      upgrade.hidden = false;
    } else {
      throw new Error('Course response was incomplete');
    }
  }).catch(() => {
    status.textContent = 'We could not check access or load the full course. Please try again later; do not pay again.';
  }).finally(() => clearTimeout(timer));
})();
