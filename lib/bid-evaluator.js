/* Client-side quote comparison.
 *
 * Evaluated Price = Purchase Price + A × P0 + B × Pk
 * A and B are the buyer's capitalisation rates. This module does not
 * supply a rate, and it does not store a quote.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TPBidEvaluator = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var FORMULA = 'Evaluated Price = Purchase Price + A × P0 + B × Pk';
  var MIN_QUOTES = 2;
  var MAX_QUOTES = 8;

  var EXAMPLE = {
    a: '5000',
    b: '1500',
    quotes: [
      { label: 'Vendor A', price: '100000', weeks: '40', p0: '8', pk: '40', standard: true, bil: true, fat: true, deviations: false },
      { label: 'Vendor B', price: '90000', weeks: '52', p0: '12', pk: '55', standard: true, bil: true, fat: false, deviations: true }
    ]
  };

  function parseNum(raw) {
    if (raw == null) return { error: 'Enter a number.' };
    var s = String(raw).trim().replace(/\s/g, '');
    if (!s) return { error: 'Enter a number.' };
    if (s.charAt(0) === '-') return { error: 'Numbers cannot be negative.' };
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else if (s.indexOf(',') !== -1) return { error: 'Use digits, with a dot if you need a decimal.' };
    if (!/^\d+(\.\d+)?$/.test(s)) return { error: 'Use digits, with a dot if you need a decimal.' };
    var n = Number(s);
    if (!isFinite(n)) return { error: 'Use digits, with a dot if you need a decimal.' };
    return { value: n };
  }

  function money(n) {
    var rounded = Math.round(n * 100) / 100;
    var parts = rounded.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (parts[1] === '00') return parts[0];
    return parts[0] + '.' + parts[1];
  }

  function blankQuote(row) {
    if (!row) return true;
    return [row.label, row.price, row.weeks, row.p0, row.pk].every(function (value) {
      return String(value == null ? '' : value).trim() === '';
    });
  }

  function risksOf(row) {
    var risks = [];
    if (!row.standard) risks.push('Standard revision not confirmed');
    if (!row.bil) risks.push('BIL and voltage ratio not confirmed');
    if (!row.fat) risks.push('FAT scope not confirmed');
    if (row.deviations) risks.push('Technical deviations flagged');
    return risks;
  }

  function csvCell(value) {
    var s = String(value == null ? '' : value);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function evaluate(input) {
    var data = input || {};
    var a = parseNum(data.a);
    var b = parseNum(data.b);
    if (a.error || b.error) return { error: 'Enter capitalisation rates A and B. This page does not supply a rate.' };
    if (a.value < 0 || b.value < 0) return { error: 'Capitalisation rates cannot be negative.' };

    var incoming = Array.isArray(data.quotes) ? data.quotes : [];
    if (incoming.length > MAX_QUOTES) return { error: 'Enter at most eight quotes.' };
    var used = [];
    var rowError = '';
    incoming.forEach(function (row, index) {
      if (rowError || blankQuote(row)) return;
      var price = parseNum(row.price);
      var weeks = parseNum(row.weeks);
      var p0 = parseNum(row.p0);
      var pk = parseNum(row.pk);
      var label = String(row.label == null ? '' : row.label).trim() || ('Vendor ' + (index + 1));
      if (price.error || weeks.error || p0.error || pk.error) {
        var negative = [price, weeks, p0, pk].filter(function (item) { return item.error && /negative/.test(item.error); })[0];
        rowError = negative
          ? (label + ': ' + negative.error)
          : (label + ': enter purchase price, delivery weeks, no-load loss P0, and load loss Pk.');
        return;
      }
      if (price.value < 0 || weeks.value < 0 || p0.value < 0 || pk.value < 0) {
        rowError = label + ': price, weeks, and losses cannot be negative.';
        return;
      }
      var evaluated = Math.round((price.value + a.value * p0.value + b.value * pk.value) * 100) / 100;
      used.push({
        label: label,
        price: price.value,
        weeks: weeks.value,
        p0: p0.value,
        pk: pk.value,
        standard: !!row.standard,
        bil: !!row.bil,
        fat: !!row.fat,
        deviations: !!row.deviations,
        evaluated: evaluated,
        risks: risksOf(row)
      });
    });
    if (rowError) return { error: rowError };
    if (used.length < MIN_QUOTES) return { error: 'Enter at least two quotes.' };

    used.sort(function (left, right) {
      if (left.evaluated !== right.evaluated) return left.evaluated - right.evaluated;
      if (left.weeks !== right.weeks) return left.weeks - right.weeks;
      return left.label.localeCompare(right.label);
    });
    used.forEach(function (row, index) { row.rank = index + 1; });

    var weeks = used.map(function (row) { return row.weeks; });
    var spread = Math.round((Math.max.apply(null, weeks) - Math.min.apply(null, weeks)) * 100) / 100;
    var top = used[0].evaluated;
    var tied = used.filter(function (row) { return row.evaluated === top; }).length > 1;

    return {
      error: '',
      formula: FORMULA,
      a: a.value,
      b: b.value,
      rows: used,
      spreadWeeks: spread,
      spreadFlag: spread > 0,
      tied: tied
    };
  }

  function summaryText(result) {
    if (!result || result.error) return result && result.error ? result.error : '';
    var lines = [
      FORMULA,
      'A (no-load, per kW): ' + money(result.a),
      'B (load, per kW): ' + money(result.b),
      result.spreadFlag
        ? ('Delivery-week spread: ' + result.spreadWeeks + ' weeks between the shortest and longest quoted delivery.')
        : 'Delivery-week spread: none. The quoted deliveries match.',
      result.tied ? 'The lowest evaluated price is a tie.' : ('Lowest evaluated price: ' + result.rows[0].label + '.')
    ];
    result.rows.forEach(function (row) {
      lines.push(
        row.rank + '. ' + row.label +
        ' — evaluated ' + money(row.evaluated) +
        ' — purchase ' + money(row.price) +
        ' — ' + row.weeks + ' weeks — P0 ' + row.p0 + ' kW — Pk ' + row.pk + ' kW' +
        (row.risks.length ? ' — ' + row.risks.join('; ') : ' — no compliance flag')
      );
    });
    lines.push('Quotes stayed in the browser. This comparison does not award a contract.');
    return lines.join('\n');
  }

  function csvText(result) {
    if (!result || result.error) return '';
    var header = [
      'Rank', 'Vendor', 'Purchase price', 'Delivery weeks', 'P0 kW', 'Pk kW',
      'Standard revision match', 'BIL and voltage ratio verified', 'FAT scope complete',
      'Technical deviations flagged', 'Evaluated price', 'Compliance risks',
      'A per kW', 'B per kW'
    ];
    var lines = [header.map(csvCell).join(',')];
    result.rows.forEach(function (row) {
      lines.push([
        row.rank, row.label, row.price, row.weeks, row.p0, row.pk,
        row.standard ? 'yes' : 'no',
        row.bil ? 'yes' : 'no',
        row.fat ? 'yes' : 'no',
        row.deviations ? 'yes' : 'no',
        row.evaluated,
        row.risks.join('; '),
        result.a,
        result.b
      ].map(csvCell).join(','));
    });
    return lines.join('\n') + '\n';
  }

  return {
    FORMULA: FORMULA,
    MIN_QUOTES: MIN_QUOTES,
    MAX_QUOTES: MAX_QUOTES,
    EXAMPLE: EXAMPLE,
    parseNum: parseNum,
    money: money,
    evaluate: evaluate,
    summaryText: summaryText,
    csvText: csvText
  };
});
