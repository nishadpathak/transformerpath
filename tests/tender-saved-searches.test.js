#!/usr/bin/env node
/* Saved tender searches: browser storage, shareable query, class match,
 * and the existing Intel watchlist signup. No new alert endpoint.
 */
'use strict';

const fs = require('fs');
const saved = require('../lib/tender-saved-searches');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

function store() {
  const data = {};
  return {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem: function (key, value) { data[key] = String(value); }
  };
}

const asia = { region: 'Asia', country: 'India', product: 'power-transformer', category: '', keyword: 'reactor', class: 'kv-220-499', scope: 'confirmed', view: 'open' };
check('query round-trips', JSON.stringify(saved.fromQuery(saved.toQuery(asia))) === JSON.stringify(saved.normalize(asia)));
check('open view stays off the query', saved.toQuery(asia).indexOf('view=') === -1);
check('empty search is not saved', saved.save(store(), {}).ok === false);

const mem = store();
const first = saved.save(mem, asia);
check('search is stored', first.ok && first.item.label.indexOf('India') >= 0 && first.item.label.indexOf('220-499 kV') >= 0);
const again = saved.save(mem, asia);
check('the same filters update one row', again.ok && saved.readList(mem).length === 1 && again.item.id === first.item.id);
check('restore reads the stored filters', saved.readList(mem)[0].filters.country === 'India' && saved.readList(mem)[0].filters.class === 'kv-220-499');
saved.remove(mem, first.item.id);
check('remove clears the row', saved.readList(mem).length === 0);

const full = store();
for (let i = 0; i < saved.MAX; i++) saved.save(full, { keyword: 'k' + i, region: 'Europe' });
check('the free list stops at ' + saved.MAX, saved.readList(full).length === saved.MAX && saved.save(full, { keyword: 'overflow' }).reason === 'full');

function row(voltage, title, rating) {
  return { 'data-voltage': voltage || '', 'data-title': title || '', 'data-rating': rating || '' };
}
check('400 kV is 220-499', saved.matchesClass(row('400 kV'), 'kv-220-499') && !saved.matchesClass(row('400 kV'), 'kv-500-up'));
check('132/11 kV uses the higher voltage', saved.matchesClass(row('132/11 kV'), 'kv-100-219') && !saved.matchesClass(row('132/11 kV'), 'kv-lt-100'));
check('500 kV and HVDC stay distinct choices', saved.matchesClass(row('525 kV HVDC'), 'kv-500-up') && saved.matchesClass(row('525 kV HVDC'), 'hvdc') && saved.matchesClass(row('', 'HVDC (2 GW)'), 'hvdc') && !saved.matchesClass(row('', 'HVDC (2 GW)'), 'kv-500-up'));
check('100 MVA is the large class', saved.matchesClass(row('', '100 MVA transformer'), '') === true && saved.matchesClass(row('', '100 MVA transformer'), 'mva-100-up') && !saved.matchesClass(row('', '100 MVA transformer'), 'mva-10-100'));
check('a row with no class text does not match a class', !saved.matchesClass(row('', 'cable tender'), 'kv-lt-100'));

const payload = saved.alertPayload(' Buyer@Example.com ', ['Nope', 'Nama']);
check('alert payload keeps allowed presets only', payload.email === 'buyer@example.com' && payload.presets.join() === 'Nama' && payload.keywords === 'Nama');
const fallback = saved.alertPayload('a@b.co', []);
check('empty portal choice uses the Intel defaults', fallback.presets.join() === saved.DEFAULT_PRESETS.join());
check('alert endpoint is the Intel watchlist function', saved.ALERT_ENDPOINT === '/.netlify/functions/watchlist-subscribe');

const fn = fs.readFileSync('functions/watchlist-subscribe.js', 'utf8');
saved.PRESETS.forEach(function (name) {
  check('watchlist function allows ' + name, fn.indexOf("'" + name + "'") >= 0);
});
check('no second tender alert endpoint is named', fn.indexOf('tender-alert') === -1 && saved.boardHtml().indexOf('/api/') === -1);

const html = fs.readFileSync('tenders.html', 'utf8');
const board = saved.boardHtml();
check('board markup is the saved-search section', html.indexOf('id="tp-saved-searches"') >= 0 && html.indexOf('id="tp-tender-alert-form"') >= 0 && html.indexOf('id="tp-save-search"') >= 0);
check('board copy does not send the alert to contact', html.indexOf(board.slice(0, 80)) >= 0);
const sectionStart = html.indexOf('id="tp-saved-searches"');
const section = html.slice(sectionStart, html.indexOf('<div class="t-stats"'));
check('the saved-search section does not link contact', section.indexOf('/contact.html') === -1 && section.indexOf('partner service') === -1);
check('rows carry voltage for the class filter', html.indexOf('data-voltage="') >= 0);
check('storage key is the one the page script can load', saved.STORAGE_KEY === 'tp_tender_saved_searches');

if (failed) {
  console.error('TENDER SAVED SEARCHES FAILED (' + failed + ')');
  process.exit(1);
}
console.log('TENDER SAVED SEARCHES OK');
