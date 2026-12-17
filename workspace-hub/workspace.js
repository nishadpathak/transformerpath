/* TransformerPath Workspace — device saved-state summary.
 * Reads only counts/presence from this browser's local storage.
 * Never displays emails, notes, ratings or other entered values,
 * and never treats a browser-local record as proof of purchase:
 * paid access is governed by the server-verified entitlement token. */
(function () {
  'use strict';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function countOf(v) {
    if (Array.isArray(v)) return v.length;
    if (v && typeof v === 'object') return Object.keys(v).length;
    return 0;
  }
  function summarize(storage) {
    var get = storage && storage.getItem
      ? function (k) { try { return JSON.parse(storage.getItem(k) || 'null'); } catch (e) { return null; } }
      : read;
    var watch = get('tp-tender-watchlist-v1');
    var views = get('tp-tender-views-v1');
    var quotes = get('tp-quote-equalizer');
    var bookmarks = get('tp-book-bookmarks-v1');
    var progress = get('tp-learn-progress-v1');
    var access = get('tp-course-access');
    var visited = progress && progress.visited ? countOf(progress.visited) : 0;
    return {
      watchlist: countOf(watch),
      savedViews: countOf(views),
      hasQuoteComparison: !!quotes,
      bookBookmarks: countOf(bookmarks),
      lessonsVisited: visited,
      // Presence only; plan/expiry values are not displayed and this
      // browser record alone does not prove entitlement.
      hasLocalAccessRecord: !!(access && typeof access === 'object')
    };
  }
  function render() {
    var el = document.getElementById('ws-state-list');
    if (!el) return;
    var s = summarize();
    var rows = [
      ['Tender watchlist', s.watchlist ? s.watchlist + ' watched record(s) on this device' : 'empty on this device', '/tools/tender-tracker/'],
      ['Saved tender views', s.savedViews ? s.savedViews + ' saved view(s) on this device' : 'none saved on this device', '/tools/tender-tracker/'],
      ['Quote comparison', s.hasQuoteComparison ? 'a saved Quote Equalizer comparison on this device' : 'none saved on this device', '/tools/quote-equalizer/'],
      ['Book progress', s.lessonsVisited ? s.lessonsVisited + ' lesson(s) visited on this device' : 'no lessons visited on this device yet', '/book/'],
      ['Book bookmarks', s.bookBookmarks ? s.bookBookmarks + ' bookmark(s) on this device' : 'none on this device', '/book/'],
      ['Course access record', s.hasLocalAccessRecord
        ? 'a browser-local access record exists (server entitlement token governs gated content)'
        : 'no browser-local access record on this device', '/pricing.html']
    ];
    el.innerHTML = rows.map(function (r) {
      return '<li><strong>' + r[0] + ':</strong> ' + r[1] + ' — <a href="' + r[2] + '">open</a></li>';
    }).join('');
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { summarize: summarize };
  } else if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
    else render();
  }
})();
