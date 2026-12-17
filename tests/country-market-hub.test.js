'use strict';
/* Country market hub template (build-markets.js): breadcrumb + BreadcrumbList,
 * budget title/meta, snapshot table, scope-tagged tender rows, Daily Intel
 * procurement signals with honest scope/dates, guides, event date ranges
 * with source-checked dates, non-certification note, conversion links.
 * Reads the built Saudi Arabia hub; run after `node build-markets.js`. */
const fs = require('fs');
const assert = require('assert');

const html = fs.readFileSync('markets/saudi-arabia/index.html', 'utf8');
const text = html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/* Title / meta / H1 template, within budget (supplied example was 66 chars,
 * over its own 62 budget, so "Grids &" drops from the title only). */
const title = html.match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, '&');
assert.strictEqual(title, 'Saudi Arabia Transformer Market & Tenders | TransformerPath');
assert.ok(title.length >= 50 && title.length <= 62, 'title budget ' + title.length);
const meta = html.match(/name="description" content="([^"]+)"/)[1];
assert.ok(meta.length >= 140 && meta.length <= 155, 'meta budget ' + meta.length);
assert.ok(/<h1>[^<]*Saudi Arabia Transformer Market, Grids &amp; Tenders<\/h1>/.test(html), 'H1 template');
assert.ok(html.includes('<link rel="canonical" href="https://transformerpath.com/markets/saudi-arabia/">'), 'canonical');

/* Breadcrumb trail + matching BreadcrumbList, final item unlinked. */
assert.ok(/aria-label="Breadcrumb"[^>]*>.*Home.*Markets.*aria-current="page">Saudi Arabia/.test(html), 'visible breadcrumb');
const crumbs = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
  .map(m => { try { return JSON.parse(m[1]); } catch (e) { return null; } })
  .find(d => d && d['@type'] === 'BreadcrumbList');
assert.ok(crumbs, 'BreadcrumbList schema');
assert.deepStrictEqual(crumbs.itemListElement.map(i => i.name), ['Home', 'Markets', 'Saudi Arabia']);
assert.deepStrictEqual(crumbs.itemListElement.map(i => i.position), [1, 2, 3]);
assert.ok(!('item' in crumbs.itemListElement[2]), 'final crumb has no self-link');
assert.ok(html.includes('"@type":"CollectionPage"'), 'CollectionPage schema');

/* Honest stamp: census date from site-stats, not an invented page check. */
const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
assert.ok(text.includes('census data checked'), 'source stamp present');
assert.ok(!text.includes('sources checked: 16 Dec 2026'), 'no invented 16 Dec page check');

/* Snapshot table bound to records. */
assert.ok(text.includes('Saudi Arabia market & grid snapshot'), 'snapshot section');
assert.ok(text.includes('Saudi Electricity Co / National Grid SA'), 'operator in snapshot');
assert.ok(text.includes('380 kV · 60 Hz'), 'voltage/frequency in snapshot');
assert.ok(/manufacturers tracked/.test(text) && text.includes('12 in the Saudi Arabia census'), 'maker count bound');

/* Tender rows carry scope grades; inferred is never upgraded. */
assert.ok(html.includes('data-scope-grade="inferred"'), 'inferred scope tag');
assert.ok(text.includes('Scope: Inferred'), 'inferred label visible');
assert.ok(text.includes('rating not stated'), 'missing rating stated, not invented');

/* Riyadh Etimad signal: inferred scope, exact sourced/bid/award dates. */
assert.ok(text.includes('Tracked procurement signals (Daily Intel)'), 'signals section');
assert.ok(text.includes('132/13.8 kV main substation for Riyadh security medical complex'), 'Riyadh signal');
assert.ok(text.includes('Buyer: Saudi Ministry of Interior'), 'Riyadh buyer');
assert.ok(text.includes('Bids due 16 January 2027'), 'Riyadh bid date');
assert.ok(text.includes('Expected award 15 March 2027'), 'Riyadh expected award');
assert.ok(text.includes('inferred from substation context, not confirmed'), 'Riyadh scope honesty');
assert.ok(!/Riyadh[^.]*Scope: Confirmed/.test(text), 'Riyadh never confirmed scope');

/* Events: SASG ended 16 Dec 2026, so it must not show as upcoming;
 * Elenex shows full range + its real source-checked date (20 Oct 2026). */
assert.ok(!text.includes('SASG'), 'past SASG not listed as upcoming');
assert.ok(text.includes('Saudi Elenex 2027'), 'Elenex listed');
assert.ok(text.includes('1 Nov 2027 – 4 Nov 2027'), 'Elenex date range');
assert.ok(text.includes('source checked 20 Oct 2026'), 'Elenex real source date');

/* Guides, non-certification, conversion. */
['guides/transformer-inquiry/', 'guides/reading-a-transformer-nameplate/',
 'guides/cooling-and-temperature-rise/', 'guides/factory-acceptance-tests/']
  .forEach(g => assert.ok(html.includes(g), 'guide link ' + g));
assert.ok(text.includes('IEC 60076-1 / IEEE C57.12.90'), 'FAT designations named');
assert.ok(text.includes('listing or profile verification is not product certification'), 'non-certification note');
const { PAYMENT_LINKS } = require('../lib/paid-listings');
assert.strictEqual(PAYMENT_LINKS.csv_tenders.amountCents, 9900, 'Tenders CSV $99 config');
assert.ok(text.includes('Tenders CSV — $99'), 'Tenders CSV conversion');
assert.ok(html.includes('data.html#csv_tenders'), 'Tenders CSV link target');
assert.ok(text.includes('RFQ Board'), 'free RFQ conversion');
assert.ok(!/14-day refund (guarantee|policy)/i.test(text), 'no blanket refund claim on hub');

/* Answer-first overview (supplied Saudi sample) + scope-graded stamp. */
assert.ok(text.includes('Market & procurement overview'), 'overview section');
assert.ok(text.includes('tracking transformer supply as Confirmed, Inferred, or Unknown prevents misreading general substation tenders as direct transformer orders'), 'answer-first overview copy');
assert.ok(text.includes('scope graded as Confirmed, Inferred, or Unknown'), 'scope stamp');
assert.ok(meta.includes('confirmed/inferred/unknown scope grading'), 'meta template scope grading');

/* Scope-graded table: headers, Riyadh row, plain rationale. */
assert.ok(text.includes('Scope-graded tenders & tracked signals'), 'scope table heading');
['Record / notice', 'Scope grade', 'Key details & dates', 'Scope rationale']
  .forEach(h => assert.ok(text.includes(h), 'table header ' + h));
assert.ok(text.includes('transformer count, MVA rating and manufacturer are not stated in the notice'), 'inferred rationale');
assert.ok(text.includes('Source date 16 Dec 2026'), 'Riyadh source date in table');

/* Grid/supplier/event context counts bound to census, not hard-coded. */
assert.ok(text.includes('Grid, supplier & event context'), 'context section');
assert.ok(text.includes('(' + stats.gridMarkets + ' countries, ' + stats.gridOperators + ' operators)'), 'grids count bound');
assert.ok(text.includes('(' + stats.manufacturers + ' companies across ' + stats.manufacturingCountries + ' manufacturing countries)'), 'manufacturers count bound');
assert.ok(html.includes('manufacturers/capability/oltc-tap-changers/'), 'OLTC hub link');
assert.ok(text.includes('World Energy Congress 2027 (26 Apr 2027 – 29 Apr 2027)'), 'next event range verified');

/* CollectionPage + Country (Place subtype) + census dateModified. */
const collection = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
  .map(m => { try { return JSON.parse(m[1]); } catch (e) { return null; } })
  .find(d => d && d['@type'] === 'CollectionPage');
assert.ok(collection, 'CollectionPage node');
assert.strictEqual(collection.dateModified, stats.updated, 'CollectionPage dateModified is census date');
assert.deepStrictEqual(collection.about, { '@type': 'Country', name: 'Saudi Arabia', identifier: 'SA' }, 'about Country SA');

/* Guides + exports/Learning/Pro conversion, prices from config. */
assert.ok(html.includes('guides/vector-group-and-paralleling/'), 'vector guide link');
assert.strictEqual(PAYMENT_LINKS.learning.amountCents, 19900, 'Learning $199 config');
assert.strictEqual(PAYMENT_LINKS.engineering_pro.amountCents, 59900, 'Pro $599 config');
assert.ok(text.includes('Learning — $199') && text.includes('12 months access'), 'Learning conversion');
assert.ok(text.includes('Engineering Pro — $599'), 'Pro conversion');
assert.ok(text.includes('Refunds are conditional'), 'conditional refund wording');

console.log('country-market-hub PASS');
