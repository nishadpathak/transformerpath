/* Sourced buyer notes for the 4 December 2026 pain-point pages.
 * Figures and legal sentences are copied from the cited public texts.
 * This module does not calculate a credit, a duty, or a lead time.
 */
'use strict';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function ext(href, label) {
  return '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + '</a>';
}

function local(href, label) {
  return '<a href="' + esc(href) + '">' + esc(label) + '</a>';
}

const WATT = 'https://newsletter.wattanalysis.com/the-transformer-sets-the-date/';
const WATT_LABEL = 'WattAnalysis, 28 November 2026';
const ESS = 'https://www.energy-storage.news/ai-data-centre-boom-fuels-interest-in-emerging-solid-state-transformer-technologies-bnef-panel-hears/';
const KELLY = 'https://kelly.house.gov/media/press-releases/kelly-beyer-introduce-powering-america-act-strengthen-nations-electrical-grid';
const BEYER = 'https://beyer.house.gov/news/documentsingle.aspx?DocumentID=9315';
const BILL = 'https://kelly.house.gov/sites/evo-subsites/kelly-evo.house.gov/files/evo-media-document/kellpa_066_xml.pdf';
const DCD = 'https://www.datacenterdynamics.com/en/news/tesla-unveils-powercore-solid-state-transformer-platform-aimed-at-data-centers/';
const XPOST = 'https://x.com/r_davidjones/status/2127133477703225807';
const HR2347 = 'https://www.congress.gov/bill/119th-congress/house-bill/2347/text/enr';
const WH2347 = 'https://www.whitehouse.gov/briefings-statements/2026/12/congressional-bill-h-r-2347-signed-into-law/';

function box(id, title, body) {
  return '<section id="' + id + '" style="margin:28px 0;padding:16px 18px;border:1px solid var(--border);border-radius:12px;background:var(--card)">' +
    '<h2 style="font-size:1.25rem;color:var(--ink);margin:0 0 10px">' + title + '</h2>' + body + '</section>';
}

function qa(items) {
  return items.map(function (item) {
    return '<div style="margin:12px 0"><b style="color:var(--ink)">' + esc(item.q) + '</b><p style="color:var(--text);margin:4px 0 0;line-height:1.7">' + item.a + '</p></div>';
  }).join('');
}

function table(headers, rows) {
  const th = 'text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--border);color:var(--muted);font-size:.74rem;text-transform:uppercase;letter-spacing:.03em';
  const td = 'text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--border);color:var(--text);line-height:1.55';
  return '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.92rem"><thead><tr>' +
    headers.map(function (h) { return '<th style="' + th + '">' + esc(h) + '</th>'; }).join('') +
    '</tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' + row.map(function (cell) { return '<td style="' + td + '">' + cell + '</td>'; }).join('') + '</tr>';
    }).join('') +
    '</tbody></table></div>';
}

function watt() { return ext(WATT, WATT_LABEL); }

function sstHtml() {
  return box('sst-800v', 'Does an SST or 800 V DC design cancel the conventional order?',
    '<p style="color:var(--text);line-height:1.7">No. ' + watt() + ' says solid-state transformers and 800-volt distribution “rearrange everything downstream of the substation.” The same briefing says industry tracking puts solid-state transformers in pilot through 2026 and at commercial scale from 2028, and that no product had been publicly listed under the new UL 2877 certification programme as of late November 2026. It says 800 V DC and solid-state transformers “redistribute cost and losses downstream. Neither manufactures a large transformer faster, and neither allocates a grid connection.” It also says that through 2027, while 800-volt deployments scale from pilot toward commercial, Wood Mackenzie’s step-up transformer lead times will remain at or above 140 weeks.</p>' +
    '<p style="color:var(--text);line-height:1.7">A 2027 first-unit date is a plan, not a published lead time. A public post on 30 November 2026 described a 7.4 MW solid-state transformer, inverter and breaker in one box, due in 2027, with no price or lead time (' + ext(XPOST, 'post') + '). ' + ext(DCD, 'Data Center Dynamics') + ' reported Tesla Powercore units “expected to begin operating sometime next year,” and described conventional transformer supply chains as having stretched up to four years. That article does not publish a lead time.</p>' +
    '<p style="color:var(--text);line-height:1.7">Record these five points on the order. A marketing label is not a listing status.</p>' +
    '<ol style="color:var(--text);line-height:1.7;padding-left:1.2rem">' +
    '<li><b>Architecture.</b> Conventional MV/LV, 800 V DC rack or row conversion, or SST. Record which one the quote is.</li>' +
    '<li><b>Monopolar 800 V or ±400 V.</b> Record which arrangement the quote uses. This page does not choose one.</li>' +
    '<li><b>What still needs a power or GSU unit.</b> Record the power or generator step-up unit that is still on the order. The briefing says an 800 V DC design and an SST do not manufacture a large transformer faster, and do not allocate a grid connection.</li>' +
    '<li><b>Listing or certification status, sourced.</b> Record the maker’s published status under UL 2877, IEEE P3105, and OCP, and the public page that states it. ' + watt() + ' states that no product had been publicly listed under UL 2877 as of late November 2026. This page does not add a later count.</li>' +
    '<li><b>Interconnection or type-test standard the serving utility will accept.</b> ' + ext(ESS, 'Energy-Storage.news, 4 December 2026') + ' reports that there are no unified, mandatory grid-interconnection standards for SST, and that insulation and partial-discharge testing still rely on legacy specifications written for line-frequency transformers. Record the standard the serving utility will accept. This page does not name one for them.</li>' +
    '</ol>' +
    '<p style="color:var(--text);line-height:1.7">The factory-slot checklist on the ' + local('/rfq.html#factory-slot', 'RFQ form') + ' is a separate record. This note does not replace it.</p>');
}

function campusHtml() {
  const src = watt();
  return box('campus-power-chain', 'Campus power-chain order calendar',
    '<p style="color:var(--text);line-height:1.7">The transformer date is not the campus date. The week counts below are the ones ' + src + ' states for a US campus. TransformerPath adds no week count and no average of its own. This is a sequencing list for transformer buyers. It is not a switchgear, genset, or busway catalogue.</p>' +
    table(['Equipment', 'What that briefing states'], [
      ['Power transformer', '128 weeks on the cited survey mean. More than 160 weeks for step-up units. Through 2027, Wood Mackenzie’s step-up transformer lead times remain at or above 140 weeks.'],
      ['HV breaker', '125 weeks in the second half of 2025.'],
      ['MV switchgear', '52–80 weeks quoted, and a 44-week survey mean. On the quoted ranges, at most 80 weeks.'],
      ['Genset or on-site generation', 'Diesel sets: 62–82 weeks in the 2.5–3.5 MW class, and 90–110 weeks above 3.5 MW. At most 110 weeks in that briefing’s campus comparison.'],
      ['UPS', '30–60 weeks. At most 60 weeks in that briefing’s campus comparison.'],
      ['Busway and rack power — no public lead-time series', '“Busway and rack battery units publish no lead times.” This row has no week count because the briefing publishes none.']
    ]) +
    '<p style="color:var(--text);line-height:1.7">For a reference campus with every long-lead order placed at project start, the briefing says the UPS (at most 60 weeks), the switchgear (at most 80 weeks on quoted ranges) and the gensets (at most 110 weeks) all land inside the transformer’s shadow. If the transformer “waits for the paperwork,” the same briefing’s arithmetic “gives 12 + 29.6 = 41.6 months, about three and a half years, before the transformer is on site.”</p>' +
    '<p style="color:var(--muted);font-size:.86rem;line-height:1.6">Source for every cell: ' + src + '.</p>');
}

const CHINA_ITEMS = [
  {
    q: 'What class of unit does this quoted lead time cover?',
    a: 'Record whether the quoted weeks are for distribution or dry-type equipment, or for a large power or data-centre custom unit. ' + watt() + ' says the substitution “works in distribution equipment, in dry-type units, in third markets” and “runs into certification, efficiency and local-content walls in the North American large-transformer segment, which is precisely the segment with the 128-week wait.”'
  },
  {
    q: 'Which Incoterms does the quoted lead time use?',
    a: 'Record the Incoterms named on the quote. The weeks belong to that term.'
  },
  {
    q: 'Are the type test and the destination certification inside the weeks quoted?',
    a: 'Record whether the type test and the destination certification are inside the weeks quoted. If the quote does not say, those weeks do not include them.'
  },
  {
    q: 'Is the factory date a destination hook-up date?',
    a: 'A factory date is not a US, EU, or other destination hook-up date. Where a US bulk-power transaction is in view, use the ' + local('/guides/us-eu-grid-equipment/', 'EO 14421 note') + '. Where the EU finished-transformer core-weight duty is in view, use the ' + local('/tools/duty-checker/', 'duty checker') + '. This is not legal or customs advice.'
  }
];

function chinaQuoteHtml() {
  return box('china-quote-scope', 'What this quoted lead time includes',
    '<p style="color:var(--text);line-height:1.7">This is not legal or customs advice. ' + watt() + ' says “China delivers the same class of transformer in roughly 3 to 12 months” and that “Its binding constraint is grid-connection allocation, which publishes no wait time at all.” The same briefing is the source of the 128-week US power-transformer survey mean and of step-up units at more than 160 weeks. A short factory quote does not include those destination gates unless the quote says so.</p>' +
    qa(CHINA_ITEMS));
}

function chinaFaqHtml() {
  return qa(CHINA_ITEMS);
}

function chinaFaqPlain() {
  return CHINA_ITEMS.map(function (item) {
    return [item.q, item.a.replace(/<[^>]+>/g, '')];
  });
}

function act45xHtml() {
  return box('powering-america-45x', 'Powering America Act / Section 45X — bill tracker, 4 December 2026',
    '<p style="color:var(--text);line-height:1.7"><b>This is not tax advice.</b> The Powering America Act was introduced on 1 December 2026. It is not law. This page has no credit calculator. A directory listing is not a certification, and TransformerPath does not describe a listing as 45X-certified.</p>' +
    '<h3 style="font-size:1.02rem;color:var(--ink);margin:16px 0 8px">What the 1 December 2026 bill text covers — and what it does not, until it is enacted</h3>' +
    '<p style="color:var(--text);line-height:1.7">The ' + ext(KELLY, '1 December 2026 release from Rep. Mike Kelly') + ' and the ' + ext(BEYER, 'release from Rep. Don Beyer') + ' say the bill expands the Advanced Manufacturing Production Tax Credit (Section 45X) to include domestically manufactured electrical transformers, transformer components, and transformer-grade electrical steel. The bill text is ' + ext(BILL, 'KELLPA_066') + '.</p>' +
    '<ul style="color:var(--text);line-height:1.7;padding-left:1.2rem">' +
    '<li>A credit “equal to 10 percent of the costs incurred by the taxpayer with respect to production of such qualifying transformer component.”</li>' +
    '<li>Grain-oriented electrical steel credits of $4.70, $4.30 or $3.70 per kilogram by specific total loss, and 75 cents per kilogram for qualifying amorphous electrical steel ribbon.</li>' +
    '<li>A qualifying transformer component means finished transformers, including units assembled from the listed parts, bushings, coils, cores, insulating fluid, insulation paper, metal enclosures and “onload tap chargers” (the bill’s spelling).</li>' +
    '<li>A qualifying steel production line must be “placed in service after January 1, 2026” or “expanded after January 1, 2026” by at least 20,000 metric tons per year for grain-oriented electrical steel, or 12,500 metric tons per year for amorphous ribbon.</li>' +
    '<li>“This section shall apply to components sold after the date that is 90 days after the date of the enactment of this Act.”</li>' +
    '<li>A component “shall not fail to be treated as produced by the taxpayer merely because such component was assembled by the taxpayer using remanufactured or rebuilt products.”</li>' +
    '</ul>' +
    '<p style="color:var(--text);line-height:1.7">Until enactment, the text does not give a taxpayer a credit to claim, and it does not give a maker or a listing a certification. No IRS form or credit amount for a named line is stated on this page. NEMA’s Director of Government Relations, quoted in the Kelly release, said: “With utilities waiting up to four years for transformers and imports supplying roughly 35% of the U.S. transformer market, America must expand its domestic manufacturing capacity.” That sentence is the release’s quotation. It is not a TransformerPath measurement.</p>');
}

function baajaHtml(opts) {
  const addendum = opts && opts.addendum;
  const lede = addendum
    ? '<p style="color:var(--text);line-height:1.7"><b>Addendum, 4 December 2026.</b> The note above was checked 20 October 2026 and, on the United States side, covers Executive Order 14421. This addendum does not reopen that check. It is not in the $19 PDF. This is not legal advice.</p>'
    : '<p style="color:var(--text);line-height:1.7"><b>This is not legal advice.</b> Read 4 December 2026. It is not a tariff desk, a surety, or a paid briefing.</p>';
  return box('baaja', addendum ? 'Addendum: BAAJA readiness, signed 3 December 2026' : 'BAAJA readiness checklist — signed into law 3 December 2026',
    lede +
    '<p style="color:var(--text);line-height:1.7">The ' + ext(WH2347, 'White House note of 3 December 2026') + ' says the President signed H.R. 2347, the “Bipartisan American Affordability and Jobs Act of 2026,” that day. The checklist below uses the ' + ext(HR2347, 'enrolled text') + ' of that bill. A public-law number was not on the Congress.gov public-laws list read the next day, so this page does not invent one. The enrolled text orders later Commission rules. It does not print those rules.</p>' +
    '<ol style="color:var(--text);line-height:1.7;padding-left:1.2rem">' +
    '<li><b>Is the site a computational load site under the enrolled definitions?</b> Section 229 defines a computational load site as one or more buildings, structures, or installations at a single location that primarily contain information technology infrastructure used for creating, executing, and delivering software applications and services; artificial intelligence training, deployment, and delivery; cryptocurrency mining; or other computational activities at a data center. It does not include computing or data storage equipment that is ancillary to a facility whose primary purpose is another commercial or industrial activity. In the transmission-pricing part of section 2107, the enrolled text also ties the defined site to electrical equipment connected to the bulk-power system in section 215(a) of the Federal Power Act (16 U.S.C. 824o(a)). Section 229’s definition, as enrolled, does not repeat that bulk-power clause. Do not treat the two sentences as one.</li>' +
    '<li><b>Who is an eligible computational load customer?</b> Section 2107 says that term “has the meaning given the term by the Commission by rule or order.” The enrolled text read here does not print a megawatt threshold.</li>' +
    '<li><b>What the transmission-pricing clock says, and what it does not yet charge.</b> Not later than 90 days after enactment, the Commission shall revise the 1994 transmission pricing policy statement to require public utilities and transmitting utilities to charge eligible computational load customers the embedded cost and a reasonable assessment, as determined by the Commission, of the incremental cost of transmission service; to credit incremental costs paid to the annual transmission revenue requirement so other customers are not charged twice; and to provide a lower cost of transmission service for customers that elect non-firm transmission service. A final rule is due not later than 1 year after the notice of proposed rulemaking. The text prints those periods. It does not print a rate. This page does not either.</li>' +
    '<li><b>Retail incremental cost stays with the computational load.</b> Section 229(b) says no portion of the retail incremental cost may be allocated to, or recovered in the rates of, any customer other than a computational load owner or a computational load operator. “Retail incremental cost” means a reasonable assessment of costs that would be avoided had that owner or operator not been served, “including all costs to construct, own, and operate power generation or storage resources and electric transmission and distribution services associated with serving the computational load site.” Recovery of that cost continues even if the owner or operator stops taking energy before the cost is recovered. A State may recover more than that cost and credit the excess to other customers. The enrolled text does not say which State has done so.</li>' +
    '<li><b>Financial assurances before the utility builds.</b> “Before constructing, or making an upgrade to, a generation, transmission, or distribution facility necessary to serve a computational load site, an electric utility shall require the computational load owner or computational load operator to provide reasonable financial assurances or contributions sufficient to cover the expected cost of, or upgrade to, the computational load site,” and assurances already given to a public utility or Transmission Organization for the same site or upgrade are credited. The enrolled text does not name a transformer, a bond form, or a marketplace. If the developer is underwriting the interconnection transformer, record that scope on the existing ' + local('/rfq.html', 'RFQ') + '.</li>' +
    '<li><b>Which sites the retail section reaches.</b> Section 229(f) says subsections (b) and (c) apply to any computational load site that interconnects on or after the date of enactment. An arrangement to serve a site that a State approved before that date remains in effect. A State may revise such an arrangement where State law allows, beginning on the effective date of the revision.</li>' +
    '<li><b>What a State may still set.</b> A State may treat these owners and operators as a separate retail class and set interconnection or service priorities less favorable than those for other large loads. It may use an open season or competitive solicitation, and it may condition retail service on new generation resources or on a transmission service category that limits how much energy the site may withdraw, or the conditions under which it may withdraw energy. This page does not say that any named State has used those powers.</li>' +
    '</ol>');
}

const SVK_LARGE_LOAD = 'https://www.svk.se/press-och-nyheter/nyheter/allmanna-nyheter/2026/besked-om-nya-stora-elanslutningar-pausas-for-att-varna-elforsorjningen/';
const STATNETT_LOAD = 'https://www.statnett.no/om-statnett/nyheter-og-pressemeldinger/nyhetsarkiv-2026/midlertidige-tiltak-for-fortsatt-forsvarlig-systemdrift';

function swedenConnectionHtml() {
  return box('sweden-grid-connection', 'Sweden: grid connection checklist before booking a transformer',
    '<p style="color:var(--muted)"><strong>Buyer summary, not legal advice.</strong> Checked <time datetime="2026-12-07">7 December 2026</time>. Confirm your case with the connecting network operator.</p>' +
    '<p style="line-height:1.65">' + ext(SVK_LARGE_LOAD, 'Svenska kraftnät’s 3 December notice') + ' covers affected decisions for a single user drawing 50 MW or more through <time datetime="2027-06-30">30 June 2027</time>. Svenska kraftnät estimates about 2,750 MW directly affected and a further 6,900 MW potentially affected. This is not a freeze on the whole queue.</p>' +
    '<ol style="line-height:1.7;padding-left:1.2rem">' +
    '<li><strong>Confirm the scope.</strong> Is this one user drawing 50 MW or more? Confirm the requested MW, the connection route and available MW by phase in writing.</li>' +
    '<li><strong>Check the evidence, not just the queue position.</strong> Record whether the case has a signed agreement, reserved capacity, a preliminary decision or only a queue position. Existing reservations are unaffected and signed agreements are generally unaffected. Queue positions stay in place and reviews continue; a reservation is not an energisation date.</li>' +
    '<li><strong>Ask what decision is due.</strong> For an in-scope case, check whether a preliminary or final connection decision was due during the pause. Ask whether a material change to an offered agreement would bring the case within scope.</li>' +
    '<li><strong>Do not assume the generation exception.</strong> Where matching new generation in the same area is proposed, ask what studies and conditions are still outstanding. The exception is not automatic, and a broader requirement to bring generation is not a rule in this notice.</li>' +
    '<li><strong>Keep two dates.</strong> Record the supplier’s factory-slot date separately from the network operator’s energisation milestone. Before committing to a non-refundable slot, check any remaining conditions, dependencies and cancellation terms.</li></ol>' +
    '<p>Connection terms confirmed? Use the ' + local('/rfq.html#part-rfq-form', 'transformer RFQ') + ' and ' + local('/buy-early/', 'buy-early guide') + '. Norway has a ' + local('/markets/norway/#norway-data-centre-reservations', 'separate measure') + '.</p>');
}

function norwayConnectionHtml() {
  return box('norway-data-centre-reservations', 'Norway: check Statnett’s data-centre reservation pause',
    '<p style="color:var(--muted)"><strong>Buyer summary, not legal advice.</strong> Checked <time datetime="2026-12-07">7 December 2026</time>.</p>' +
    '<p>' + ext(STATNETT_LOAD, 'Statnett’s 9 November notice') + ' pauses new grid reservations and certain facility approvals for data centres. The pause is expected to end by <time datetime="2027-08-01">1 August 2027</time>. Existing connections are not affected, and facilities with the required technical approvals can still connect. Ask which reservation and approval milestones apply before locking in a factory date. See ' +
    local('/markets/sweden/#sweden-grid-connection', 'Sweden’s separate large-load checklist') + '.</p>');
}

module.exports = {
  swedenConnectionHtml,
  norwayConnectionHtml,
  sstHtml: sstHtml,
  campusHtml: campusHtml,
  chinaQuoteHtml: chinaQuoteHtml,
  chinaFaqHtml: chinaFaqHtml,
  chinaFaqPlain: chinaFaqPlain,
  act45xHtml: act45xHtml,
  baajaHtml: baajaHtml,
  CHINA_ITEMS: CHINA_ITEMS
};
