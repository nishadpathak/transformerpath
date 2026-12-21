'use strict';

const { actions } = require('./sourcing-hubs');
const news = require('../data/intel-news.json');
const link = (url, label) => /^https:\/\//.test(url || '')
  ? `<a href="${url.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')}">${label}</a>`
  : label;

module.exports = function examples(register) {
  const awards = register.tenders.filter(t => t.status === 'AWARDED');
  const count = grade => awards.filter(t => t.transformer_scope === grade).length;
  const marinus = awards.find(t => t.tender_id === 'T-marinus-link' && t.transformer_scope === 'INFERRED');
  const apg = awards.find(t => t.tender_id === 'T-austrian-power-grid-awards-subst' && t.transformer_scope === 'UNKNOWN');
  const source = ref => news.find(n => n.src?.includes(ref) && n.src.includes('16 Dec 2026'))?.url;

  return `<section id="scope" aria-labelledby="example-title">
<h2 id="example-title">Procurement and specification examples</h2>
<p class="lab-note">Worked examples, not live bid alerts or generated answers. Scope grades describe transformer supply, not the reliability of a source.</p>
<details open>
<summary>Contract award scope review</summary>
<p class="lab-tag">Tender &amp; Market Intel</p>
<p><strong>${awards.length} awards</strong> in the ${register.updated} register:
${count('CONFIRMED')} confirmed · ${count('INFERRED')} inferred · ${count('UNKNOWN')} unknown.</p>
${marinus ? `<h3>Inferred · Marinus Link, Australia</h3>
<p>${link(marinus.source_urls[0],'Marinus Link Stage 1')} is a 750 MW HVDC interconnection. That is the link capacity, not a transformer rating. Converter infrastructure suggests transformer demand, but the record does not establish a transformer order or value. Checked ${marinus.last_verified}.</p>` : ''}
${apg ? `<h3>Unknown · Austrian Power Grid</h3>
<p>${link(apg.source_urls[0],'TED 736208-2026')} reports EUR 4,686,350 for civil and structural site supervision by AFRY Austria. Decision: 14 Aug 2026. Contract: 2 Sep 2026. Published: 23 Oct 2026. The service award does not identify equipment supply. Checked ${apg.last_verified}.</p>` : ''}
<p><strong>Not established:</strong> transformer quantity, MVA, voltage ratio or OEM. Do not count project or service value as transformer sales. Check primary notices and follow-on awards before shortlisting.</p>
<p><a href="/tenders/category/contract-awards/">Award register</a> · <a href="/tenders.html">Tenders</a> · <a href="/markets.html">Markets</a></p>
${actions}
</details>
<details><summary>Tender scope summary</summary>
<p class="lab-tag">Tender &amp; Market Intel · Sources accessed 16 Dec 2026</p>
<h3>Confirmed scope · EPS, Nikola Tesla A, Serbia</h3>
<p>${link(source('JN/3000/0892/2026'),'KOTRA summary JN/3000/0892/2026')} explicitly specifies supply and installation of one three-phase oil-immersed 400 MVA, 225/15 kV generator step-up transformer. Estimate: RSD 583,386,055 excluding VAT. Delivery within 24 months of contract effectiveness.</p>
<p>Recorded deadline passed: 16 Dec 2026 at 12:00. Evidence is secondary: original bid documents were not reviewed.</p>
<h3>Inferred scope · Riyadh security medical complex</h3>
<p>${link(source('61/26/53/1'),'Etimad 61/26/53/1')} lists a 132/13.8 kV substation, source expansion and interconnection. Voltage alone does not confirm transformer supply. Quantity and MVA are unstated.</p>
<p>Recorded bid date: 16 Jan 2027. Expected award: 15 Mar 2027, not an award result. Check original notices for extensions and current terms.</p>
<p><a href="/tenders.html">Tenders</a> · <a href="/markets.html">Markets</a></p>
${actions}
</details>
<details><summary>Draft transformer inquiry checklist</summary>
<p class="lab-tag">Inquiry &amp; Spec Builder</p>
<p><strong>Example input:</strong> three-phase power transformer, 132/13.8 kV. Verify both against the project scope. No other ratings assumed.</p>
<ol>
<li>Request quantity, MVA, frequency, insulation levels, tap range and <a href="/components/oltc/">OLTC</a> or off-circuit duty.</li>
<li>Confirm vector group, phase displacement and short-circuit impedance against any parallel units.</li>
<li>Specify site conditions, ambient limits, cooling code and temperature rise under the agreed convention.</li>
<li>Confirm applicable editions with the responsible engineer. For liquid-immersed units consider IEC 60076-1 and applicable companion parts or IEEE C57.12.90 for testing. Check applicability of IEC 60076-7 or IEEE C57.91 for loading.</li>
<li>List routine, type and special tests as applicable, witness points, pre-energization site tests and baseline records.</li>
</ol>
<p><a href="/guides/transformer-inquiry/">Write the inquiry</a> · <a href="/guides/reading-a-transformer-nameplate/">Read the nameplate</a> · <a href="/guides/factory-acceptance-tests/">Factory acceptance tests</a> · <a href="/explorer.html">3D Explorer</a> · <a href="/calculator.html">Design calculator</a> · <a href="/rfq.html">Free RFQ Board</a></p>
</details>
<p class="lab-note">These examples are not product certification, brokerage advice or engineering sign-off. Have qualified engineers approve final specifications.</p>
</section>`;
};
