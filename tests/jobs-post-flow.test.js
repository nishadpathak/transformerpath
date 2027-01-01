#!/usr/bin/env node
'use strict';
const assert = require('assert');
const fs = require('fs');

const html = fs.readFileSync('jobs.html', 'utf8');
const toml = fs.readFileSync('netlify.toml', 'utf8');
const flags = JSON.parse(fs.readFileSync('data/feature-flags.json', 'utf8'));

assert.strictEqual(flags.jobs_rfq_payments, false);
assert.ok(html.indexOf('name="job-posting"') !== -1);
assert.ok(html.indexOf('data-netlify="true"') !== -1);
assert.ok(html.indexOf('name="apply_url"') !== -1);
assert.ok(html.indexOf('name="one_position"') !== -1);
assert.ok(html.indexOf('buy.stripe.com') === -1);
assert.ok(html.indexOf('data-jobs-rfq-pay="jobs" hidden') !== -1);
assert.ok(html.indexOf('Checkout is closed') !== -1);
assert.ok(html.indexOf('$199') !== -1 && html.indexOf('$299') !== -1);
assert.ok(/moderat|review/i.test(html));
assert.ok(toml.indexOf('from = "/jobs"') !== -1 && toml.indexOf('to = "/jobs/index.html"') !== -1);
assert.ok(toml.indexOf('to = "/jobs/"') === -1);
assert.ok(fs.existsSync('jobs/index.html'));
const indexHtml = fs.readFileSync('jobs/index.html', 'utf8');
assert.ok(indexHtml.indexOf('Checkout is closed') !== -1);
assert.ok(indexHtml.indexOf('rel="canonical" href="https://transformerpath.com/jobs.html"') !== -1);
assert.ok(indexHtml.indexOf('noindex,follow') !== -1);
assert.ok(fs.readFileSync('lib/seo-catalog.js', 'utf8').indexOf('noindex && canonHref.indexOf(schema.ORIGIN) === 0 ? canonHref') !== -1);
assert.ok(indexHtml.indexOf('<title>Post a transformer job | TransformerPath</title>') !== -1);
assert.ok(fs.readFileSync('sitemap-core.xml', 'utf8').indexOf('https://transformerpath.com/jobs/</loc>') === -1);
assert.ok(toml.indexOf('from = "/jobs/"') === -1 || toml.indexOf('to = "/jobs.html"') === -1);
assert.ok(fs.readFileSync('jobs-rfq-pay.js', 'utf8').indexOf("getElementById('jobCheckoutClosed')") !== -1);

const review = fs.readFileSync('tests/review-automation.test.js', 'utf8');
assert.ok(review.indexOf("deadline: '2027-12-31'") !== -1);
assert.ok(review.indexOf("deadline: '2026-12-31'") === -1);

console.log('jobs post flow: PASS');
