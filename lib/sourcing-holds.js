'use strict';
// Editorial sourcing holds do not establish a legal company status.
const held = new Set(['transtech-transformers-llc']);
function sourcingOnHold(slug) { return held.has(slug); }
module.exports = { sourcingOnHold };
