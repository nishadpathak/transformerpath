'use strict';
/* One slug for speaker profile URLs. The speakers index and the llms.txt
 * speaker stamp both count unique values of this function. */
function speakerSlug(name) {
  return String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

module.exports = { speakerSlug: speakerSlug };
