/* Google sign-in + design-revision sync helpers — shared browser/Node.
 *
 * Adapted from a supplied client module, with its unsafe parts removed:
 *  - The browser NEVER decodes or trusts the Google ID token. The raw
 *    credential is posted to POST /api/auth/google-sync, which verifies
 *    the RS256 signature, audience, issuer, expiry and email_verified
 *    server-side (functions/lib/google-id-token.js) before issuing the
 *    HttpOnly tp_session cookie. Identity state shown here comes only
 *    from that server response or GET /api/auth/me.
 *  - No account/session object is stored in localStorage (the supplied
 *    account-state key from the supplied code is deliberately gone):
 *    a stored profile
 *    would be forgeable and readable by any script on the page.
 *  - studentBadgeEligible is computed by the server from the verified
 *    email and is a hint only; the Student badge itself is set
 *    server-side (SQL/Supabase), never by this module.
 *  - There is no server revision database yet: the endpoint verifies
 *    identity, sanitizes/merges/dedupes the revisions it is sent and
 *    returns the merged set (storage: 'browser'). Account persistence
 *    of designs remains the Supabase saved-designs path, which already
 *    imports local drafts on first sign-in. Nothing here claims cloud
 *    sync that does not exist.
 * Unstated specs stay 'To confirm' — never guessed. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TPGoogleSync = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEYS = { localRevisions: 'tp_workspace_local_revisions_v1' };
  var REVISION_CAP = 20;
  var ROLES = { student: 1, engineer: 1, company: 1 };
  var SPEC_FIELDS = ['ratedMVA', 'hvKV', 'lvKV', 'coolingMode', 'standardsBasis'];
  var NOTICE = 'Informational/educational engineering reference only — not a product certification or formal engineering sign-off. Unstated values stay To confirm.';

  function cleanText(value, max) {
    return String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
  }
  function cleanId(value, fallback) {
    var id = cleanText(value, 80);
    return /^[A-Za-z0-9_-]+$/.test(id) ? id : fallback;
  }
  function cleanDate(value, now) {
    var t = Date.parse(String(value || ''));
    if (!isFinite(t)) return (now || new Date()).toISOString();
    return new Date(t).toISOString();
  }

  /* Same rules as lib/google-workspace.js academicEmail / SQL badge:
   * .edu, .edu.<cc> or .ac.<cc> with a 2-letter country code. The
   * supplied regex also matched e.g. .ac.com — that false positive
   * would have hinted a badge for a commercial domain. */
  function isAcademicEmail(email) {
    var m = String(email || '').trim().toLowerCase().match(/^[^@\s]+@([a-z0-9.-]+)$/);
    if (!m) return false;
    var labels = m[1].replace(/\.$/, '').split('.');
    if (labels.length < 2) return false;
    var last = labels[labels.length - 1], prev = labels[labels.length - 2];
    return last === 'edu' || ((prev === 'edu' || prev === 'ac') && /^[a-z]{2}$/.test(last));
  }

  function normalizeRole(role) {
    var r = String(role || '').trim().toLowerCase();
    return ROLES[r] ? r : '';
  }

  /* Whitelist one revision: known fields only, capped lengths, spec
   * values echoed as entered or 'To confirm'. Anything else in the
   * input object (identity claims, html, nested payloads) is dropped. */
  function sanitizeRevision(revision, now) {
    revision = revision || {};
    var specsIn = revision.specs || {};
    var specs = {};
    SPEC_FIELDS.forEach(function (field) {
      var v = specsIn[field];
      specs[field] = (v === undefined || v === null || String(v).trim() === '')
        ? 'To confirm' : cleanText(v, 40);
    });
    var savedAt = cleanDate(revision.savedAt, now);
    return {
      id: cleanId(revision.id, 'rev-' + savedAt.replace(/[^0-9]/g, '').slice(0, 14)),
      designId: cleanId(revision.designId, 'design-unknown'),
      title: cleanText(revision.title, 120) || 'Untitled Transformer Design',
      savedAt: savedAt,
      source: cleanText(revision.source, 40) || 'browser_local',
      specs: specs,
      syncedToAccount: revision.syncedToAccount === true
    };
  }

  function defaultStorage(storage) {
    if (storage) return storage;
    try { return typeof localStorage !== 'undefined' ? localStorage : null; }
    catch (e) { return null; }
  }

  function loadLocalRevisions(storage) {
    var store = defaultStorage(storage);
    if (!store) return [];
    try {
      var parsed = JSON.parse(store.getItem(STORAGE_KEYS.localRevisions) || '[]');
      return Array.isArray(parsed) ? parsed.map(function (r) { return sanitizeRevision(r); }) : [];
    } catch (e) { return []; }
  }

  function saveLocalRevision(revision, storage, now) {
    var store = defaultStorage(storage);
    var entry = sanitizeRevision(revision, now);
    if (!entry.id || entry.id.indexOf('rev-') === 0 && !(revision && revision.id)) {
      entry.id = 'rev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    }
    var next = [entry].concat(loadLocalRevisions(store).filter(function (r) { return r.id !== entry.id; }))
      .slice(0, REVISION_CAP);
    if (store) store.setItem(STORAGE_KEYS.localRevisions, JSON.stringify(next));
    return next;
  }

  /* Merge without losing or duplicating: dedupe by id, account copy
   * wins, newest first, capped. opts.synced marks the result as
   * server-acknowledged — only the server endpoint sets that. */
  function mergeLocalRevisionsIntoAccount(accountRevisions, localRevisions, opts) {
    var synced = !!(opts && opts.synced);
    var byId = {};
    var order = [];
    function add(rev) {
      var clean = sanitizeRevision(rev);
      if (byId[clean.id]) return;
      clean.syncedToAccount = synced;
      byId[clean.id] = clean;
      order.push(clean);
    }
    (accountRevisions || []).forEach(add);
    (localRevisions || []).forEach(add);
    return order
      .sort(function (a, b) { return Date.parse(b.savedAt) - Date.parse(a.savedAt); })
      .slice(0, REVISION_CAP);
  }

  /* Post the raw credential (or rely on the existing HttpOnly session
   * cookie when idToken is empty) plus local revisions. The server
   * verifies identity; this client asserts nothing about who the
   * user is. */
  function syncWithBackend(idToken, localRevisions, selectedRole, fetchImpl) {
    var doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
    if (!doFetch) return Promise.reject(new Error('fetch unavailable'));
    var body = {
      role: normalizeRole(selectedRole),
      localRevisions: mergeLocalRevisionsIntoAccount([], localRevisions || [])
    };
    if (idToken) body.credential = String(idToken);
    return doFetch('/api/auth/google-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok) {
          var err = new Error('Backend sync failed with status ' + response.status);
          err.status = response.status;
          err.code = data && data.error;
          throw err;
        }
        return data;
      });
    });
  }

  /* Browser wiring. State is in memory only and comes from the server
   * (/api/auth/me on init, /api/auth/google-sync after a credential).
   * The GIS button is rendered only when a container element exists —
   * on workspace.html the header (tp-auth.js) owns GIS initialize, so
   * no container is passed there and no second initialize happens. */
  function initGoogleWorkspaceSync(options) {
    options = options || {};
    var fetchImpl = options.fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
    var state = null;
    function emit(next) {
      state = next;
      if (typeof options.onStateChange === 'function') options.onStateChange(state);
    }
    function handleCredentialResponse(response) {
      var credential = response && response.credential;
      if (!credential) return Promise.resolve(null);
      return syncWithBackend(credential, loadLocalRevisions(), options.selectedRole, fetchImpl)
        .then(function (data) { emit(data); return data; })
        .catch(function () { emit(null); return null; });
    }
    if (fetchImpl) {
      fetchImpl('/api/auth/me', { credentials: 'include' })
        .then(function (r) { return r.json(); })
        .then(function (me) { emit(me && me.signedIn ? me : null); })
        .catch(function () { emit(null); });
    }
    var container = null;
    if (typeof document !== 'undefined' && options.buttonContainerId) {
      container = document.getElementById(options.buttonContainerId);
    }
    if (container && options.clientId &&
        typeof window !== 'undefined' && window.google && window.google.accounts && window.google.accounts.id) {
      window.google.accounts.id.initialize({
        client_id: options.clientId,
        callback: handleCredentialResponse
      });
      container.textContent = '';
      window.google.accounts.id.renderButton(container, {
        theme: 'outline', size: 'large', text: 'continue_with'
      });
    }
    return {
      getState: function () { return state; },
      handleCredentialResponse: handleCredentialResponse,
      syncNow: function (role) {
        return syncWithBackend('', loadLocalRevisions(), role || options.selectedRole, fetchImpl)
          .then(function (data) { emit(data); return data; });
      },
      signOut: function () {
        var done = function () {
          if (typeof window !== 'undefined' && window.google && window.google.accounts &&
              window.google.accounts.id && window.google.accounts.id.disableAutoSelect) {
            window.google.accounts.id.disableAutoSelect();
          }
          emit(null);
        };
        if (!fetchImpl) { done(); return Promise.resolve(); }
        return fetchImpl('/api/auth/logout', { method: 'POST', credentials: 'include' })
          .then(done, done);
      }
      /* No updateProfile: profile persistence is the Supabase account
       * path. Inventing a localStorage profile here would fake it. */
    };
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    REVISION_CAP: REVISION_CAP,
    SPEC_FIELDS: SPEC_FIELDS,
    NOTICE: NOTICE,
    isAcademicEmail: isAcademicEmail,
    normalizeRole: normalizeRole,
    sanitizeRevision: sanitizeRevision,
    loadLocalRevisions: loadLocalRevisions,
    saveLocalRevision: saveLocalRevision,
    mergeLocalRevisionsIntoAccount: mergeLocalRevisionsIntoAccount,
    syncWithBackend: syncWithBackend,
    initGoogleWorkspaceSync: initGoogleWorkspaceSync
  };
});
