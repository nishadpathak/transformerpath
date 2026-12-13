/* The one public company total.
 * Census rows that are plant aliases of a company already on the page are
 * hidden. JSON-LD and site-stats.manufacturers keep this exact count.
 * Visitor-facing headlines render it through publicCountLabel ("1,000+").
 * The raw census row count stays in manufacturers.json.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const aliases = require('./company-aliases');

function read(root) {
  root = root || path.join(__dirname, '..');
  const census = JSON.parse(fs.readFileSync(path.join(root, 'data/manufacturers.json'), 'utf8'));
  const rows = JSON.parse(fs.readFileSync(path.join(root, 'data/company-slugs.json'), 'utf8'));
  const slugMap = aliases.slugMapFromRows(rows);
  const censusRows = census.reduce(function (sum, group) {
    return sum + (group.makers || []).filter(function (maker) {
      return maker && !/^Served by/i.test(maker[0]);
    }).length;
  }, 0);
  return {
    censusRows: censusRows,
    publicCount: aliases.visibleMakerCount(census, slugMap),
    slugMap: slugMap
  };
}

/* Census place groups that are not sovereign countries. Their listings
 * stay in the directory (Hong Kong is a SAR; the GCC group holds a
 * maker whose plant city is in Abu Dhabi, UAE), but they must not
 * inflate the "manufacturing countries" headline: 92 named place
 * groups = 90 sovereign countries + Hong Kong + GCC. The unknown
 * group ("—") is never a country either. */
const NON_COUNTRY_GROUPS = ['GCC', 'Hong Kong'];

function isNamedPlace(name) {
  const n = String(name || '').trim();
  return !!n && n !== '—' && n !== '-' && n !== '–';
}

function isManufacturingCountry(name) {
  return isNamedPlace(name) && NON_COUNTRY_GROUPS.indexOf(String(name).trim()) === -1;
}

function placeGroups(census, predicate) {
  return (census || []).filter(function (group) {
    if (!predicate(group && group.country)) return false;
    return (group.makers || []).some(function (maker) {
      return maker && !/^Served by/i.test(maker[0]);
    });
  });
}

/* Sovereign manufacturing countries only — the one headline count. */
function namedCountryCount(census) {
  return placeGroups(census, isManufacturingCountry).length;
}

/* Every named place group, including Hong Kong and GCC. */
function namedPlaceCount(census) {
  return placeGroups(census, isNamedPlace).length;
}

function nonCountryPlaceNames(census) {
  return placeGroups(census, function (name) {
    return isNamedPlace(name) && !isManufacturingCountry(name);
  }).map(function (group) { return String(group.country).trim(); });
}

module.exports = {
  read: read,
  namedCountryCount: namedCountryCount,
  namedPlaceCount: namedPlaceCount,
  nonCountryPlaceNames: nonCountryPlaceNames,
  isManufacturingCountry: isManufacturingCountry,
  NON_COUNTRY_GROUPS: NON_COUNTRY_GROUPS
};
