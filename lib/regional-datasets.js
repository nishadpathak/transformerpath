/* Regional dataset counts from the live directory and tender registers.
 * Counts are row counts. They are not audience or sales figures.
 */
'use strict';

function regionName(value) {
  const name = String(value || '').trim();
  return name || 'Region not recorded';
}

function countByRegion(rows, field) {
  const counts = {};
  (rows || []).forEach(function (row) {
    const key = regionName(row && row[field || 'region']);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function regionalRows(directoryDoc, tenderDoc) {
  const directory = countByRegion((directoryDoc && directoryDoc.companies) || [], 'region');
  const tenders = countByRegion((tenderDoc && tenderDoc.tenders) || [], 'region');
  const names = Array.from(new Set(Object.keys(directory).concat(Object.keys(tenders)))).sort();
  return names.map(function (region) {
    return {
      region: region,
      directoryRows: directory[region] || 0,
      tenderRows: tenders[region] || 0
    };
  });
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sectionHtml(rows) {
  const body = (rows || []).map(function (row) {
    const id = 'region-' + String(row.region).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return '<tr id="' + esc(id) + '"><td>' + esc(row.region) + '</td><td>' +
      Number(row.directoryRows).toLocaleString('en-US') + '</td><td>' +
      Number(row.tenderRows).toLocaleString('en-US') + '</td><td>' +
      '<span data-regional-checkout="' + esc(id) + '-directory" hidden></span> ' +
      '<span data-regional-checkout="' + esc(id) + '-tenders" hidden></span>' +
      '<span class="regional-checkout-closed">Checkout closed</span></td></tr>';
  }).join('');
  return '<section id="regional-datasets"><h2>Regional dataset slices</h2>' +
    '<p>Each row count is taken from the directory index and the tender register at build time. The full Tenders CSV remains $99. Regional checkout stays hidden until a real Stripe Payment Link is configured. These slices are not on sale yet.</p>' +
    '<div class="csv-wrap"><table><thead><tr><th>Region</th><th>Directory rows</th><th>Tender rows</th><th>Checkout</th></tr></thead><tbody>' +
    body + '</tbody></table></div></section>';
}

function alertFormHtml(regions) {
  const options = (regions || []).map(function (row) {
    return '<option value="' + esc(row.region) + '">' + esc(row.region) + '</option>';
  }).join('');
  return '<section id="tender-alert-signup" class="csv-card" style="margin:18px 0">' +
    '<h2>Tender-alert signup</h2>' +
    '<p>Choose a region and an optional keyword. This form stores the signup. Email alerts are not sending yet. The full Tenders CSV is $99. Alert checkout stays hidden until a real Stripe Payment Link is configured.</p>' +
    '<form name="tender-alert-signup" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" id="tenderAlertForm">' +
    '<input type="hidden" name="form-name" value="tender-alert-signup">' +
    '<p hidden><label>Leave empty: <input name="bot-field"></label></p>' +
    '<p><label for="ta_email">Work email *</label><br><input id="ta_email" type="email" name="email" required></p>' +
    '<p><label for="ta_region">Region *</label><br><select id="ta_region" name="region" required><option value="">Select...</option>' + options + '</select></p>' +
    '<p><label for="ta_keyword">Keyword</label><br><input id="ta_keyword" name="keyword" placeholder="Buyer, voltage, or product"></p>' +
    '<button class="btn btn-amber" type="submit">Save alert signup</button>' +
    '<p id="tenderAlertError" hidden>That did not send. Try again, or email hello@transformerpath.com.</p>' +
    '</form>' +
    '<div id="tenderAlertThanks" hidden><p>Signup saved. No alert email is sent yet.</p></div>' +
    '<div data-regional-checkout="tender_alerts" hidden></div>' +
    '<p class="regional-checkout-closed">Checkout closed</p>' +
    '</section>' +
    '<script>(function(){var f=document.getElementById("tenderAlertForm");if(!f)return;f.addEventListener("submit",function(e){e.preventDefault();if(!f.checkValidity()){f.reportValidity();return;}fetch("/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(new FormData(f)).toString()}).then(function(r){if(!r.ok)throw new Error("fail");f.hidden=true;document.getElementById("tenderAlertThanks").hidden=false;}).catch(function(){document.getElementById("tenderAlertError").hidden=false;});});})();</script>';
}

module.exports = {
  regionName: regionName,
  countByRegion: countByRegion,
  regionalRows: regionalRows,
  sectionHtml: sectionHtml,
  alertFormHtml: alertFormHtml
};
