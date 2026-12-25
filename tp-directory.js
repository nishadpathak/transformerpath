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
  var UNKNOWN_COUNTRY = 'Country not recorded';
  function countryKey(country) {
    var s = String(country || '').replace(/\s+/g, ' ').trim();
    if (!s || /^[-–—]+$/.test(s) || /^(?:unknown|not stated|n\/a|country not recorded)$/i.test(s)) return UNKNOWN_COUNTRY;
    var map = { gcc: 'GCC', 'gulf cooperation council': 'GCC', 'united states': 'USA', 'united states of america': 'USA', usa: 'USA', turkey: 'Türkiye', turkiye: 'Türkiye', 'türkiye': 'Türkiye', 'united arab emirates': 'UAE', uae: 'UAE', 'czech republic': 'Czechia', czechia: 'Czechia' };
    return Object.prototype.hasOwnProperty.call(map, s.toLowerCase()) ? map[s.toLowerCase()] : s;
  }
  function isCountry(name) { return name !== UNKNOWN_COUNTRY && name !== 'GCC'; }
  function isRepairCrossListing(c) { return c.sourcing_on_hold !== true && !!c.repair_scope; }
  function coverage(list) {
    var kinds = Object.create(null), countries = Object.create(null), makerCountries = new Set();
    list.forEach(function (c) {
      var country = countryKey(c.country);
      countries[country] = (countries[country] || 0) + 1;
      kinds[c.kind] = (kinds[c.kind] || 0) + 1;
      if (c.kind === 'manufacturer' && isCountry(country)) makerCountries.add(country);
      if (c.kind !== 'service_repair' && isRepairCrossListing(c)) kinds.service_repair = (kinds.service_repair || 0) + 1;
    });
    return { kinds: kinds, countries: countries, stats: {
      countries: Object.keys(countries).filter(isCountry).length,
      manufacturerCountries: makerCountries.size,
      indexedEntities: list.length,
      manufacturers: publicCountLabel(kinds.manufacturer || 0),
      component_supplier: kinds.component_supplier || 0,
      machinery_manufacturer: kinds.machinery_manufacturer || 0,
      testing_laboratory: kinds.testing_laboratory || 0,
      service_repair: kinds.service_repair || 0,
      transport_logistics: kinds.transport_logistics || 0,
      industry_association: kinds.industry_association || 0
    }};
  }
  function sourceHtml(c) {
    var source = String(c.sources && c.sources.capability_source || '').trim();
    if (/^https?:/i.test(source)) {
      try {
        var url = /^https?:\/\/\S+$/i.test(source) && new URL(source);
        if (url && (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname && !url.username && !url.password) {
          return '<a href="' + esc(url.href) + '" target="_blank" rel="noopener">Capability source</a>';
        }
      } catch (e) { /* Invalid URL: use the known provenance label instead. */ }
      source = '';
    }
    var labels = {
      OFFICIAL_SOURCE: 'Official source', MANUFACTURER_SUPPLIED: 'Manufacturer supplied',
      TRANSFORMERPATH_RESEARCHED: 'TransformerPath researched', PUBLIC_SOURCE: 'Public source',
      ESTIMATED: 'Estimated'
    };
    source = source || c.provenance_type || '';
    return esc(Object.prototype.hasOwnProperty.call(labels, source) ? labels[source] : source || 'Not stated');
  }

  // The build and browser use the same scope and provenance rules.
  if (typeof module === 'object' && module.exports) {
    module.exports = { coverage: coverage, countryKey: countryKey, isCountry: isCountry, sourceHtml: sourceHtml, UNKNOWN_COUNTRY: UNKNOWN_COUNTRY };
    return;
  }

  var root = document.getElementById('directoryRoot');
  var DATA = null;
  var countriesByKey = Object.create(null);
  var countryFacets = Object.create(null);
  var kindFacets = Object.create(null);
  var dirStats = {};
  var countryHtml = '';
  var searchable = new WeakMap();

  function listValues(value) {
    return (Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[;,]/) : [])
      .filter(function (v) { return typeof v === 'string' && v.trim(); })
      .map(function (v) { return v.trim(); });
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
    return dirStats.manufacturers || '—';
  }

  function kpiValue(value) {
    return typeof value === 'number' ? value : '—';
  }

  function fetchJson(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error('Directory data unavailable');
      return response.json();
    });
  }

  function load() {
    if (!root) return;
    readFilterUrl();
    var priorQ = root.querySelector('#dirQ');
    if (priorQ && priorQ.value && !q) q = priorQ.value;
    if (priorQ) {
      priorQ.value = q;
      wire();
      wired = true;
    }
    window.addEventListener('popstate', function () {
      readFilterUrl();
      render();
    });
    if (q) {
      var status = root.querySelector('.dir-results-status');
      if (status) status.textContent = 'Loading searchable directory records…';
    }
    fetchJson('/data/directory-index.json').then(function (j) {
      if (!j || !Array.isArray(j.companies)) throw new Error('Invalid directory index');
      DATA = j.companies.filter(function (c) { return c && typeof c === 'object'; });
      var view = coverage(DATA);
      countryFacets = view.countries;
      kindFacets = view.kinds;
      dirStats = view.stats;
      Object.keys(countryFacets).forEach(function (cc) { countriesByKey[cc.toLowerCase()] = cc; });
      document.querySelectorAll('[data-directory-stat]').forEach(function (el) {
        var value = dirStats[el.getAttribute('data-directory-stat')];
        if (value != null) el.textContent = value;
      });
      countryHtml = countryOptions();
      render();
    }).catch(function () {
      DATA = null;
      var status = root.querySelector('.dir-results-status');
      if (!status) {
        status = document.createElement('p');
        status.className = 'dir-results-status';
        status.setAttribute('role', 'status');
        root.prepend(status);
      }
      status.textContent = 'Search is unavailable. Any listings below are the unfiltered directory preview. Refresh to try again.';
    });
    // Optional counts and availability never delay basic search.
    fetchJson('/data/site-stats.json').then(function (j) {
      STATS = j || {};
      if (DATA) render(true);
    }).catch(function () {});
    fetchJson('/data/company-availability.json').then(function (j) {
      var rows = j && Array.isArray(j.companies) ? j.companies : [];
      rows.forEach(function (row) {
        if (!row || !AVAIL_LABELS[row.availability]) return;
        if (!/^https:\/\/\S+$/.test(String(row.availability_source || ''))) return;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(row.availability_checked || ''))) return;
        AVAIL[String(row.slug || '').trim().toLowerCase()] = row;
      });
      if (DATA) render(true);
    }).catch(function () {});
  }

  function availabilityFor(c) {
    if (c.kind !== 'manufacturer' || c.sourcing_on_hold === true) return null;
    return AVAIL[String(c.slug || '').trim().toLowerCase()] || null;
  }

  function normalizeSearch(value) {
    return String(value == null ? '' : value).normalize('NFKD')
      .replace(/\p{M}+/gu, '').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/(\d)\s*(kva|mva|kv)\b/g, '$1 $2')
      .replace(/\b(pad|pole)\s*mount(?:ed|ing)?\b/g, '$1 mount').trim();
  }

  function searchText(c) {
    var cached = searchable.get(c);
    if (cached !== undefined) return cached;
    var types = [];
    ['power', 'distribution', 'dry_type', 'special'].forEach(function (t) {
      var group = c.transformer_types && c.transformer_types[t] || {};
      Object.keys(group).forEach(function (k) { if (k !== '__present' && group[k]) types.push(k); });
    });
    var fac = (Array.isArray(c.factories) ? c.factories : []).filter(Boolean)
      .map(function (f) { return [f.city, f.country].join(' '); }).join(' ');
    var recordText = normalizeSearch([
      c.name, c.country, c.region, c.headquarters, countryKey(c.country),
      listValues(c.product_codes).join(' '), listValues(c.capability_labels).join(' '),
      types.join(' '), c.voltage && c.voltage.value, c.mva && c.mva.value,
      listValues(c.certs).join(' '), fac
    ].join(' '));
    cached = ' ' + recordText + ' ';
    searchable.set(c, cached);
    return cached;
  }

  // ── State ────────────────────────────────────────────────────────────────
  var q = '', kind = '', country = '', type = '', minKv = 0, evFilter = '', onlyMultiPlant = false, minComp = 0, shippableOnly = false, slotsOnly = false, programmeOnly = false;
  var AVAIL = Object.create(null);
  var AVAIL_LABELS = { available_now: 'Available now', remanufactured: 'Remanufactured', in_stock: 'In stock' };
  var AVAIL_PRICES = 'Featured $299/yr, Featured + Verified $699/yr, Component Sponsor $199/mo.';
  var wired = false;
  var PAGE_SIZE = 60, pageNumber = 1;
  var compare = {}; // id -> true

  var STOPWORDS = Object.assign(Object.create(null), { manufacturer:1, manufacturers:1, supplier:1, suppliers:1, company:1, companies:1, transformer:1, transformers:1, factory:1, factories:1, for:1, the:1, a:1, an:1, and:1, make:1, makers:1, of:1, in:1, with:1, need:1 });

  var FILTER_KEYS = ['q', 'kind', 'country', 'type', 'minKv', 'evidence', 'multiPlant', 'shippable', 'slots', 'minComp', 'programme'];
  var TYPE_OPTIONS = ['power', 'distribution', 'dry_type', 'special'];
  var VOLTAGE_OPTIONS = ['110', '220', '400', '765'];
  function readFilterUrl() {
    var p = new URLSearchParams(window.location.search);
    q = p.get('q') || '';
    kind = Object.prototype.hasOwnProperty.call(KIND_LABELS, p.get('kind')) ? p.get('kind') : '';
    country = p.get('country') ? countryKey(p.get('country')) : '';
    type = TYPE_OPTIONS.indexOf(p.get('type')) >= 0 ? p.get('type') : '';
    minKv = VOLTAGE_OPTIONS.indexOf(p.get('minKv')) >= 0 ? Number(p.get('minKv')) : 0;
    evFilter = Object.prototype.hasOwnProperty.call(EV, p.get('evidence')) ? p.get('evidence') : '';
    onlyMultiPlant = p.get('multiPlant') === '1';
    shippableOnly = p.get('shippable') === '1';
    slotsOnly = p.get('slots') === '1';
    minComp = p.get('minComp') === '70' ? 70 : 0;
    programmeOnly = p.get('programme') === 'energy-access-education';
  }

  function syncFilterUrl() {
    var url = new URL(window.location.href);
    var values = [q.trim(), kind, country, type, minKv, evFilter, onlyMultiPlant ? 1 : 0, shippableOnly ? 1 : 0, slotsOnly ? 1 : 0, minComp, programmeOnly ? 'energy-access-education' : ''];
    FILTER_KEYS.forEach(function (key, i) {
      if (values[i]) url.searchParams.set(key, values[i]);
      else url.searchParams.delete(key);
    });
    if (url.href !== window.location.href) {
      try { window.history.replaceState(window.history.state, '', url.href); }
      catch (e) { /* Filtering does not depend on the History API. */ }
    }
  }

  function applyFilters() {
    var normalized = normalizeSearch(q);
    var mountTerms = normalized.match(/\b(?:pad|pole) mount\b/g) || [];
    var words = normalized.split(' ').filter(Boolean);
    var primaryWords = words.filter(function (w) { return !STOPWORDS[w]; });
    words = primaryWords.length ? primaryWords : words;
    var hits = DATA.filter(function (c) {
      if (kind && c.kind !== kind && !(kind === 'service_repair' && isRepairCrossListing(c))) return false;
      if (programmeOnly && !(Array.isArray(c.programmes) && c.programmes.indexOf('energy-access-education') >= 0)) return false;
      if (country && countryKey(c.country) !== country) return false;
      if (evFilter && c.evidence !== evFilter) return false;
      if (onlyMultiPlant && (c.sourcing_on_hold === true || recordedLocationCount(c) <= 1)) return false;
      if (shippableOnly && !(c.kind === 'manufacturer' && availabilityFor(c))) return false;
      if (slotsOnly && (c.sourcing_on_hold === true || !(c.open_production_slot || (c.production_slot && /^\d{4}-\d{2}-\d{2}$/.test(String(c.production_slot.date || '')))))) return false;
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
        if (!words.every(function (w) { return haystack.indexOf(' ' + w) >= 0; })) return false;
        if (!mountTerms.every(function (term) { return haystack.indexOf(' ' + term + ' ') >= 0; })) return false;
      }
      return true;
    });
    return hits;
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
    media_publication: 'Media & Journal',
    charity_ngo: 'Charity & NGO'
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
    media_publication: '📰',
    charity_ngo: '🌍'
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
    if (c.kind === 'charity_ngo') return slug ? '/charities/' + esc(slug) + '/' : '/directory.html?programme=energy-access-education';
    return c.website || '#';
  }

  function availabilityMark(c) {
    var flag = availabilityFor(c);
    if (!flag) return '';
    var slug = String(c.slug || '').trim().toLowerCase();
    var href = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? '/claim-listing/' + slug + '/' : '/claim-listing/';
    return '<span class="avail-mark" data-availability="' + esc(flag.availability) + '">' +
      '<span class="avail-badge" style="display:inline-block;font-size:.62rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:2px 7px;border-radius:999px;background:rgba(245,166,35,.16);border:1px solid var(--amber);color:var(--ink)">' +
      esc(AVAIL_LABELS[flag.availability]) + '</span> ' +
      '<a class="avail-source" href="' + esc(flag.availability_source) + '" target="_blank" rel="noopener">Source</a> ' +
      '<span class="avail-checked">checked ' + esc(flag.availability_checked) + '</span> ' +
      '<span class="avail-claim">Seller: <a class="avail-claim-link" href="' + esc(href) + '">claim this listing</a>. ' +
      esc(AVAIL_PRICES) + '</span></span>';
  }

  function recordedLocationCount(c) {
    var seen = Object.create(null);
    (Array.isArray(c.factories) ? c.factories : []).forEach(function (f) {
      if (!f) return;
      var city = String(f.city || '').trim(), country = String(f.country || '').trim(), missing = /^(?:[-–—]+|unknown|n\/a|not stated)$/i;
      if (!city || !country || missing.test(city) || missing.test(country)) return;
      seen[(city + '|' + country).toLowerCase()] = true;
    });
    return Object.keys(seen).length;
  }

  function cardHtml(c) {
    var held = c.sourcing_on_hold === true;
    var locationCount = held ? 0 : recordedLocationCount(c);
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
    if (locationCount) {
      specsHtml.push('<span class="kg-spec-pill fac">📍 ' + locationCount + ' listed location' + (locationCount !== 1 ? 's' : '') + '</span>');
    }
    var certs = listValues(c.certs);
    if (certs.length) specsHtml.push('<span class="kg-spec-pill">📜 ' + esc(certs.slice(0, 2).join(', ')) + '</span>');

    var kindIcon = KIND_ICONS[c.kind] || '🏢';
    var kindText = KIND_LABELS[c.kind] || c.kind;

    var flag = held ? null : availabilityFor(c);
    return '<div class="kg-card"' + (flag ? ' data-shippable="1" data-availability="' + esc(flag.availability) + '"' : '') + ' data-id="' + esc(c.id) + '">' +
      '<div class="kg-card-check">' +
        '<input type="checkbox" aria-label="Compare ' + esc(c.name) + '" data-cmp="' + esc(c.id) + '"' + (selected ? ' checked' : '') + '>' +
      '</div>' +
      '<div class="kg-card-main">' +
        '<div class="kg-card-head">' +
          '<span class="kg-title-wrap">' +
          '<a class="kg-card-title" href="' + profileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '" data-track-kind="' + esc(c.kind) + '" data-track-country="' + esc(c.country) + '">' + esc(c.name) + '</a>' +
          ((typeof TPEventBadges !== 'undefined' && TPEventBadges.htmlFor) ? TPEventBadges.htmlFor({ slug: c.slug, name: c.name }) : '') +
          '</span>' +
          '<span class="kg-card-loc">' + esc(countryKey(c.country) === 'GCC' ? 'GCC region' : countryKey(c.country)) + (c.region ? ' · ' + esc(c.region) : '') + '</span>' +
          '<span class="dir-tag" style="background:rgba(245,166,35,.12);border-color:var(--amber);color:var(--text);font-weight:700">' + kindIcon + ' ' + esc(kindText) + '</span>' +
          evBadge(c.evidence) +
          ((Array.isArray(c.programmes) && c.programmes.indexOf('energy-access-education') >= 0) ? '<a class="dir-tag" data-programme="energy-access-education" href="/energy-access.html" style="background:rgba(46,160,90,.14);border-color:#2ea05a;color:var(--text);font-weight:700;text-decoration:none">🌍 Programme listing — Energy Access &amp; Education</a>' : '') +
          (held ? '<span class="dir-tag" data-sourcing-hold="1">Sourcing paused · Operating status unverified</span>' : availabilityMark(c)) +
        '</div>' +
        (!held && c.repair_scope ? '<p class="dir-repair-scope" style="font-size:.82rem;margin:6px 0"><strong>Repair · provider-reported</strong> · ' + esc(c.repair_scope.location) +
          '. ' + esc(c.repair_scope.scope) + ' <a href="' + esc(c.repair_scope.source) + '" target="_blank" rel="noopener">Provider source ↗</a></p>' : '') +
        (specsHtml.length ? '<div class="kg-card-specs">' + specsHtml.join('') + '</div>' : '') +
        '<div class="dir-tags">' + listValues(c.capability_labels).slice(0, 6).map(function (l) { return '<span class="dir-tag">' + esc(l) + '</span>'; }).join('') + '</div>' +
        '<div class="kg-comp-wrapper">' +
          '<span>Completeness: <b>' + compScore + '%</b></span>' +
          '<span class="kg-comp-bar"><span class="kg-comp-fill ' + compClass + '" style="width:' + compScore + '%"></span></span>' +
          '<span style="font-size:.72rem;color:var(--muted)">· Provenance: ' + sourceHtml(c) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="kg-card-actions">' +
        (!held ? '<a class="btn btn-amber btn-sm" href="/rfq.html?company=' + encodeURIComponent(c.name) + '" data-track="rfq_started_directory" data-track-entity="' + esc(c.name) + '" aria-label="Start an RFQ with ' + esc(c.name) + ' as a supplier preference">Start RFQ</a>' : '') +
        '<a class="btn btn-outline btn-sm" href="' + profileUrl(c) + '" data-track="directory_profile_click" data-track-entity="' + esc(c.name) + '">Profile →</a>' +
        (!held && c.website ? '<a class="btn btn-outline btn-sm" href="' + esc(c.website) + '" target="_blank" rel="noopener" style="font-size:.72rem" data-track="official_website_click" data-track-entity="' + esc(c.name) + '">Site ↗</a>' : '') +
        (held ? '' : claimListingLink(c)) +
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
      var label = hits.length === 1 ? 'Showing 1 of 1 match' :
        hits.length ? 'Showing ' + (p.start + 1) + '–' + p.end + ' of ' + hits.length + ' matches' : 'No matches';
      if (countEl.textContent !== label) countEl.textContent = label;
    }
    list.innerHTML = hits.length ? hits.slice(p.start, p.end).map(cardHtml).join('') :
      '<div class="card" style="text-align:center;padding:40px;color:var(--muted)"><h3>No matching entities found</h3><p style="margin:8px 0">Try a different company name, product or filter. No match here does not mean no supplier exists.</p><button type="button" id="btnResetEmpty" class="btn btn-amber btn-sm">Clear All Filters</button></div>';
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

  function countryOptions() {
    var names = Object.keys(countryFacets).filter(isCountry).sort(compareCountries);
    var options = '<option value="">All locations</option>';
    if (names.length) options += '<optgroup label="Countries and territories (' + names.length + ')">' + names.map(function (cc) {
      return '<option value="' + esc(cc) + '">' + esc(cc) + ' (' + countryFacets[cc] + ')</option>';
    }).join('') + '</optgroup>';
    if (countryFacets.GCC) options += '<optgroup label="Regions"><option value="GCC">GCC region (' + countryFacets.GCC + ')</option></optgroup>';
    if (countryFacets[UNKNOWN_COUNTRY]) options += '<option value="' + UNKNOWN_COUNTRY + '">' + UNKNOWN_COUNTRY + ' (' + countryFacets[UNKNOWN_COUNTRY] + ')</option>';
    return options;
  }

  function syncControl(id, value) {
    var el = document.getElementById(id);
    if (el && el.value !== value) el.value = value;
  }

  function render(preservePage) {
    if (!root || !DATA) return;
    if (preservePage !== true) pageNumber = 1;
    country = country ? countriesByKey[country.toLowerCase()] || '' : '';
    var hits = applyFilters();

    var typSel = '<option value="">All Transformer Types</option>' + TYPE_OPTIONS.map(function (t) {
      return '<option value="' + t + '"' + (type === t ? ' selected' : '') + '>' + t.replace(/_/g, ' ').replace(/^./, function (ch) { return ch.toUpperCase(); }) + '</option>';
    }).join('');

    var tabsConfig = [
      { key: '', label: '🌐 All Ecosystem', count: DATA.length },
      { key: 'manufacturer', label: '⚡ Manufacturers', count: (kindFacets.manufacturer || 0), headline: manufacturerHeadline() },
      { key: 'component_supplier', label: '🧩 Components & Materials', count: kindFacets.component_supplier || 0 },
      { key: 'service_repair', label: '🛠️ Service & Repair', count: kindFacets.service_repair || 0 },
      { key: 'transport_logistics', label: '🚢 Logistics', count: kindFacets.transport_logistics || 0 },
      { key: 'testing_laboratory', label: '🔬 Testing Labs', count: kindFacets.testing_laboratory || 0 },
      { key: 'machinery_manufacturer', label: '⚙️ Machinery', count: kindFacets.machinery_manufacturer || 0 },
      { key: 'industry_association', label: '🏛️ Associations', count: kindFacets.industry_association || 0 },
      { key: 'education_provider', label: '🎓 Education', count: kindFacets.education_provider || 0 },
      { key: 'buyer_procurement', label: '🏢 Buyers', count: kindFacets.buyer_procurement || 0 },
      { key: 'media_publication', label: '📰 Media', count: kindFacets.media_publication || 0 },
      { key: 'charity_ngo', label: '🌍 Charities & NGOs', count: kindFacets.charity_ngo || 0 }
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
        } else if (p.getAttribute('data-toggle') === 'slots') {
          p.classList.toggle('on', !!slotsOnly);
        } else if (p.getAttribute('data-toggle') === 'programme') {
          p.classList.toggle('on', !!programmeOnly);
        } else if (p.hasAttribute('data-set-ev')) {
          p.classList.toggle('on', evFilter === p.getAttribute('data-set-ev'));
        } else if (p.hasAttribute('data-set-mincomp')) {
          p.classList.toggle('on', minComp === parseInt(p.getAttribute('data-set-mincomp'), 10));
        }
        p.setAttribute('aria-pressed', String(p.classList.contains('on')));
      });

      // Update ecosystem tabs
      var tabBtns = root.querySelectorAll('.kg-tab-btn');
      tabBtns.forEach(function (tb) {
        var active = tb.getAttribute('data-set-kind') === kind;
        tb.classList.toggle('active', active);
        tb.setAttribute('aria-pressed', String(active));
        var tabKind = tb.getAttribute('data-set-kind');
        var badge = tb.querySelector('.badge-cnt');
        if (badge) badge.textContent = tabKind === '' ? DATA.length :
          tabKind === 'manufacturer' ? manufacturerHeadline() : (kindFacets[tabKind] || 0);
      });

      syncControl('dirQ', q);
      var elC = document.getElementById('dirCountry');
      if (elC && !elC.hasAttribute('data-directory-countries-ready')) {
        elC.innerHTML = countryHtml;
        elC.setAttribute('data-directory-countries-ready', '1');
      }
      syncControl('dirCountry', country);
      syncControl('dirType', type);
      syncControl('dirKv', String(minKv));
      syncControl('dirEv', evFilter);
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
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="manufacturers">' + manufacturerHeadline() + '</div><div class="kg-kpi-lbl">Manufacturers</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="factories">' + kpiValue(STATS.factories) + '</div><div class="kg-kpi-lbl">Sourced plants</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-stat="capabilities">' + kpiValue(STATS.capabilities) + '</div><div class="kg-kpi-lbl">Capabilities</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="countries">' + dirStats.countries + '</div><div class="kg-kpi-lbl">Countries and territories with directory records</div></div>' +
          '<div class="kg-kpi-box"><div class="kg-kpi-val" data-directory-stat="indexedEntities">' + dirStats.indexedEntities + '</div><div class="kg-kpi-lbl">Indexed entities</div></div>' +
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
        '<select id="dirCountry" aria-label="Filter by location" data-directory-countries-ready="1">' + countryHtml + '</select>' +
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
        '<button class="kg-quick-pill ' + (onlyMultiPlant ? 'on' : '') + '" data-toggle="multiPlant" title="Listed locations are not proof of operating plants">📍 Multiple listed locations</button>' +
        '<button class="kg-quick-pill ' + (shippableOnly ? 'on' : '') + '" data-toggle="shippable">Shippable units</button>' +
        '<button class="kg-quick-pill ' + (slotsOnly ? 'on' : '') + '" data-toggle="slots">Open production slots</button>' +
        '<button class="kg-quick-pill ' + (programmeOnly ? 'on' : '') + '" data-toggle="programme" title="Free listings for verified energy-access charities and NGOs">🌍 Energy access &amp; education</button>' +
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

    syncControl('dirCountry', country);
    renderResults(hits);
    renderCompare();
    renderCmpDock();
    if (!wired) { wire(); wired = true; }
  }

  // The separate comparison page only understands its manufacturer/accessory data.
  // Keep repair and mixed selections in the Directory comparison, where all rows are available.
  function fullComparisonHref(rows) {
    if (kind === 'service_repair' || rows.length < 2 || !rows.every(function (c) {
      return c.kind === 'manufacturer' && c.sourcing_on_hold !== true &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug || '');
    })) return '';
    return '/compare.html?m=' + rows.map(function (c) { return c.slug; }).join(',');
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

    var compareLink = '#dirCompare';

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
    var fullHref = fullComparisonHref(rows);
    box.innerHTML =
      '<div class="dir-cmp-banner" style="background:rgba(245,166,35,.08);border:1px solid var(--amber);border-radius:12px;padding:14px 18px;margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">' +
          '<div><b style="color:var(--text);font-size:1.02rem">⚖️ Technical Knowledge Graph Comparison</b> — Comparing ' + rows.length + ' entities across recorded fields and their evidence labels</div>' +
          '<div style="display:flex;gap:6px">' +
            (fullHref ? '<a class="btn btn-amber btn-sm" href="' + esc(fullHref) + '">Open manufacturer comparison ↗</a>' : '') +
            '<button class="btn btn-outline btn-sm" id="btnCloseCmp">Close</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="table-wrap" style="background:var(--card);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);margin-bottom:20px">' +
        '<table><thead><tr>' +
        '<th style="width:180px;background:var(--navy);color:#fff">Field</th>' + rows.map(function (c) { return '<th style="background:var(--navy);color:#fff">' + esc(c.name.slice(0, 32)) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        '<tr><td>Entity Classification</td>' + rows.map(function (c) { return '<td><span class="dir-tag" style="font-weight:700">' + (KIND_ICONS[c.kind]||'') + ' ' + esc(KIND_LABELS[c.kind] || c.kind) + '</span></td>'; }).join('') + '</tr>' +
        '<tr><td>Location</td>' + rows.map(function (c) { return '<td>' + esc(countryKey(c.country)) + (c.region ? ' (' + esc(c.region) + ')' : '') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Reported Max Voltage</td>' + rows.map(function (c) { return '<td>' + evBadge(c.capability_evidence && c.capability_evidence.voltage) + ' <b>' + esc(c.voltage && c.voltage.value || '—') + '</b></td>'; }).join('') + '</tr>' +
        '<tr><td>Reported Power / Rating</td>' + rows.map(function (c) { return '<td>' + evBadge(c.capability_evidence && c.capability_evidence.mva) + ' <b>' + esc(c.mva && c.mva.value || '—') + '</b></td>'; }).join('') + '</tr>' +
        '<tr><td>Capabilities / Products</td>' + rows.map(function (c) { return '<td>' + esc(listValues(c.capability_labels).slice(0, 5).join(', ')) + '</td>'; }).join('') + '</tr>' +
        (rows.some(function (c) { return c.repair_scope && c.sourcing_on_hold !== true; }) ? '<tr><td>Repair scope (provider-reported)</td>' + rows.map(function (c) { return '<td>' + (c.repair_scope && c.sourcing_on_hold !== true ? esc(c.repair_scope.scope) + ' <a href="' + esc(c.repair_scope.source) + '" target="_blank" rel="noopener">Source</a>' : '—') + '</td>'; }).join('') + '</tr>' : '') +
        '<tr><td>Documented Standards</td>' + rows.map(function (c) { return '<td>' + esc(listValues(c.certs).join(', ') || '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Listed locations (not verified plants)</td>' + rows.map(function (c) { return '<td>' + (c.sourcing_on_hold === true ? 'Sourcing paused' : recordedLocationCount(c)) + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Shippable units</td>' + rows.map(function (c) { return '<td>' + esc(AVAIL_LABELS[(availabilityFor(c) || {}).availability] || '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Profile Completeness</td>' + rows.map(function (c) {
          var score = (c.completeness_score != null ? c.completeness_score : (c.research_completeness ? Math.min(100, c.research_completeness * 15) : 40));
          return '<td><b>' + score + '%</b> (' + esc(c.provenance_type || 'Not stated') + ')</td>';
        }).join('') + '</tr>' +
        '<tr><td>Direct Action</td>' + rows.map(function (c) { return c.sourcing_on_hold === true ? '<td>Sourcing paused</td>' : '<td><a class="btn btn-amber btn-sm" href="/rfq.html?company=' + encodeURIComponent(c.name) + '" aria-label="Start an RFQ with ' + esc(c.name) + ' as a supplier preference">Start RFQ</a></td>'; }).join('') + '</tr>' +
        '</tbody></table>' +
      '</div>';

    var btnClose = document.getElementById('btnCloseCmp');
    if (btnClose) btnClose.addEventListener('click', function () {
      box.innerHTML = '';
    });
  }

  function wire() {
    function changeFilters() {
      syncFilterUrl();
      render();
    }
    var elQ = document.getElementById('dirQ');
    var set = function (node, fn) { if (node) node.addEventListener('change', fn); };
    if (elQ) elQ.addEventListener('input', function () { q = elQ.value; changeFilters(); });
    set(document.getElementById('dirCountry'), function (e) { country = e.target.value; changeFilters(); });
    set(document.getElementById('dirType'), function (e) { type = e.target.value; changeFilters(); });
    set(document.getElementById('dirKv'), function (e) { minKv = parseInt(e.target.value, 10) || 0; changeFilters(); });
    set(document.getElementById('dirEv'), function (e) { evFilter = e.target.value; changeFilters(); });

    var clr = document.getElementById('dirClear');
    function resetFilters() {
      q = ''; kind = ''; country = ''; type = ''; minKv = 0; evFilter = ''; onlyMultiPlant = false; shippableOnly = false; slotsOnly = false; minComp = 0; programmeOnly = false;
      var elQ = document.getElementById('dirQ'); if (elQ) elQ.value = '';
      var elC = document.getElementById('dirCountry'); if (elC) elC.value = '';
      var elT = document.getElementById('dirType'); if (elT) elT.value = '';
      var elK = document.getElementById('dirKv'); if (elK) elK.value = '0';
      var elE = document.getElementById('dirEv'); if (elE) elE.value = '';
      changeFilters();
      if (elQ) elQ.focus();
    }
    if (clr) clr.addEventListener('click', resetFilters);

    // Wire ecosystem tab buttons
    var tabs = root.querySelectorAll('[data-set-kind]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        kind = tab.getAttribute('data-set-kind');
        changeFilters();
      });
    });

    // Wire quick filter pills
    var kvPills = root.querySelectorAll('[data-set-minkv]');
    kvPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var v = parseInt(p.getAttribute('data-set-minkv'), 10);
        minKv = (minKv === v) ? 0 : v;
        changeFilters();
      });
    });

    var compPills = root.querySelectorAll('[data-set-mincomp]');
    compPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var c = parseInt(p.getAttribute('data-set-mincomp'), 10);
        minComp = (minComp === c) ? 0 : c;
        changeFilters();
      });
    });

    var evPills = root.querySelectorAll('[data-set-ev]');
    evPills.forEach(function (p) {
      p.addEventListener('click', function () {
        var e = p.getAttribute('data-set-ev');
        evFilter = (evFilter === e) ? '' : e;
        changeFilters();
      });
    });

    var togglePills = root.querySelectorAll('[data-toggle="multiPlant"]');
    togglePills.forEach(function (p) {
      p.addEventListener('click', function () {
        onlyMultiPlant = !onlyMultiPlant;
        changeFilters();
      });
    });

    var shipPills = root.querySelectorAll('[data-toggle="shippable"]');
    shipPills.forEach(function (p) {
      p.addEventListener('click', function () {
        shippableOnly = !shippableOnly;
        changeFilters();
      });
    });
    root.querySelectorAll('[data-toggle="slots"]').forEach(function (p) {
      p.addEventListener('click', function () {
        slotsOnly = !slotsOnly;
        changeFilters();
      });
    });
    root.querySelectorAll('[data-toggle="programme"]').forEach(function (p) {
      p.addEventListener('click', function () {
        programmeOnly = !programmeOnly;
        changeFilters();
      });
    });

    // Wire comparison checkboxes & analytics tracking
    root.addEventListener('change', function (e) {
      var t = e.target.getAttribute && e.target.getAttribute('data-cmp');
      if (t) {
        if (!DATA) { e.target.checked = false; return; }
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
