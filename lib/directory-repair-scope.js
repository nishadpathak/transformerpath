'use strict';
const rows = require('../data/directory-repair-scopes.json');
const keyed = new Map();
for (const r of rows) {
  if (!r || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug || '') || keyed.has(r.slug) ||
      ![r.country,r.location,r.scope].every(s => typeof s === 'string' && s.trim())) {
    throw new Error('Invalid or duplicate directory repair role');
  }
  const u = new URL(r.url);
  if (u.protocol !== 'https:' || u.username || u.password || u.port || u.pathname === '/') {
    throw new Error('Directory repair evidence requires a specific HTTPS source');
  }
  keyed.set(r.slug,r);
}
function sourcedRepairScope(row) {
  const scope = row && row.kind === 'manufacturer' && row.sourcing_on_hold !== true && keyed.get(row.slug);
  if (!scope || scope.country !== row.country || row.canonical_id !== 'cmp:' + scope.slug) return null;
  return { location: scope.location, scope: scope.scope, source: scope.url };
}
module.exports = { sourcedRepairScope };
