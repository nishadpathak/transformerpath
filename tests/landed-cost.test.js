'use strict';
/* Landed cost: not-quoted costs are never zero, a total with gaps is a floor,
 * quotes on a different scope or delivery point are not compared, and the
 * example is labelled fictional with nothing for sale. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../lib/landed-cost');

const c = L.compare(L.EXAMPLE.quotes);
assert.ok(!c.error);
const [a, b] = c.rows;
assert.strictEqual(a.complete, false);
assert.deepStrictEqual(a.lines.filter((l) => l.amount === null).length, 2, 'two costs not quoted on quote A');
assert.ok(a.lines.every((l) => l.amount !== 0), 'a missing cost is never zero');
assert.strictEqual(b.complete, true);
assert.strictEqual(b.sum, 448000);
assert.strictEqual(c.comparable, false);
assert.strictEqual(c.lowerButIncomplete[0].name, 'Example Supplier A');

const q = (over) => Object.assign({ name: 'X', scope: 's', delivery_point: 'd', items: { equipment: 1, fat: 1, freight: 1 } }, over);
assert.ok(/technical scope/.test(L.compare([q(), q({ scope: 'other' })]).error), 'different scope is refused');
assert.ok(/delivery point/.test(L.compare([q(), q({ delivery_point: 'ex-works' })]).error), 'different delivery point is refused');
assert.ok(L.compare([q(), q({ items: { equipment: 1, fat: -5, freight: 1 } })]).error, 'negative amount refused');
const zero = L.compare([q({ items: { equipment: 1, fat: 0, freight: 1 } }), q()]);
assert.strictEqual(zero.rows[0].complete, true, 'a cost quoted as zero counts as quoted');

const html = L.renderSection();
assert.ok(/Fictional example/.test(html) && /made up/.test(html));
assert.strictEqual((html.match(/Not quoted/g) || []).length, 2);
assert.ok(/At least 405,000 US dollars, plus 2 costs not quoted/.test(html));
assert.ok(!/<td>0 /.test(html) && !/>0 US dollars</.test(html), 'no zero shown for a missing cost');
assert.ok(/no commission on equipment/.test(html));
assert.ok(!/checkout|stripe|subscribe|buy now|\$\d/i.test(html), 'nothing sold in the landed-cost section');

const page = fs.readFileSync(path.join(__dirname, '..', 'tools/quote-equalizer/index.html'), 'utf8');
assert.ok(page.includes(html), 'tools/quote-equalizer/index.html landed-cost section is out of date');
assert.ok(page.indexOf('id="landed-cost"') < page.indexOf('Quote Equalizer Pro'));
console.log('landed-cost: PASS');
