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
