/* Regional dataset counts from the live directory and tender registers.
 * Counts are row counts. They are not audience or sales figures.
 */
'use strict';

const BOARD_REGIONS = ['Africa', 'Asia', 'Eurasia', 'Europe', 'Latin America', 'Middle East', 'North America', 'Oceania', 'Other'];

const COUNTRY_REGION = {
  afghanistan: 'Asia', algeria: 'Africa', argentina: 'Latin America', australia: 'Oceania',
  austria: 'Europe', azerbaijan: 'Eurasia', bangladesh: 'Asia', belarus: 'Eurasia',
  belgium: 'Europe', brazil: 'Latin America', bulgaria: 'Europe', cambodia: 'Asia',
  canada: 'North America', chile: 'Latin America', china: 'Asia', colombia: 'Latin America',
  'costa rica': 'Latin America', croatia: 'Europe', czechia: 'Europe', 'czech republic': 'Europe',
  denmark: 'Europe', 'dominican republic': 'Latin America', ecuador: 'Latin America',
  egypt: 'Africa', ethiopia: 'Africa', finland: 'Europe', france: 'Europe', gcc: 'Middle East',
  germany: 'Europe', ghana: 'Africa', guatemala: 'Latin America', 'hong kong': 'Asia',
  hungary: 'Europe', india: 'Asia', indonesia: 'Asia', iran: 'Middle East', iraq: 'Middle East',
  ireland: 'Europe', israel: 'Middle East', italy: 'Europe', japan: 'Asia', jordan: 'Middle East',
  kazakhstan: 'Eurasia', kenya: 'Africa', kuwait: 'Middle East', lebanon: 'Middle East',
  luxembourg: 'Europe', malaysia: 'Asia', mexico: 'North America', morocco: 'Africa',
  myanmar: 'Asia', nepal: 'Asia', netherlands: 'Europe', 'new zealand': 'Oceania',
  nigeria: 'Africa', 'north macedonia': 'Europe', norway: 'Europe', oman: 'Middle East',
  pakistan: 'Asia', panama: 'Latin America', paraguay: 'Latin America', peru: 'Latin America',
  philippines: 'Asia', poland: 'Europe', portugal: 'Europe', qatar: 'Middle East',
  romania: 'Europe', russia: 'Eurasia', 'saudi arabia': 'Middle East', serbia: 'Europe',
  singapore: 'Asia', slovakia: 'Europe', slovenia: 'Europe', 'south africa': 'Africa',
  'south korea': 'Asia', spain: 'Europe', 'sri lanka': 'Asia', sweden: 'Europe',
  switzerland: 'Europe', taiwan: 'Asia', tanzania: 'Africa', thailand: 'Asia',
  tunisia: 'Africa', turkey: 'Eurasia', turkiye: 'Eurasia', 'türkiye': 'Eurasia',
  uae: 'Middle East', uganda: 'Africa', ukraine: 'Eurasia', 'united arab emirates': 'Middle East',
  'united kingdom': 'Europe', uk: 'Europe', 'united states': 'North America', usa: 'North America',
  uruguay: 'Latin America', uzbekistan: 'Eurasia', venezuela: 'Latin America', vietnam: 'Asia',
  zambia: 'Africa', zimbabwe: 'Africa'
};

function blank(value) {
  const name = String(value || '').trim();
  return !name || name === '—' || name === '-' || /^unknown$/i.test(name);
}

function regionFromLabel(value) {
  const name = String(value || '').trim();
  if (blank(name) || name === 'Other') return '';
  if (name === 'Eurasia') return 'Eurasia';
  if (BOARD_REGIONS.indexOf(name) !== -1) return name;
  if (/asia/i.test(name)) return 'Asia';
  if (/europe/i.test(name)) return 'Europe';
  if (/africa/i.test(name)) return 'Africa';
  if (/latin|south america|caribbean/i.test(name)) return 'Latin America';
  if (/middle east|gcc/i.test(name)) return 'Middle East';
  if (/north america|usa|canada|mexico/i.test(name)) return 'North America';
  if (/oceania|australia|new zealand/i.test(name)) return 'Oceania';
  return '';
}

function regionFromCountry(value) {
  if (blank(value)) return '';
  return COUNTRY_REGION[String(value).trim().toLowerCase()] || '';
}

function regionName(value) {
  return regionFromLabel(value) || (blank(value) ? 'Region not recorded' : 'Other');
}

function regionForRow(row) {
  const fromRegion = regionFromLabel(row && row.region);
  if (fromRegion) return fromRegion;
  const fromCountry = regionFromCountry(row && row.country);
  if (fromCountry) return fromCountry;
  if (blank(row && row.region) && blank(row && row.country)) return 'Region not recorded';
  return 'Other';
}

function countByRegion(rows) {
  const counts = {};
  (rows || []).forEach(function (row) {
    const key = regionForRow(row);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function regionalRows(directoryDoc, tenderDoc) {
  const directory = countByRegion((directoryDoc && directoryDoc.companies) || []);
  const tenders = countByRegion((tenderDoc && tenderDoc.tenders) || []);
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
      '<span data-regional-checkout="' + esc(id) + '-directory" hidden></span>' +
      '<span class="regional-checkout-closed" data-regional-closed="' + esc(id) + '-directory">Directory checkout closed</span> ' +
      '<span data-regional-checkout="' + esc(id) + '-tenders" hidden></span>' +
      '<span class="regional-checkout-closed" data-regional-closed="' + esc(id) + '-tenders">Tender checkout closed</span></td></tr>';
  }).join('');
  return '<section id="regional-datasets" style="grid-column:1/-1;width:100%"><h2>Regional dataset slices</h2>' +
    '<p>Each row count is taken from the directory index and the tender register at build time. A state, city, or blank region is counted by the row country when that country maps to a board region. The full Tenders CSV remains $99. Regional checkout stays hidden until a real Stripe Payment Link is configured. These slices are not on sale yet.</p>' +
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
    '<p style="margin:0 0 12px"><label for="ta_email">Work email *</label><br><input id="ta_email" type="email" name="email" required style="width:100%;max-width:28rem;padding:8px 10px"></p>' +
    '<p style="margin:0 0 12px"><label for="ta_region">Region *</label><br><select id="ta_region" name="region" required style="width:100%;max-width:28rem;padding:8px 10px"><option value="">Select...</option>' + options + '</select></p>' +
    '<p style="margin:0 0 12px"><label for="ta_keyword">Keyword</label><br><input id="ta_keyword" name="keyword" placeholder="Buyer, voltage, or product" style="width:100%;max-width:28rem;padding:8px 10px"></p>' +
    '<p style="margin:12px 0 0"><button class="btn btn-amber" type="submit">Save alert signup</button></p>' +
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
  regionForRow: regionForRow,
  countByRegion: countByRegion,
  regionalRows: regionalRows,
  sectionHtml: sectionHtml,
  alertFormHtml: alertFormHtml
};
