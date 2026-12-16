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
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(function (resolve) {
    server.listen(0, '127.0.0.1', function () { resolve(server); });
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
      const free = await browser.newContext({ viewport: { width: width, height: width < 700 ? 844 : 900 }, isMobile: width < 700 });
      const freePage = await free.newPage();
      await freePage.goto(base + '/learn/design/sheet/', { waitUntil: 'domcontentloaded' });
      assert.equal(await freePage.locator('#tp-chapter-gate').isVisible(), true);
      const overflow = await freePage.evaluate(function () {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      assert.ok(overflow <= 1, 'sheet gate fits ' + width);
      if (width === 390) await freePage.screenshot({ path: path.join(shots, 'sheet-gate-390.png') });
      await free.close();

      const paid = await browser.newContext({ viewport: { width: width, height: width < 700 ? 844 : 900 }, isMobile: width < 700 });
      await paid.addInitScript(function () {
        localStorage.setItem('tp-course-access', JSON.stringify({
          expiry: Date.now() + 86400000 * 30,
          tier: 'learner',
          paid_at: new Date().toISOString(),
        }));
      });
      const page = await paid.newPage();
      await page.goto(base + '/learn/design/chapter-10/', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(function () {
        return document.documentElement.getAttribute('data-chapter-locked') !== '1';
      });
      await page.locator('a[href="/learn/design/sheet/#chapter-10"]').click();
      await page.waitForURL(/\/learn\/design\/sheet\/#chapter-10/);
      assert.match(await page.locator('h1').innerText(), /Design sheet/);
      assert.match(await page.locator('main').innerText(), /500 MVA/);
      assert.match(await page.locator('main').innerText(), /0\.01392 kg/);
      const wide = await page.evaluate(function () {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      assert.ok(wide <= 1, 'paid sheet fits ' + width);
      if (width === 1280) await page.screenshot({ path: path.join(shots, 'sheet-paid-1280.png') });
      await paid.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('design-sheet layout: 390px and 1280px checks passed');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
