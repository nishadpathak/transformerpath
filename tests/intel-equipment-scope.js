#!/usr/bin/env node
/* Equipment scope stays separate from the event evidence grade. */
'use strict';
const { classifyEquipmentScope, scopeHeadline, scopeBadgeText, scopeGrade, intelActionLinks, SCOPES } = require('../lib/intel-equipment-scope');
const { renderItem } = require('../lib/intel-item-pages');
const fs = require('fs'); const path = require('path');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

console.log('=== INTEL EQUIPMENT SCOPE ===');
check('five scopes', SCOPES.join(',') === 'transformer,component-only,switchgear-only,general-substation,unclear');

const tx = classifyEquipmentScope({
  title: 'DEER awards oil-immersed distribution transformers to Eximprod',
  snippet: 'The lots are 20/0.4 kV oil-immersed transformers.',
  evidence_grade: 'CONFIRMED',
  cls: 'CONFIRMED'
});
check('named transformer is transformer scope', tx.equipment_scope === 'transformer' && tx.transformer_scope_confirmed === true, tx.equipment_scope);
check('evidence grade is not copied onto the scope result', tx.evidence_grade == null && tx.cls == null);

const sw = classifyEquipmentScope({
  title: 'Hitachi Energy unveils SF6-free dead-tank breakers',
  snippet: 'EconiQ dead-tank circuit-breaker technology for 800 kV GIS.',
  cls: 'CONFIRMED',
  evidence_grade: 'CONFIRMED'
});
check('switchgear source is switchgear-only', sw.equipment_scope === 'switchgear-only', sw.equipment_scope);
check('confirmed switchgear is not transformer scope confirmed', sw.transformer_scope_confirmed === false);

const sub = classifyEquipmentScope({
  title: 'Two utilities sign an MoU on electricity interconnection',
  snippet: 'The report describes a 400 kV interconnection and a double-circuit line.'
});
check('interconnection without a transformer is general substation', sub.equipment_scope === 'general-substation' && sub.transformer_scope_confirmed === false, sub.equipment_scope);

const mixed = classifyEquipmentScope({
  title: 'HD Hyundai Electric transformers reported at Didcot, with Hitachi Energy switchgear',
  snippet: 'Transformers at the substation, and switchgear from Hitachi Energy.'
});
check('source that names a transformer stays transformer even beside switchgear', mixed.equipment_scope === 'transformer' && mixed.transformer_scope_confirmed === true);

const ict = classifyEquipmentScope({
  title: 'PGCIL commissions a 1,500 MVA 765/400 kV ICT at Padghe GIS',
  snippet: 'One new ICT energised at the GIS substation.'
});
check('an ICT rating is transformer scope even when GIS is named', ict.equipment_scope === 'transformer' && ict.transformer_scope_confirmed === true, ict.equipment_scope);

const kva = classifyEquipmentScope({
  title: '1,000 kVA mineral-oil-filled package substation',
  snippet: 'SUBSTATION KIOSK 11/0.415 kV, 1000 kVA, mineral oil filled.'
});
check('a stated kVA rating is transformer scope', kva.equipment_scope === 'transformer', kva.equipment_scope);

const denied = classifyEquipmentScope({
  title: 'LS Electric discloses a switchboard supply for a data-centre project',
  snippet: 'It does not name the data-centre customer or a transformer rating.'
});
check('a denial that the source names a transformer is not transformer scope', denied.equipment_scope === 'switchgear-only' && denied.transformer_scope_confirmed === false, denied.equipment_scope);

const unnamed = classifyEquipmentScope({
  title: 'Utility tenders renewal of a 110 kV substation',
  snippet: 'The notice does not name a transformer replacement.'
});
check('a substation notice that does not name a transformer is general substation', unnamed.equipment_scope === 'general-substation', unnamed.equipment_scope);

const reactor = classifyEquipmentScope({
  title: 'Utility orders a 500 MVA shunt reactor',
  snippet: 'The bank is a shunt reactor, not a transformer.'
});
check('a reactor MVA rating is not transformer scope', reactor.equipment_scope !== 'transformer' && reactor.transformer_scope_confirmed === false, reactor.equipment_scope);

const mixedGear = classifyEquipmentScope({
  title: 'Makers land hyperscaler orders',
  snippet: 'A switchgear win sits beside other power equipment and EHV slots.'
});
check('switchgear mentioned beside other equipment is unclear', mixedGear.equipment_scope === 'unclear' && mixedGear.transformer_scope_confirmed === false, mixedGear.equipment_scope);

const vague = classifyEquipmentScope({
  title: 'Copper cash settlement',
  snippet: 'LME official ring settlement. Not a plant announcement.'
});
check('source that names none of the three is unclear', vague.equipment_scope === 'unclear' && vague.transformer_scope_confirmed === false, vague.equipment_scope);

const explicit = classifyEquipmentScope({
  title: 'Grid package',
  snippet: 'Could be read either way.',
  equipment_scope: 'unclear'
});
check('explicit unclear on the item wins', explicit.equipment_scope === 'unclear' && explicit.scope_basis === 'explicit_on_item');

const components = classifyEquipmentScope({
  title: 'Supply of transformer bushings', snippet: 'For Class 1–4 power transformers.',
  equipment_scope: 'component-only', transformer_scope_confirmed: true
});
check('explicit parts are never counted as complete transformer scope',
  components.equipment_scope === 'component-only' && components.transformer_scope_confirmed === false);
check('component badge stays distinct from uncertain or switchgear scope',
  scopeBadgeText(components) === 'components only' && scopeGrade(components).grade === 'NOT_TRANSFORMER');
check('explicit scoped prefix is not repeated', scopeHeadline('Transformer components, not complete transformers: example', 'component-only') === 'Transformer components, not complete transformers: example');
const notices = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/intel-news.json'), 'utf8'));
for (const word of ['E3966NTCSAMWP', 'pressboard bushing shields', 'HSP dry-type HV bushing plant']) {
  const matches = notices.filter(row => row.title.includes(word));
  check('single explicitly classified component record for ' + word,
    matches.length === 1 && !classifyEquipmentScope(matches[0]).transformer_scope_confirmed &&
    classifyEquipmentScope(matches[0]).equipment_scope === 'component-only');
}

const headline = scopeHeadline('LS Electric discloses a switchboard supply', 'switchgear-only');
check('switchgear headline says it is not transformer work', headline.indexOf('Switchgear only: ') === 0, headline);
check('transformer headline is unchanged', scopeHeadline('PSE tenders transformer renewal', 'transformer') === 'PSE tenders transformer renewal');
check('unclear headline says scope is not established', scopeHeadline('Copper settlement', 'unclear').indexOf('Transformer scope not established: ') === 0);
check('badge for transformer is not the event grade', scopeBadgeText(tx) === 'transformer scope confirmed');
check('badge for switchgear is not CONFIRMED', scopeBadgeText(sw) === 'switchgear only');

/* Unified Confirmed/Inferred/Unknown grade (supplied Intel template) */
const serbia = classifyEquipmentScope({ title: 'Serbia EPS tenders 1x400 MVA, 225/15 kV generator step-up transformer for Nikola Tesla A' });
check('Serbia GSU tender is CONFIRMED scope', scopeGrade(serbia).grade === 'CONFIRMED');
const riyadh = classifyEquipmentScope({ title: '132/13.8 kV main substation tender, Riyadh', snippet: 'Substation works; transformer count and MVA not stated.' });
check('substation without count/MVA is INFERRED, not confirmed', scopeGrade(riyadh).grade === 'INFERRED' && /not confirmed/.test(scopeGrade(riyadh).explanation));
check('unclear is UNKNOWN To confirm', scopeGrade(vague).grade === 'UNKNOWN' && /To confirm/.test(scopeGrade(vague).explanation));
check('switchgear-only is not dressed as inferred transformer', scopeGrade(sw).grade === 'NOT_TRANSFORMER');
const links = intelActionLinks('/manufacturers/saudi-arabia.html', 'Saudi Arabia');
check('action links are real routes', links.every(([h]) => fs.existsSync(path.join(__dirname, '..', h.replace(/^\//, ''))) || fs.existsSync(path.join(__dirname, '..', h.replace(/^\//, ''), 'index.html'))), JSON.stringify(links));
check('action links cover markets/rental/guides/data/rfq', ['/markets.html','/rental-emergency.html','/guides/transformer-inquiry/','/guides/factory-acceptance-tests/','/data.html','/rfq.html'].every(h => links.some(l => l[0] === h)));
const page = renderItem({ title: '132/13.8 kV main substation tender', snippet: 'x '.repeat(50), value: '', src: 'Etimad', publisher: 'Etimad', url: 'https://example.com/n', country: 'Saudi Arabia', region: 'GCC', evidence_grade: 'SUPPORTED', equipment_scope: 'general-substation', date: '2026-12-16', source_checked_date: '', path: '/intel/2026/12/x/' }, '');
check('item page labels INFERRED scope with explanation', page.includes('Transformer scope: INFERRED') && page.includes('not confirmed'));
check('item page shows source date and honest checked date', page.includes('Source date:') && page.includes('Source-checked date: not recorded'));
check('item page action links present', page.includes('/rfq.html') && page.includes('/data.html') && page.includes('/rental-emergency.html'));
check('no supplied stale counts/refund on item page', !page.includes('272 tenders') && !page.includes('14-day refund policy'));

if (failed) {
  console.error('INTEL EQUIPMENT SCOPE FAILED (' + failed + ')');
  process.exit(1);
}
console.log('INTEL EQUIPMENT SCOPE OK');
