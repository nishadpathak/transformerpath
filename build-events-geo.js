'use strict';
/* Citable events hubs (2026-12-26 events AEO/GEO pack).
 *
 * Writes lib/events-geo.js documents to events/country/{slug}/,
 * events/type/{slug}/ and events/region/{slug}/ for every group with
 * at least 5 upcoming editions in data/events.json, and stamps the
 * cite-this block onto the all-events hub (events.html) — the only
 * events page the 25 Dec excellence programme did not give one.
 *
 * Chain placement: after build-events.js (hub ItemList nodes reference
 * edition pages the events build writes) and after build-guides-geo.js
 * (the all-events hub's answer-first block), before build-llms.js and
 * build-sitemap.js (both walk the files this build writes).
 *
 * Idempotent: hub directories are rebuilt from scratch; the events.html
 * stamp is marker-delimited.
 */
const fs = require('fs');
const path = require('path');
const eventsGeo = require('./lib/events-geo');
const geoCite = require('./lib/geo-cite');

const ROOT = __dirname;
const SITE = 'https://transformerpath.com';

function resetDir(rel) {
  const dir = path.join(ROOT, rel);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function absLinks(html) {
  return html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
}

function stamp(html, marker, block, afterMarker) {
  const start = '<!-- geo-a:' + marker + ':start -->';
  const end = '<!-- geo-a:' + marker + ':end -->';
  const wrapped = start + block + end;
  const i = html.indexOf(start);
  if (i >= 0) return html.slice(0, i) + wrapped + html.slice(html.indexOf(end, i) + end.length);
  const anchor = afterMarker ? html.indexOf(afterMarker) : -1;
  if (anchor >= 0) {
    const at = anchor + afterMarker.length;
    return html.slice(0, at) + '\n' + wrapped + html.slice(at);
  }
  return html.replace('</main>', wrapped + '\n</main>');
}

function main() {
  const head = fs.readFileSync(path.join(ROOT, '_partials', 'header.html'), 'utf8').trim();
  const foot = fs.readFileSync(path.join(ROOT, '_partials', 'footer.html'), 'utf8').trim();
  const docs = eventsGeo.buildDocuments();

  ['events/country', 'events/type', 'events/region'].forEach(resetDir);
  docs.forEach(function (d) {
    const file = path.join(ROOT, d.file);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let html = d.html.split('<!--HEAD-->').join(head).split('<!--FOOT-->').join(foot);
    html = absLinks(html);    fs.writeFileSync(file, html);
  });

  /* Cite-this on the all-events hub: it already carries the answer-first
   * block (geo-a:events-hub from build-guides-geo.js); this adds the
   * citable fact box every directory hub has and the events hub lacked. */
  const hubFile = path.join(ROOT, 'events.html');
  if (fs.existsSync(hubFile)) {
    let hub = fs.readFileSync(hubFile, 'utf8');
    const counts = {};
    docs.forEach(function (d) { counts[d.kind] = (counts[d.kind] || 0) + 1; });
    const fact = 'As of ' + geoCite.DATE_LONG + ', TransformerPath tracks ' +
      'upcoming transformer industry events across ' + (counts.country || 0) +
      ' country hubs, ' + (counts.type || 0) + ' type hubs and ' + (counts.region || 0) +
      ' region hubs, each with organiser-confirmed and projected dates labelled separately.';
    const block = geoCite.citeThis({
      title: 'Transformer industry events calendar',
      url: SITE + '/events.html',
      fact: fact
    });
    hub = stamp(hub, 'events-hub-cite', '\n' + block + '\n', '<!-- geo-a:events-hub:end -->');
    fs.writeFileSync(hubFile, hub);
  }

  console.log('build-events-geo: wrote ' + docs.length + ' hubs (' +
    docs.map(function (d) { return d.kind + '/' + d.slug + ' ' + d.count; }).join(', ') +
    ') and stamped cite-this on events.html');
}

main();
