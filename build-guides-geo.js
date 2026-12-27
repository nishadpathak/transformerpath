#!/usr/bin/env node
/* build-guides-geo.js — GEO answer-first stamps for surfaces that are
 * committed source pages rather than generated hubs (Workstream A):
 *  - guides/index.html: dated answer-first lead + visible FAQ mirrored in
 *    FAQPage JSON-LD (individual guides already carry FAQPage via
 *    lib/aeo-answers.js; the index had none).
 *  - guides/transformer-lead-times/: dated answer-first lead. This is the
 *    guide page in the /lead-times/ vs guide canonical question owned by
 *    the SEO workstream — NO canonical or redirect is changed here.
 *  - events.html (events hub source page): dated answer-first lead + FAQ
 *    mirrored in FAQPage JSON-LD. build-events.js rewrites spotlights on
 *    this file but preserves unrelated marked blocks.
 *  - learn/design/chapter-19/ (the Learn glossary chapter): DefinedTermSet
 *    JSON-LD for the terms the chapter itself defines, verbatim.
 * Every stamp is marker-delimited and idempotent. Counts come from
 * data/site-stats.json via lib/geo-cite.js / guide counts on disk.
 * Run: node build-guides-geo.js */
'use strict';
const fs = require('fs');
const path = require('path');
const geoCite = require('./lib/geo-cite');

const ROOT = __dirname;
const STATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'site-stats.json'), 'utf8'));

function stamp(file, marker, block, afterH1) {
  const abs = path.join(ROOT, file);
  let html = fs.readFileSync(abs, 'utf8');
  const wrapped = '<!-- geo-a:' + marker + ':start -->\n' + block + '\n<!-- geo-a:' + marker + ':end -->';
  const re = new RegExp('<!-- geo-a:' + marker + ':start -->[\\s\\S]*?<!-- geo-a:' + marker + ':end -->');
  if (re.test(html)) html = html.replace(re, wrapped);
  else if (afterH1) {
    const m = html.match(/<\/h1>/i);
    if (!m) throw new Error(file + ': no </h1> to stamp after');
    let at = m.index + m[0].length;
    /* The AEO citable-core answer block owns the slot directly below the
     * H1 (tests/aeo-citable-ugc.test.js); when it is present, this block
     * follows it instead of displacing it (same rule as tenders-aeo). */
    const citable = html.slice(at).match(/^\s*<!-- citable-core:start -->[\s\S]*?<!-- citable-core:end -->/);
    if (citable) at += citable[0].length;
    html = html.slice(0, at) + '\n' + wrapped + html.slice(at);
  } else {
    if (!/<\/main>/i.test(html)) throw new Error(file + ': no </main> to stamp before');
    html = html.replace(/<\/main>/i, wrapped + '\n</main>');
  }
  fs.writeFileSync(abs, html);
  console.log('stamped ' + marker + ' -> ' + file);
}

/* --- guides index + lead-times guide ------------------------------------ */
const guideDirs = fs.readdirSync(path.join(ROOT, 'guides'), { withFileTypes: true })
  .filter(function (e) { return e.isDirectory() && fs.existsSync(path.join(ROOT, 'guides', e.name, 'index.html')); })
  .map(function (e) { return e.name; });

const guidesFaq = geoCite.answerFaq({
  lead: 'As of ' + geoCite.DATE_LONG + ', TransformerPath publishes ' + guideDirs.length +
    ' practical transformer guides, each answering one engineering or sourcing question with a direct answer first — nameplates, inquiries, cooling, vector groups, factory and site tests, dissolved gas, insulating liquid and lead times — under IEC 60076 and IEEE C57 practice; guides teach established practice and do not certify equipment.',
  pairs: [
    { q: 'How many practical transformer guides does TransformerPath publish?', a: 'As of ' + geoCite.DATE_LONG + ', ' + guideDirs.length + ' guides are published on this index, one question per guide, each opening with a direct answer and, where useful, a comparison table.' },
    { q: 'What do the TransformerPath guides cover?', a: 'Buying and inquiry writing, reading a nameplate, cooling and temperature rise, vector groups and paralleling, factory acceptance and site tests, dissolved-gas analysis, insulating-liquid acceptance, frequency-response analysis, loading above nameplate and transformer lead times.' },
    { q: 'Are the guides a substitute for the standards?', a: 'No. Guides teach established practice under IEC 60076 and IEEE C57 and name the governing standard by designation; the licensed standard text and project review govern any real design or test decision.' }
  ]
});
stamp('guides/index.html', 'guides-index', guidesFaq.lead + '\n' + guidesFaq.faq, true);

const ltFaq = geoCite.answerFaq({
  lead: 'As of ' + geoCite.DATE_LONG + ', transformer lead times on TransformerPath are tracked in two places: this guide explains why lead times lengthened and what drives them, and the tracker pages publish sourced figures only — ' +
    'the grid tracker fills class-by-region cells from linked sources (a cell with no sourced figure is a dash) and the factory-capacity tracker lists row-level records with their source and check date; TransformerPath adds no lead-time figure of its own.',
  pairs: [
    { q: 'What is the current lead time for a transformer?', a: 'There is no single current figure: lead time varies by class, region and factory loading. As of ' + geoCite.DATE_LONG + ', TransformerPath publishes sourced figures by class and region on /lead-times/ and row-level sourced records on /factory-capacity/; cells without a public source are shown as a dash, never estimated.' },
    { q: 'Why did transformer lead times get longer?', a: 'This guide explains the drivers evidenced in its sources — order backlogs, core steel and component constraints, and grid-investment demand. Figures quoted are copied from the linked source with its date.' }
  ]
});
stamp('guides/transformer-lead-times/index.html', 'guide-lead-times', ltFaq.lead + '\n' + ltFaq.faq, true);

/* --- events hub ---------------------------------------------------------- */
const eventsFaq = geoCite.answerFaq({
  lead: 'As of ' + geoCite.DATE_LONG + ', TransformerPath tracks ' + STATS.events + ' transformer and grid events, ' +
    STATS.upcomingEvents + ' of them upcoming, each with organiser dates, venue and a check date; concluded editions stay indexed as historical records linked to their series and next edition, and TransformerPath does not sell tickets.',
  pairs: [
    { q: 'How many transformer industry events does TransformerPath track?', a: 'As of ' + geoCite.DATE_LONG + ', ' + STATS.events + ' events are tracked, ' + STATS.upcomingEvents + ' of them upcoming. Each listing carries organiser dates, venue and a check date.' },
    { q: 'Does TransformerPath sell event tickets?', a: 'No. Listings are informational reference with links to the organiser; registration and ticket terms are set by the organiser.' },
    { q: 'What happens to an event listing after the event ends?', a: 'Concluded editions stay indexed as historical records, linked to the event series and its next edition.' }
  ]
});
stamp('events.html', 'events-hub', eventsFaq.lead + '\n' + eventsFaq.faq, true);

/* --- pricing page (source page; its citable-core block is stamped by
 * build-seo-pass, this adds the cite-this box only) ---------------------- */
stamp('pricing.html', 'pricing-cite', geoCite.citeThis({
  title: 'TransformerPath pricing',
  url: 'https://transformerpath.com/pricing.html',
  fact: 'One-time checkout only: Tenders CSV, Learning (12 months access) and Engineering Pro are single payments with no auto-renewal; payment buys visibility or verification labour, never ranking or evidence.'
}), true);

/* --- Learn glossary (chapter 19) ----------------------------------------- */
/* Terms and definitions are the chapter's own, copied verbatim from its
 * "Terms, in the sense this course uses them" list. */
const TERMS = [
  ['Volts per turn', 'Induced RMS volts in one turn for sinusoidal flux, 4.44 f B A, with B the peak density.'],
  ['Net core area', 'Steel area that carries that flux. Gross area is net divided by the stacking factor.'],
  ['Cooling class', 'Four letters naming the internal medium, its circulation, the external medium and its circulation. Two ratings are two stages.'],
  ['Clock number', 'Low-voltage lag behind the high voltage, in steps of 30°.'],
  ['Percent resistance', 'Load loss in kilowatts divided by rated kilovolt-amperes, times 100.'],
  ['Percent reactance', 'Leakage reactance voltage as a percent of rated voltage. Not a loss.'],
  ['Routine, type, special (tests)', 'Categories of test in the general standard. The edition decides which measurement is in which category.'],
  ['Transformed power', 'For an autotransformer, through power times (1 − low voltage / high voltage).']
];
const glossaryNode = {
  '@context': 'https://schema.org', '@type': 'DefinedTermSet',
  '@id': 'https://transformerpath.com/learn/design/chapter-19/#glossary',
  name: 'TransformerPath Learn — transformer design glossary',
  url: 'https://transformerpath.com/learn/design/chapter-19/',
  hasDefinedTerm: TERMS.map(function (t) {
    return { '@type': 'DefinedTerm', name: t[0], description: t[1], inDefinedTermSet: 'https://transformerpath.com/learn/design/chapter-19/#glossary' };
  })
};
stamp('learn/design/chapter-19/index.html', 'glossary-schema',
  '<script type="application/ld+json" data-geo-glossary="1">' + JSON.stringify(glossaryNode) + '</script>', false);

console.log('guides-geo: guides indexed=' + guideDirs.length + ', glossary terms=' + TERMS.length);
