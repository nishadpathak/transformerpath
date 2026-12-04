/* Public RFQ board helpers: reply columns, request stage, record kind,
 * and the part-or-surplus path. No storage. A supplier reply is shown only
 * when the public record says that supplier replied. Featured and Verified
 * are badges. They do not change order or column width.
 *
 * MVA and kV are marked checked only from a cited profile rating
 * (source URL, checked date, quote, and a parsed value). A figure stated on
 * a company site is not that citation. Lead time is never marked checked.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TPRfqBoard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STAGES = ['received', 'offered', 'reply in', 'closed'];
  var EQUIPMENT_CATEGORIES = [
    'Power Transformer',
    'Distribution Transformer',
    'Dry-Type / Cast Resin'
  ];
  var COMPONENT_CATEGORIES = [
    'Bushings',
    'Tap-Changers (OLTC/DETC)',
    'Insulation Materials',
    'Transformer Oil & Fluids',
    'Radiators / Cooling',
    'Monitoring & Protection',
    'Testing / Site Services',
    'Other Components'
  ];
  var KINDS = {
    'evidence-public': {
      label: 'Evidence · public',
      note: 'A public source. Not an introduction and not a confirmed offer.'
    },
    'evidence-catalog': {
      label: 'Evidence · catalog',
      note: 'A catalog line. Not an introduction and not a confirmed offer.'
    },
    introduction: {
      label: 'Introduction',
      note: 'A directory introduction. Not evidence of a fit and not a confirmed offer.'
    },
    'confirmed-offer': {
      label: 'Confirmed offer',
      note: 'A supplier reply to this request. Not a public catalog line and not an introduction.'
    }
  };

  function text(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function esc(value) {
    return text(value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stripPrivate(value) {
    return text(value)
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig, '[redacted]')
      .replace(/\+?\d[\d\s().-]{7,}\d/g, '[redacted]');
  }

  function isCalendarDate(value) {
    var m = /^(20\d{2})-(\d{2})-(\d{2})$/.exec(text(value));
    if (!m) return false;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }

  function deadlineOpen(value, now) {
    if (!isCalendarDate(value)) return false;
    var end = Date.parse(text(value) + 'T23:59:59.999Z');
    var t = now == null ? Date.now() : new Date(now).getTime();
    if (Number.isNaN(t)) return false;
    return end >= t;
  }

  function mvaNumber(value) {
    var raw = text(value).toLowerCase();
    var match = raw.match(/(\d+(?:\.\d+)?)/);
    var n = match ? parseFloat(match[1]) : 0;
    if (!n) return 0;
    if (raw.indexOf('kva') !== -1 && raw.indexOf('mva') === -1) return n / 1000;
    return n;
  }

  function kvNumber(value) {
    var nums = text(value).match(/(\d+(?:\.\d+)?)/g) || [];
    var max = 0;
    nums.forEach(function (part) {
      var n = parseFloat(part);
      if (n > max) max = n;
    });
    return max;
  }

  function citation(row, kind) {
    if (!row || row.company_reported === true) return null;
    var shown = text(row.shown);
    var quote = text(row.quote);
    var url = text(row.source_url);
    if (!/^https:\/\//i.test(url)) return null;
    if (!isCalendarDate(row.checked_at)) return null;
    if (!quote || quote.indexOf(shown) === -1) return null;
    var parsed = shown.match(/^(\d+(?:\.\d+)?)\s*(MVA|kV)$/i);
    if (!parsed) return null;
    var value = parseFloat(parsed[1]);
    var unit = parsed[2].toUpperCase();
    if (!(value > 0) || Math.abs(value - Number(row.value)) > 0.001) return null;
    if (kind === 'mva' && unit !== 'MVA') return null;
    if (kind === 'kv' && unit !== 'KV') return null;
    return { value: value, shown: shown, source_url: url };
  }

  function badgesFor(row) {
    var src = row || {};
    var tier = text(src.listing_tier || src.tier).toLowerCase();
    var status = text(src.commercial_status).toUpperCase();
    var featured = tier === 'pro' || status === 'FEATURED' || status === 'SUPPLIER_PRO' ||
      (src.featured === true && tier !== 'verified' && status !== 'VERIFIED');
    var verified = tier === 'verified' || tier === 'pro' || status === 'VERIFIED' ||
      status === 'SUPPLIER_PRO' || src.verified === true;
    var badges = [];
    if (featured) badges.push('Featured');
    if (verified) badges.push('Verified');
    return badges;
  }

  function isReply(row) {
    if (!row || row.replied !== true) return false;
    if (!text(row.supplier || row.name || row.slug)) return false;
    return !!(text(row.deviations) || text(row.delivery) || text(row.commercial) || text(row.lead_time));
  }

  function profileFor(reply, profiles) {
    var slug = text(reply && reply.slug);
    if (!slug || !profiles) return null;
    if (Array.isArray(profiles)) {
      for (var i = 0; i < profiles.length; i++) {
        if (profiles[i] && text(profiles[i].slug) === slug) return profiles[i];
      }
      return null;
    }
    return profiles[slug] || null;
  }

  function ratingCheck(profile, kind, needed) {
    var row = profile ? (kind === 'mva' ? profile.max_mva : profile.max_kv) : null;
    var cited = citation(row, kind);
    if (!(needed > 0) || !cited) {
      return {
        checked: false,
        text: 'Not checked. The profile rating is not a high-confidence citation, or the request has no ' + (kind === 'mva' ? 'MVA' : 'kV') + ' number.'
      };
    }
    if (cited.value >= needed) {
      return { checked: true, text: 'Checked. Cited profile rating ' + cited.shown + ' covers this request.' };
    }
    return { checked: false, text: 'Not checked. Cited profile rating ' + cited.shown + ' does not cover this request.' };
  }

  /* Input order is the column order. A supplier who did not reply is left out. */
  function compareReplies(spec, replies, profiles) {
    var request = spec || {};
    var needMva = mvaNumber(request.rating);
    var needKv = kvNumber(request.voltage);
    return (replies || []).filter(isReply).map(function (reply) {
      var profile = profileFor(reply, profiles) || {};
      var listing = {
        listing_tier: reply.listing_tier || profile.listing_tier,
        tier: reply.tier || profile.tier,
        commercial_status: reply.commercial_status || profile.commercial_status,
        featured: reply.featured === true || profile.featured === true,
        verified: reply.verified === true || profile.verified === true
      };
      return {
        supplier: stripPrivate(reply.supplier || reply.name || reply.slug),
        slug: text(reply.slug),
        badges: badgesFor(listing),
        deviations: stripPrivate(reply.deviations) || 'Not stated',
        delivery: stripPrivate(reply.delivery) || 'Not stated',
        commercial: stripPrivate(reply.commercial) || 'Not stated',
        mva: ratingCheck(profile, 'mva', needMva),
        kv: ratingCheck(profile, 'kv', needKv),
        lead_time: {
          checked: false,
          text: 'Stated by the supplier. ' + (stripPrivate(reply.lead_time) || 'Not stated')
        }
      };
    });
  }

  function replyColumnsHtml(columns) {
    return (columns || []).map(function (col) {
      var badges = (col.badges || []).map(function (badge) {
        return '<span class="rfq-badge">' + esc(badge) + '</span>';
      }).join(' ');
      return '<article class="rfq-reply-col" data-supplier="' + esc(col.slug || col.supplier) + '" data-mva-checked="' + (col.mva.checked ? 'yes' : 'no') + '" data-kv-checked="' + (col.kv.checked ? 'yes' : 'no') + '" data-lead-checked="no">' +
        '<header class="rfq-reply-head"><b>' + esc(col.supplier) + '</b><span class="rfq-badge-row">' + (badges || '<span class="rfq-badge rfq-badge-empty">Listed</span>') + '</span></header>' +
        '<p><span class="rfq-k">Deviations</span> ' + esc(col.deviations) + '</p>' +
        '<p><span class="rfq-k">Delivery</span> ' + esc(col.delivery) + '</p>' +
        '<p><span class="rfq-k">Commercial terms</span> ' + esc(col.commercial) + '</p>' +
        '<p data-check="mva"><span class="rfq-k">MVA</span> ' + esc(col.mva.text) + '</p>' +
        '<p data-check="kv"><span class="rfq-k">kV</span> ' + esc(col.kv.text) + '</p>' +
        '<p data-check="lead"><span class="rfq-k">Lead time</span> ' + esc(col.lead_time.text) + '</p>' +
        '<p class="rfq-kind">' + esc(KINDS['confirmed-offer'].label) + '. ' + esc(KINDS['confirmed-offer'].note) + '</p>' +
      '</article>';
    }).join('');
  }

  function stageOf(card, now) {
    var src = card || {};
    var explicit = text(src.stage).toLowerCase();
    if (STAGES.indexOf(explicit) !== -1) return explicit;
    if (src.closed === true) return 'closed';
    if (isCalendarDate(src.deadline) && !deadlineOpen(src.deadline, now)) return 'closed';
    var replies = Array.isArray(src.replies) ? src.replies.filter(isReply) : [];
    if (replies.length) return 'reply in';
    if (src.offered === true || Number(src.offered_count) > 0) return 'offered';
    return 'received';
  }

  function publicRequest(card, now) {
    var src = card || {};
    return {
      category: stripPrivate(src.category),
      rating: stripPrivate(src.rating),
      voltage: stripPrivate(src.voltage),
      country: stripPrivate(src.country),
      deadline: isCalendarDate(src.deadline) ? text(src.deadline) : '',
      detail: stripPrivate(src.details || src.detail || ''),
      stage: stageOf(src, now),
      contact: 'Buyer name, email, and phone stay hidden. Contact is released only with consent.'
    };
  }

  function qualifiedMatchTrack(stage) {
    var key = text(stage).toLowerCase();
    var outcome = key === 'offered' ? 'offered' : (key === 'reply in' || key === 'answered') ? 'answered' : key === 'closed' ? 'closed' : '';
    if (!outcome) return null;
    return {
      event: 'rfq_submitted',
      props: { outcome: outcome, stageName: outcome === 'answered' ? 'reply in' : outcome }
    };
  }

  function classifyItem(item) {
    var src = item || {};
    if (src.replied === true && isReply(src)) return 'confirmed-offer';
    var given = text(src.record_kind);
    if (KINDS[given]) return given;
    var evidence = text(src.evidence).toUpperCase();
    var provenance = text(src.provenance_type).toUpperCase();
    if (evidence === 'CONFIRMED' || provenance === 'PUBLIC_SOURCE' || provenance === 'OFFICIAL_SOURCE' || provenance === 'TRANSFORMERPATH_RESEARCHED') {
      return 'evidence-public';
    }
    if (evidence === 'COMPANY_REPORTED' || src.is_accessory === true || provenance === 'MANUFACTURER_SUPPLIED') {
      return 'evidence-catalog';
    }
    if (evidence === 'INFERRED' || evidence === 'UNKNOWN' || src.introduction === true) return 'introduction';
    return '';
  }

  function kindLabel(kind) {
    return KINDS[kind] || null;
  }

  function categoriesForPath(path) {
    if (path === 'part_or_surplus') return COMPONENT_CATEGORIES.slice();
    return EQUIPMENT_CATEGORIES.concat(COMPONENT_CATEGORIES);
  }

  return {
    STAGES: STAGES,
    EQUIPMENT_CATEGORIES: EQUIPMENT_CATEGORIES,
    COMPONENT_CATEGORIES: COMPONENT_CATEGORIES,
    KINDS: KINDS,
    mvaNumber: mvaNumber,
    kvNumber: kvNumber,
    badgesFor: badgesFor,
    isReply: isReply,
    compareReplies: compareReplies,
    replyColumnsHtml: replyColumnsHtml,
    stageOf: stageOf,
    publicRequest: publicRequest,
    qualifiedMatchTrack: qualifiedMatchTrack,
    classifyItem: classifyItem,
    kindLabel: kindLabel,
    categoriesForPath: categoriesForPath
  };
});
