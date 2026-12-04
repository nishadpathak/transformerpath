/* Optional open-production-slot note on a claimed manufacturer.
 * Nothing is shown unless data/production-slots.json has a date for that slug.
 * The date is stated by the company. This file does not invent one.
 */
'use strict';
const fs = require('fs');
const path = require('path');

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function load(root) {
  const file = path.join(root || path.join(__dirname, '..'), 'data/production-slots.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  return (doc && doc.slots) || {};
}

function forSlug(slug, slots) {
  const row = slots ? slots[slug] : null;
  if (!row) return null;
  const date = String(row.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { date: date, text: 'stated by the company' };
}

function profileHtml(slug, slots) {
  const row = forSlug(slug, slots);
  if (!row) return '';
  return '<p data-production-slot="1">Open production slots: ' + esc(row.date) + '. stated by the company.</p>';
}

module.exports = { load: load, forSlug: forSlug, profileHtml: profileHtml };
