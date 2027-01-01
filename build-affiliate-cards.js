#!/usr/bin/env node
/* Stamps disclosed affiliate cards onto high-intent pages. Runs after the page
 * generators and before build-dist.js. Safe to run twice. */
'use strict';
const fs = require('fs');

const START = '<!-- affiliate-card:start -->';
const END = '<!-- affiliate-card:end -->';

const PARTNERS = {
  qima: {
    name: 'QIMA',
    url: 'https://www.qima.com/pre-shipment-inspection?affId=1518',
    title: 'Need an independent check before shipment?',
    text: 'QIMA is an external provider of product inspections and supplier audits. Agree the scope with them first: an inspection is not a transformer type test or factory acceptance test.',
    button: 'See QIMA pre-shipment inspection',
    verb: 'book'
  },
  pdh_pro: {
    name: 'PDH Pro',
    url: 'https://www.pdh-pro.com/course/power-transformer-maintenance?fpr=transformerpath-197f5d',
    title: 'Transformer maintenance course for engineers',
    text: 'PDH Pro is an external provider of online continuing-education courses. TransformerPath does not accredit courses and does not award PDH or PE credit; whether a course counts toward licence renewal depends on your licensing board.',
    button: 'View the PDH Pro course',
    verb: 'buy'
  },
  volza: {
    name: 'Volza',
    url: 'https://partner.volza.com/6y5tvwy37q2d',
    title: 'Checking who ships transformers where?',
    text: 'Volza is an external provider of export-import shipment data.',
    button: 'Search shipment data on Volza',
    verb: 'subscribe'
  },
  ctc: {
    name: 'Commissioning Training Center',
    url: 'https://www.commissioningtrainingcenter.com/a/8955/uYz5ZyVt',
    title: 'Online commissioning training',
    text: 'Commissioning Training Center is an external provider of online courses on plant commissioning. It is general plant commissioning training, not a transformer test certification.',
    button: 'See the commissioning course',
    verb: 'buy'
  },
  snov: {
    name: 'Snov.io',
    url: 'https://snov.io?fp_ref=transformerpath-748dcc',
    title: 'For manufacturers who find and contact buyers',
    text: 'Snov.io is an external tool for finding business contacts and running email outreach. Follow the email and privacy rules of the countries you contact.',
    button: 'See Snov.io',
    verb: 'subscribe'
  },
  stallcup: {
    name: 'Stallcup Electrical Education',
    url: 'https://stallcupeducation.learnworlds.com/link/UrAZvE',
    title: 'US electrical code training',
    text: 'Stallcup Electrical Education is an external provider of publications and online courses on the US National Electrical Code. It is code training, not a transformer sizing service.',
    button: 'See Stallcup courses',
    verb: 'buy'
  }
};

const PAGES = [
  ['guides/factory-acceptance-tests/index.html', 'qima', 'guides', 'guides_factory_acceptance_qima'],
  ['guides/buying-and-selling-used-transformers/index.html', 'qima', 'guides', 'guides_used_transformers_qima'],
  ['knowledge/fat-vs-sat.html', 'qima', 'knowledge', 'knowledge_fat_vs_sat_qima'],
  ['knowledge/transformer-acceptance-testing.html', 'qima', 'knowledge', 'knowledge_acceptance_testing_qima'],
  ['knowledge/transformer-maintenance-checklist.html', 'pdh_pro', 'knowledge', 'knowledge_maintenance_checklist_pdh_pro'],
  ['knowledge/oltc-maintenance.html', 'pdh_pro', 'knowledge', 'knowledge_oltc_maintenance_pdh_pro'],
  ['knowledge/transformer-cooling-maintenance.html', 'pdh_pro', 'knowledge', 'knowledge_cooling_maintenance_pdh_pro'],
  ['markets.html', 'volza', 'markets', 'markets_index_volza'],
  ['guides/site-tests-before-energization/index.html', 'ctc', 'guides', 'guides_site_tests_ctc'],
  ['knowledge/transformer-sizing-calculation.html', 'stallcup', 'knowledge', 'knowledge_sizing_stallcup']
];

function card(key, placement, subId) {
  const p = PARTNERS[key];
  return START + '\n' +
    '<aside aria-label="' + p.name + ' affiliate link" style="border:1px solid var(--border);border-radius:12px;padding:18px 20px;margin:32px 0">\n' +
    '<h2 style="margin:0 0 8px;font-size:1.1rem">' + p.title + '</h2>\n' +
    '<p style="color:var(--muted);margin:0 0 10px">' + p.text + '</p>\n' +
    '<p style="color:var(--muted);font-size:.88rem;margin:0"><strong>Affiliate disclosure:</strong> the link below is an affiliate link. TransformerPath may earn a commission if you ' + p.verb + ' through it, at no extra cost to you. See the <a href="/affiliate-disclosure.html">affiliate disclosure</a>.</p>\n' +
    '<p style="margin:14px 0 0"><a href="' + p.url + '" target="_blank" rel="sponsored nofollow noopener" data-track="affiliate_click" data-track-partner="' + p.name + '" data-track-context="' + placement + '" data-track-sub_id="' + subId + '" data-track-placement="' + placement + '" style="display:inline-block;background:var(--amber);color:var(--navy);font-weight:800;padding:10px 16px;border-radius:8px;text-decoration:none">' + p.button + ' &rarr;</a></p>\n' +
    '</aside>\n' + END;
}

function stamp(html, block, file) {
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a >= 0 && b > a) return html.slice(0, a) + block + html.slice(b + END.length);
  if (html.indexOf('</main>') < 0) throw new Error(file + ': no </main>');
  return html.replace('</main>', () => block + '\n</main>');
}

if (require.main === module) {
  for (const [file, key, placement, subId] of PAGES) {
    fs.writeFileSync(file, stamp(fs.readFileSync(file, 'utf8'), card(key, placement, subId), file));
  }
  console.log('build-affiliate-cards: ' + PAGES.length + ' pages');
}

module.exports = { PARTNERS, PAGES, card, stamp, START };
