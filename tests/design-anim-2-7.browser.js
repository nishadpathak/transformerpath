#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const shots = process.env.TP_LEARN_SHOTS || '/opt/cursor/artifacts';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

function startServer() {
  const server = http.createServer(function (req, res) {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    const rel = (urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath).replace(/^\//, '');
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(function (resolve) { server.listen(0, '127.0.0.1', function () { resolve(server); }); });
}

async function overflow(page) {
  return page.evaluate(function () {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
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
        isMobile: width < 700,
        hasTouch: width < 700,
      });
      await context.addInitScript(function () {
        localStorage.setItem('tp-course-access', JSON.stringify({
          expiry: Date.now() + 86400000 * 30, tier: 'learner', paid_at: new Date().toISOString(),
        }));
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', function (err) { errors.push(String(err)); });
      for (let n = 2; n <= 7; n++) {
        await page.goto(base + '/learn/design/chapter-' + n + '/', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(function () {
          return document.documentElement.getAttribute('data-chapter-locked') !== '1';
        });
        await page.waitForSelector('figure.tp-anim svg');
        await page.locator('figure.tp-anim').scrollIntoViewIfNeeded();
        assert.equal(await page.locator('#tp-chapter-gate').isVisible(), false, 'paid chapter ' + n);
        assert.ok(await overflow(page) <= 1, 'chapter ' + n + ' fits ' + width);
        const before = await page.locator('figure.tp-anim').getAttribute('data-phase');
        await page.locator('[data-anim="play"]').click();
        await page.waitForFunction(function (start) {
          var node = document.querySelector('figure.tp-anim');
          return node && node.getAttribute('data-running') === '1' && node.getAttribute('data-phase') !== start;
        }, before, { timeout: 4000 });
        await page.locator('[data-anim="pause"]').click();
        const paused = await page.locator('figure.tp-anim').getAttribute('data-phase');
        await page.waitForTimeout(250);
        assert.equal(await page.locator('figure.tp-anim').getAttribute('data-phase'), paused, 'pause holds chapter ' + n);
        assert.equal(await page.locator('figure.tp-anim').getAttribute('data-running'), '0');
        if (n === 6) {
          await page.locator('[data-anim="scrub"]').fill('100');
          assert.equal(await page.locator('figure.tp-anim').getAttribute('data-phase'), '1.000');
          assert.equal(await page.locator('[data-mode="1"]').textContent(), 'OFAF');
        }
        if (n === 3 && width === 1280) await page.locator('figure.tp-anim').screenshot({ path: path.join(shots, 'anim-ch3-flux-1280.png') });
        if (n === 6 && width === 390) await page.locator('figure.tp-anim').screenshot({ path: path.join(shots, 'anim-ch6-oil-390.png') });
      }
      assert.deepEqual(errors, []);
      await context.close();
    }

    const reduced = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
    });
    await reduced.addInitScript(function () {
      localStorage.setItem('tp-course-access', JSON.stringify({
        expiry: Date.now() + 86400000 * 30, tier: 'learner', paid_at: new Date().toISOString(),
      }));
    });
    const still = await reduced.newPage();
    await still.goto(base + '/learn/design/chapter-3/', { waitUntil: 'domcontentloaded' });
    await still.waitForSelector('figure.tp-anim[data-reduced="1"]');
    assert.equal(await still.locator('figure.tp-anim').getAttribute('data-running'), '0');
    assert.match(await still.locator('figure.tp-anim figcaption').innerText(), /eddy loops/i);
    await still.locator('figure.tp-anim').screenshot({ path: path.join(shots, 'anim-ch3-reduced-1280.png') });
    await reduced.close();
  } finally {
    await browser.close();
    server.close();
  }
  console.log('design-anim 2-7 layout: play, pause, reduced motion, 390 and 1280 passed');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
