/* tp-watchlist.js — Free local Intel watchlists (browser-stored).
 * Supports card watches, GCC presets, and free tender change comparisons.
 * Tender comparison is local only, separate from GCC preset subscription.
 */
(function () {
  'use strict';
  var KEY = 'tp_intel_watchlist';
  var MAX = 40;

  function load() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(list) ? list.filter(function (item) { return item && typeof item.id === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function save(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }

  var TP_WATCHLIST = {
    list: function () { return load(); },
    has: function (id) {
      return load().some(function (x) { return x.id === id; });
    },
    add: function (item) {
      var list = load();
      if (!item || !item.id) return list;
      if (list.some(function (x) { return x.id === item.id; })) return list;
      if (list.length >= MAX) {
        alert('This browser saves up to ' + MAX + ' watchlist items. Remove one to make room.');
        return list;
      }
      list.unshift({
        id: item.id,
        title: item.title || 'Intel item',
        href: item.href || '',
        region: item.region || '',
        keywords: item.keywords || '',
        kind: item.kind || 'item',
        saved_at: new Date().toISOString()
      });
      save(list);
      TP_WATCHLIST.render();
      TP_WATCHLIST.syncButtons();
      TP_WATCHLIST.highlightMatches();
      return list;
    },
    remove: function (id) {
      var list = load().filter(function (x) { return x.id !== id; });
      save(list);
      TP_WATCHLIST.render();
      TP_WATCHLIST.syncButtons();
      TP_WATCHLIST.highlightMatches();
      return list;
    },
    toggle: function (item) {
      if (TP_WATCHLIST.has(item.id)) return TP_WATCHLIST.remove(item.id);
      return TP_WATCHLIST.add(item);
    },
    clear: function () {
      save([]);
      TP_WATCHLIST.render();
      TP_WATCHLIST.syncButtons();
      TP_WATCHLIST.highlightMatches();
    },
    syncButtons: function () {
      document.querySelectorAll('[data-watch-id]').forEach(function (btn) {
        var id = btn.getAttribute('data-watch-id');
        var on = TP_WATCHLIST.has(id);
        btn.textContent = on ? '★ Watching' : '☆ Watch';
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-watching', on);
      });
      document.querySelectorAll('[data-watch-preset]').forEach(function (btn) {
        var id = 'preset-' + btn.getAttribute('data-watch-preset');
        var on = TP_WATCHLIST.has(id);
        var label = btn.getAttribute('data-watch-preset');
        if (label === 'DEWA') btn.textContent = on ? '★ Watching DEWA tenders' : '☆ Watch DEWA tenders';
        else if (label === 'Etimad') btn.textContent = on ? '★ Watching Etimad' : '☆ Watch Etimad';
        else if (label === 'MEWRE') btn.textContent = on ? '★ Watching MEWRE' : '☆ Watch MEWRE';
        else if (label === 'KAHRAMAA') btn.textContent = on ? '★ Watching KAHRAMAA' : '☆ Watch KAHRAMAA';
        else if (label === 'Nama') btn.textContent = on ? '★ Watching Nama' : '☆ Watch Nama';
        else if (label === 'OETC') btn.textContent = on ? '★ Watching OETC' : '☆ Watch OETC';
        else btn.textContent = (on ? '★ Watching ' : '☆ Watch ') + label;
        btn.classList.toggle('is-watching', on);
      });
      var countEl = document.getElementById('tp-watch-count');
      if (countEl) countEl.textContent = String(load().length);
    },
    highlightMatches: function () {
      var presets = load().filter(function (x) { return x.kind === 'preset' && x.keywords; });
      document.querySelectorAll('article.intel-post, .card-title').forEach(function (el) {
        el.style.outline = '';
        el.style.outlineOffset = '';
        if (!presets.length) return;
        var text = (el.textContent || '').toLowerCase();
        var hit = presets.some(function (p) {
          return String(p.keywords).split(',').some(function (k) {
            k = k.trim().toLowerCase();
            return k && text.indexOf(k) >= 0;
          });
        });
        if (hit) {
          el.style.outline = '2px solid rgba(245,166,35,.55)';
          el.style.outlineOffset = '2px';
        }
      });
    },
    render: function () {
      var panel = document.getElementById('tp-watchlist-panel');
      if (!panel) return;
      var list = load();
      if (!list.length) {
        panel.innerHTML = '<p style="margin:0;color:var(--muted);font-size:.86rem">No watched items yet. Use a GCC portal preset above, or click <b>☆ Watch</b> on any Intel card (stored in this browser).</p>';
        return;
      }
      panel.innerHTML =
        '<ul style="list-style:none;margin:0;padding:0;display:grid;gap:8px">' +
        list.map(function (x) {
          var link = x.href
            ? '<a href="' + esc(x.href) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;font-weight:700">' + esc(x.title) + '</a>'
            : '<span style="font-weight:700">' + esc(x.title) + '</span>';
          var meta = x.kind === 'preset'
            ? '<div style="font-size:.72rem;color:var(--muted);margin-top:3px">Keyword alert · ' + esc(x.keywords) + ' · matches highlighted on this page</div>'
            : x.kind === 'tender' ? '<div style="font-size:.72rem;color:var(--muted);margin-top:3px">Tender · <a href="/tenders.html#tender-watchlist-title">Check the board for changes</a></div>'
            : (x.region ? '<div style="font-size:.72rem;color:var(--muted);margin-top:3px">' + esc(x.region) + '</div>' : '');
          return '<li style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between;border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:var(--card)">' +
            '<div style="min-width:0">' + link + meta + '</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-watch-remove="' + esc(x.id) + '" style="font-size:.72rem;flex:none">Remove</button>' +
            '</li>';
        }).join('') +
        '</ul>' +
        '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
        '<button type="button" class="btn btn-outline btn-sm" id="tp-watch-clear">Clear all</button>' +
        '</div>';
      panel.querySelectorAll('[data-watch-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          TP_WATCHLIST.remove(btn.getAttribute('data-watch-remove'));
        });
      });
      var clear = document.getElementById('tp-watch-clear');
      if (clear) clear.addEventListener('click', function () { TP_WATCHLIST.clear(); });
    },
    track: function (name, props) {
      try {
        if (typeof window.TP_TRACK === 'function') window.TP_TRACK(name, props || {});
      } catch (e) {}
    },
    subscribeAlerts: function (email, presets) {
      var body = {
        email: email,
        presets: presets,
        keywords: presets.map(function (p) {
          var btn = document.querySelector('[data-watch-preset="' + p + '"]');
          return (btn && btn.getAttribute('data-watch-keywords')) || p;
        }).join(',')
      };
      TP_WATCHLIST.track('watchlist_alert_subscribe_start', { presets: presets.join(',') });
      return fetch('/.netlify/functions/watchlist-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (res) {
        TP_WATCHLIST.track('watchlist_alert_subscribe', {
          presets: presets.join(','),
          emailed: res && res.emailed_user ? '1' : '0',
          stored: res && res.stored ? '1' : '0'
        });
        return res;
      });
    },
    attach: function () {
      document.querySelectorAll('article.intel-post').forEach(function (art) {
        if (art.querySelector('[data-watch-id]')) return;
        var id = art.id || '';
        if (!id) return;
        var h = art.querySelector('.intel-headline a, h3 a, a');
        var title = (h && (h.textContent || '').trim()) || id;
        var href = (h && h.getAttribute('href')) || ('#' + id);
        var region = art.getAttribute('data-region') || '';
        var byline = art.querySelector('.intel-byline');
        if (!byline) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-outline btn-sm tp-watch-btn';
        btn.setAttribute('data-watch-id', id);
        btn.setAttribute('style', 'font-size:.68rem;padding:2px 8px;margin-left:6px');
        btn.textContent = '☆ Watch';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var before = TP_WATCHLIST.has(id);
          TP_WATCHLIST.toggle({ id: id, title: title, href: href, region: region });
          if (!before) TP_WATCHLIST.track('watchlist_add', { kind: 'item', region: region || '' });
        });
        byline.appendChild(btn);
      });
      document.querySelectorAll('.card-title a').forEach(function (a) {
        var card = a.closest('.card, .intel-card, article, div');
        if (!card || card.querySelector('[data-watch-id]')) return;
        var title = (a.textContent || '').trim();
        if (!title) return;
        var href = a.getAttribute('href') || '';
        var id = 'card-' + hash(title + '|' + href);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-outline btn-sm tp-watch-btn';
        btn.setAttribute('data-watch-id', id);
        btn.setAttribute('style', 'font-size:.66rem;padding:1px 7px;margin-left:6px;vertical-align:middle');
        btn.textContent = '☆ Watch';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var before = TP_WATCHLIST.has(id);
          TP_WATCHLIST.toggle({ id: id, title: title, href: href, region: '' });
          if (!before) TP_WATCHLIST.track('watchlist_add', { kind: 'card' });
        });
        a.parentNode.appendChild(btn);
      });
      document.querySelectorAll('[data-watch-preset]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var name = btn.getAttribute('data-watch-preset');
          var keywords = btn.getAttribute('data-watch-keywords') || name;
          var before = TP_WATCHLIST.has('preset-' + name);
          TP_WATCHLIST.toggle({
            id: 'preset-' + name,
            title: name + ' transformer tender watch',
            keywords: keywords,
            kind: 'preset',
            region: 'GCC',
            href: '#tp-watchlists'
          });
          if (!before) TP_WATCHLIST.track('watchlist_add', { kind: 'preset', preset: name });
        });
      });
      var alertForm = document.getElementById('tp-alert-form');
      if (alertForm && !alertForm.getAttribute('data-bound')) {
        alertForm.setAttribute('data-bound', '1');
        alertForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var emailEl = document.getElementById('tp-alert-email');
          var status = document.getElementById('tp-alert-status');
          var email = emailEl && emailEl.value ? emailEl.value.trim() : '';
          var presets = load().filter(function (x) { return x.kind === 'preset'; }).map(function (x) {
            return String(x.id || '').replace(/^preset-/, '');
          });
          if (!presets.length) {
            document.querySelectorAll('[data-watch-preset]').forEach(function (b) {
              if (b.classList.contains('is-watching')) presets.push(b.getAttribute('data-watch-preset'));
            });
          }
          if (!presets.length) presets = ['DEWA', 'Etimad', 'MEWRE'];
          if (status) status.textContent = 'Sending…';
          TP_WATCHLIST.subscribeAlerts(email, presets).then(function (res) {
            if (status) {
              if (res && res.emailed_user) status.textContent = 'Confirmation emailed — digests follow matching CONFIRMED/SUPPORTED GCC items.';
              else if (res && res.ok && res.reason === 'not_configured') status.textContent = 'Saved for the desk (email delivery not configured on this deploy).';
              else if (res && res.ok) status.textContent = 'Registered. Check your inbox if email is configured.';
              else status.textContent = (res && res.error) || 'Could not subscribe — try again.';
            }
          }).catch(function () {
            if (status) status.textContent = 'Network error — try again.';
          });
        });
      }
      TP_WATCHLIST.syncButtons();
      TP_WATCHLIST.render();
      TP_WATCHLIST.highlightMatches();
      attachTenderWatch();
    }
  };

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h).toString(36);
  }

  function safeTenderSource(value) {
    try {
      var link = new URL(value);
      return link.protocol === 'https:' && !link.username && !link.password ? link.href : '';
    } catch (e) { return ''; }
  }

  function tenderSnapshot(value) {
    if (!value || typeof value.id !== 'string' || value.id.indexOf('tender:') !== 0 ||
        typeof value.href !== 'string' || !/^\/tenders\/[a-z0-9-]+\/$/.test(value.href) ||
        typeof value.title !== 'string' || !safeTenderSource(value.source)) return null;
    return value;
  }

  function tenderChanges(before, after) {
    if (!before || !after || before.id !== after.id) return [];
    // A stale board must not claim the older value is a new change.
    if (before.observedDay && after.observedDay && after.observedDay < before.observedDay) return [];
    var changes = [];
    var oldClose = before.deadline || '';
    var newClose = after.deadline || '';
    if (newClose && oldClose !== newClose) {
      var bothTimed = oldClose.indexOf('T') >= 0 && newClose.indexOf('T') >= 0;
      var oldDay = oldClose.slice(0, 10);
      var newDay = newClose.slice(0, 10);
      if (!oldClose) changes.push({ text: 'Deadline now recorded: ' + newClose, source: after.source });
      else if (bothTimed ? Date.parse(oldClose) !== Date.parse(newClose) : oldDay !== newDay) {
        changes.push({ text: 'Recorded deadline changed: ' + oldClose + ' → ' + newClose, source: after.source });
      } else if (newClose.indexOf('T') >= 0 && oldClose.indexOf('T') < 0) {
        changes.push({ text: 'Recorded deadline now includes the official time: ' + newClose, source: after.source });
      }
    }
    if (after.awardee && after.awardee !== before.awardee && safeTenderSource(after.awardSource)) {
      changes.push({ text: 'Named award now recorded: ' + after.awardee, source: after.awardSource });
    }
    var previousEvents = new Set((Array.isArray(before.events) ? before.events : []).map(function (e) { return e && e.id; }));
    (Array.isArray(after.events) ? after.events : []).forEach(function (e) {
      if (!e || !e.id || previousEvents.has(e.id) || !safeTenderSource(e.url)) return;
      previousEvents.add(e.id);
      changes.push({ text: 'Official addendum recorded: ' + (e.ref ? e.ref + ' · ' : '') + e.date, source: e.url });
    });
    return changes;
  }

  function attachTenderWatch() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-tender-watch]'));
    var panel = document.querySelector('[data-tender-watchlist]');
    if (!buttons.length && !panel) return;
    var status = document.querySelector('[data-tender-watch-status]');
    var entries = panel && panel.querySelector('[data-tender-watch-entries]');
    var current = new Map();
    function tell(text) { if (status) status.textContent = text; }
    function persist(list, success) {
      if (!save(list)) {
        tell('This browser could not save the watchlist. Check your browser storage settings.');
        return;
      }
      render();
      tell(success);
    }
    function itemEntry(value) {
      return {
        id: value.id,
        kind: 'tender',
        title: value.title,
        href: value.href,
        region: value.region || '',
        tender: value,
        saved_at: new Date().toISOString()
      };
    }
    function remove(id) {
      persist(load().filter(function (x) { return x.id !== id; }), 'Tender removed from this browser.');
    }
    function make(tag, text) {
      var el = document.createElement(tag);
      if (text) el.textContent = text;
      return el;
    }
    function official(source, label) {
      var url = safeTenderSource(source);
      if (!url) return null;
      var link = make('a', label);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      return link;
    }
    function render() {
      var watched = load().filter(function (item) { return item.kind === 'tender' && tenderSnapshot(item.tender) && item.id === item.tender.id; });
      var ids = new Set(watched.map(function (item) { return item.id; }));
      buttons.forEach(function (button) {
        var item = button.tenderSnapshot;
        if (!item) return;
        var active = ids.has(item.id);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.setAttribute('aria-label', (active ? 'Stop watching ' : 'Watch ') + item.title);
        button.textContent = active ? 'Watching' : 'Watch tender';
      });
      if (!entries) return;
      entries.replaceChildren();
      if (!watched.length) {
        entries.appendChild(make('p', 'No watched tenders in this browser yet. Select Watch tender next to an official notice.'));
        return;
      }
      var list = make('ul');
      watched.forEach(function (stored) {
        var before = stored.tender;
        var after = current.get(stored.id);
        var older = after && before.observedDay && after.observedDay && after.observedDay < before.observedDay;
        var shown = after && !older ? after : before;
        var row = make('li');
        var detail = make('a', shown.title);
        detail.href = shown.href;
        row.appendChild(after ? detail : make('strong', shown.title));
        var meta = [shown.reference, shown.phase, shown.deadline ? 'Recorded deadline: ' + shown.deadline : '', shown.observedDay ? 'Source record: ' + shown.observedDay : ''].filter(Boolean);
        if (meta.length) row.appendChild(make('p', meta.join(' · ')));
        if (!after) row.appendChild(make('p', 'No matching record on the current board. That does not confirm cancellation, closure or award.'));
        else if (older) row.appendChild(make('p', 'This board has an older source record. Check the official notice.'));
        var changes = tenderChanges(before, after);
        if (changes.length) {
          var additions = make('ul');
          changes.forEach(function (change) {
            var item = make('li', change.text + ' ');
            var evidence = official(change.source, 'Official evidence');
            if (evidence) item.appendChild(evidence);
            additions.appendChild(item);
          });
          row.appendChild(additions);
          var reviewed = make('button', 'Mark changes reviewed');
          reviewed.type = 'button';
          reviewed.className = 'btn btn-outline btn-sm';
          reviewed.addEventListener('click', function () {
            // Keep the original entry when a field is absent instead of
            // treating missing metadata as a reversion or a second new event.
            var baseline = Object.assign({}, after, {
              deadline: after.deadline || before.deadline || '',
              awardee: after.awardee || before.awardee || '',
              awardSource: after.awardSource || before.awardSource || '',
              events: Array.from(new Map([].concat(before.events || [], after.events || [])
                .filter(function (event) { return event && event.id; })
                .map(function (event) { return [event.id, event]; })).values())
            });
            persist(load().map(function (x) {
              return x.id === stored.id ? Object.assign(itemEntry(baseline), { saved_at: x.saved_at }) : x;
            }), 'Changes marked reviewed.');
            if (status) { status.setAttribute('tabindex', '-1'); status.focus(); }
          });
          row.appendChild(reviewed);
          row.appendChild(make('span', ' '));
        } else if (after && !older) {
          row.appendChild(make('p', 'No new recorded changes. The portal may have information not yet in this board.'));
        }
        var source = official(shown.source, 'Official notice');
        if (source) {
          row.appendChild(source);
          row.appendChild(make('span', ' '));
        }
        var stop = make('button', 'Stop watching');
        stop.type = 'button';
        stop.className = 'btn btn-outline btn-sm';
        stop.addEventListener('click', function () {
          remove(stored.id);
          if (status) { status.setAttribute('tabindex', '-1'); status.focus(); }
        });
        row.appendChild(stop);
        list.appendChild(row);
      });
      entries.appendChild(list);
    }

    buttons.forEach(function (button) {
      try { button.tenderSnapshot = tenderSnapshot(JSON.parse(button.getAttribute('data-tender-watch'))); }
      catch (e) { button.tenderSnapshot = null; }
      var value = button.tenderSnapshot;
      if (!value) return;
      current.set(value.id, value);
      button.hidden = false;
      button.addEventListener('click', function () {
        var list = load();
        if (list.some(function (x) { return x.id === value.id; })) {
          remove(value.id);
        } else if (list.length >= MAX) {
          tell('This browser watchlist is full. Remove an item before adding another.');
        } else {
          persist([itemEntry(value)].concat(list), 'Tender saved to this browser. Return to the tender board to review changes.');
        }
      });
    });
    if (panel) panel.hidden = false;
    window.addEventListener('storage', function (event) {
      if (event.key === KEY || event.key === null) render();
    });
    render();
  }

  TP_WATCHLIST.tenderChanges = tenderChanges;
  window.TP_WATCHLIST = TP_WATCHLIST;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { TP_WATCHLIST.attach(); });
  } else {
    TP_WATCHLIST.attach();
  }
})();
