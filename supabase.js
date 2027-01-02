/* ============================================================================
 * TransformerPath — Supabase account + saved-workspace client
 * ----------------------------------------------------------------------------
 * Wallet-simple, degrade-gracefully integration. Load AFTER supabase-config.js.
 *
 *   <script src="supabase-config.js"></script>
 *   <script src="supabase.js" defer></script>
 *
 * Exposes  window.TP  with:
 *   TP.ready ............ boolean (true once Supabase is live)
 *   TP.user ............. the current Supabase user or null
 *   TP.onAuth(cb) ....... register a listener fired on sign-in/out
 *   // auth
 *   TP.signUp / TP.signIn / TP.signOut / TP.getSession
 *   // saved workspace
 *   TP.saveItem / TP.unsave / TP.isSaved / TP.listSaved
 *   TP.saveDesign / TP.listDesigns / TP.deleteDesign
 *   TP.addNote / TP.listNotes / TP.deleteNote
 *   TP.follow / TP.unfollow / TP.isFollowing / TP.listFollows
 *   TP.setProgress / TP.listProgress
 *
 * When Supabase is not configured all methods resolve to safe no-ops and
 * nothing on the site changes.
 * ========================================================================== */
(function () {
  'use strict';

  var cfg = window.TP_SUPABASE || { url: '', anon: '' };
  var ready = false;
  var supabase = null;
  var authListeners = [];
  var navInjected = false;
  var currentUser = null;

  /* ------------------------------------------------------------------ *
   * No-op promises for the unconfigured case
   * ------------------------------------------------------------------ */
  function noop() { return Promise.resolve(false); }
  function emptyArray() { return Promise.resolve([]); }

  /* ------------------------------------------------------------------ *
   * Expose the API object (functions are swapped in once ready)
   * ------------------------------------------------------------------ */
  function notReady() { return Promise.reject(new Error('Accounts are being set up.')); }

  var TP = {
    ready: false,
    configured: false,
    user: null,
    onAuth: function (cb) { if (typeof cb === 'function') authListeners.push(cb); },
    signUp: noop, signIn: noop, signOut: noop,
    signInWithMagicLink: notReady, signInWithGoogle: notReady,
    authProviders: function () { return Promise.resolve({ email: false, google: false }); },
    getSession: function () { return Promise.resolve({ user: null, session: null, data: { session: null } }); },
    saveItem: noop, unsave: noop, isSaved: function () { return Promise.resolve(false); },
    listSaved: emptyArray, saveDesign: notReady, listDesigns: notReady, deleteDesign: notReady,
    renameDesign: notReady, getDesign: notReady, listRevisions: notReady, getRevision: notReady,
    getProfile: notReady, saveProfile: notReady,
    getStudentAccess: notReady, setSignupRole: notReady, submitStudentId: notReady,
    listStudentReviews: notReady, decideStudentReview: notReady, isWorkspaceAdmin: notReady,
    setSectionComplete: notReady, listSectionCompletions: notReady,
    authHeader: function () { return Promise.resolve({}); },
    addNote: noop, listNotes: emptyArray, deleteNote: noop,
    follow: noop, unfollow: noop, isFollowing: function () { return Promise.resolve(false); },
    listFollows: emptyArray, setProgress: noop, listProgress: emptyArray
  };
  window.TP = TP;

  var settled = false;
  var readyResolve;
  var readyPromise = new Promise(function (resolve) { readyResolve = resolve; });
  TP.whenReady = function () { return readyPromise; };

  function hasConfig(c) { return !!(c && c.url && c.anon); }

  function finish(ok) {
    if (settled) return;
    settled = true;
    TP.configured = !!ok && !!supabase;
    readyResolve({ configured: TP.configured, user: TP.user });
  }

  // GA4 sign_up, once, for an account created in the last hour. Sends the
  // sign-in method only, never the email or user id.
  function reportSignUp(user) {
    try {
      var created = user && Date.parse(user.created_at);
      if (!created || Date.now() - created > 3600000 || !window.TP_EVENT) return;
      if (localStorage.getItem('tp-signup-reported') === user.created_at) return;
      localStorage.setItem('tp-signup-reported', user.created_at);
      var provider = user.app_metadata && user.app_metadata.provider;
      window.TP_EVENT('sign_up', { method: provider === 'google' ? 'google' : 'email' });
    } catch (e) { /* analytics must never break sign-in */ }
  }
  function redirectTo() { return window.location.origin + '/workspace.html'; }

  /* ------------------------------------------------------------------ *
   * Load the Supabase JS client from CDN, then initialise.
   * ------------------------------------------------------------------ */
  var CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';

  function loadLib() {
    return new Promise(function (resolve, reject) {
      if (window.supabase && window.supabase.createClient) return resolve();
      var s = document.createElement('script');
      s.src = CDN;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Supabase CDN failed to load')); };
      document.head.appendChild(s);
    });
  }

  function setUser(u) {
    currentUser = u || null;
    TP.user = currentUser;
    authListeners.forEach(function (cb) { try { cb(TP.user); } catch (e) {} });
  }

  /*  The helpers below all require an authenticated user; RLS on the tables
   *  enforces ownership server-side, and each write pins user_id = current uid. */
  function uid() { return currentUser ? currentUser.id : null; }

  function guard() { return !!uid(); }

  function activate(activeCfg) {
    return loadLib().then(function () {
    supabase = window.supabase.createClient(activeCfg.url, activeCfg.anon, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    /* auth */
    TP.signUp = function (email, password, meta) {
      return supabase.auth.signUp({ email: email, password: password, options: { data: meta || {} } })
        .then(function (r) { if (r.error) throw r.error; return r; });
    };
    TP.signIn = function (email, password) {
      return supabase.auth.signInWithPassword({ email: email, password: password })
        .then(function (r) { if (r.error) throw r.error; return r; });
    };
    function signupRole(value) {
      var role = String(value || '').trim().toLowerCase();
      return role === 'student' || role === 'engineer' || role === 'company' ? role : '';
    }
    function authData(role) {
      var picked = signupRole(role);
      return picked ? { signup_role: picked } : {};
    }
    TP.signInWithMagicLink = function (email, role) {
      var address = String(email || '').trim();
      if (!address) return Promise.reject(new Error('Email required'));
      return supabase.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: redirectTo(), shouldCreateUser: true, data: authData(role) }
      }).then(function (r) {
        if (r.error) {
          var msg = String(r.error.message || '');
          if (/rate limit|too many/i.test(msg)) throw new Error('Too many sign-in emails just now. Wait a few minutes, then try again.');
          if (/redirect/i.test(msg)) throw new Error('Sign-in link is misconfigured (redirect not allowed). Tell us at hello@transformerpath.com.');
          throw r.error;
        }
        return true;
      });
    };
    TP.authProviders = function () {
      return fetch(activeCfg.url + '/auth/v1/settings', { headers: { apikey: activeCfg.anon } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var ext = (data && data.external) || {};
          return { email: ext.email === true, google: ext.google === true };
        })
        .catch(function () { return { email: true, google: true }; });
    };
    TP.signInWithGoogle = function (role) {
      return TP.authProviders().then(function (providers) {
        if (!providers.google) {
          throw new Error('Google sign-in is not enabled yet. Use the email sign-in link instead.');
        }
        return supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: redirectTo(), data: authData(role) }
        }).then(function (r) { if (r.error) throw r.error; return r; });
      });
    };
    TP.authHeader = function () {
      return supabase.auth.getSession().then(function (r) {
        var token = r && r.data && r.data.session && r.data.session.access_token;
        return token ? { 'x-tp-supabase-auth': token } : {};
      });
    };
    TP.signOut = function () {
      return supabase.auth.signOut().then(function () { setUser(null); });
    };
    TP.getSession = function () { return supabase.auth.getSession(); };
    // ── Password recovery (Supabase-supported flow) ──────────────────────
    // Sends a recovery email (generic result — never reveals whether the
    // address exists). Callers handle the redirect route to set a new password.
    TP.resetPassword = function (email) {
      if (!email) return Promise.reject({ message: 'Email required' });
      return supabase.auth.resetPasswordForEmail(String(email).trim(), {
        redirectTo: window.location.origin + '/workspace.html?recovery=1'
      }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    // Called on the recovery landing route to set the new password after the
    // user follows the emailed recovery link.
    TP.updatePassword = function (newPassword) {
      return supabase.auth.updateUser({ password: newPassword })
        .then(function (r) { if (r.error) throw r.error; return r; });
    };

    supabase.auth.onAuthStateChange(function (_event, session) {
      setUser(session ? session.user : null);
      reportSignUp(session && session.user);
    });

    /* saved items */
    TP.saveItem = function (o) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('saved_items').upsert({
        user_id: uid(), item_type: o.type, item_id: o.id,
        title: o.title || '', subtitle: o.subtitle || '', url: o.url || '', meta: o.meta || {}
      }, { onConflict: 'user_id,item_type,item_id' }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.unsave = function (type, id) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('saved_items').delete().eq('user_id', uid()).eq('item_type', type).eq('item_id', String(id))
        .then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.isSaved = function (type, id) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('saved_items').select('id').eq('user_id', uid()).eq('item_type', type).eq('item_id', String(id)).maybeSingle()
        .then(function (r) { return !!(r.data); });
    };
    TP.listSaved = function (type) {
      if (!guard()) return emptyArray();
      var q = supabase.from('saved_items').select('*').eq('user_id', uid()).order('created_at', { ascending: false });
      if (type) q = q.eq('item_type', type);
      return q.then(function (r) { return r.error ? [] : r.data; });
    };

    /* designs — each save appends a design_versions row (history). */
    function designRow(r) { if (r.error) throw r.error; return r.data; }
    TP.saveDesign = function (o) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      o = o || {};
      var row = {
        name: o.name || 'Untitled design',
        kind: o.kind || 'calculator',
        data: o.data || {},
        updated_at: new Date().toISOString()
      };
      var write = o.id
        ? supabase.from('saved_designs').update(row).eq('id', o.id).eq('user_id', uid()).select('id,name,kind,updated_at').single()
        : supabase.from('saved_designs').insert(Object.assign({ user_id: uid() }, row)).select('id,name,kind,updated_at').single();
      return write.then(designRow).then(function (design) {
        return supabase.from('design_versions').insert({
          design_id: design.id, user_id: uid(), data: row.data, label: o.label || 'Saved'
        }).select('id,design_id,revision,label,created_at').single().then(function (r) {
          if (r.error) {
            r.error.designId = design.id;
            throw r.error;
          }
          return { design: design, revision: r.data };
        });
      });
    };
    TP.listDesigns = function (kind) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      var q = supabase.from('saved_designs').select('id,name,kind,updated_at,created_at').eq('user_id', uid()).order('updated_at', { ascending: false });
      if (kind) q = q.eq('kind', kind);
      return q.then(function (r) { if (r.error) throw r.error; return r.data || []; });
    };
    TP.getDesign = function (id) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('saved_designs').select('id,name,kind,data,updated_at').eq('id', id).eq('user_id', uid()).maybeSingle().then(designRow);
    };
    TP.renameDesign = function (id, name) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      var next = String(name || '').trim();
      if (!next) return Promise.reject(new Error('Name required'));
      return supabase.from('saved_designs').update({ name: next }).eq('id', id).eq('user_id', uid()).select('id,name,updated_at').single().then(designRow);
    };
    TP.deleteDesign = function (id) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('saved_designs').delete().eq('id', id).eq('user_id', uid()).then(function (r) {
        if (r.error) throw r.error;
        return true;
      });
    };
    TP.listRevisions = function (designId) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('design_versions').select('id,design_id,revision,label,created_at').eq('design_id', designId).eq('user_id', uid()).order('revision', { ascending: false })
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    };
    TP.getRevision = function (id) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('design_versions').select('id,design_id,revision,label,data,created_at').eq('id', id).eq('user_id', uid()).maybeSingle().then(designRow);
    };
    TP.getProfile = function () {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('profiles').select('id,email,display_name,public_name,company,role,signup_role,student_badge,student_badge_source').eq('id', uid()).maybeSingle().then(designRow);
    };
    TP.saveProfile = function (p) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      p = p || {};
      var display = String(p.display_name || '').trim();
      return supabase.from('profiles').upsert({
        id: uid(),
        email: currentUser.email || null,
        display_name: display,
        public_name: display,
        company: String(p.company || '').trim(),
        role: String(p.role || '').trim()
      }, { onConflict: 'id' }).select('id,email,display_name,public_name,company,role').single().then(designRow);
    };

    /* notes */
    TP.addNote = function (o) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('notes').insert({
        user_id: uid(), title: o.title || '', body: o.body || '', item_type: o.itemType || '', item_id: o.itemId || ''
      }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.listNotes = function () {
      if (!guard()) return emptyArray();
      return supabase.from('notes').select('*').eq('user_id', uid()).order('updated_at', { ascending: false })
        .then(function (r) { return r.error ? [] : r.data; });
    };
    TP.deleteNote = function (id) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('notes').delete().eq('id', id).eq('user_id', uid()).then(function (r) { return !r.error; });
    };

    /* follows */
    TP.follow = function (o) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('follows').upsert({
        user_id: uid(), subject_type: o.type, subject: o.subject, label: o.label || ''
      }, { onConflict: 'user_id,subject_type,subject' }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.unfollow = function (type, subject) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('follows').delete().eq('user_id', uid()).eq('subject_type', type).eq('subject', subject)
        .then(function (r) { return !r.error; });
    };
    TP.isFollowing = function (type, subject) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('follows').select('id').eq('user_id', uid()).eq('subject_type', type).eq('subject', subject).maybeSingle()
        .then(function (r) { return !!(r.data); });
    };
    TP.listFollows = function (type) {
      if (!guard()) return emptyArray();
      var q = supabase.from('follows').select('*').eq('user_id', uid()).order('created_at', { ascending: false });
      if (type) q = q.eq('subject_type', type);
      return q.then(function (r) { return r.error ? [] : r.data; });
    };

    /* learning progress — one row per completed catalog section. */
    TP.setSectionComplete = function (levelId, sectionId, completed) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      if (completed === false) {
        return supabase.from('learning_progress').delete().eq('user_id', uid()).eq('level_id', levelId).eq('section_id', sectionId)
          .then(function (r) { if (r.error) throw r.error; return true; });
      }
      return supabase.from('learning_progress').upsert({
        user_id: uid(), level_id: levelId, section_id: sectionId, completed_at: new Date().toISOString()
      }, { onConflict: 'user_id,level_id,section_id' }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.listSectionCompletions = function () {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('learning_progress').select('level_id,section_id,completed_at').eq('user_id', uid())
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    };
    TP.setProgress = function () { return Promise.reject(new Error('Use setSectionComplete for a published section.')); };
    TP.listProgress = function () { return TP.listSectionCompletions(); };

    TP.getStudentAccess = function () {
      if (!guard()) return Promise.resolve({ signup_role: null, student_badge: false, student_badge_source: null });
      return supabase.from('profiles').select('signup_role,student_badge,student_badge_source,email').eq('id', uid()).maybeSingle()
        .then(function (r) {
          if (r.error) throw r.error;
          var row = r.data || {};
          return {
            signup_role: row.signup_role || null,
            student_badge: row.student_badge === true,
            student_badge_source: row.student_badge_source || null,
            email: row.email || (currentUser && currentUser.email) || ''
          };
        });
    };
    TP.setSignupRole = function (role) {
      var picked = signupRole(role);
      if (!picked) return Promise.reject(new Error('Choose Student, Engineer, or Company.'));
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('profiles').update({ signup_role: picked }).eq('id', uid())
        .select('signup_role,student_badge,student_badge_source').single().then(designRow);
    };
    TP.isWorkspaceAdmin = function () {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('workspace_admins').select('user_id').eq('user_id', uid()).maybeSingle()
        .then(function (r) { if (r.error) throw r.error; return !!(r.data && r.data.user_id); });
    };
    TP.submitStudentId = function (file) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      file = file || {};
      return supabase.from('student_id_reviews').insert({
        user_id: uid(),
        file_name: file.file_name,
        content_type: file.content_type,
        file_base64: file.file_base64,
        byte_length: file.byte_length
      }).select('id,status,created_at').single().then(designRow);
    };
    TP.listStudentReviews = function () {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      return supabase.from('student_id_reviews')
        .select('id,user_id,status,file_name,content_type,byte_length,file_base64,created_at,reviewed_at,decision_note')
        .order('created_at', { ascending: false })
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    };
    TP.decideStudentReview = function (id, status, note) {
      if (!guard()) return Promise.reject(new Error('Sign in required'));
      if (status !== 'approved' && status !== 'rejected') return Promise.reject(new Error('Approve or reject the review.'));
      return supabase.from('student_id_reviews').update({ status: status, decision_note: note || null }).eq('id', id)
        .select('id,status,reviewed_at').single().then(designRow);
    };

    /* books */
    TP.saveBook = function (bookId, edition) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('user_books').upsert({ user_id: uid(), book_id: bookId, edition: edition || 'digital', activated: true },
        { onConflict: 'user_id,book_id' }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.listBooks = function () {
      if (!guard()) return emptyArray();
      return supabase.from('user_books').select('*').eq('user_id', uid()).order('activated_at', { ascending: false })
        .then(function (r) { return r.error ? [] : r.data; });
    };

    /* RFQs */
    function factorySlot(o) {
      o = o || {};
      return {
        slot_confirmed: o.slot_confirmed || '',
        slot_confirmed_on: o.slot_confirmed_on || '',
        slot_reference: o.slot_reference || '',
        spec_freeze_date: o.spec_freeze_date || '',
        price_impact_after_freeze: o.price_impact_after_freeze || '',
        delivery_impact_after_freeze: o.delivery_impact_after_freeze || ''
      };
    }
    function slotFilled(slot) {
      return Object.keys(slot).some(function (key) { return String(slot[key] || '').trim() !== ''; });
    }
    TP.saveRfq = function (o) {
      if (!guard()) return Promise.resolve(false);
      var base = {
        user_id: uid(), reference: o.reference || '', category: o.category || '', quantity: o.quantity || '',
        rating: o.rating || '', voltage: o.voltage || '', standard: o.standard || '', destination: o.destination || '', status: 'open'
      };
      function insert(row) {
        return supabase.from('user_rfqs').insert(row).then(function (r) {
          if (r.error) throw r.error;
          return true;
        });
      }
      var slot = factorySlot(o);
      if (!slotFilled(slot)) return insert(base);
      /* factory_slot is optional. If the column is not applied yet, store the
       * RFQ without it. The form post and the site-inbox notice still carry
       * the checklist. */
      return supabase.from('user_rfqs').insert(Object.assign({}, base, { factory_slot: slot })).then(function (r) {
        if (!r.error) return true;
        var msg = String((r.error && r.error.message) || '');
        var code = String((r.error && r.error.code) || '');
        if (code === 'PGRST204' || /factory_slot/.test(msg)) return insert(base);
        throw r.error;
      });
    };
    TP.listRfqs = function () {
      if (!guard()) return emptyArray();
      return supabase.from('user_rfqs').select('*').eq('user_id', uid()).order('created_at', { ascending: false })
        .then(function (r) { return r.error ? [] : r.data; });
    };

    /* company claim / ownership */
    TP.claimCompany = function (company, country) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('company_claims').upsert({ user_id: uid(), company: company, country: country || '', status: 'claimed' },
        { onConflict: 'user_id,company,country' }).then(function (r) { if (r.error) throw r.error; return true; });
    };
    TP.listClaims = function () {
      if (!guard()) return emptyArray();
      return supabase.from('company_claims').select('*').eq('user_id', uid()).order('created_at', { ascending: false })
        .then(function (r) { return r.error ? [] : r.data; });
    };

    /* email preferences */
    TP.getEmailPrefs = function () {
      if (!guard()) return Promise.resolve({ daily_brief: true, alerts: true, newsletters: false });
      return supabase.from('email_prefs').select('*').eq('user_id', uid()).maybeSingle()
        .then(function (r) { return r.data || { daily_brief: true, alerts: true, newsletters: false }; });
    };
    TP.setEmailPrefs = function (prefs) {
      if (!guard()) return Promise.resolve(false);
      return supabase.from('email_prefs').upsert({ user_id: uid(), daily_brief: !!prefs.daily_brief, alerts: !!prefs.alerts, newsletters: !!prefs.newsletters },
        { onConflict: 'user_id' }).then(function (r) { if (r.error) throw r.error; return true; });
    };

    /* Passport and availability drafts. Both stay off the public directory
     * until a flag is on and a reviewer publishes a sourced row. A verified
     * status is not sent from the supplier form. */
    TP.saveSupplierPassport = function (draft) {
      if (!guard()) return Promise.resolve(false);
      if (!draft || !draft.passport) return Promise.resolve(false);
      var row = {
        owner_id: uid(),
        company_slug: draft.passport.company_slug,
        legal_name: draft.passport.legal_name,
        registration_number: draft.passport.registration_number || null,
        registration_country: draft.passport.registration_country || null,
        factory_city: draft.passport.factory_city || null,
        factory_country: draft.passport.factory_country || null,
        manufacturing_evidence_url: draft.passport.manufacturing_evidence_url || null
      };
      return supabase.from('supplier_passports').upsert(row, { onConflict: 'owner_id' }).select('id').single()
        .then(function (saved) {
          if (saved.error) throw saved.error;
          var id = saved.data.id;
          return supabase.from('supplier_passport_claims').delete()
            .eq('passport_id', id).eq('owner_id', uid()).neq('verification_status', 'verified')
            .then(function (deleted) {
              if (deleted.error) throw deleted.error;
              var writes = (draft.claims || []).filter(function (claim) {
                return claim && claim.verification_status !== 'verified';
              }).map(function (claim) {
                return supabase.from('supplier_passport_claims').insert({
                  passport_id: id,
                  owner_id: uid(),
                  field_key: claim.field_key,
                  value_text: claim.value_text,
                  source_url: claim.source_url,
                  expires_on: claim.expires_on,
                  verification_status: 'company-declared'
                });
              });
              if (draft.document && draft.document.storage_path) {
                writes.push(supabase.from('supplier_passport_documents').insert({
                  passport_id: id,
                  owner_id: uid(),
                  label: draft.document.label,
                  storage_path: draft.document.storage_path,
                  expires_on: draft.document.expires_on,
                  visibility: 'private'
                }));
              }
              if (draft.buyer_account) {
                writes.push(supabase.from('supplier_passport_access').insert({
                  passport_id: id,
                  buyer_id: draft.buyer_account,
                  granted_by: uid()
                }));
              }
              return Promise.all(writes).then(function (results) {
                results.forEach(function (result) { if (result && result.error) throw result.error; });
                return true;
              });
            });
        });
    };
    TP.saveComponentAvailability = function (row) {
      if (!guard()) return Promise.resolve(false);
      if (!row) return Promise.resolve(false);
      return supabase.from('component_availability_listings').insert({
        owner_id: uid(),
        company_slug: row.company_slug,
        category: row.category,
        specs: row.specs || null,
        availability: row.availability,
        quantity: row.quantity == null || row.quantity === '' ? null : row.quantity,
        unit: row.unit,
        dispatch_country: row.dispatch_country,
        earliest_shipment: row.earliest_shipment,
        moq: row.moq == null || row.moq === '' ? null : row.moq,
        verification_status: row.verification_status === 'verified' ? 'company-declared' : (row.verification_status || 'company-declared'),
        last_confirmed: row.last_confirmed,
        source_url: row.source_url,
        published: false
      }).then(function (result) {
        if (result.error) throw result.error;
        return true;
      });
    };

    /* entitlements for the current plan (free / engineer / professional / enterprise) */
    TP.getEntitlements = function () {
      if (!guard()) return Promise.resolve({ plan: 'free', features: [] });
      return supabase.from('profiles').select('plan').eq('id', uid()).maybeSingle()
        .then(function (r) { return { plan: (r.data && r.data.plan) || 'free' }; });
    };

    /* inject an "Account" link into the main + tool navs so the workspace page
     * is reachable without editing every header. Idempotent. */
    function injectNav() {
      if (navInjected) return; navInjected = true;
      var href = '/workspace.html';
      ['nav-links', 'tp-navlinks'].forEach(function (cls) {
        var nav = document.querySelector('.' + cls);
        if (!nav || nav.querySelector('[data-tp-account]')) return;
        var a = document.createElement('a');
        a.href = href; a.textContent = 'Account'; a.setAttribute('data-tp-account', '1');
        nav.appendChild(a);
      });
    }
    return supabase.auth.getSession().then(function (r) {
      setUser(r && r.data && r.data.session ? r.data.session.user : null);
      ready = true; TP.ready = true; injectNav();
      finish(true);
      return true;
    });
    }).catch(function (e) {
      if (window.console && console.info) console.info('[TP] Accounts disabled:', e && e.message);
      finish(false);
      return false;
    });
  }

  if (hasConfig(cfg)) {
    activate(cfg);
  } else {
    fetch('/.netlify/functions/supabase-public-config', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.configured && data.url && data.anon) {
          window.TP_SUPABASE = { url: data.url, anon: data.anon };
          return activate(window.TP_SUPABASE);
        }
        finish(false);
      })
      .catch(function () { finish(false); });
  }
})();
