#!/usr/bin/env node
/* Phone (390) and desktop (1280) checks for the 26-chapter design course.
 * Free sessions see the Learning gate. Paid sessions read the lesson,
 * walk Next from 1 to 26, and Resume returns to the last chapter.
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const shots = process.env.TP_LEARN_SHOTS || '/opt/cursor/artifacts';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};

function startServer() {
  const server = http.createServer(function (req, res) {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    const rel = (urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath).replace(/^\//, '');
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('missing');
      return;
    }
    const body = fs.readFileSync(file);
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  });
  return new Promise(function (resolve) {
    server.listen(0, '127.0.0.1', function () { resolve(server); });
  });
}

function paidInit() {
  localStorage.setItem('tp-course-access', JSON.stringify({
    expiry: Date.now() + 86400000 * 30,
    tier: 'learner',
    paid_at: new Date().toISOString(),
  }));
}

async function overflow(page) {
  return page.evaluate(function () {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
}

async function runWidth(browser, base, width) {
  const mobile = width < 700;
  const label = mobile ? '390' : '1280';
  const free = await browser.newContext({
    viewport: { width: width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const freePage = await free.newPage();
  const errors = [];
  freePage.on('pageerror', function (err) { errors.push(String(err)); });
  await freePage.goto(base + '/learn/design/chapter-2/decisions/', { waitUntil: 'domcontentloaded' });
  await freePage.waitForSelector('#tp-chapter-gate');
  assert.equal(await freePage.locator('#tp-chapter-gate').isVisible(), true, 'free sub-lesson stays gated at ' + label);
  assert.ok(await overflow(freePage) <= 1, 'free sub-lesson does not overflow at ' + label);
  await freePage.goto(base + '/learn/design/chapter-2/', { waitUntil: 'domcontentloaded' });
  await freePage.waitForSelector('#tp-chapter-gate');
  const gateBox = await freePage.locator('#tp-chapter-gate').boundingBox();
  assert.ok(gateBox && gateBox.height > 40, 'free gate is visible at ' + label);
  assert.ok(await overflow(freePage) <= 1, 'free chapter 2 does not overflow at ' + label);
  const buy = freePage.locator('#tp-chapter-gate a.gate-buy');
  const buyBox = await buy.boundingBox();
  assert.ok(buyBox && buyBox.height >= 44, 'unlock control is a tap target at ' + label);
  assert.match(await buy.getAttribute('href'), /\/checkout\/\?product=learning/);
  if (mobile) await freePage.screenshot({ path: path.join(shots, 'chapter-2-gate-390.png') });
  else await freePage.screenshot({ path: path.join(shots, 'chapter-2-gate-1280.png') });
  await freePage.goto(base + '/learn/design/chapter-26/', { waitUntil: 'domcontentloaded' });
  assert.equal(await freePage.locator('#tp-chapter-gate').isVisible(), true);
  await freePage.goto(base + '/learn.html#design-curriculum', { waitUntil: 'domcontentloaded' });
  assert.match(await freePage.locator('#design-curriculum-lead').innerText(), /topic summaries/);
  assert.equal(await freePage.locator('[data-chapter-lesson="2"]').getAttribute('hidden'), '');
  await free.close();

  const paid = await browser.newContext({
    viewport: { width: width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  await paid.addInitScript(paidInit);
  const page = await paid.newPage();
  page.on('pageerror', function (err) { errors.push(String(err)); });
  await page.goto(base + '/learn/design/chapter-2/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    return document.documentElement.getAttribute('data-chapter-locked') !== '1'
      && document.documentElement.classList.contains('tp-paid-learn');
  });
  assert.equal(await page.locator('#tp-chapter-gate').isVisible(), false);
  assert.match(await page.locator('h1').innerText(), /Chapter 2/);
  assert.match(await page.locator('main').innerText(), /What you will learn/);
  assert.ok(await overflow(page) <= 1, 'paid chapter 2 does not overflow at ' + label);
  const next = page.locator('main a[data-tp-next-lesson="ch-2-decisions"]');
  await next.scrollIntoViewIfNeeded();
  const nextBox = await next.boundingBox();
  assert.ok(nextBox && nextBox.height >= 40, 'next lesson is tappable at ' + label);
  if (mobile) await page.screenshot({ path: path.join(shots, 'chapter-2-paid-390.png') });
  else await page.screenshot({ path: path.join(shots, 'chapter-2-paid-1280.png') });

  const lessons = require('../tp-learn').lessonList();
  await page.goto(base + lessons[0].href, { waitUntil: 'domcontentloaded' });
  for (let i = 1; i < lessons.length; i++) {
    const href = lessons[i].href;
    await page.locator('main a[data-tp-next-lesson="' + lessons[i].id + '"]').first().click();
    await page.waitForURL(function (url) { return url.pathname === href; });
    assert.equal(await page.locator('#tp-chapter-gate').isVisible(), false, 'paid ' + href + ' is open');
    assert.ok(await overflow(page) <= 1, href + ' fits ' + label);
  }
  assert.equal(await page.locator('main a[data-tp-next-lesson]').count(), 0);

  await page.goto(base + '/learn.html#design-curriculum', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    var lead = document.getElementById('design-curriculum-lead');
    return lead && lead.textContent.indexOf('topic summaries') === -1
      && lead.textContent.indexOf('All 26 chapters') === 0;
  });
  assert.equal(await page.locator('[data-chapter-lesson="26"]').isVisible(), true);
  assert.equal(await page.locator('[data-chapter-lock="2"]').isVisible(), false);
  if (!mobile) await page.screenshot({ path: path.join(shots, 'curriculum-paid-1280.png') });

  await page.goto(base + '/learn/design/chapter-26/', { waitUntil: 'domcontentloaded' });
  await page.goto(base + '/learn.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    var link = document.getElementById('tp-resume');
    return link && link.getAttribute('href') === '/learn/design/chapter-26/';
  });
  await page.locator('#tp-resume').click();
  await page.waitForURL(/\/learn\/design\/chapter-26\//);
  if (mobile) await page.screenshot({ path: path.join(shots, 'chapter-26-resume-390.png') });
  else await page.screenshot({ path: path.join(shots, 'chapter-26-paid-1280.png') });

  await page.goto(base + '/learn/design/chapter-2/#access=abc.DEF-123', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () { return location.hash === '#access-help'; });
  assert.equal(await page.locator('#tp-chapter-gate').isVisible(), false, 'paid access still opens the lesson');

  await paid.close();
  assert.deepEqual(errors, []);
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
    await runWidth(browser, base, 390);
    await runWidth(browser, base, 1280);
  } finally {
    await browser.close();
    server.close();
  }
  console.log('design-chapters layout: 390px and 1280px checks passed');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
