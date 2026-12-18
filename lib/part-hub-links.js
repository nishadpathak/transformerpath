/* Knowledge article → part supplier pages under /parts/ (build-part-hubs.js).
 * Used by build-knowledge.js to add a "find suppliers" link on the article.
 * Only slugs that build-part-hubs.js writes belong here; tests check that. */
'use strict';

const LINKS = {
  'buchholz-relay': [['buchholz-relays', 'Buchholz relay suppliers']],
  'conservator-breather': [['silica-gel-breathers', 'Breather suppliers'], ['conservator-tanks', 'Conservator suppliers'], ['oil-level-indicators', 'Oil level indicator suppliers']],
  'transformer-pressure-relief-device': [['pressure-relief-devices', 'Pressure relief device suppliers']],
  'winding-temperature-monitoring': [['temperature-indicators', 'Temperature indicator suppliers']],
  'onan-vs-onaf-vs-ofaf': [['cooling-fans', 'Cooling fan suppliers'], ['oil-pumps', 'Oil pump suppliers']],
  'transformer-cooling-pumps': [['oil-pumps', 'Oil pump suppliers']],
  'transformer-oil-filtering': [['oil-treatment-plants', 'Oil treatment plant suppliers']],
  'transformer-oil-regeneration': [['oil-treatment-plants', 'Oil treatment plant suppliers']],
  'online-dga-monitoring': [['condition-monitoring', 'Monitoring system suppliers']],
  'transformer-insulation-monitoring': [['condition-monitoring', 'Monitoring system suppliers']],
  'transformer-testing-sequence': [['test-equipment', 'Test equipment suppliers']],
  'transformer-winding-resistance-test': [['test-equipment', 'Test equipment suppliers']],
  'transformer-insulation-material-selection': [['laminated-wood', 'Laminated wood suppliers'], ['densified-pressboard', 'Densified pressboard suppliers']],
  'pressboard-vs-transformerboard': [['densified-pressboard', 'Densified pressboard suppliers']],
  'transformer-winding-manufacturing': [['winding-wire', 'Winding wire suppliers']],
  'transformer-spare-parts': [['buchholz-relays', 'Buchholz relays'], ['pressure-relief-devices', 'Pressure relief devices'], ['silica-gel-breathers', 'Breathers']]
};

function linksFor(knowledgeSlug) {
  return LINKS[knowledgeSlug] || [];
}

module.exports = { LINKS: LINKS, linksFor: linksFor };
