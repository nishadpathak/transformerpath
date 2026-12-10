(function () {
  'use strict';
  var controls = 'input, select, textarea';
  var selected = null;
  function clearPrint() {
    if (selected) {
      selected.removeAttribute('data-tp-print-selected');
      selected.querySelectorAll('.tp-record-mirror').forEach(function (node) { node.remove(); });
      selected = null;
    }
    document.body.classList.remove('tp-service-print');
  }
  function printRecord(section) {
    clearPrint();
    selected = section;
    section.querySelectorAll(controls).forEach(function (input) {
      var mirror = document.createElement('span');
      mirror.className = 'tp-record-mirror';
      mirror.textContent = input.tagName === 'SELECT' && input.selectedIndex >= 0
        ? input.options[input.selectedIndex].text : input.value;
      input.after(mirror);
    });
    section.setAttribute('data-tp-print-selected', '');
    document.body.classList.add('tp-service-print');
    window.print();
  }
  window.addEventListener('afterprint', clearPrint);

  document.querySelectorAll('[data-service-record]').forEach(function (section) {
    var printButton = section.querySelector('[data-print-service-record]');
    if (printButton && typeof window.print === 'function') {
      printButton.hidden = false;
      printButton.addEventListener('click', function () { printRecord(section); });
    }

    // Report only missing or explicitly qualified evidence. Never mark an asset approved.
    var output = section.querySelector('[data-record-flag]');
    if (!output) return;
    function updateFlag() {
      var fields = Array.from(section.querySelectorAll('[data-evidence-field]'));
      var missing = fields.filter(function (field) { return !String(field.value).trim(); });
      var comparison = section.querySelector('[data-comparison]');
      var availability = section.querySelector('[data-stage-availability]');
      var signedLimit = section.querySelector('[data-signed-limit]');
      if (comparison && comparison.value !== 'basis-recorded') {
        output.textContent = 'Trend not scored. A reviewer must resolve any missing or different sample basis before combining the results.';
      } else if (missing.length) {
        output.textContent = 'Evidence still missing: ' + missing.map(function (field) {
          return field.getAttribute('data-evidence-field');
        }).join(', ') + '.';
      } else if ((availability && availability.value !== 'available') || (signedLimit && signedLimit.value !== 'documented')) {
        output.textContent = 'Cooling availability or the signed operating limit remains unresolved. Refer the record to the asset engineer; TP does not calculate an allowed load.';
      } else {
        output.textContent = 'Core references recorded. Engineering review remains separate; this record does not clear the asset for operation.';
      }
    }
    section.addEventListener('input', updateFlag);
    section.addEventListener('change', updateFlag);
    updateFlag();
  });
}());
