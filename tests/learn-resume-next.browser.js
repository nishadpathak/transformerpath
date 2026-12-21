#!/usr/bin/env node
/* Browser check for Learn resume and the Next lesson button.
 * Mobile viewport is the reported customer path. A desktop width repeats
 * the same two flows. Paid ad-free mode and the #access= link stay intact.
 *
 * Uses the system Chrome. Install the driver with:
 *   PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --no-save --no-package-lock playwright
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
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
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
    let body = fs.readFileSync(file);
    if (path.extname(file) === '.html') {
      let html = body.toString('utf8');
      if (!html.includes('/tp-learn.js')) {
        html = html.replace('</head>', '<script src="/tp-learn.js" defer></script></head>');
      }
      body = Buffer.from(html);
    }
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

async function readProgress(page) {
  return page.evaluate(function () {
    return JSON.parse(localStorage.getItem('tp-learn-progress-v1') || 'null');
  });
}

function fits(box, width) {
  assert.ok(box, 'button has a box');
  assert.ok(box.width > 40 && box.height >= 44, 'button is a tap target');
  assert.ok(box.x >= -1 && box.x + box.width <= width + 2, 'button stays inside the viewport');
}

async function runWidth(browser, base, width) {
  const mobile = width < 700;
  const context = await browser.newContext({
    viewport: { width: width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', function (err) { errors.push(String(err)); });
  await page.route('**/*', function (route) {
    const host = new URL(route.request().url()).hostname;
    if (host === '127.0.0.1') return route.continue();
    return route.abort();
  });

  await page.goto(base + '/learn.html#design-chapter-3', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    var next = document.getElementById('tp-next-lesson');
    return next && next.getAttribute('data-tp-next-lesson') === 'sizing'
      && next.getAttribute('href') === '/learn.html#design-chapter-4';
  });
  const label = await page.locator('#tp-path-progress-label').innerText();
  assert.match(label, /1 of 5/);
  const beside = page.locator('#tp-next-lesson');
  await beside.scrollIntoViewIfNeeded();
  fits(await beside.boundingBox(), width);
  assert.match(await beside.innerText(), /Next lesson: Sizing & windings/);

  const answers = [[0, 1], [1, 2], [2, 0], [3, 1]];
  for (const pair of answers) {
    await page.locator('.quiz-opt[data-qid="' + pair[0] + '"][data-oid="' + pair[1] + '"]').click();
  }
  await page.waitForFunction(function () {
    var box = document.getElementById('quizScoreBox');
    return box && /4\s*\/\s*4/.test(box.textContent || '');
  });
  const afterQuiz = page.locator('#quizContainer + p a[data-tp-next-lesson="sizing"]');
  const essential = page.getByRole('button', { name: 'Essential only' });
  if (await essential.count()) await essential.click();
  await afterQuiz.scrollIntoViewIfNeeded();
  fits(await afterQuiz.boundingBox(), width);
  assert.equal(await afterQuiz.getAttribute('href'), '/learn.html#design-chapter-4');
  if (mobile) await afterQuiz.screenshot({ path: path.join(shots, 'learn-next-after-quiz-mobile.png') });
  await afterQuiz.click();
  await page.waitForFunction(function () { return location.hash === '#design-chapter-4'; });
  assert.equal(new URL(page.url()).hash, '#design-chapter-4');
  assert.ok(await page.locator('#design-chapter-4').count(), 'step 2 chapter is on the page');
  await page.waitForFunction(function () {
    var hub = document.getElementById('tp-next-lesson');
    var quiz = document.querySelector('#quizContainer + p a[data-tp-next-lesson]');
    var nav = document.getElementById('tp-nav-next');
    return hub && quiz && nav
      && hub.getAttribute('href') === '/learn/volume-9/module-1/'
      && quiz.getAttribute('href') === '/learn/volume-9/module-1/'
      && nav.getAttribute('href') === '/learn/volume-9/module-1/';
  });

  await context.close();

  const resumeContext = await browser.newContext({
    viewport: { width: width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const resumePage = await resumeContext.newPage();
  resumePage.on('pageerror', function (err) { errors.push(String(err)); });
  await resumePage.route('**/*', function (route) {
    const host = new URL(route.request().url()).hostname;
    if (host === '127.0.0.1') return route.continue();
    return route.abort();
  });
  await resumePage.goto(base + '/learn/volume-0/module-1/#core', { waitUntil: 'domcontentloaded' });
  await resumePage.waitForFunction(function () {
    var saved = JSON.parse(localStorage.getItem('tp-learn-progress-v1') || 'null');
    return saved && saved.last && saved.last.path === '/learn/volume-0/module-1/#core';
  });
  const endNext = resumePage.locator('main a[data-tp-next-lesson="sizing"]');
  await endNext.scrollIntoViewIfNeeded();
  fits(await endNext.boundingBox(), width);
  assert.equal(await endNext.getAttribute('href'), '/learn.html#design-chapter-4');

  await resumePage.goto(base + '/engineer-track.html', { waitUntil: 'domcontentloaded' });
  await resumePage.waitForSelector('#tp-nav-resume');
  let saved = await readProgress(resumePage);
  assert.equal(saved.last.path, '/learn/volume-0/module-1/#core', 'track landing does not overwrite the lesson');
  assert.equal(await resumePage.locator('#tp-nav-resume').getAttribute('href'), '/learn/volume-0/module-1/#core');
  assert.equal(await resumePage.locator('#tp-nav-next').getAttribute('href'), '/learn.html#design-chapter-4');

  await resumePage.goto(base + '/academy.html', { waitUntil: 'domcontentloaded' });
  await resumePage.goto(base + '/learn.html', { waitUntil: 'domcontentloaded' });
  await resumePage.waitForFunction(function () {
    var link = document.getElementById('tp-resume');
    return link && link.getAttribute('href') === '/learn/volume-0/module-1/#core';
  });
  saved = await readProgress(resumePage);
  assert.equal(saved.last.path, '/learn/volume-0/module-1/#core', 'hub does not overwrite the lesson');
  assert.match(await resumePage.locator('#tp-resume').innerText(), /Resume where you left off/);
  if (mobile) {
    const essentialOnTrack = resumePage.getByRole('button', { name: 'Essential only' });
    if (await essentialOnTrack.count()) await essentialOnTrack.click();
    await resumePage.locator('#tp-next-lesson').scrollIntoViewIfNeeded();
    await resumePage.screenshot({ path: path.join(shots, 'learn-resume-on-track-mobile.png'), fullPage: false });
  }
  await resumePage.locator('#tp-resume').click();
  await resumePage.waitForURL(/\/learn\/volume-0\/module-1\//);
  assert.equal(new URL(resumePage.url()).pathname, '/learn/volume-0/module-1/');
  assert.equal(new URL(resumePage.url()).hash, '#core');

  await resumePage.goto(base + '/learn/volume-9/module-1/', { waitUntil: 'domcontentloaded' });
  await resumePage.goto(base + '/learn.html#access=abc.DEF-123', { waitUntil: 'domcontentloaded' });
  await resumePage.waitForFunction(function () {
    var status = document.getElementById('tp-access-status');
    return location.hash === '#access-help' && status && /Personal access link detected/.test(status.textContent || '');
  });
  saved = await readProgress(resumePage);
  assert.equal(saved.last.path, '/learn/volume-9/module-1/', 'access link does not replace the saved lesson');
  assert.equal(await resumePage.locator('#tp-access-form [name="token"]').inputValue(), 'abc.DEF-123');
  const paid = await resumePage.evaluate(function () {
    localStorage.setItem('tp-course-access', JSON.stringify({
      expiry: Date.now() + 86400000,
      tier: 'learner',
      paid_at: new Date().toISOString(),
    }));
    return true;
  });
  assert.equal(paid, true);
  await resumePage.goto(base + '/learn.html', { waitUntil: 'domcontentloaded' });
  await resumePage.waitForFunction(function () {
    return document.documentElement.classList.contains('tp-paid-learn')
      && document.getElementById('tp-paid-note')
      && document.getElementById('tp-paid-note').hidden === false;
  });
  assert.match(await resumePage.locator('#tp-paid-note').innerText(), /ad-free/);
  assert.equal(await resumePage.locator('.tp-ad, ins.adsbygoogle').count(), 0);

  await resumeContext.close();
  assert.deepEqual(errors, []);
}

async function completedPath(browser, base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(function () {
    localStorage.setItem('tp-learn-progress-v1', JSON.stringify({
      steps: { flux: 1, sizing: 1, losses: 1, cooling: 1, 'short-circuit': 1 },
      last: { path: '/learn/volume-10/module-1/', title: 'Short-circuit strength', at: 5 },
      visited: { '/learn/volume-10/module-1/': { title: 'Short-circuit strength', path: '/learn/volume-10/module-1/', at: 5 } },
    }));
  });
  const page = await context.newPage();
  await page.route('**/*', function (route) {
    const host = new URL(route.request().url()).hostname;
    if (host === '127.0.0.1') return route.continue();
    return route.abort();
  });
  await page.goto(base + '/learn.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(function () {
    var next = document.getElementById('tp-next-lesson');
    return next && next.hidden === false
      && next.getAttribute('href') === '/learn/design/module-1/'
      && /Fundamentals/.test(next.textContent || '');
  });
  await page.evaluate(function () { location.hash = '#design-chapter-3'; });
  await page.waitForFunction(function () {
    var quiz = document.querySelector('#quizContainer + p a[data-tp-next-lesson]');
    var hub = document.getElementById('tp-next-lesson');
    var nav = document.getElementById('tp-nav-next');
    return quiz && hub && nav
      && quiz.getAttribute('href') === '/learn.html#design-chapter-4'
      && hub.getAttribute('href') === '/learn.html#design-chapter-4'
      && nav.getAttribute('href') === '/learn.html#design-chapter-4'
      && getComputedStyle(quiz).display !== 'none';
  });
  await context.close();
}

async function poisoned(browser, base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(function () {
    localStorage.setItem('tp-learn-progress-v1', JSON.stringify({
      steps: { flux: 1 },
      last: { path: '/engineer-track.html', title: 'Design Engineer Track', at: 9 },
      visited: {
        '/engineer-track.html': { title: 'Design Engineer Track', at: 9 },
        '/learn.html': { title: 'Learn', at: 8 },
        '/learn/volume-0/module-1/': { title: 'Flux & core', at: 4 },
      },
    }));
  });
  const page = await context.newPage();
  await page.route('**/*', function (route) {
    const host = new URL(route.request().url()).hostname;
    if (host === '127.0.0.1') return route.continue();
    return route.abort();
  });
  await page.goto(base + '/engineer-track.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#tp-nav-resume');
  assert.equal(await page.locator('#tp-nav-resume').getAttribute('href'), '/learn/volume-0/module-1/');
  assert.equal(await page.locator('#tp-nav-next').getAttribute('href'), '/learn.html#design-chapter-4');
  const saved = await readProgress(page);
  assert.equal(saved.last.path, '/engineer-track.html', 'opening the track does not write a new resume position');
  await context.close();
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
    await completedPath(browser, base);
    await poisoned(browser, base);
  } finally {
    await browser.close();
    server.close();
  }
  console.log('learn-resume-next browser: mobile and desktop checks passed');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
