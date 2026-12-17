/* POST /api/auth/google-sync — verify Google identity server-side, merge revisions. */
'use strict';

const { googleSync } = require('./lib/google-sync');

exports.handler = function (event) {
  return googleSync(event);
};
