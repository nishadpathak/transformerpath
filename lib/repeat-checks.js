'use strict';
/* Build checks for problems that came back more than once. Each returns a
 * list of plain-language failures; scripts/check-repeat-failures.js fails the
 * build when any list is not empty.
 *   1. tenderNewBadges   an expired tender still labelled NEW
 *   2. learnLockRecovery a lock screen that sends a paid learner to checkout
 *                        with no way back to access recovery
 *   3. eventTravel       a dated event whose travel links name another
 *                        venue, airport or dates than its current edition
 * When the nightly website check reports the same issue twice, add it here. */

/* ---------- 1. Expired tenders are never NEW ---------- */
function deadlineMs(v) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10), 23, 59, 59, 999);
  const t = Date.parse(v || '');
  return Number.isNaN(t) ? null : t;
}
function tenderNewBadges(html, nowMs, file) {
  const out = [];
  const rows = String(html).match(/<div class="t-row"[^>]*>[\s\S]*?<\/div>/g) || [];
  for (const row of rows) {
    if (!/class="new-badge"/.test(row)) continue;
    const title = (/data-title="([^"]*)"/.exec(row) || [])[1] || '(untitled)';
    const dl = (/data-deadline="([^"]*)"/.exec(row) || [])[1] || '';
    const ms = deadlineMs(dl);
    let why = '';
    if (/data-expired="1"/.test(row)) why = 'it is marked expired';
    else if (/class="st st-closed"|>Expired</.test(row)) why = 'it shows Expired';
    else if (ms != null && ms < nowMs) why = 'its deadline ' + dl + ' has passed';
    if (why) out.push((file || 'tenders.html') + ': "' + title + '" is labelled NEW but ' + why + '.');
  }
  return out;
}

/* ---------- 2. Paid learners reach recovery, not only checkout ---------- */
const SELL = /href="[^"]*(?:\/checkout\/|checkout\.html|pricing\.html)[^"]*"/;
const RECOVER = /href="[^"]*learn\.html#(?:access-help|learn-support)"/;
/* The element that opens at index i, through its matching close tag. */
function elementAt(html, i) {
  const tag = /^<([a-z][a-z0-9]*)/i.exec(html.slice(i))[1].toLowerCase();
  const re = new RegExp('<(/?)' + tag + '\\b[^>]*>', 'gi');
  re.lastIndex = i;
  let depth = 0; let m;
  while ((m = re.exec(html))) {
    if (m[1]) depth -= 1; else if (!/\/>$/.test(m[0])) depth += 1;
    if (depth === 0) return html.slice(i, re.lastIndex);
  }
  return html.slice(i);
}
const LOCK_MARKERS = [
  /<[a-z]+\b[^>]*\bid="(?:tp-chapter-gate|lesson-cta|paywall|tp-gate)"[^>]*>/gi,
  /<[a-z]+\b[^>]*\bclass="[^"]*\b(?:et-locked-panel|mc-lock-cta|paywall-notice)\b[^"]*"[^>]*>/gi,
];
function lockBlocks(html) {
  const seen = new Set(); const out = [];
  for (const re of LOCK_MARKERS) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(html))) {
      if (seen.has(m.index)) continue;
      seen.add(m.index);
      out.push({ at: m.index, open: m[0], html: elementAt(html, m.index) });
    }
  }
  return out;
}
function learnLockRecovery(files) {
  /* files: { 'learn.html': text, 'course-gate.js': text, 'functions/learn-lesson.js': text, other html paths: text } */
  const out = [];
  const hub = files['learn.html'] || '';
  if (!/id="access-help"/.test(hub)) out.push('learn.html has no #access-help section for paid learners on a new device.');
  const support = /<div id="learn-support"/.exec(hub);
  if (!support) out.push('learn.html has no #learn-support block for paid learners who are locked out.');
  else {
    const block = elementAt(hub, support.index);
    if (!/name="learn-access-support"/.test(block)) out.push('learn.html #learn-support has no Learn access support form.');
    if (SELL.test(block)) out.push('learn.html #learn-support links to checkout or plans; a locked-out paid learner should reach support, not sales.');
  }
  for (const file of Object.keys(files)) {
    if (!/\.html$/.test(file)) continue;
    for (const b of lockBlocks(files[file])) {
      const sell = SELL.exec(b.html);
      if (!sell) continue;
      const id = (/\bid="([^"]+)"/.exec(b.open) || /\bclass="([^"]+)"/.exec(b.open) || [])[1];
      const rec = RECOVER.exec(b.html);
      if (!rec) out.push(file + ': lock "' + id + '" links to checkout or plans with no link to learn.html#access-help.');
      else if (rec.index > sell.index) out.push(file + ': lock "' + id + '" shows the checkout or plans link before access recovery; a returning learner should see recovery first.');
    }
  }
  const gate = files['course-gate.js'];
  if (gate != null) {
    const m = /function lock\(\)\s*\{[\s\S]*?\n {2}\}/.exec(gate);
    if (!m) out.push('course-gate.js: lock() not found.');
    else {
      const sell = /pricing\.html|checkout/.exec(m[0]);
      const rec = /learn\.html#access-help/.exec(m[0]);
      if (sell && !rec) out.push('course-gate.js: lock() sends to plans with no access help link.');
      else if (sell && rec.index > sell.index) out.push('course-gate.js: lock() shows plans before access recovery; a returning learner should see recovery first.');
    }
  }
  const fn = files['functions/learn-lesson.js'];
  if (fn != null && /unlock:\s*'\/checkout/.test(fn) && !/access_help:\s*'\/learn\.html#access-help'/.test(fn)) {
    out.push('functions/learn-lesson.js: the locked answer offers checkout but no access_help link.');
  }
  return out;
}

/* ---------- 3. Event travel links match the current edition ---------- */
function attr(html, name) { return (new RegExp(name + '="([^"]*)"').exec(html) || [])[1]; }
function cityKey(c) { return String(c || '').split(',')[0].trim().toLowerCase(); }
function eventTravel(opts) {
  /* opts: { editions: [canonical editions], pages: { id: html }, links: { event_id: csv row }, iataFor(city) } */
  const out = [];
  const byId = {};
  opts.editions.forEach((e) => { byId[e.id] = e; });
  for (const id of Object.keys(opts.links || {})) {
    const row = opts.links[id]; const e = byId[id];
    if (!e) { out.push('data/tp-event-links.csv: ' + id + ' is not a current edition; its travel links may be for an old venue.'); continue; }
    if (cityKey(row.city) !== cityKey(e.city)) out.push('data/tp-event-links.csv: ' + id + ' links are for ' + row.city + ' but the edition is in ' + e.city + '.');
    if (row.start !== e.start || row.end !== e.end) out.push('data/tp-event-links.csv: ' + id + ' links are for ' + row.start + ' to ' + row.end + ' but the edition runs ' + e.start + ' to ' + e.end + '.');
  }
  for (const page of Object.keys(opts.pages || {})) {
    const html = opts.pages[page];
    const hotel = /<div class="tp-travel-hotel"[^>]*>/.exec(html);
    const hub = /<section class="tp-aff tp-aff-hub"[\s\S]*?<\/section>/.exec(html);
    const flight = /<div class="tp-aff-flight"[^>]*>[\s\S]*?<\/div>/.exec(html);
    if (!hotel && !flight) continue;
    let target = page;
    if (hub) {
      const m = /href="\.\.\/([a-z0-9-]+)\/#tp-travel"/.exec(hub[0]);
      if (!m) { out.push('events/' + page + '/: series travel box does not name its edition.'); continue; }
      target = m[1];
      const e0 = byId[target];
      if (e0 && (e0.series_slug || e0.id) !== page && target !== page) out.push('events/' + page + '/: travel box is for ' + target + ', which is not an edition of this series.');
    }
    const e = byId[target];
    if (!e) { out.push('events/' + page + '/: travel links for ' + target + ', which is not a current edition.'); continue; }
    const want = String(opts.iataFor(e.city) || '').toUpperCase();
    if (hotel) {
      const h = hotel[0];
      if (cityKey(attr(h, 'data-city')) !== cityKey(e.city)) out.push('events/' + page + '/: hotel search is for ' + attr(h, 'data-city') + ' but the edition is in ' + e.city + '.');
      if (want && attr(h, 'data-iata') !== want) out.push('events/' + page + '/: hotel airport ' + attr(h, 'data-iata') + ' does not match ' + e.city + ' (' + want + ').');
      if (attr(h, 'data-check-in') !== e.start || attr(h, 'data-check-out') !== e.end) out.push('events/' + page + '/: hotel dates ' + attr(h, 'data-check-in') + ' to ' + attr(h, 'data-check-out') + ' differ from the edition, ' + e.start + ' to ' + e.end + '.');
    }
    if (flight) {
      const f = flight[0];
      const dest = attr(f, 'data-tp-dest');
      if (want && dest !== want) out.push('events/' + page + '/: flights go to ' + dest + ' but the edition is in ' + e.city + ' (' + want + ').');
      const dep = attr(f, 'data-tp-depart value'); const ret = attr(f, 'data-tp-return value');
      if (dep && dep > e.start) out.push('events/' + page + '/: flights leave on ' + dep + ', after the edition starts on ' + e.start + '.');
      if (ret && ret < e.end) out.push('events/' + page + '/: return flight on ' + ret + ' is before the edition ends on ' + e.end + '.');
    }
  }
  return out;
}

module.exports = { tenderNewBadges, learnLockRecovery, lockBlocks, eventTravel, elementAt };
