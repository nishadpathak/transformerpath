'use strict';
/* Year-end 2026 notices on /learn and /data.
 * Visible through 2026-12-31T23:59:59Z, then the page hides them.
 * Prices and plan names stay the ones checkout already shows.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const learn = fs.readFileSync(path.join(root, 'learn.html'), 'utf8');
const data = fs.readFileSync(path.join(root, 'data.html'), 'utf8');
const builder = fs.readFileSync(path.join(root, 'build-data-page.js'), 'utf8');
const END = '2026-12-31T23:59:59Z';
const HIDE = "Date.now() > Date.parse('" + END + "')";
const BANNED = /coupon|discount|\bDubai\b|\bUAE\b|United Arab Emirates/i;

function banner(html) {
  const match = html.match(/<div class="yearend-2026"[\s\S]*?<\/div>/);
  assert.ok(match, 'year-end banner is present');
  return match[0];
}

test('Learn banner links See plans to the existing Learning, Engineering Pro, and Engineering Team section', () => {
  const el = banner(learn);
  assert.match(el, /Start 2027 ahead: 12 months of TransformerPath Learning for \$149 until 31 Dec \(normally \$199\)\. One payment, no auto-renew\./);
  assert.match(el, /<a href="\?utm_campaign=yearend2026#learning-plans">See plans<\/a>/);
  assert.match(learn, /id="learning-plans"/);
  assert.match(learn, /data-track-plan="Learning"/);
  assert.match(learn, /data-track-plan="Engineering Pro"/);
  assert.match(learn, /data-track-plan="Engineering Team"/);
  assert.doesNotMatch(el, /Professional/);
  assert.doesNotMatch(el, BANNED);
});

test('Data banner links to the existing $49, $99, $149, and $249 CSV checkouts', () => {
  for (const html of [data, builder]) {
    assert.match(html, /Plan 2027 with real numbers: transformer data downloads from \$49\./);
    assert.match(html, /utm_campaign=yearend2026#csv-checkouts/);
  }
  const el = banner(data);
  assert.match(el, /<a href="\?utm_campaign=yearend2026#csv-checkouts">See downloads<\/a>/);
  assert.match(data, /id="csv-checkouts"/);
  for (const price of ['$49', '$99', '$149', '$249']) {
    assert.ok(data.includes(price), price + ' checkout stays on the data page');
  }
  assert.doesNotMatch(el, BANNED);
});

test('both banners hide themselves after 2026-12-31T23:59:59Z', () => {
  const end = Date.parse(END);
  assert.equal(Number.isNaN(end), false);
  assert.equal(end > end, false);
  assert.equal(Date.parse('2026-12-31T23:59:59.000Z') > end, false);
  assert.equal(Date.parse('2027-01-01T00:00:00.000Z') > end, true);
  for (const html of [learn, data, builder]) {
    assert.ok(html.includes(HIDE), 'hide comparison is in the page');
    assert.match(html, /html\.yearend-2026-off \.yearend-2026\{display:none\}/);
  }
  assert.equal(pageHides(learn, end), false);
  assert.equal(pageHides(learn, end + 1), true);
  assert.equal(pageHides(data, Date.parse('2026-12-11T12:00:00.000Z')), false);
  assert.equal(pageHides(data, Date.parse('2027-01-01T00:00:00.000Z')), true);
});

test('banner click keeps the page, keeps existing parameters, and adds the campaign', () => {
  const learnClick = activateBanner(learn, 'https://transformerpath.com/learn.html?utm_source=newsletter&utm_medium=email');
  assert.equal(learnClick.prevented, true);
  assert.equal(learnClick.pushed, '/learn.html?utm_source=newsletter&utm_medium=email&utm_campaign=yearend2026#learning-plans');
  assert.deepEqual(learnClick.scrolled, ['learning-plans']);
  assert.deepEqual(learnClick.focused, [{ id: 'learning-plans', preventScroll: true }]);
  assert.match(learn, /id="learning-plans"[^>]*tabindex="-1"/);
  const dataClick = activateBanner(data, 'https://transformerpath.com/data.html');
  assert.equal(dataClick.prevented, true);
  assert.equal(dataClick.pushed, '/data.html?utm_campaign=yearend2026#csv-checkouts');
  assert.deepEqual(dataClick.scrolled, ['csv-checkouts']);
  assert.deepEqual(dataClick.focused, [{ id: 'csv-checkouts', preventScroll: true }]);
  assert.match(data, /id="csv-checkouts"[^>]*tabindex="-1"/);
  assert.match(builder, /event\.preventDefault\(\)/);
  assert.match(builder, /searchParams\.set\('utm_campaign', 'yearend2026'\)/);
});

function activateBanner(html, pageHref) {
  const script = html.match(/<script>\s*\(function \(\) \{\s*var link = document\.querySelector\('\.yearend-2026 a'\);[\s\S]*?<\/script>/);
  assert.ok(script, 'banner click stays on the page');
  const href = banner(html).match(/href="([^"]+)"/)[1];
  const id = href.split('#')[1];
  let prevented = false;
  let pushed = null;
  const scrolled = [];
  const focused = [];
  const link = {
    getAttribute: function () { return href; },
    addEventListener: function (_type, fn) { link.fn = fn; }
  };
  vm.runInNewContext(script[0].replace(/<\/?script>/g, ''), {
    document: {
      querySelector: function () { return link; },
      getElementById: function (asked) {
        if (asked !== id) return null;
        return {
          hasAttribute: function () { return true; },
          scrollIntoView: function () { scrolled.push(asked); },
          focus: function (options) { focused.push({ id: asked, preventScroll: !!(options && options.preventScroll) }); }
        };
      }
    },
    window: { location: { href: pageHref } },
    history: { pushState: function (_state, _title, next) { pushed = next; } },
    URL: URL
  });
  link.fn({ preventDefault: function () { prevented = true; } });
  return { prevented: prevented, pushed: pushed, scrolled: scrolled, focused: focused };
}

function pageHides(html, now) {
  const script = html.match(/<script>\s*if \(Date\.now\(\) > Date\.parse\('2026-12-31T23:59:59Z'\)\)[\s\S]*?<\/script>/);
  assert.ok(script, 'hide script is present');
  const added = [];
  vm.runInNewContext(script[0].replace(/<\/?script>/g, ''), {
    Date: { now: function () { return now; }, parse: Date.parse },
    document: { documentElement: { classList: { add: function (name) { added.push(name); } } } }
  });
  return added.includes('yearend-2026-off');
}
