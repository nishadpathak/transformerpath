'use strict';
/* Event speakers: organiser-published only, sourced, no contact details.
   Run: node tests/event-speakers.test.js */
const fs = require('fs');
const assert = require('assert');

const events = JSON.parse(fs.readFileSync('data/events.json', 'utf8'));
const list = Array.isArray(events) ? events : events.events;
let withSpeakers = 0;
let total = 0;
list.forEach((ev) => {
  if (!ev.speakers && !ev.speakers_checked_at) return;
  assert.ok(Array.isArray(ev.speakers), ev.id + ': speakers must be an array');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(ev.speakers_checked_at || ''),
    ev.id + ': speakers_checked_at must be a date');
  if (ev.speakers.length) withSpeakers += 1;
  ev.speakers.forEach((s) => {
    total += 1;
    assert.ok(s.name, ev.id + ': speaker name required');
    assert.ok(/^https?:\/\//.test(s.source_url || ''),
      ev.id + ': speaker ' + s.name + ' needs an organiser source_url');
    assert.ok(!s.email && !s.phone, ev.id + ': no speaker contact details');
  });
});
assert.ok(withSpeakers > 0, 'at least one event carries published speakers');

/* Builder renders the section and schema mirrors it. */
const build = fs.readFileSync('build-events.js', 'utf8');
assert.ok(build.includes('function speakersSection'), 'speakersSection exists');
assert.ok(build.includes('speakersSection(ev)'), 'edition page renders speakers');
assert.ok(build.includes('to be announced by the organiser'), 'TBA copy exists');
const schema = fs.readFileSync('lib/seo-schema.js', 'utf8');
assert.ok(schema.includes('node.performer'), 'performer JSON-LD emitted');
const seo = fs.readFileSync('lib/event-seo.js', 'utf8');
assert.ok(seo.includes('speakers:'), 'editionInput passes speakers');

console.log('event-speakers PASS (' + withSpeakers + ' events, ' + total + ' speakers)');

/* Profiles, LinkedIn, ecosystem, SEO/AEO surfaces. */
assert.ok(build.includes('function speakerProfilePages'), 'speaker profiles generated');
assert.ok(build.includes('Who is speaking at '), 'question-led event heading');
assert.ok(build.includes('What will '), 'question-led profile heading');
assert.ok(build.includes('linkedinHref'), 'verified LinkedIn rendering');
assert.ok(build.includes('hello@transformerpath.com'), 'correction route on profiles');
assert.ok(build.includes('ecosystem.html'), 'ecosystem link from profiles');
list.forEach((ev) => {
  (ev.speakers || []).forEach((s) => {
    if (s.linkedin_url) assert.ok(/^https:\/\/([a-z]{2}\.|www\.)?linkedin\.com\/in\//.test(s.linkedin_url),
      ev.id + ': LinkedIn URL shape for ' + s.name);
  });
});
