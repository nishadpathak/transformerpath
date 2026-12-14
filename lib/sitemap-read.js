'use strict';
/* Read the whole sitemap as one text: sitemap.xml is a section index
 * (sitemap-core.xml, sitemap-manufacturers.xml, ...), so a page URL
 * lives in a child file, not in the index. Returns the index plus every
 * child section it names. A plain urlset sitemap.xml is returned as-is. */
const fs = require('fs');
const path = require('path');

function readSitemapText(root) {
  const base = root || '.';
  const indexPath = path.join(base, 'sitemap.xml');
  if (!fs.existsSync(indexPath)) return '';
  const index = fs.readFileSync(indexPath, 'utf8');
  if (!/<sitemapindex[\s>]/.test(index)) return index;
  const names = [];
  const re = /sitemap-[a-z0-9-]+\.xml/g;
  let m;
  while ((m = re.exec(index))) {
    if (names.indexOf(m[0]) === -1) names.push(m[0]);
  }
  return index + '\n' + names.map(function (name) {
    const p = path.join(base, name);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  }).join('\n');
}

module.exports = { readSitemapText: readSitemapText };
