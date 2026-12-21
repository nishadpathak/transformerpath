'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const G = require('../lib/google-workspace');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// Least-privilege scopes; no Gmail ever.
assert.deepStrictEqual(G.SIGN_IN_SCOPES, ['openid', 'email', 'profile']);
assert.strictEqual(G.DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file');
assert.ok(!JSON.stringify(G).toLowerCase().includes('gmail'));

// Local drafts: dedupe, cap, import plan, clear only imported.
function mem() { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; }
const st = mem();
const d1 = G.saveLocalDraft(st, { name: 'A', data: { x: 1 } }, new Date('2026-12-17T00:00:00Z'));
G.saveLocalDraft(st, { name: 'A2', data: { x: 1 } });
assert.strictEqual(G.readDrafts(st).length, 1, 'content-hash dedupe');
for (let i = 0; i < 25; i++) G.saveLocalDraft(st, { name: 'D' + i, data: { i } });
assert.strictEqual(G.readDrafts(st).length, G.DRAFT_CAP);
const plan = G.importPlan([d1]);
assert.strictEqual(plan[0].local_id, d1.id);
assert.ok(plan[0].label.includes('Imported local draft'));
assert.strictEqual(G.clearDrafts(st, [G.readDrafts(st)[0].id]).length, G.DRAFT_CAP - 1);

// Profile merge fills empty fields only, verified claims only.
assert.strictEqual(G.mergeProfile({}, { name: 'Ada', email_verified: true }).display_name, 'Ada');
assert.strictEqual(G.mergeProfile({ display_name: 'Kept' }, { name: 'Ada', email_verified: true }).display_name, 'Kept');
assert.strictEqual(G.mergeProfile({}, { name: 'Ada', email_verified: false }).display_name, '');

// Badge hint parity with academic rules; badge itself is server-set.
assert.strictEqual(G.studentBadgeHint('a@mit.edu', 'student'), 'academic-email');
assert.strictEqual(G.studentBadgeHint('a@cam.ac.uk', 'student'), 'academic-email');
assert.strictEqual(G.studentBadgeHint('a@unimelb.edu.au', 'student'), 'academic-email');
assert.strictEqual(G.studentBadgeHint('a@gmail.com', 'student'), 'id-review');
assert.strictEqual(G.studentBadgeHint('a@mit.edu', 'engineer'), 'not-student');
assert.strictEqual(G.academicEmail('a@edu.com'), false);

// Export provenance + notice; unstated scope stays To confirm.
const payload = G.exportPayload([{ name: 'X', data: {} }], new Date('2026-12-17T00:00:00Z'));
assert.strictEqual(payload.designs[0].scope_grade, 'To confirm');
assert.ok(payload.notice.includes('not a product certification'));
const csv = G.exportCsv([{ name: 'X,1' }], new Date('2026-12-17T00:00:00Z'));
assert.ok(csv.includes('"X,1"') && csv.includes('To confirm'));

// Calendar template link; invalid date refused.
const url = G.calendarUrl({ title: 'Bids due', date: '2027-01-16' });
assert.ok(url.startsWith('https://calendar.google.com/calendar/render?'));
assert.ok(decodeURIComponent(url).includes('20270116/20270117'));
assert.strictEqual(G.calendarUrl({ title: 'x', date: 'soon' }), '');

// Drive multipart builder shape.
const up = G.driveUpload('a.json', 'application/json', '{"a":1}');
assert.ok(up.url.includes('uploadType=multipart'));
assert.ok(up.body.includes('"name":"a.json"') && up.body.includes('{"a":1}'));

// Wiring: calculator local draft, workspace import/exports, privacy, dist, gate.
const calc = read('calculator.html'), ws = read('workspace.html'), priv = read('privacy.html');
assert.ok(calc.includes('lib/google-workspace.js') && calc.includes('saveLocalDraft'));
assert.ok(calc.includes('imports to your account'));
assert.ok(ws.includes('lib/google-workspace.js') && ws.includes('importLocalDrafts'));
assert.ok(ws.includes('Save to Google Drive') && ws.includes('not configured yet'));
assert.ok(ws.includes('hello@transformerpath.com'));
assert.ok(!/localStorage\.setItem\([^)]*token/i.test(ws), 'token never stored');
assert.ok(priv.includes('drive.file') && priv.includes('never stored') && priv.includes('Supabase'));
assert.ok(read('build-dist.js').includes("'lib/google-workspace.js'"));
assert.ok(read('netlify.toml').includes('node tests/google-workspace.test.js'));

console.log('google-workspace PASS');
