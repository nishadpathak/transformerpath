/* Pain-point checklists and the three money-path canonical redirects. */
'use strict';
const fs = require('fs');
const pain = require('../lib/pain-point-notes');

let failed = 0;
function check(name, ok, detail) {
  if (ok) console.log('ok  ' + name);
  else {
    failed++;
    console.error('FAIL  ' + name + (detail ? ' — ' + detail : ''));
  }
}

const apps = [
  'data-centres', 'renewables', 'mining-metals', 'oil-gas', 'railways',
  'utilities-grid', 'cement-industrial', 'solar', 'bess', 'offshore-wind', 'hvdc'
];
apps.forEach(function (slug) {
  const html = fs.readFileSync('applications/' + slug + '.html', 'utf8');
  const faqAt = html.indexOf('>Frequently asked</h2>');
  const faq = faqAt < 0 ? '' : html.slice(faqAt, html.indexOf('Related knowledge', faqAt));
  const questions = faq.match(/<b style="color:var\(--ink\)">([^<]+)<\/b>/g) || [];
  check(slug + ' FAQ has questions', questions.length >= 4 && questions.every(function (q) { return q.length > 40; }), String(questions.length));
  check(slug + ' keeps the RFQ and Verified links', html.indexOf('href="../rfq.html"') !== -1 && html.indexOf('Get Verified') !== -1);
  const schema = html.slice(html.indexOf('FAQPage'), html.indexOf('</script>'));
  check(slug + ' FAQ schema names a question', schema.indexOf('"name":') !== -1 && schema.indexOf('"text":') !== -1);
});

const centres = fs.readFileSync('applications/data-centres.html', 'utf8');
check('data-centres intro still says solid-state concepts', centres.indexOf('solid-state concepts') !== -1);
check('data-centres has the SST, campus, and BAAJA sections',
  centres.indexOf('id="sst-800v"') !== -1 && centres.indexOf('id="campus-power-chain"') !== -1 && centres.indexOf('id="baaja"') !== -1);
check('SST section keeps the sourced UL 2877 and 140-week sentences',
  centres.indexOf('no product had been publicly listed under the new UL 2877') !== -1 &&
  centres.indexOf('at or above 140 weeks') !== -1 &&
  centres.indexOf('Energy-Storage.news, 4 December 2026') !== -1 &&
  centres.indexOf('no unified, mandatory grid-interconnection standards for SST') !== -1);
check('campus calendar uses only the briefing weeks and the empty busway row',
  centres.indexOf('128 weeks') !== -1 && centres.indexOf('125 weeks') !== -1 &&
  centres.indexOf('52–80 weeks') !== -1 && centres.indexOf('44-week survey mean') !== -1 &&
  centres.indexOf('62–82 weeks') !== -1 && centres.indexOf('90–110 weeks') !== -1 &&
  centres.indexOf('30–60 weeks') !== -1 && centres.indexOf('no public lead-time series') !== -1);
check('BAAJA points a developer underwriting the interconnection transformer at the RFQ',
  centres.indexOf('signed into law 3 December 2026') !== -1 &&
  centres.indexOf('If the developer is underwriting the interconnection transformer') !== -1 &&
  centres.indexOf('href="/rfq.html"') !== -1 &&
  centres.indexOf('does not name a transformer, a bond form, or a marketplace') !== -1);

const nordic = pain.swedenConnectionHtml();
const norwayContext = pain.norwayConnectionHtml();
const sweden = fs.readFileSync('markets/sweden/index.html', 'utf8');
const norway = fs.readFileSync('markets/norway/index.html', 'utf8');
const europe = fs.readFileSync('markets/europe/index.html', 'utf8');
check('Sweden checklist is rendered once on Data Centres and Sweden', [centres, sweden].every(page =>
  page.split('id="sweden-grid-connection"').length === 2 && page.includes(nordic)));
check('Swedish thresholds, dates and estimates are correctly scoped', ['50 MW or more','2027-06-30','2,750 MW directly affected','6,900 MW potentially affected',
  'Existing reservations are unaffected','not a freeze on the whole queue','The exception is not automatic','not a rule in this notice'].every(text => nordic.includes(text)));
check('Swedish buyer steps keep purchase and energisation separate', nordic.includes('Keep two dates.') &&
  nordic.includes('href="/rfq.html#part-rfq-form"') && nordic.includes('href="/buy-early/"'));
check('Europe and Norway link to the Swedish checklist instead of duplicating it', [europe, norway].every(page =>
  page.includes('href="/markets/sweden/#sweden-grid-connection"') && !page.includes('id="sweden-grid-connection"')));
check('Norwegian context has its separate operator, scope and target date', norway.includes(norwayContext) &&
  norwayContext.includes('statnett.no') && norwayContext.includes('2027-08-01') && !norwayContext.includes('50 MW'));
check('existing RFQ target exists', fs.readFileSync('rfq.html', 'utf8').includes('id="part-rfq-form"'));

const buy = fs.readFileSync('buy-early/index.html', 'utf8');
check('buy-early keeps the factory-slot link and adds the calendar and China checklist',
  buy.indexOf('href="/rfq.html#factory-slot"') !== -1 &&
  buy.indexOf('id="campus-power-chain"') !== -1 &&
  buy.indexOf('id="china-quote-scope"') !== -1 &&
  buy.indexOf('depends on those terms') !== -1);

const rfq = fs.readFileSync('rfq.html', 'utf8');
const slot = rfq.slice(rfq.indexOf('id="factory-slot"'), rfq.indexOf('Have a specification file?'));
check('factory-slot checklist is still the live one',
  slot.indexOf('Factory slot checklist (optional)') !== -1 && slot.indexOf('id="sst-800v"') === -1);
check('RFQ carries the SST note and optional record fields',
  rfq.indexOf('id="sst-800v"') !== -1 &&
  rfq.indexOf('id="sst-800v-record"') !== -1 &&
  rfq.indexOf('name="sst_architecture"') !== -1 &&
  rfq.indexOf('name="sst_utility_standard"') !== -1 &&
  !/name="sst_architecture"[^>]*required/.test(rfq));
const accountRecord = rfq.match(/var accountRecord\s*=\s*\{([\s\S]*?)\};/);
check('SST answers are not saved onto the signed-in RFQ row',
  rfq.includes('sst_architecture: val(') &&
  /window\.TP\.saveRfq\(accountRecord\)/.test(rfq) &&
  accountRecord && !/\bsst_/i.test(accountRecord[1]) &&
  /\breference\s*:/.test(accountRecord[1]));

const usa = fs.readFileSync('markets/usa/index.html', 'utf8');
check('USA page has the dated 45X tracker and BAAJA checklist',
  usa.indexOf('id="powering-america-45x"') !== -1 && usa.indexOf('id="baaja"') !== -1);
check('45X tracker is not a calculator and is not tax advice',
  usa.indexOf('This is not tax advice.') !== -1 &&
  usa.indexOf('It is not law.') !== -1 &&
  usa.indexOf('no credit calculator') !== -1 &&
  usa.indexOf('does not describe a listing as 45X-certified') !== -1 &&
  usa.indexOf('credit calculator') !== -1 &&
  !/calculate your credit|your 45X credit is/i.test(usa));

const china = fs.readFileSync('markets/china/index.html', 'utf8');
const chinaScope = china.split('id="china-quote-scope"')[1].split('>Frequently asked</h2>')[0];
const chinaFaq = china.split('>Frequently asked</h2>')[1].split('>Related reading</h2>')[0];
pain.CHINA_ITEMS.forEach(function (item) {
  const inScope = chinaScope.split(item.q).length - 1;
  const inFaq = chinaFaq.split(item.q).length - 1;
  check('China checklist and FAQ share “' + item.q.slice(0, 42) + '”', inScope === 1 && inFaq === 1, inScope + '/' + inFaq);
  const answer = item.a;
  check('same answer wording on the China page', chinaScope.indexOf(answer) !== -1 && chinaFaq.indexOf(answer) !== -1);
});
check('China note is not legal or customs advice', china.indexOf('This is not legal or customs advice.') !== -1);
check('China note points at the EO 14421 note and the duty checker',
  china.indexOf('href="/guides/us-eu-grid-equipment/"') !== -1 && china.indexOf('href="/tools/duty-checker/"') !== -1);
check('buy-early uses that same China answer', buy.indexOf(pain.CHINA_ITEMS[3].a) !== -1);

const guide = fs.readFileSync('guides/us-eu-grid-equipment/index.html', 'utf8');
check('grid guide keeps the 20 October 2026 EO check and the $19 file',
  guide.indexOf('checked 20 October 2026') !== -1 &&
  guide.indexOf('id="guide-buy"') !== -1 &&
  guide.indexOf('href="/checkout/?product=buyer_guide_us_eu"') !== -1);
check('BAAJA addendum is dated and is not the $19 file',
  guide.indexOf('id="baaja"') !== -1 &&
  guide.indexOf('Addendum, 4 December 2026.') !== -1 &&
  guide.indexOf('It is not in the $19 PDF.') !== -1 &&
  guide.indexOf('does not reopen that check') !== -1);

const toml = fs.readFileSync('netlify.toml', 'utf8');
function redirect(from, to) {
  const block = 'from = "' + from + '"\n  to = "' + to + '"\n  status = 301\n  force = true';
  return toml.indexOf(block) !== -1;
}
['/rfq', '/rfq/', '/tenders', '/tenders/', '/pricing', '/pricing/'].forEach(function (from) {
  const to = from.replace(/\/$/, '') + '.html';
  check(from + ' 301s to ' + to, redirect(from, to));
});
check('pricing is no longer a 200 rewrite', toml.indexOf('from = "/pricing"\n  to = "/pricing.html"\n  status = 200') === -1);
check('a tender record redirect is unchanged',
  toml.indexOf('from = "/tenders/dewa-13-x-132-11-kv-substations-epc/"\n  to = "/tenders.html"\n  status = 301') !== -1);

const fresh = [
  pain.sstHtml(), pain.campusHtml(), pain.chinaQuoteHtml(), pain.act45xHtml(), pain.baajaHtml(), pain.baajaHtml({ addendum: true })
].join('\n');
check('new notes do not brand the site with Dubai or the UAE', !/\bDubai\b|\bUAE\b|United Arab Emirates/.test(fresh));
check('new notes do not add a price', !/\$19|\$299|\$399|\$499/.test(pain.sstHtml() + pain.campusHtml() + pain.chinaQuoteHtml() + pain.act45xHtml()));
check('directory type filter is unchanged', fs.readFileSync('tp-directory.js', 'utf8').indexOf("['power', 'distribution', 'dry_type', 'special']") !== -1);

if (failed) {
  console.error('\n' + failed + ' failed');
  process.exit(1);
}
console.log('\npain-point notes: PASS');
