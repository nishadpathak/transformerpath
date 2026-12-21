/* Google Workspace integration helpers — shared browser/Node.
 * Least privilege: basic sign-in scopes only; drive.file is requested
 * solely on an explicit export click; no Gmail/inbox scope, ever.
 * Access tokens live in memory for one export and are never stored.
 * Exports carry provenance (timestamps, scope grades, To confirm
 * placeholders) and the non-certification notice. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TPGoogleWorkspace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SIGN_IN_SCOPES = ['openid', 'email', 'profile'];
  var DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var DRAFT_KEY = 'tp_local_design_drafts_v1';
  var DRAFT_CAP = 20;
  var NOTICE = 'Informational/educational engineering reference only — not a product certification or formal engineering sign-off. Unstated values stay To confirm.';

  function hash(text) {
    var h = 5381, s = String(text || '');
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function readDrafts(storage) {
    try {
      var rows = JSON.parse(storage.getItem(DRAFT_KEY) || '[]');
      return Array.isArray(rows) ? rows : [];
    } catch (e) { return []; }
  }

  /* Store a calculator draft locally (signed out / accounts unconfigured).
   * Dedupes by content hash; newest first; capped. Returns the draft. */
  function saveLocalDraft(storage, draft, now) {
    draft = draft || {};
    var body = JSON.stringify(draft.data || {});
    var entry = {
      id: 'local-' + hash(body),
      name: String(draft.name || 'Untitled design'),
      kind: draft.kind || 'calculator',
      data: draft.data || {},
      saved_at: (now || new Date()).toISOString()
    };
    var rows = readDrafts(storage).filter(function (r) { return r.id !== entry.id; });
    rows.unshift(entry);
    rows = rows.slice(0, DRAFT_CAP);
    storage.setItem(DRAFT_KEY, JSON.stringify(rows));
    return entry;
  }

  function clearDrafts(storage, ids) {
    var drop = {};
    (ids || []).forEach(function (id) { drop[id] = 1; });
    var rows = readDrafts(storage).filter(function (r) { return !drop[r.id]; });
    storage.setItem(DRAFT_KEY, JSON.stringify(rows));
    return rows;
  }

  /* First-sign-in import plan: every local draft becomes a new account
   * design (never overwrites). Caller removes only ids that imported. */
  function importPlan(drafts) {
    return (drafts || []).map(function (d) {
      return { local_id: d.id, name: d.name, kind: d.kind || 'calculator', data: d.data || {}, label: 'Imported local draft ' + (d.saved_at || '') };
    });
  }

  /* Fill only empty profile fields from verified Google claims. */
  function mergeProfile(profile, claims) {
    profile = profile || {}; claims = claims || {};
    var out = {
      display_name: profile.display_name || profile.public_name || '',
      company: profile.company || '',
      role: profile.role || ''
    };
    if (!out.display_name && claims.email_verified && claims.name) out.display_name = String(claims.name);
    return out;
  }

  /* Student-badge hint, same rules as lib/academic-email.js / SQL.
   * The badge itself is set server-side, never by this hint. */
  function academicEmail(address) {
    var m = String(address || '').trim().toLowerCase().match(/^[^@\s]+@([a-z0-9.-]+)$/);
    if (!m) return false;
    var labels = m[1].replace(/\.$/, '').split('.');
    if (labels.length < 2) return false;
    var last = labels[labels.length - 1], prev = labels[labels.length - 2];
    return last === 'edu' || ((prev === 'edu' || prev === 'ac') && /^[a-z]{2}$/.test(last));
  }
  function studentBadgeHint(email, role) {
    if (role !== 'student') return 'not-student';
    return academicEmail(email) ? 'academic-email' : 'id-review';
  }

  function exportPayload(designs, now) {
    return {
      source: 'TransformerPath workspace export',
      exported_at: (now || new Date()).toISOString(),
      notice: NOTICE,
      designs: (designs || []).map(function (d) {
        return {
          name: d.name || 'Untitled design',
          kind: d.kind || 'calculator',
          scope_grade: d.scope_grade || 'To confirm',
          created_at: d.created_at || null,
          updated_at: d.updated_at || d.saved_at || null,
          data: d.data || {}
        };
      })
    };
  }

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv(designs, now) {
    var lines = ['# ' + NOTICE, '# Exported ' + (now || new Date()).toISOString(),
      'name,kind,scope_grade,created_at,updated_at'];
    (designs || []).forEach(function (d) {
      lines.push([d.name || 'Untitled design', d.kind || 'calculator',
        d.scope_grade || 'To confirm', d.created_at || '', d.updated_at || d.saved_at || '']
        .map(csvCell).join(','));
    });
    return lines.join('\n') + '\n';
  }

  /* Google Calendar template link — no OAuth scope needed; only the
   * fields the user entered travel, and only when they click. */
  function calendarUrl(event) {
    event = event || {};
    var day = String(event.date || '').replace(/-/g, '');
    if (!/^\d{8}$/.test(day)) return '';
    var next = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8) + 1));
    var end = next.toISOString().slice(0, 10).replace(/-/g, '');
    var q = new URLSearchParams({
      action: 'TEMPLATE',
      text: String(event.title || 'TransformerPath deadline'),
      dates: day + '/' + end,
      details: String(event.details || '') + '\n' + NOTICE
    });
    if (event.location) q.set('location', String(event.location));
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  /* Drive multipart upload body. Pure builder: caller supplies a
   * short-lived token obtained on the export click and revokes it. */
  function driveUpload(name, mimeType, content) {
    var boundary = 'tp-boundary-' + hash(name + content);
    var body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify({ name: name, mimeType: mimeType }) +
      '\r\n--' + boundary + '\r\nContent-Type: ' + mimeType + '\r\n\r\n' + content +
      '\r\n--' + boundary + '--';
    return {
      url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      contentType: 'multipart/related; boundary=' + boundary,
      body: body
    };
  }

  return {
    SIGN_IN_SCOPES: SIGN_IN_SCOPES, DRIVE_SCOPE: DRIVE_SCOPE,
    DRAFT_KEY: DRAFT_KEY, DRAFT_CAP: DRAFT_CAP, NOTICE: NOTICE,
    readDrafts: readDrafts, saveLocalDraft: saveLocalDraft, clearDrafts: clearDrafts,
    importPlan: importPlan, mergeProfile: mergeProfile,
    academicEmail: academicEmail, studentBadgeHint: studentBadgeHint,
    exportPayload: exportPayload, exportCsv: exportCsv,
    calendarUrl: calendarUrl, driveUpload: driveUpload
  };
});
