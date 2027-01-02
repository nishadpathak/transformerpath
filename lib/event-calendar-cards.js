'use strict';
/* Calendar presentation only: these are still separate editions in the
   registry, search, structured data, edition pages and calendar downloads. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TP_EVENT_CALENDAR_CARDS = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  const esc = value => String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function venueLabel(ev) {
    const known = value => {
      const text = String(value || '').trim();
      return /^(?:not yet published by organi[sz]er|tbd|tbc)$/i.test(text) ? '' : text;
    };
    const locality = [known(ev.c), known(ev.co)].filter(Boolean).join(', ');
    return [known(ev.v), locality].filter(Boolean).join(' — ') || 'Location not yet published by organiser';
  }

  function rows(events) {
    const byGroup = new Map();
    const list = [];
    events.forEach(ev => {
      const g = ev.calendar_group;
      const key = g && g.name && /^https:\/\//.test(g.url || '') && /^[a-z0-9-]+$/.test(ev.id || '') && ev.date_status === 'CONFIRMED' &&
        ev.s && ev.e && ev.c && ev.co && ev.v
        ? JSON.stringify([g.name, g.url, ev.s, ev.e, ev.c, ev.co, ev.v])
        : null;
      if (key && byGroup.has(key)) {
        byGroup.get(key).members.push(ev);
        return;
      }
      const row = { ev, members: [ev] };
      list.push(row);
      if (key) byGroup.set(key, row);
    });
    return list;
  }

  function groupCard(row, options) {
    const { ev, members } = row;
    const g = ev.calendar_group;
    const near = options.compact;
    const links = members.map(member => '<li><a href="/events/' + esc(member.id) + '/">' + esc(member.n) + '</a></li>').join('');
    return '<div class="' + (near ? 'up-next-card' : 'intel-item event-card event-colocated') +
      '" data-start="' + esc(ev.s) + '" data-end="' + esc(ev.e) +
      '" data-event-kind="calendar" data-event-editions="' + members.length + '">' +
      '<h3>' + esc(g.name) + '</h3>' +
      '<div class="' + (near ? 'up-next-abs' : 'dates') + '">' + esc(options.dates) + (options.relative || '') + '</div>' +
      '<div class="venue">📍 ' + esc(venueLabel(ev)) + '</div>' +
      '<p>Co-located exhibitions on TransformerPath:</p><ul>' + links + '</ul>' +
      '<a class="btn btn-outline btn-sm" href="' + esc(g.url) + '">Organiser’s exhibition plan →</a></div>';
  }

  return { rows, venueLabel, groupCard };
}));

/* Events hub paging. The Upcoming list is very long on a phone, so show a page
 * at a time. Every card stays in the HTML (search engines, filters); this only
 * hides what is past the current page. */
(function () {
  if (typeof document === 'undefined') return;
  var PAGE = 12;
  function start() {
    var grid = document.getElementById('grid');
    /* Real browsers only: build tests run this file against a stub DOM. */
    if (!grid || !grid.parentNode || typeof MutationObserver === 'undefined' || !document.getElementById('eventsUpcomingHeading')) return;
    var limit = PAGE;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'events-more';
    button.className = 'btn btn-amber';
    button.style.cssText = 'display:block;margin:18px auto;min-height:44px';
    grid.parentNode.insertBefore(button, grid.nextSibling);
    function apply() {
      var showAll = /^#(workshops|webinars)$/.test(window.location.hash);
      var seen = 0, total = grid.querySelectorAll('.event-card').length;
      Array.prototype.forEach.call(grid.children, function (el) {
        var cards = el.classList.contains('event-card') ? 1 : el.querySelectorAll('.event-card').length;
        var hide = !showAll && seen >= limit;
        el.style.display = hide ? 'none' : '';
        seen += cards;
      });
      var left = showAll ? 0 : total - Math.min(total, limit);
      button.hidden = left <= 0;
      button.style.display = left > 0 ? 'block' : 'none';
      button.textContent = 'Show ' + Math.min(PAGE, left) + ' more events (' + left + ' left)';
    }
    button.addEventListener('click', function () { limit += PAGE; apply(); });
    function reset(e) {
      if (e.target.closest && e.target.closest('#event-search,#sort-select,#year-select,#month-select,#country-select,#region-filters,#theme-filters,[data-clear-filters]')) {
        limit = PAGE;
        setTimeout(apply, 0);
      }
    }
    ['input', 'change', 'click'].forEach(function (type) { document.addEventListener(type, reset); });
    window.addEventListener('hashchange', apply);
    new MutationObserver(apply).observe(grid, { childList: true });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
