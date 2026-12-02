/* ============================================================================
   TransformerPath — Industry Directory client.
   ----------------------------------------------------------------------------
   A sourced sourcing directory over data/directory-index.json (which reuses the
   canonical manufacturer + component-supplier records; it adds no records).

   Core workflow: FIND -> FILTER -> VERIFY EVIDENCE -> COMPARE -> RFQ.
   It is deliberately fact-based and neutral:
     - capability evidence is shown as CONFIRMED / COMPANY_REPORTED / INFERRED /
       UNKNOWN (independent of commercial/paid status);
     - there is NO overall score, star rating, tier ranking or "best" call;
     - shortlists require an account and are wired to the workspace (deferred).

   If the index cannot load, a prerendered list stays in place.
   ========================================================================== */
(function () {
  'use strict';
  var root = document.getElementById('directoryRoot');
  var DATA = null;

  var EV = {
    CONFIRMED: 'Confirmed', COMPANY_REPORTED: 'Company reported',
    INFERRED: 'Inferred', UNKNOWN: 'Unknown'
  };
  var EV_CLASS = {
    CONFIRMED: 'ev-confirmed', COMPANY_REPORTED: 'ev-reported',
    INFERRED: 'ev-inferred', UNKNOWN: 'ev-unknown'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function claimListingLink(c) {
    if (!c || c.kind !== 'manufacturer') return '';
    var slug = String(c.slug || '').trim().toLowerCase();
    var href = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? '/claim-listing/' + slug + '/' : '/claim-listing/';
    return '<a class="btn btn-outline btn-sm claim-listing-link" href="' + esc(href) + '" data-claim-listing="1">Claim this listing</a>';
  }
  function countryKey(country) {
    var s = String(country || '').trim();
    if (s === 'UAE' || s === 'United Arab Emirates') return 'UAE';
    return s;
  }
  function countrySortKey(name) {
    var n = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    var m = n.match(/^The\s+(.+)$/i);
    return m && m[1] ? m[1] : n;
  }
  function compareCountries(a, b) {
    var opts = { numeric: true, sensitivity: 'base' };
    return countrySortKey(a).localeCompare(countrySortKey(b), 'en', opts) || String(a).localeCompare(String(b), 'en', opts);
  }

  var STATS = {};

  function dataAsOfHtml(updated) {
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(updated || '')) ? String(updated) : '—';
    var dt = date === '—' ? '' : ' datetime="' + date + '"';
    return '<p class="tp-data-as-of" style="color:#b8c4d4;font-size:.82rem;margin:8px 0 14px">data as of <time data-stat="updated"' + dt + '>' + date + '</time></p>';
  }

  function publicCountLabel(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) return '—';
    if (n < 1000) return String(n);
    return (Math.floor(n / 1000) * 1000).toLocaleString('en-US') + '+';
  }

  function manufacturerHeadline() {
    if (typeof STATS.manufacturersPublicLabel === 'string' && STATS.manufacturersPublicLabel) return STATS.manufacturersPublicLabel;
    if (typeof STATS.manufacturers === 'number') return publicCountLabel(STATS.manufacturers);
    return '—';
  }

  function kpiValue(value) {
    return typeof value === 'number' ? value : '—';
  }

  function load() {
    Promise.all([
      fetch('/data/directory-index.json').then(function (r) { return r.json(); }),
      fetch('/data/site-stats.json').then(function (r) { return r.json(); }).catch(function () { return {}; }),
      fetch('/data/company-availability.json').then(function (r) { return r.json(); }).catch(function () { return { companies: [] }; })
    ]).then(function (pair) {
        var j = pair[0];
        STATS = pair[1] || {};
        AVAIL = {};
        ((pair[2] && pair[2].companies) || []).forEach(function (row) {
          if (!row || !Object.prototype.hasOwnProperty.call(AVAIL_LABELS,row.availability)) return;
          if (!/^https:\/\/\S+$/.test(String(row.availability_source || ''))) return;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(row.availability_checked || ''))) return;
          AVAIL[String(row.slug || '').trim().toLowerCase()] = row;
        });
        DATA = j && j.companies || [];
        DATA.forEach(function (c) {
          var row = c && c.slug ? AVAIL[String(c.slug).trim().toLowerCase()] : null;
          if (!row) return;
          c.availability = row.availability;
          c.availability_source = row.availability_source;
          c.availability_checked = row.availability_checked;
          c.availability_scope = row.availability_scope;
          c.availability_reference = row.availability_reference;
          c.availability_location = row.availability_location;
          c.availability_expires = row.availability_expires;
        });
        var params = new URLSearchParams(window.location.search);
        if (params.get('q')) {
          window.location.replace('/search.html?q=' + encodeURIComponent(params.get('q')));
          return;
        }
        if (params.get('kind')) kind = params.get('kind');
        if (params.get('country')) country = countryKey(params.get('country'));
        if (params.get('minKv')) minKv = parseInt(params.get('minKv'), 10) || 0;
        var landing = document.getElementById('dirLanding');
        if (q && landing) landing.style.display = 'none';
        render();
      })
      .catch(function () {
        if (root && root.querySelector('.dir-list')) return;
        if (root) root.innerHTML = '<p style="color:var(--muted)">The directory index could not be loaded. Refresh, or report this page.</p>';
      });
  }

  function searchText(c) {
    var types = [];
    ['power', 'distribution', 'dry_type', 'special'].forEach(function (t) {
      Object.keys(c.transformer_types && c.transformer_types[t] || {}).forEach(function (k) { if (k !== '__present') types.push(k.replace(/_/g, ' ')); });
    });
    var fac = (c.factories || []).map(function (f) { return (f.city + ' ' + f.country); }).join(' ');
    return [
      c.name, c.country, c.region, c.headquarters,
      (c.product_codes || []).join(' '),               // raw coded types: PT, GSU, DT, CAST_RESIN, ...
      (c.capability_labels || []).join(' '),           // human labels
      types.join(' '),                                 // subtype keys: gsu, autotransformer, ...
      c.voltage && c.voltage.value, c.mva && c.mva.value,
      (c.certs || []).join(' '), fac
    ].join(' ').toLowerCase();
  }

  // ── State ────────────────────────────────────────────────────────────────
  var q = '', kind = '', country = '', type = '', minKv = 0, evFilter = '', onlyMultiPlant = false, minComp = 0, shippableOnly = false;
  var AVAIL = {};
  var AVAIL_LABELS = { capability: 'Can make (sourced scope)', factory_slot: 'Factory slot (dated evidence)', unit_stock: 'In-stock evidence', stock_reference: 'Availability reference only' };
  var AVAIL_PRICES = 'Featured $299/yr, Featured + Verified $699/yr, Component Sponsor $199/mo.';
  var wired = false;
  var PAGE_SIZE = 60, pageNumber = 1;
  var compare = {}; // id -> true

  var STOPWORDS = { manufacturer:1, manufacturers:1, supplier:1, suppliers:1, company:1, companies:1, transformer:1, transformers:1, factory:1, factories:1, for:1, the:1, a:1, an:1, and:1, make:1, makers:1, of:1, in:1, with:1, need:1 };

  function shippable(c) {
    if (c.kind !== 'manufacturer' || c.availability !== 'unit_stock' ||
        !c.availability_scope || !c.availability_reference || !c.availability_location ||
        !/^\d{4}-\d{2}-\d{2}$/.test(c.availability_expires || '')) return false;
    var checked = Date.parse(c.availability_checked), expires = Date.parse(c.availability_expires);
    var today = new Date().toISOString().slice(0,10);
    return Number.isFinite(checked) && Number.isFinite(expires) &&
      new Date(checked).toISOString().slice(0,10) === c.availability_checked &&
      new Date(expires).toISOString().slice(0,10) === c.availability_expires &&
      c.availability_checked <= today && today <= c.availability_expires && expires - checked <= 7 * 864e5;
  }

  function applyFilters() {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean).filter(function (w) { return !STOPWORDS[w]; });
    return DATA.filter(function (c) {
      if (kind && c.kind !== kind) return false;
      if (country && countryKey(c.country) !== country) return false;
      if (evFilter && c.evidence !== evFilter) return false;
      if (onlyMultiPlant && (!c.factories || c.factories.length <= 1)) return false;
      if (shippableOnly && !shippable(c)) return false;
      var compScore = c.completeness_score != null ? c.completeness_score : (c.research_completeness ? Math.min(100, c.research_completeness * 15) : 40);
      if (minComp > 0 && compScore < minComp) return false;
      if (type) {
        var t = c.transformer_types || {};
        var hit = /^power/i.test(type) ? t.power && t.power.__present || t.power && t.power[type.split('.')[1]] : false;
        if (!hit) {
          if (type.indexOf('.') < 0 && t[type] && t[type].__present) hit = true;
        }
        if (!hit) return false;
      }
      if (minKv > 0 && (!c.voltage || !c.voltage.num || c.voltage.num < minKv)) return false;
      if (words.length) {
        var haystack = searchText(c);
        if (!words.every(function (w) { return haystack.indexOf(w) >= 0; })) return false;
      }
      return true;
    });
  }

  function evBadge(e) { return '<span class="ev-badge ' + (EV_CLASS[e] || 'ev-unknown') + '">' + esc(EV[e] || e) + '</span>'; }

  var KIND_LABELS = {
    manufacturer: 'Transformer OEM',
    component_supplier: 'Components & Accessories',
    machinery_manufacturer: 'Machinery Maker',
    testing_laboratory: 'Testing Laboratory',
    service_repair: 'Service & Repair',
    transport_logistics: 'Transport & Logistics',
    industry_association: 'Industry Association',
    education_provider: 'Education & Training',
    buyer_procurement: 'Buyer & Utility',
    media_publication: 'Media & Journal'
  };

  var KIND_ICONS = {
    manufacturer: '⚡',
    component_supplier: '🧩',
    machinery_manufacturer: '⚙️',
    testing_laboratory: '🔬',
    service_repair: '🛠️',
    transport_logistics: '🚢',
    industry_association: '🏛️',
    education_provider: '🎓',
    buyer_procurement: '🏢',
    media_publication: '📰'
  };

  function profileUrl(c) {
    if (/^\/(?:accessories|machinery|laboratories|services|logistics)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(c.profile_url || '')) return c.profile_url;
    var slug = c.slug ? String(c.slug).replace(/^(acc|mach|lab|srv|log|asc|edu|buy|med):/, '') : '';
    if (c.kind === 'manufacturer' && slug) return '/manufacturers/' + esc(slug) + '/';
    if (c.kind === 'component_supplier') return slug ? '/accessories/' + esc(slug) + '/' : '/accessories.html';
    if (c.kind === 'machinery_manufacturer') return '/machinery.html';
    if (c.kind === 'testing_laboratory') return '/laboratories.html';
    if (c.kind === 'service_repair') return '/services.html';
    if (c.kind === 'transport_logistics') return '/logistics.html';
    if (c.kind === 'industry_association') return '/associations.html';
    if (c.kind === 'education_provider') return '/education.html';
    if (c.kind === 'buyer_procurement') return '/buyers.html';
    if (c.kind === 'media_publication') return '/media.html';
    return c.website || '#';
  }

  function availabilityMark(c) {
    if (!c || c.kind !== 'manufacturer' || !AVAIL_LABELS[c.availability]) return '';
    var slug = String(c.slug || '').trim().toLowerCase();
    var href = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? '/claim-listing/' + slug + '/' : '/claim-listing/';
    return '<span class="avail-mark" data-availability="' + esc(c.availability) + '">' +
      '<span class="avail-badge" style="display:inline-block;font-size:.62rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:2px 7px;border-radius:999px;background:rgba(245,166,35,.16);border:1px solid var(--amber);color:var(--ink)">' +
      esc(AVAIL_LABELS[c.availability]) + '</span> ' +
      '<a class="avail-source" href="' + esc(c.availability_source) + '" target="_blank" rel="noopener">Source</a> ' +
      '<span class="avail-checked">checked ' + esc(c.availability_checked) + '</span> ' +
      (c.availability_expires ? '<span>Evidence through ' + esc(c.availability_expires) + '; reconfirm before ordering.</span> ' : '') +
      (c.availability_scope ? '<span>' + esc(c.availability_scope) + (c.availability_reference ? ' · ' + esc(c.availability_reference) : '') + (c.availability_location ? ' · ' + esc(c.availability_location) : '') + '</span> ' : '') +
      '<span class="avail-claim">Seller: <a class="avail-claim-link" href="' + esc(href) + '">claim this listing</a>. ' +
      esc(AVAIL_PRICES) + '</span></span>';
  }

  function cardHtml(c) {
    var selected = compare[c.id];
    var compScore = c.completeness_score != null ? c.completeness_score : (c.research_completeness ? Math.min(100, c.research_completeness * 15) : 40);
    var compClass = compScore >= 70 ? 'kg-comp-high' : (compScore >= 45 ? 'kg-comp-mid' : 'kg-comp-low');
    var isUhv = c.voltage && c.voltage.num && c.voltage.num >= 765;
    var isEhv = c.voltage && c.voltage.num && c.voltage.num >= 400 && !isUhv;

    var specsHtml = [];
    if (c.voltage && c.voltage.value) {
      specsHtml.push('<span class="kg-spec-pill ' + (isUhv ? 'uhv' : (isEhv ? 'ehv' : '')) + '">⚡ ' + esc(c.voltage.value) + (isUhv ? ' UHV' : (isEhv ? ' EHV' : '')) + '</span>');
    }
    if (c.mva && c.mva.value) {
      specsHtml.push('<span class="kg-spec-pill">📦 ' + esc(c.mva.value) + '</span>');
    }
    if (c.factories && c.factories.length) {
      specsHtml.push('<span class="kg-spec-pill fac">🏭 ' + c.factories.length + ' Plant' + (c.factories.length !== 1 ? 's' : '') + '</span>');
    }
    if (c.certs && c.certs.length) {
      specsHtml.push('<span class="kg-spec-pill">📜 ' + esc(c.certs.slice(0, 2).join(', ')) + '</span>');
    }

    var kindIcon = KIND_ICONS[c.kind] || '🏢';
    var kindText = KIND_LABELS[c.kind] || c.kind;

    var flagged = shippable(c);
    return '<div class="kg-card"' + (flagged ? ' data-shippable="1" data-availability="' + esc(c.availability) + '"' : '') + ' data-id="' + esc(c.id) + '">' +
      '<div class="kg-card-check">' +
        '<input type="checkbox" aria-label="Compare ' + esc(c.name) + '" data-cmp="' + esc(c.id) + '"' + (selected ? ' checked' : '') + '>' +
      '</div>' +
      '<div class="kg-card-main">' +
        '<div class="kg-card-head">' +
          '<span class="kg-title-wrap">' +
          '<a class="kg-card-title" href="' + profileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '" data-track-kind="' + esc(c.kind) + '" data-track-country="' + esc(c.country) + '">' + esc(c.name) + '</a>' +
          ((typeof TPEventBadges !== 'undefined' && TPEventBadges.htmlFor) ? TPEventBadges.htmlFor({ slug: c.slug, name: c.name }) : '') +
          '</span>' +
          '<span class="kg-card-loc">' + esc(c.country) + (c.region ? ' · ' + esc(c.region) : '') + '</span>' +
          '<span class="dir-tag" style="background:rgba(245,166,35,.12);border-color:var(--amber);color:var(--text);font-weight:700">' + kindIcon + ' ' + esc(kindText) + '</span>' +
          evBadge(c.evidence) +
          availabilityMark(c) +
        '</div>' +
        (specsHtml.length ? '<div class="kg-card-specs">' + specsHtml.join('') + '</div>' : '') +
        '<div class="dir-tags">' + (c.capability_labels || []).slice(0, 6).map(function (l) { return '<span class="dir-tag">' + esc(l) + '</span>'; }).join('') + '</div>' +
        '<div class="kg-comp-wrapper">' +
          '<span>Completeness: <b>' + compScore + '%</b></span>' +
          '<span class="kg-comp-bar"><span class="kg-comp-fill ' + compClass + '" style="width:' + compScore + '%"></span></span>' +
          '<span style="font-size:.72rem;color:var(--muted)">· Provenance: ' + esc(c.sources && c.sources.capability_source || c.provenance_type || 'Not stated') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="kg-card-actions">' +
        '<a class="btn btn-amber btn-sm" href="/rfq.html?company=' + encodeURIComponent(c.name) + '" data-track="rfq_started_directory" data-track-entity="' + esc(c.name) + '">RFQ</a>' +
        '<a class="btn btn-outline btn-sm" href="' + profileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '">Profile →</a>' +
        (c.website ? '<a class="btn btn-outline btn-sm" href="' + esc(c.website) + '" target="_blank" rel="noopener" style="font-size:.72rem" data-track="official_website_click" data-track-entity="' + esc(c.name) + '">Site ↗</a>' : '') +
        claimListingLink(c) +
      '</div>' +
    '</div>';
  }

  function resultPage(hits) {
    var pages = Math.max(1, Math.ceil(hits.length / PAGE_SIZE));
    pageNumber = Math.max(1, Math.min(pageNumber, pages));
    var start = (pageNumber - 1) * PAGE_SIZE;
    return { pages: pages, start: start, end: Math.min(start + PAGE_SIZE, hits.length) };
  }

  function renderResults(hits) {
    var p = resultPage(hits);
    var countEl = root.querySelector('.dir-results-status');
    var list = root.querySelector('.dir-list');
    var fallback = root.querySelector('.dir-more-note');
    if (fallback) fallback.remove();
    if (countEl) {
      var label = hits.length ? 'Showing ' + (p.start + 1) + '–' + p.end + ' of ' + hits.length + ' matches' : 'No matches';
      if (countEl.textContent !== label) countEl.textContent = label;
    }
    list.innerHTML = hits.length ? hits.slice(p.start, p.end).map(cardHtml).join('') :
      '<div class="card" style="text-align:center;padding:40px;color:var(--muted)"><h3>No matching entities found</h3><p style="margin:8px 0">Try relaxing your search terms or clearing the voltage/evidence filters.</p><button type="button" id="btnResetEmpty" class="btn btn-amber btn-sm">Clear All Filters</button></div>';
    var controls = '<button type="button" class="btn btn-outline btn-sm" data-result-step="-1"' + (pageNumber === 1 ? ' disabled' : '') + '>Previous results</button>' +
      '<span>Page ' + pageNumber + ' of ' + p.pages + '</span>' +
      '<button type="button" class="btn btn-outline btn-sm" data-result-step="1"' + (pageNumber === p.pages ? ' disabled' : '') + '>Next results</button>';
    ['above', 'below'].forEach(function (position) {
      var pager = root.querySelector('.dir-pager-' + position);
      if (!pager) {
        pager = document.createElement('nav');
        pager.className = 'dir-pager dir-pager-' + position;
        pager.setAttribute('aria-label', 'Directory result pages ' + position + ' the list');
        list.parentNode.insertBefore(pager, position === 'above' ? list : list.nextSibling);
      }
      pager.hidden = p.pages < 2;
      pager.innerHTML = p.pages < 2 ? '' : controls;
    });
  }

  function render(preservePage) {
    if (!root) return;
    if (preservePage !== true) pageNumber = 1;
    var hits = applyFilters();
    var facets = { countries: {}, kinds: {} };
    DATA.forEach(function (c) {
      var countryName = countryKey(c.country);
      facets.countries[countryName] = (facets.countries[countryName] || 0) + 1;
      facets.kinds[c.kind] = (facets.kinds[c.kind] || 0) + 1;
    });
    var countries = Object.keys(facets.countries).sort(compareCountries);

    var typeOpts = ['power', 'distribution', 'dry_type', 'special'];
    var typSel = '<option value="">All Transformer Types</option>' + typeOpts.map(function (t) {
      return '<option value="' + t + '"' + (type === t ? ' selected' : '') + '>' + t.replace(/_/g, ' ').replace(/^./, function (ch) { return ch.toUpperCase(); }) + '</option>';
    }).join('');

    var tabsConfig = [
      { key: '', label: '🌐 All Ecosystem', count: DATA.length },
      { key: 'manufacturer', label: '⚡ Manufacturers', count: (typeof STATS.manufacturers === 'number' ? STATS.manufacturers : (facets.kinds.manufacturer || 0)), headline: manufacturerHeadline() },
      { key: 'component_supplier', label: '🧩 Components & Materials', count: facets.kinds.component_supplier || 0 },
      { key: 'service_repair', label: '🛠️ Service & Repair', count: facets.kinds.service_repair || 0 },
      { key: 'transport_logistics', label: '🚢 Logistics', count: facets.kinds.transport_logistics || 0 },
      { key: 'testing_laboratory', label: '🔬 Testing Labs', count: facets.kinds.testing_laboratory || 0 },
      { key: 'machinery_manufacturer', label: '⚙️ Machinery', count: facets.kinds.machinery_manufacturer || 0 },
      { key: 'industry_association', label: '🏛️ Associations', count: facets.kinds.industry_association || 0 },
      { key: 'education_provider', label: '🎓 Education', count: facets.kinds.education_provider || 0 },
      { key: 'buyer_procurement', label: '🏢 Buyers', count: facets.kinds.buyer_procurement || 0 },
      { key: 'media_publication', label: '📰 Media', count: facets.kinds.media_publication || 0 }
    ].filter(function (t) { return t.key === '' || t.count > 0; });

    var existingControls = root.querySelector('.dir-controls');
    if (existingControls) {
      // Update quick pill states
      var pills = root.querySelectorAll('.kg-quick-pill');
      pills.forEach(function (p) {
        if (p.hasAttribute('data-set-minkv')) {
          var v = parseInt(p.getAttribute('data-set-minkv'), 10);
          p.classList.toggle('on', minKv === v);
        } else if (p.getAttribute('data-toggle') === 'multiPlant') {
          p.classList.toggle('on', !!onlyMultiPlant);
        } else if (p.getAttribute('data-toggle') === 'shippable') {
          p.classList.toggle('on', !!shippableOnly);
        } else if (p.hasAttribute('data-set-ev')) {
          p.classList.toggle('on', evFilter === p.getAttribute('data-set-ev'));
        } else if (p.hasAttribute('data-set-mincomp')) {
          p.classList.toggle('on', minComp === parseInt(p.getAttribute('data-set-mincomp'), 10));
        }
      });

      // Update ecosystem tabs
      var tabBtns = root.querySelectorAll('.kg-tab-btn');
      tabBtns.forEach(function (tb) {
        tb.classList.toggle('active', tb.getAttribute('data-set-kind') === kind);
      });

      // Update input and select values only if out of sync and not currently focused
      var elQ = document.getElementById('dirQ');
      if (elQ && document.activeElement !== elQ && elQ.value !== q) elQ.value = q;
      var elC = document.getElementById('dirCountry');
      if (elC && document.activeElement !== elC) {
        if (elC.options.length !== countries.length + 1) {
          elC.innerHTML = '<option value="">All Countries (' + countries.length + ')</option>' + countries.map(function (cc) {
            return '<option value="' + esc(cc) + '"' + (country === cc ? ' selected' : '') + '>' + esc(cc) + ' (' + facets.countries[cc] + ')</option>';
          }).join('');
        } else if (elC.value !== country) elC.value = country;
      }
      var elT = document.getElementById('dirType');
      if (elT && document.activeElement !== elT && elT.value !== type) elT.value = type;
      var elK = document.getElementById('dirKv');
      if (elK && document.activeElement !== elK && elK.value !== String(minKv)) elK.value = String(minKv);
      var elE = document.getElementById('dirEv');
      if (elE && document.activeElement !== elE && elE.value !== evFilter) elE.value = evFilter;

      renderResults(hits);

      if (!wired) { wire(); wired = true; }
      renderCompare();
      renderCmpDock();
      return;
    }

    var tabsHtml = tabsConfig.map(function (t) {
      var badge = t.key === 'manufacturer' ? (t.headline || manufacturerHeadline()) : t.count;
      return '<button class="kg-tab-btn ' + (kind === t.key ? 'active' : '') + '" data-set-kind="' + esc(t.key) + '">' + t.label + ' <span class="badge-cnt">' + badge + '</span></button>';
    }).join('');

    var coverage = '<details class="kg-hero-banner"><summary>Directory coverage and evidence</summary>' +
        '<p style="color:#b8c4d4;font-size:.95rem;margin:0;max-width:840px;line-height:1.5">An interconnected, sourced database connecting power and distribution transformer OEMs, component &amp; material suppliers, service contractors, heavy transport, testing laboratories, associations, training academies, and buyers. <b>Factual evidence, sourced records, zero subjective rankings.</b></p>' +
        dataAsOfHtml(STATS.updated) +
        '<div class="kg-kpi-grid">' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="manufacturersPublicLabel">' + manufacturerHeadline() + '</div><div class="kg-kpi-lbl">Manufacturers</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="factories">' + kpiValue(STATS.factories) + '</div><div class="kg-kpi-lbl">Sourced plants</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="capabilities">' + kpiValue(STATS.capabilities) + '</div><div class="kg-kpi-lbl">Capabilities</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="manufacturingCountries">' + kpiValue(STATS.manufacturingCountries) + '</div><div class="kg-kpi-lbl">Countries</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="indexedEntities">' + kpiValue(STATS.indexedEntities) + '</div><div class="kg-kpi-lbl">Indexed entities</div></div>' +
        '</div>' +
      '</details>';

    root.innerHTML =
      // Ecosystem Tab Navigation
      '<div class="kg-tabs-bar" style="overflow-x:auto;white-space:nowrap;padding-bottom:6px">' +
        tabsHtml +
      '</div>' +

      // Main search & dropdown filter bar
      '<div class="dir-controls">' +
        '<input id="dirQ" type="search" aria-label="Search the supplier directory" placeholder="Company, product or capability (e.g. pressboard, OLTC, 400 kV)" value="' + esc(q) + '">' +
        '<select id="dirCountry" aria-label="Filter by country"><option value="">All Countries (' + countries.length + ')</option>' + countries.map(function (cc) { return '<option value="' + esc(cc) + '"' + (country === cc ? ' selected' : '') + '>' + esc(cc) + ' (' + facets.countries[cc] + ')</option>'; }).join('') + '</select>' +
        '<select id="dirType" aria-label="Filter by transformer type">' + typSel + '</select>' +
        '<select id="dirKv" aria-label="Filter by minimum voltage class"><option value="0">Any Voltage Class</option><option value="110"' + (minKv===110?' selected':'') + '>110 kV+ (HV)</option><option value="220"' + (minKv===220?' selected':'') + '>220 kV+ (HV)</option><option value="400"' + (minKv===400?' selected':'') + '>400 kV+ (EHV)</option><option value="765"' + (minKv===765?' selected':'') + '>765 kV+ (UHV)</option></select>' +
        '<select id="dirEv" aria-label="Filter by evidence level"><option value="">Any Evidence Level</option><option value="CONFIRMED"' + (evFilter==='CONFIRMED'?' selected':'') + '>Confirmed</option><option value="COMPANY_REPORTED"' + (evFilter==='COMPANY_REPORTED'?' selected':'') + '>Company Reported</option><option value="INFERRED"' + (evFilter==='INFERRED'?' selected':'') + '>Inferred</option><option value="UNKNOWN"' + (evFilter==='UNKNOWN'?' selected':'') + '>Unknown</option></select>' +
        '<button id="dirClear" class="btn btn-outline btn-sm">Reset</button>' +
      '</div>' +

      // Quick filter pills
      '<div class="kg-quick-bar">' +
        '<span class="kg-quick-lbl">Quick Filters:</span>' +
        '<button class="kg-quick-pill ' + (minKv === 400 ? 'on' : '') + '" data-set-minkv="400">⚡ ≥400 kV (EHV)</button>' +
        '<button class="kg-quick-pill ' + (minKv === 765 ? 'on' : '') + '" data-set-minkv="765">⚡ 765 kV (UHV)</button>' +
        '<button class="kg-quick-pill ' + (onlyMultiPlant ? 'on' : '') + '" data-toggle="multiPlant">🏭 Multi-Plant OEMs</button>' +
        '<button class="kg-quick-pill ' + (shippableOnly ? 'on' : '') + '" data-toggle="shippable">Shippable units</button>' +
        '<button class="kg-quick-pill ' + (evFilter === 'CONFIRMED' ? 'on' : '') + '" data-set-ev="CONFIRMED">✅ Confirmed Evidence</button>' +
        '<button class="kg-quick-pill ' + (minComp === 70 ? 'on' : '') + '" data-set-mincomp="70">⭐ ≥70% Profile Completeness</button>' +
      '</div>' +

      '<div class="dir-count" style="display:flex;justify-content:space-between;align-items:center;color:var(--muted);font-size:.85rem;margin:14px 0 10px">' +
        '<span class="dir-results-status" role="status" tabindex="-1" aria-live="polite" aria-atomic="true"></span>' +
        '<span style="font-size:.8rem;color:var(--accent);font-weight:600">Tip: Select up to 5 entities to compare side-by-side</span>' +
      '</div>' +

      '<p id="dirCompareStatus" class="dir-compare-status" role="status"></p><div id="dirCompare" class="dir-compare"></div>' +
      '<div class="dir-list"></div>' +
      '<div class="dir-note" style="font-size:.78rem;color:var(--muted);margin-top:20px;line-height:1.6;border-top:1px solid var(--border);padding-top:14px">Capability evidence is independent of commercial/paid status. <b>Potentially relevant</b> does not mean technically qualified — verify with the manufacturer before a commercial decision. UNKNOWN is shown rather than guessed.</div>' +

      coverage +
      // Floating bottom comparison dock
      '<div id="tpCmpDock" class="tp-cmp-dock"></div>';

    renderResults(hits);
    renderCompare();
    renderCmpDock();
    wire();
    wired = true;
  }

  function renderCmpDock() {
    var dock = document.getElementById('tpCmpDock');
    if (!dock) return;
    var ids = Object.keys(compare).filter(function (k) { return compare[k]; }).slice(0, 5);
    if (!ids.length) {
      dock.className = 'tp-cmp-dock';
      dock.innerHTML = '';
      return;
    }
    var rows = ids.map(function (id) { return DATA.find(function (c) { return c.id === id; }); }).filter(Boolean);
    dock.className = 'tp-cmp-dock visible';
    var chips = rows.map(function (c) {
      return '<span class="tp-cmp-dock-chip">' + esc(c.name.slice(0, 22)) + '</span>';
    }).join('');

    var mSlugs = rows.map(function (c) { return c.slug; }).filter(Boolean);
    var compareLink = mSlugs.length ? '/compare.html?m=' + mSlugs.join(',') : '#dirCompare';

    dock.innerHTML =
      '<div class="tp-cmp-dock-info">⚖️ <b>' + rows.length + ' of 5</b> selected for comparison</div>' +
      '<div class="tp-cmp-dock-chips">' + chips + '</div>' +
      '<div class="tp-cmp-dock-actions">' +
        (rows.length >= 2
          ? '<a class="btn btn-amber btn-sm" href="' + esc(compareLink) + '" id="btnDockCompare">Compare Side-by-Side →</a>'
          : '<span style="font-size:.76rem;color:#cbd5e1">Pick 1 more to compare</span>') +
        '<button class="btn btn-outline btn-sm" id="btnDockClear" style="color:#fff;border-color:rgba(255,255,255,.3)">Clear</button>' +
      '</div>';

    var btnClear = document.getElementById('btnDockClear');
    if (btnClear) btnClear.addEventListener('click', function () {
      compare = {};
      render(true);
    });
  }

  function renderCompare() {
    var box = document.getElementById('dirCompare');
    if (!box) return;
    var ids = Object.keys(compare).filter(function (k) { return compare[k]; }).slice(0, 5);
    if (ids.length < 2) { box.innerHTML = ''; return; }
    var rows = ids.map(function (id) { return DATA.find(function (c) { return c.id === id; }); }).filter(Boolean);
    box.innerHTML =
      '<div class="dir-cmp-banner" style="background:rgba(245,166,35,.08);border:1px solid var(--amber);border-radius:12px;padding:14px 18px;margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">' +
          '<div><b style="color:var(--text);font-size:1.02rem">⚖️ Technical Knowledge Graph Comparison</b> — Comparing ' + rows.length + ' entities across recorded fields and their evidence labels</div>' +
          '<div style="display:flex;gap:6px">' +
            '<a class="btn btn-amber btn-sm" href="/compare.html?m=' + rows.map(function(c){return c.slug;}).filter(Boolean).join(',') + '">Open Full Page Comparison ↗</a>' +
            '<button class="btn btn-outline btn-sm" id="btnCloseCmp">Close</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="table-wrap" style="background:var(--card);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);margin-bottom:20px">' +
        '<table><thead><tr>' +
        '<th style="width:180px;background:var(--navy);color:#fff">Field</th>' + rows.map(function (c) { return '<th style="background:var(--navy);color:#fff">' + esc(c.name.slice(0, 32)) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        '<tr><td>Entity Classification</td>' + rows.map(function (c) { return '<td><span class="dir-tag" style="font-weight:700">' + (KIND_ICONS[c.kind]||'') + ' ' + esc(KIND_LABELS[c.kind] || c.kind) + '</span></td>'; }).join('') + '</tr>' +
        '<tr><td>Country / Location</td>' + rows.map(function (c) { return '<td>' + esc(c.country) + (c.region ? ' (' + esc(c.region) + ')' : '') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Reported Max Voltage</td>' + rows.map(function (c) { return '<td>' + evBadge(c.capability_evidence && c.capability_evidence.voltage) + ' <b>' + esc(c.voltage && c.voltage.value || '—') + '</b></td>'; }).join('') + '</tr>' +
        '<tr><td>Reported Power / Rating</td>' + rows.map(function (c) { return '<td>' + evBadge(c.capability_evidence && c.capability_evidence.mva) + ' <b>' + esc(c.mva && c.mva.value || '—') + '</b></td>'; }).join('') + '</tr>' +
        '<tr><td>Capabilities / Products</td>' + rows.map(function (c) { return '<td>' + (c.capability_labels || []).slice(0, 5).join(', ') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Documented Standards</td>' + rows.map(function (c) { return '<td>' + esc((c.certs || []).join(', ') || '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Manufacturing Facilities</td>' + rows.map(function (c) { return '<td>🏭 ' + c.factories.length + ' recorded plant(s)</td>'; }).join('') + '</tr>' +
        '<tr><td>Availability evidence</td>' + rows.map(function (c) { return '<td>' + esc(AVAIL_LABELS[c.availability] || '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Profile Completeness</td>' + rows.map(function (c) {
          var score = (c.completeness_score != null ? c.completeness_score : (c.research_completeness ? Math.min(100, c.research_completeness * 15) : 40));
          return '<td><b>' + score + '%</b> (' + esc(c.provenance_type || 'Not stated') + ')</td>';
        }).join('') + '</tr>' +
        '<tr><td>Direct Action</td>' + rows.map(function (c) { return '<td><a class="btn btn-amber btn-sm" href="/rfq.html?company=' + encodeURIComponent(c.name) + '">Submit RFQ</a></td>'; }).join('') + '</tr>' +
        '</tbody></table>' +
      '</div>';

    var btnClose = document.getElementById('btnCloseCmp');
    if (btnClose) btnClose.addEventListener('click', function () {
      box.innerHTML = '';
    });
  }

  function wire() {
    var elQ = document.getElementById('dirQ');
    var set = function (node, fn) { if (node) node.addEventListener('change', fn); };
    if (elQ) elQ.addEventListener('input', function () { q = elQ.value; render(); });
    set(document.getElementById('dirCountry'), function (e) { country = e.target.value; render(); });
    set(document.getElementById('dirType'), function (e) { type = e.target.value; render(); });
    set(document.getElementById('dirKv'), function (e) { minKv = parseInt(e.target.value, 10) || 0; render(); });
    set(document.getElementById('dirEv'), function (e) { evFilter = e.target.value; render(); });

    var clr = document.getElementById('dirClear');
    function resetFilters() {
      q = ''; kind = ''; country = ''; type = ''; minKv = 0; evFilter = ''; onlyMultiPlant = false; shippableOnly = false; minComp = 0;
      var elQ = document.getElementById('dirQ'); if (elQ) elQ.value = '';
      var elC = document.getElementById('dirCountry'); if (elC) elC.value = '';
      var elT = document.getElementById('dirType'); if (elT) elT.value = '';
      var elK = document.getElementById('dirKv'); if (elK) elK.value = '0';
      var elE = document.getElementById('dirEv'); if (elE) elE.value = '';
      render();
      if (elQ) elQ.focus();
    }
    if (clr) clr.addEventListener('click', resetFilters);

    // Wire ecosystem tab buttons
    var tabs = root.querySelectorAll('[data-set-kind]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        kind = tab.getAttribute('data-set-kind');
        render();
      });
    });

    // Wire quick filter pills
    var kvPills = root.querySelectorAll('[data-set-minkv]');
    kvPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var v = parseInt(p.getAttribute('data-set-minkv'), 10);
        minKv = (minKv === v) ? 0 : v;
        render();
      });
    });

    var compPills = root.querySelectorAll('[data-set-mincomp]');
    compPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var c = parseInt(p.getAttribute('data-set-mincomp'), 10);
        minComp = (minComp === c) ? 0 : c;
        render();
      });
    });

    var evPills = root.querySelectorAll('[data-set-ev]');
    evPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var e = p.getAttribute('data-set-ev');
        evFilter = (evFilter === e) ? '' : e;
        render();
      });
    });

    var togglePills = root.querySelectorAll('[data-toggle="multiPlant"]');
    togglePills.forEach(function (p) {
      p.addEventListener('click', function () {
        onlyMultiPlant = !onlyMultiPlant;
        render();
      });
    });

    var shipPills = root.querySelectorAll('[data-toggle="shippable"]');
    shipPills.forEach(function (p) {
      p.addEventListener('click', function () {
        shippableOnly = !shippableOnly;
        render();
      });
    });

    // Wire comparison checkboxes & analytics tracking
    root.addEventListener('change', function (e) {
      var t = e.target.getAttribute && e.target.getAttribute('data-cmp');
      if (t) {
        var msg = document.getElementById('dirCompareStatus');
        if (e.target.checked && !compare[t] && Object.keys(compare).filter(function (id) { return compare[id]; }).length >= 5) {
          e.target.checked = false;
          if (msg) msg.textContent = 'You can compare up to 5 suppliers. Remove one before adding another.';
          return;
        }
        if (msg) msg.textContent = '';
        compare[t] = e.target.checked;
        logDirActivity('compare', { entity: t, checked: e.target.checked });
        if (window.TP_EVENT) window.TP_EVENT('compare_selected', { entity: t, checked: e.target.checked });
        renderCompare();
        renderCmpDock();
      }
    });

    root.addEventListener('click', function (e) {
      var action = e.target.closest ? e.target.closest('#btnResetEmpty,[data-result-step]') : null;
      if (action) {
        if (action.id === 'btnResetEmpty') resetFilters();
        else if (!action.disabled) {
          pageNumber += Number(action.getAttribute('data-result-step'));
          render(true);
          root.querySelector('.dir-results-status').focus();
        }
        return;
      }
      var a = e.target.closest ? e.target.closest('a[data-track]') : null;
      if (a) {
        var trk = a.getAttribute('data-track');
        var ent = a.getAttribute('data-track-entity');
        var cnt = a.getAttribute('data-track-country');
        if (trk === 'directory_profile_click') logDirActivity('profile_click', { entity: ent, country: cnt });
        else if (trk === 'official_website_click') logDirActivity('website_click', { entity: ent });
        else if (trk === 'rfq_started_directory') logDirActivity('rfq', { entity: ent });
      }
    });
  }

  function logDirActivity(action, meta) {
    try {
      var raw = localStorage.getItem('tp_dir_analytics');
      var log = raw ? JSON.parse(raw) : { searches: 0, profile_views: 0, comparisons: 0, website_clicks: 0, rfq_starts: 0, last_activity: null, countries: {} };
      if (action === 'search') log.searches++;
      else if (action === 'profile_click') log.profile_views++;
      else if (action === 'compare') log.comparisons++;
      else if (action === 'website_click') log.website_clicks++;
      else if (action === 'rfq') log.rfq_starts++;
      if (meta && meta.country) log.countries[meta.country] = (log.countries[meta.country] || 0) + 1;
      log.last_activity = new Date().toISOString();
      localStorage.setItem('tp_dir_analytics', JSON.stringify(log));
    } catch (e) {}
  }

  load();
})();
