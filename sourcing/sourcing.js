/* TP Sourcing Desk buyer form.
 * Submits one mixed RFQ to the Netlify form, then asks the match function
 * for directory names and listing links. Buyer contact details stay off
 * the match request.
 */
(function () {
  var MAX_FILE = 5 * 1024 * 1024;
  var ALLOWED = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'application/pdf': 1 };
  var PARTS = [
    ['bushings', 'Bushings'],
    ['breathers', 'Breathers'],
    ['air-cells', 'Air cells'],
    ['oti-wti', 'OTI / WTI gauges'],
    ['prvs', 'Pressure-relief devices'],
    ['buchholz', 'Buchholz relays'],
    ['radiators', 'Radiators'],
    ['gaskets', 'Gaskets'],
    ['oltc', 'OLTC parts'],
    ['other', 'Other accessories']
  ];

  function $(id) { return document.getElementById(id); }

  function partOptions(selected) {
    return PARTS.map(function (row) {
      return '<option value="' + row[0] + '"' + (row[0] === selected ? ' selected' : '') + '>' + row[1] + '</option>';
    }).join('');
  }

  function lineHtml(index) {
    return '<fieldset class="sd-line" data-line="' + index + '">' +
      '<legend>Line ' + (index + 1) + '</legend>' +
      '<label>Part type <select name="part_type" required>' + partOptions('bushings') + '</select></label>' +
      '<label>Quantity <input name="quantity" type="number" min="1" max="100000" required></label>' +
      '<label>Rating <input name="rating" type="text" maxlength="80" placeholder="e.g. 145 kV, 1250 A"></label>' +
      '<label>Reference or part number <input name="reference" type="text" maxlength="120"></label>' +
      '<button type="button" class="btn btn-outline btn-sm sd-remove">Remove line</button>' +
      '</fieldset>';
  }

  function readItems() {
    var lines = document.querySelectorAll('.sd-line');
    var items = [];
    Array.prototype.forEach.call(lines, function (line) {
      var qty = Number(line.querySelector('[name="quantity"]').value);
      if (!(qty > 0)) return;
      items.push({
        part_type: line.querySelector('[name="part_type"]').value,
        quantity: qty,
        rating: line.querySelector('[name="rating"]').value,
        reference: line.querySelector('[name="reference"]').value
      });
    });
    return items;
  }

  function setStatus(text, isError) {
    var el = $('sd-status');
    el.textContent = text || '';
    el.style.color = isError ? '#f87171' : 'var(--muted)';
  }

  function renderMatches(payload) {
    var box = $('sd-matches');
    if (!payload || !payload.items || !payload.items.length) {
      box.innerHTML = '<p>No directory matches were returned for these line items.</p>';
      return;
    }
    box.innerHTML = payload.items.map(function (item) {
      function list(rows, heading) {
        if (!rows || !rows.length) return '<p class="sd-note">No ' + heading.toLowerCase() + ' in this result set.</p>';
        return '<h3>' + heading + '</h3><ul>' + rows.map(function (row) {
          return '<li><a href="' + row.href + '">' + row.name.replace(/</g, '&lt;') + '</a></li>';
        }).join('') + '</ul>';
      }
      return '<section class="sd-match"><h2>' + item.part_label + '</h2>' +
        list(item.verified, 'Verified suppliers') +
        list(item.listed, 'Other listed suppliers') +
        '</section>';
    }).join('') + '<p class="sd-note">' + (payload.match_note || '') + '</p>';
  }

  function fileOk(file) {
    if (!file || !file.name) return { ok: true };
    if (file.size > MAX_FILE) return { ok: false, reason: 'The file must be 5 MB or smaller.' };
    if (file.type && !ALLOWED[file.type]) return { ok: false, reason: 'Use a JPEG, PNG, WebP or PDF file.' };
    if (!/\.(jpe?g|png|webp|pdf)$/i.test(file.name)) return { ok: false, reason: 'Use a JPEG, PNG, WebP or PDF file.' };
    return { ok: true };
  }

  function addLine() {
    var wrap = $('sd-lines');
    var index = wrap.querySelectorAll('.sd-line').length;
    if (index >= 12) return;
    wrap.insertAdjacentHTML('beforeend', lineHtml(index));
  }

  document.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'sd-add') {
      event.preventDefault();
      addLine();
    }
    if (event.target && event.target.classList.contains('sd-remove')) {
      event.preventDefault();
      var lines = document.querySelectorAll('.sd-line');
      if (lines.length < 2) return;
      event.target.closest('.sd-line').remove();
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    addLine();
    var form = $('sd-form');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var email = $('sd-email').value;
      var country = $('sd-country').value;
      var items = readItems();
      var fileInput = $('sd-file');
      var file = fileInput.files && fileInput.files[0];
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())) {
        setStatus('A valid email is required.', true);
        return;
      }
      if (!String(country || '').trim()) {
        setStatus('Delivery country is required.', true);
        return;
      }
      if (!items.length) {
        setStatus('Add at least one line item with a quantity.', true);
        return;
      }
      var checked = fileOk(file);
      if (!checked.ok) {
        setStatus(checked.reason, true);
        return;
      }
      $('sd-line-items').value = JSON.stringify(items);
      var send = $('sd-send');
      send.disabled = true;
      setStatus('Saving the request for review…');
      var body = new FormData(form);
      fetch('/sourcing/', { method: 'POST', body: body })
        .then(function (res) {
          if (!res.ok) throw new Error('store');
          return fetch('/.netlify/functions/sourcing-match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: items })
          });
        })
        .then(function (res) { return res.json(); })
        .then(function (payload) {
          setStatus('Request stored for review. It is not emailed to suppliers. Matching names from the accessories directory are listed below.');
          renderMatches(payload);
          form.hidden = true;
        })
        .catch(function () {
          send.disabled = false;
          setStatus('The request could not be stored. Try again, or use the RFQ board.', true);
        });
    });
  });
})();
