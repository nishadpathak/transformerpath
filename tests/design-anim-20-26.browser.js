#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const shots = process.env.TP_LEARN_SHOTS || '/opt/cursor/artifacts';

function startServer() {
  const server = http.createServer(function (req, res) {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    const rel = (urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath).replace(/^\//, '');
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end('missing'); return;
    }
    const type = path.extname(file) === '.js' ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(function (resolve) { server.listen(0, '127.0.0.1', function () { resolve(server); }); });
}

(async function () {
  fs.mkdirSync(shots, { recursive: true });
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.TP_CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width: width, height: width < 700 ? 844 : 900 },
        isMobile: width < 700, hasTouch: width < 700,
      });
      await context.addInitScript(function () {
        localStorage.setItem('tp-course-access', JSON.stringify({
          expiry: Date.now() + 86400000 * 30, tier: 'learner', paid_at: new Date().toISOString(),
        }));
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', function (err) { errors.push(String(err)); });
      for (let n = 20; n <= 26; n++) {
        await page.goto(base + '/learn/design/chapter-' + n + '/', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(function () {
          return document.documentElement.getAttribute('data-chapter-locked') !== '1';
        });
        await page.locator('figure.tp-anim').scrollIntoViewIfNeeded();
        const before = await page.locator('figure.tp-anim').getAttribute('data-phase');
        await page.locator('[data-anim="play"]').click();
        await page.waitForFunction(function (start) {
          var node = document.querySelector('figure.tp-anim');
          return node && node.getAttribute('data-running') === '1' && node.getAttribute('data-phase') !== start;
        }, before, { timeout: 4000 });
        await page.locator('[data-anim="pause"]').click();
        const wide = await page.evaluate(function () {
          return document.documentElement.scrollWidth - document.documentElement.clientWidth;
        });
        assert.ok(wide <= 1, 'chapter ' + n + ' fits ' + width);
        if (n === 25 && width === 1280) {
          await page.locator('[data-anim="scrub"]').fill('0');
          const early = await page.locator('[data-i="hv"]').getAttribute('fill');
          await page.locator('[data-anim="scrub"]').fill('100');
          const late = await page.locator('[data-i="hv"]').getAttribute('fill');
          assert.notEqual(early, late, 'the two currents take turns in the highlight');
        }
        if (n === 22 && width === 1280) await page.locator('figure.tp-anim').screenshot({ path: path.join(shots, 'anim-ch22-oltc-1280.png') });
        if (n === 21 && width === 390) await page.locator('figure.tp-anim').screenshot({ path: path.join(shots, 'anim-ch21-grading-390.png') });
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('design-anim 20-26 layout: play, pause, 390 and 1280 passed');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
