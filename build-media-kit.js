#!/usr/bin/env node
/* Stamp media-kit.html inventory counts from the committed registers.
 * Audience metrics that are not in the repo are omitted.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = __dirname;

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function intelCount(doc) {
  return ['GCC', 'India', 'Europe', 'USA', 'RoW'].reduce(function (sum, key) {
    const bucket = doc[key] || {};
    return sum + (Array.isArray(bucket.items) ? bucket.items.length : 0);
  }, 0);
}

function fmt(n) {
  return Number(n).toLocaleString('en-US');
}

function stamp(html, stats, intelItems) {
  const replacements = {
    manufacturers: fmt(stats.manufacturers),
    indexedEntities: fmt(stats.indexedEntities),
    tenders: fmt(stats.tenders),
    openTenders: fmt(stats.openTenders),
    events: fmt(stats.events),
    intelItems: fmt(intelItems),
    statsUpdated: String(stats.updated || '')
  };
  let next = html.replace(/\{\{([a-zA-Z]+)\}\}/g, function (_, key) {
    if (!Object.prototype.hasOwnProperty.call(replacements, key)) {
      throw new Error('unknown media-kit token ' + key);
    }
    return replacements[key];
  });
  Object.keys(replacements).forEach(function (key) {
    const re = new RegExp('(data-mk="' + key + '">)([^<]*)(</)', 'g');
    if (!re.test(next)) throw new Error('media-kit.html missing data-mk=' + key);
    next = next.replace(new RegExp('(data-mk="' + key + '">)([^<]*)(</)', 'g'), '$1' + replacements[key] + '$3');
  });
  return next;
}

function build() {
  const stats = readJson('data/site-stats.json');
  const intel = readJson('data/intel.json');
  const file = path.join(root, 'media-kit.html');
  const html = fs.readFileSync(file, 'utf8');
  const next = stamp(html, stats, intelCount(intel));
  if (/\{\{[a-zA-Z]+\}\}/.test(next)) throw new Error('media-kit.html still has tokens');
  fs.writeFileSync(file, next);
  return { stats: stats, intelItems: intelCount(intel) };
}

if (require.main === module) {
  const result = build();
  console.log('media-kit.html stamped', result.intelItems, 'intel items');
}

module.exports = { intelCount: intelCount, stamp: stamp, build: build };
