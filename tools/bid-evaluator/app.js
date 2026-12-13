/* DOM for /tools/bid-evaluator/. Quotes stay in the page. */
(function () {
  'use strict';

  var api = window.TPBidEvaluator;
  var quotes = document.getElementById('quotes');
  var addBtn = document.getElementById('add-quote');
  var results = document.getElementById('bid-results');
  var summary = document.getElementById('summary-text');
  var latest = null;

  var fields = [
    ['label', 'Vendor label', 'text'],
    ['price', 'Purchase price', 'decimal'],
    ['weeks', 'Delivery weeks', 'decimal'],
    ['p0', 'No-load loss P0 (kW)', 'decimal'],
    ['pk', 'Load loss Pk (kW)', 'decimal']
  ];
  var checks = [
    ['standard', 'Standard revision match'],
    ['bil', 'BIL and voltage ratio verified'],
    ['fat', 'FAT scope complete'],
    ['deviations', 'Technical deviations flagged']
  ];

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'className') node.className = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    if (text != null) node.textContent = text;
    return node;
  }

  function addRow(values) {
    var data = values || {};
    var box = el('fieldset', { className: 'quote' });
    box.appendChild(el('legend', {}, 'Quote'));
    fields.forEach(function (spec) {
      var label = el('label', {}, spec[1]);
      var input = el('input', {
        'data-field': spec[0],
        inputmode: spec[2] === 'decimal' ? 'decimal' : 'text',
        autocomplete: 'off'
      });
      if (data[spec[0]] != null) input.value = String(data[spec[0]]);
      label.appendChild(input);
      box.appendChild(label);
    });
    checks.forEach(function (spec) {
      var label = el('label', { className: 'check' });
      var input = el('input', { type: 'checkbox', 'data-field': spec[0] });
      input.checked = !!data[spec[0]];
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + spec[1]));
      box.appendChild(label);
    });
    var remove = el('button', { type: 'button', className: 'btn btn-outline' }, 'Remove');
    remove.addEventListener('click', function () {
      if (quotes.querySelectorAll('fieldset').length <= api.MIN_QUOTES) return;
      box.remove();
      numberRows();
      refresh();
    });
    box.appendChild(remove);
    quotes.appendChild(box);
    numberRows();
    syncAdd();
  }

  function numberRows() {
    var rows = quotes.querySelectorAll('fieldset');
    Array.prototype.forEach.call(rows, function (row, index) {
      row.querySelector('legend').textContent = 'Quote ' + (index + 1);
      var remove = row.querySelector('button');
      remove.disabled = rows.length <= api.MIN_QUOTES;
    });
  }

  function syncAdd() {
    addBtn.disabled = quotes.querySelectorAll('fieldset').length >= api.MAX_QUOTES;
  }

  function readQuotes() {
    return Array.prototype.map.call(quotes.querySelectorAll('fieldset'), function (row) {
      var out = {};
      Array.prototype.forEach.call(row.querySelectorAll('[data-field]'), function (input) {
        if (input.type === 'checkbox') out[input.getAttribute('data-field')] = input.checked;
        else out[input.getAttribute('data-field')] = input.value;
      });
      return out;
    });
  }

  function clearQuotes() {
    quotes.textContent = '';
  }

  function fill(example) {
    document.getElementById('rate-a').value = example.a;
    document.getElementById('rate-b').value = example.b;
    clearQuotes();
    example.quotes.forEach(addRow);
    refresh();
  }

  function cell(text) {
    return el('td', {}, text);
  }

  function render(result) {
    latest = result && !result.error ? result : null;
    results.textContent = '';
    summary.value = '';
    if (!api) {
      results.appendChild(el('p', {}, 'The evaluator did not load. Refresh the page and try again.'));
      return;
    }
    if (!result || result.error) {
      results.appendChild(el('p', { id: 'bid-error' }, result ? result.error : 'Enter the rates and the quotes.'));
      return;
    }
    summary.value = api.summaryText(result);
    var spread = el('p', { id: 'delivery-spread' });
    spread.textContent = result.spreadFlag
      ? ('Delivery-week spread: ' + result.spreadWeeks + ' weeks between the shortest and longest quoted delivery.')
      : 'Delivery-week spread: none. The quoted deliveries match.';
    results.appendChild(spread);
    if (result.tied) results.appendChild(el('p', {}, 'The lowest evaluated price is a tie.'));
    else results.appendChild(el('p', {}, 'Lowest evaluated price: ' + result.rows[0].label + '.'));

    var table = el('table', { id: 'bid-table' });
    var caption = el('caption', {}, 'Side-by-side comparison');
    table.appendChild(caption);
    var head = el('thead');
    var headRow = el('tr');
    headRow.appendChild(el('th', {}, 'Field'));
    result.rows.forEach(function (row) {
      headRow.appendChild(el('th', {}, row.rank + '. ' + row.label));
    });
    head.appendChild(headRow);
    table.appendChild(head);
    var body = el('tbody');
    var lines = [
      ['Purchase price', function (row) { return api.money(row.price); }],
      ['Delivery weeks', function (row) { return String(row.weeks); }],
      ['No-load loss P0 (kW)', function (row) { return String(row.p0); }],
      ['Load loss Pk (kW)', function (row) { return String(row.pk); }],
      ['Evaluated price', function (row) { return api.money(row.evaluated); }],
      ['Compliance', function (row) { return row.risks.length ? row.risks.join('; ') : 'No compliance flag'; }]
    ];
    lines.forEach(function (line) {
      var tr = el('tr');
      tr.appendChild(cell(line[0]));
      result.rows.forEach(function (row) { tr.appendChild(cell(line[1](row))); });
      body.appendChild(tr);
    });
    table.appendChild(body);
    var wrap = el('div', { className: 'tbl' });
    wrap.appendChild(table);
    results.appendChild(wrap);
  }

  function refresh() {
    if (!api) return render(null);
    render(api.evaluate({
      a: document.getElementById('rate-a').value,
      b: document.getElementById('rate-b').value,
      quotes: readQuotes()
    }));
  }

  document.getElementById('bid-form').addEventListener('input', refresh);
  document.getElementById('bid-form').addEventListener('change', refresh);
  addBtn.addEventListener('click', function () {
    if (quotes.querySelectorAll('fieldset').length >= api.MAX_QUOTES) return;
    addRow();
    refresh();
  });
  document.getElementById('fill-example').addEventListener('click', function () {
    fill(api.EXAMPLE);
  });
  document.getElementById('clear-quotes').addEventListener('click', function () {
    document.getElementById('rate-a').value = '';
    document.getElementById('rate-b').value = '';
    clearQuotes();
    addRow();
    addRow();
    refresh();
  });
  document.getElementById('copy-summary').addEventListener('click', function () {
    if (!latest) return;
    var text = api.summaryText(latest);
    summary.value = text;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        document.getElementById('copy-status').textContent = 'Summary copied.';
      }, function () {
        summary.focus();
        summary.select();
        document.getElementById('copy-status').textContent = 'Summary is in the box. Copy it from there.';
      });
    } else {
      summary.focus();
      summary.select();
      document.getElementById('copy-status').textContent = 'Summary is in the box. Copy it from there.';
    }
  });
  document.getElementById('export-csv').addEventListener('click', function () {
    if (!latest) return;
    var blob = new Blob([api.csvText(latest)], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = el('a', { href: url, download: 'transformer-bid-comparison.csv' });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  addRow();
  addRow();
  refresh();
})();
