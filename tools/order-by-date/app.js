/* DOM for /tools/order-by-date/. Dates stay in the page. */
(function () {
  'use strict';

  var api = window.TPOrderByDate;
  var select = document.getElementById('figure');
  var results = document.getElementById('plan-results');

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'className') node.className = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    if (text != null) node.textContent = text;
    return node;
  }

  function localIso(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1);
    var d = String(date.getDate());
    if (m.length < 2) m = '0' + m;
    if (d.length < 2) d = '0' + d;
    return y + '-' + m + '-' + d;
  }

  function fillSelect() {
    var groups = [];
    var byName = {};
    api.FIGURES.forEach(function (figure) {
      if (!byName[figure.group]) {
        byName[figure.group] = el('optgroup', { label: figure.group });
        groups.push(byName[figure.group]);
      }
      byName[figure.group].appendChild(el('option', { value: figure.id }, figure.label));
    });
    groups.forEach(function (group) { select.appendChild(group); });
  }

  function line(label, value) {
    var p = el('p');
    var strong = el('strong', {}, label + ' ');
    p.appendChild(strong);
    p.appendChild(document.createTextNode(value));
    return p;
  }

  function render() {
    results.textContent = '';
    if (!api) {
      results.appendChild(el('p', {}, 'The planner did not load. Refresh the page and try again.'));
      return;
    }
    var result = api.plan({
      figureId: select.value,
      needOnSite: document.getElementById('need-date').value,
      asOf: document.getElementById('as-of').value,
      productionStart: document.getElementById('production-start').value
    });
    if (result.error) {
      results.appendChild(el('p', { id: 'plan-error' }, result.error));
      return;
    }
    var band = el('p', { id: 'risk-band', className: 'band band-' + result.band }, result.bandLabel);
    results.appendChild(band);
    if (result.latestPo) results.appendChild(line('Latest PO release:', result.latestPo));
    else results.appendChild(line('Latest PO release:', 'Not calculated. The selected class has no published duration.'));
    if (result.confirmDate) {
      results.appendChild(line('Spec-freeze / drawing-approval:', result.confirmDate));
    } else {
      results.appendChild(line(
        'Spec-freeze / drawing-approval:',
        'Enter a production-start date. The published confirmation is 16 weeks before production start.'
      ));
    }
    results.appendChild(el('p', {}, result.note || ''));
    var quote = el('blockquote', {}, result.figure.quote);
    results.appendChild(quote);
    var cite = el('p', { className: 'src' });
    cite.appendChild(document.createTextNode(result.figure.sourceLabel + '. '));
    if (result.figure.sourceUrl) {
      var link = el('a', { href: result.figure.sourceUrl, target: '_blank', rel: 'noopener' }, 'Source');
      cite.appendChild(link);
    }
    results.appendChild(cite);
    if (result.figure.kind === 'range' && result.poForShort && result.poForShort !== result.poForLong) {
      results.appendChild(el('p', {}, 'Purchase order for the shorter published end: ' + result.poForShort + '.'));
    }
  }

  document.getElementById('as-of').value = localIso(new Date());
  fillSelect();
  document.getElementById('plan-form').addEventListener('input', render);
  document.getElementById('plan-form').addEventListener('change', render);
  render();
})();
