#!/usr/bin/env node
/* IndexNow submission for updated hub/intel URLs.
 * Dry-run by default: prints the payload. Pass --submit only AFTER the key
 * file is live at https://transformerpath.com/<key>.txt (post-deploy),
 * otherwise IndexNow rejects the batch. URLs come from sitemap files in
 * dist/ when present, else from arguments. Never invents URLs. */
'use strict';
const fs = require('fs');
const path = require('path');
const KEY = '708542dc0d4469cd0eb65a3ffd32300c';
const HOST = 'transformerpath.com';
function urlsFromSitemaps() {
  const dir = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir).filter(x => /^sitemap.*\.xml$/.test(x))) {
    const xml = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of xml.matchAll(/<loc>(https:\/\/transformerpath\.com\/[^<]+)<\/loc>/g)) out.push(m[1]);
  }
  return [...new Set(out)];
}
async function main() {
  const args = process.argv.slice(2);
  const submit = args.includes('--submit');
  const given = args.filter(a => a.startsWith('https://' + HOST + '/'));
  const urlList = (given.length ? given : urlsFromSitemaps()).slice(0, 10000);
  if (!urlList.length) { console.error('no URLs: build dist first or pass URLs'); process.exit(1); }
  const payload = { host: HOST, key: KEY, keyLocation: 'https://' + HOST + '/' + KEY + '.txt', urlList };
  if (!submit) { console.log('dry-run: would submit ' + urlList.length + ' URLs; first: ' + urlList[0]); return; }
  const keyCheck = await fetch(payload.keyLocation);
  if (!keyCheck.ok || (await keyCheck.text()).trim() !== KEY) {
    console.error('key file not live yet — deploy first, then submit'); process.exit(1);
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });
  console.log('IndexNow HTTP ' + res.status + ' for ' + urlList.length + ' URLs');
  if (![200, 202].includes(res.status)) process.exit(1);
}
if (require.main === module) main();
module.exports = { KEY, HOST };
