/* Public masked teasers. Buyer identity is never rendered. */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  fetch('/data/sourcing-teasers.json')
    .then(function (res) { return res.json(); })
    .then(function (doc) {
      var box = document.getElementById('sd-teasers');
      var rows = doc && Array.isArray(doc.teasers) ? doc.teasers : [];
      if (!rows.length) {
        box.innerHTML = '<p class="sd-note">No reviewed sourcing RFQs are listed yet.</p>';
        return;
      }
      box.innerHTML = rows.map(function (row) {
        var items = Array.isArray(row.items) ? row.items : [];
        return '<section class="sd-match"><h2>Masked RFQ</h2><ul>' + items.map(function (item) {
          return '<li>' + esc(item.part_label || item.part_type) + ' · quantity ' + esc(item.quantity_band) + ' · ' + esc(item.region) + '</li>';
        }).join('') + '</ul><p><a class="btn btn-amber" href="/verified.html">Get Verified to receive this RFQ</a></p></section>';
      }).join('');
    })
    .catch(function () {
      document.getElementById('sd-teasers').innerHTML = '<p class="sd-note">Teasers could not be loaded.</p>';
    });
})();
