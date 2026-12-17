'use strict';
/* Tender Scope & Deadline Tracker — ingestion, dedupe, classification, QA.
 *
 * Pipeline (every stage is explicit and auditable):
 *   ingest   raw tender/award registers -> schema records, nulls preserved
 *   dedupe   exact id / official reference / canonical source URL / fuzzy
 *            title+buyer+country; richest record wins, sources merged,
 *            field conflicts flagged for QA — never silently overwritten
 *   classify scope grade suggestion from explicit wording only, compared
 *            with the stored grade; a mismatch goes to human QA, the stored
 *            grade is never auto-overwritten
 *   QA       validation rules -> publishable records + review queue with
 *            severity and reason; errors block, warnings publish with flag
 *
 * Guardrails: unstated MVA / unit count / value / deadline stay null.
 * source_date (notice) and source_checked_date (last verified) are kept
 * separate. Scope truth is never paywalled.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TPTenderTracker = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  function clean(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).trim();
    return s === '' || /^n\/a\b/i.test(s) ? null : s;
  }
  function isoDate(v) {
    var s = clean(v);
    if (!s) return null;
    var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : null; /* year-only / free text -> null, never guessed */
  }
  function parseMva(text) {
    var hits = [], m, re = /(\d[\d,]*(?:\.\d+)?)\s*MVA\b/gi;
    while ((m = re.exec(String(text || '')))) hits.push(parseFloat(m[1].replace(/,/g, '')));
    var uniq = hits.filter(function (v, i) { return hits.indexOf(v) === i; });
    return uniq.length === 1 ? uniq[0] : null; /* multiple ratings -> null, see voltage text */
  }
  function parseUnitCount(raw, title) {
    var s = clean(raw);
    if (s && /^\d+$/.test(s)) return parseInt(s, 10);
    var m = String((s || '') + ' ' + (title || '')).match(/\b(\d+)\s*(?:x|×)\s*\d[\d,.]*\s*(?:MVA|kVA)\b/i) ||
      String((s || '') + ' ' + (title || '')).match(/\b(\d+)\s+units?\b/i);
    return m ? parseInt(m[1], 10) : null;
  }
  function classifyType(text, product) {
    var t = (String(product || '') + ' ' + String(text || '')).toLowerCase();
    if (/generator step-up|step-up transformer|\bgsu\b/.test(t)) return 'GSU';
    if (/dry-type|dry type|cast[- ]resin/.test(t)) return 'dry_type';
    if (/distribution[- ]transformer|distribution transformers?\b/.test(t)) return 'distribution';
    if (/power[- ]transformer|power transformers?\b/.test(t)) return 'power';
    if (/substation|interconnection|hvdc|grid (?:expansion|reinforcement|connection)/.test(t)) return 'substation_general';
    return 'unspecified';
  }
  /* Scope suggestion from explicit wording only. A passing mention of a
   * transformer bay in a substation notice is INFERRED, not CONFIRMED. */
  function suggestScope(text) {
    var t = String(text || '');
    var explicitSupply = /transformers?\b[^.]{0,80}\b(?:supply|procurement|purchase|tender|award|contract|delivery|installation)\b/i.test(t) ||
      /\b(?:supply|procurement|purchase|tender|award|contract) (?:of|for)\b[^.]{0,80}\btransformers?\b/i.test(t) ||
      /\d[\d,.]*\s*MVA\b[^.]{0,60}\btransformer\b/i.test(t) ||
      /\btransformer\b[^.]{0,60}\d[\d,.]*\s*MVA\b/i.test(t);
    if (explicitSupply) return { grade: 'confirmed', rationale: 'explicit transformer supply/rating wording in the notice text' };
    if (/substation|interconnection|hvdc|transmission|grid\b/i.test(t)) {
      return { grade: 'inferred', rationale: 'substation/grid context only; transformer count and MVA not stated' };
    }
    return { grade: 'unknown', rationale: 'insufficient transformer specification in the source record' };
  }
  function statusOf(raw) {
    var s = String(raw.status || '').toUpperCase();
    if (s === 'AWARDED' || raw.award_id) return 'awarded';
    if (s === 'OPEN') return 'open';
    if (s === 'CLOSING_SOON') return 'closing_soon';
    if (s === 'CLOSED') return 'closed';
    return 'unknown'; /* EXPECTED/UNDATED/FRAMEWORK/etc. are not open bids */
  }

  /* ── Stage 1: ingest / normalize to the MVP schema ── */
  function normalize(raw, kind) {
    var title = clean(raw.title) || clean(raw.full_title);
    var voltage = clean(raw.voltage);
    var scopeStored = clean(raw.transformer_scope);
    var suggestion = suggestScope([title, raw.snippet, raw.summary, raw.product, raw.category, raw.voltage, raw.quantity].filter(Boolean).join('. '));
    var grade = scopeStored ? scopeStored.toLowerCase() : suggestion.grade;
    var value = clean(raw.contract_value);
    var currency = clean(raw.currency);
    return {
      record_id: clean(raw.tender_id) || clean(raw.award_id),
      record_type: kind === 'award' || statusOf(raw) === 'awarded' ? 'award' : 'tender',
      title: title,
      buyer_or_utility: clean(raw.buyer) || clean(raw.utility),
      awardee: clean(raw.awardee),
      country: clean(raw.country) || clean(raw.project_country),
      region: clean(raw.region),
      transformer_scope_grade: grade,
      scope_rationale: grade === 'confirmed'
        ? 'transformer supply/rating stated in the source record'
        : grade === 'inferred'
          ? 'inferred from substation/grid context; transformer count and MVA not confirmed'
          : 'transformer scope not stated in the source record',
      scope_suggestion: suggestion.grade,
      transformer_type: classifyType(title, raw.product),
      mva_rating: parseMva([title, voltage, raw.quantity].filter(Boolean).join(' ')),
      voltage_rating_kv: voltage,
      unit_count: parseUnitCount(raw.quantity, title),
      estimated_value: value ? (currency && value.indexOf(currency) < 0 ? currency + ' ' + value : value) : null,
      delivery_window: clean(raw.delivery_requirement),
      bid_deadline_at: isoDate(raw.close_at) || isoDate(raw.deadline_raw) || isoDate(raw.deadline),
      deadline_raw: clean(raw.deadline_raw) || clean(raw.deadline),
      expected_award_date: isoDate(raw.expected_raw),
      source_date: isoDate(raw.publication_date),
      source_checked_date: isoDate(raw.last_verified),
      status: statusOf(raw),
      status_raw: clean(raw.status),
      official_reference: clean(raw.official_reference) || clean(raw.procurement_id),
      source: clean(raw.source),
      source_urls: (raw.source_urls || []).filter(function (u) { return /^https?:\/\//.test(u); }),
      _raw_kind: kind
    };
  }

  function richness(r) {
    return Object.keys(r).filter(function (k) {
      return k[0] !== '_' && r[k] !== null && r[k] !== '' && !(Array.isArray(r[k]) && !r[k].length);
    }).length;
  }
  function normKey(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function canonicalUrl(u) {
    return String(u || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  }

  /* ── Stage 2: dedupe ──
   * Awards in the register are the awarded subset of tenders (same
   * tender_id): they merge as enrichment, never double-count. */
  function dedupe(records) {
    var byKey = {}, out = [], groups = [];
    function keysOf(r) {
      var ks = [];
      if (r.record_id) ks.push('id:' + r.record_id);
      /* Reference/URL alone can cover several lots — require same title too. */
      if (r.official_reference) ks.push('ref:' + normKey(r.official_reference) + '|' + normKey(r.title));
      r.source_urls.forEach(function (u) { ks.push('url:' + canonicalUrl(u) + '|' + normKey(r.title)); });
      ks.push('fuzzy:' + normKey(r.title) + '|' + normKey(r.buyer_or_utility) + '|' + normKey(r.country));
      return ks;
    }
    records.forEach(function (r) {
      var ks = keysOf(r), hit = null, hitKey = null;
      for (var i = 0; i < ks.length; i++) if (byKey[ks[i]]) { hit = byKey[ks[i]]; hitKey = ks[i]; break; }
      if (!hit) {
        out.push(r);
        ks.forEach(function (k) { byKey[k] = r; });
        return;
      }
      groups.push({ kept: hit.record_id, merged: r.record_id, matched_on: hitKey.split(':')[0] });
      /* richest wins per-field: fill nulls from the duplicate, flag conflicts */
      Object.keys(r).forEach(function (k) {
        if (k === 'source_urls') {
          r.source_urls.forEach(function (u) { if (hit.source_urls.indexOf(u) < 0) hit.source_urls.push(u); });
        } else if ((hit[k] === null || hit[k] === undefined || hit[k] === '') && r[k] !== null && r[k] !== '') {
          hit[k] = r[k];
        } else if (r[k] !== null && hit[k] !== null && String(r[k]) !== String(hit[k]) &&
                   ['bid_deadline_at', 'transformer_scope_grade', 'mva_rating', 'unit_count', 'status'].indexOf(k) >= 0) {
          hit._conflicts = hit._conflicts || [];
          hit._conflicts.push(k + ': "' + hit[k] + '" vs "' + r[k] + '"');
        }
      });
      if (r.record_type === 'award') { hit.record_type = 'award'; if (hit.status === 'unknown') hit.status = 'awarded'; }
      ks.forEach(function (k) { byKey[k] = hit; });
    });
    return { records: out, duplicate_groups: groups };
  }

  /* ── Stage 3+4: classification check + QA ── */
  function qa(records, asOf) {
    var queue = [];
    function flag(r, severity, rule, detail) {
      queue.push({ record_id: r.record_id, title: r.title, severity: severity, rule: rule, detail: detail, state: 'qa_review' });
    }
    records.forEach(function (r) {
      if (!r.record_id) flag(r, 'error', 'missing_id', 'record has no stable id');
      if (!r.title) flag(r, 'error', 'missing_title', 'record has no title');
      if (!r.source_urls.length) flag(r, 'error', 'missing_source', 'no source URL — provenance required');
      if (!r.buyer_or_utility) flag(r, 'warning', 'missing_buyer', 'buyer/utility not stated');
      if (!r.country) flag(r, 'warning', 'missing_country', 'country not stated');
      if (!r.source_checked_date) flag(r, 'warning', 'missing_checked_date', 'source_checked_date not stated');
      if (r.deadline_raw && !r.bid_deadline_at) flag(r, 'warning', 'deadline_unparseable', 'deadline "' + r.deadline_raw + '" is not an exact date — shown as not stated');
      if ((r.status === 'open' || r.status === 'closing_soon') && r.bid_deadline_at && asOf && r.bid_deadline_at < asOf) {
        flag(r, 'warning', 'open_but_deadline_passed', 'status open but deadline ' + r.bid_deadline_at + ' is before ' + asOf);
      }
      if (r.transformer_scope_grade === 'confirmed' && r.mva_rating === null && r.unit_count === null && !r.voltage_rating_kv) {
        flag(r, 'warning', 'confirmed_without_rating', 'confirmed scope but no MVA, unit count or voltage stated');
      }
      /* Only material mismatches queue for humans: wording says confirmed
       * but stored grade does not, or stored confirmed with no evidence. */
      if (r.scope_suggestion === 'confirmed' && r.transformer_scope_grade !== 'confirmed') {
        flag(r, 'review', 'scope_classification_mismatch',
          'notice wording suggests confirmed transformer supply but stored grade is "' + r.transformer_scope_grade + '" — human review, stored grade kept');
      }
      if (r.record_type === 'award' && !r.awardee) flag(r, 'warning', 'award_without_awardee', 'awardee not stated');
      (r._conflicts || []).forEach(function (c) { flag(r, 'review', 'dedupe_conflict', c); });
    });
    var errors = {};
    queue.forEach(function (q) { if (q.severity === 'error') errors[q.record_id] = true; });
    return {
      queue: queue,
      publishable: records.filter(function (r) { return !errors[r.record_id]; }),
      summary: {
        total: records.length,
        errors: queue.filter(function (q) { return q.severity === 'error'; }).length,
        warnings: queue.filter(function (q) { return q.severity === 'warning'; }).length,
        review: queue.filter(function (q) { return q.severity === 'review'; }).length
      }
    };
  }

  function pipeline(tenderDoc, awardDoc) {
    var asOf = (tenderDoc && tenderDoc.updated) || null;
    var ingested = []
      .concat(((tenderDoc && tenderDoc.tenders) || []).map(function (r) { return normalize(r, 'tender'); }))
      .concat(((awardDoc && awardDoc.awards) || []).map(function (r) { return normalize(r, 'award'); }));
    var deduped = dedupe(ingested);
    var checked = qa(deduped.records, asOf);
    return {
      as_of: asOf,
      stages: {
        ingested: ingested.length,
        after_dedupe: deduped.records.length,
        duplicates_merged: deduped.duplicate_groups.length,
        publishable: checked.publishable.length,
        qa_queue: checked.queue.length
      },
      records: checked.publishable,
      duplicate_groups: deduped.duplicate_groups,
      qa: checked
    };
  }

  function filterRecords(records, f, today) {
    f = f || {};
    return records.filter(function (r) {
      if (f.country && r.country !== f.country) return false;
      if (f.region && r.region !== f.region) return false;
      if (f.scope && r.transformer_scope_grade !== f.scope) return false;
      if (f.type && r.transformer_type !== f.type) return false;
      if (f.status === 'upcoming_deadline') {
        if (!r.bid_deadline_at || (today && r.bid_deadline_at < today)) return false;
      } else if (f.status && r.status !== f.status) return false;
      if (f.keyword) {
        var hay = [r.title, r.buyer_or_utility, r.country, r.voltage_rating_kv, r.transformer_type].join(' ').toLowerCase();
        if (hay.indexOf(String(f.keyword).toLowerCase()) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (!a.bid_deadline_at && !b.bid_deadline_at) return 0;
      if (!a.bid_deadline_at) return 1; /* unstated deadlines last, never guessed */
      if (!b.bid_deadline_at) return -1;
      return a.bid_deadline_at < b.bid_deadline_at ? -1 : 1;
    });
  }

  var CSV_COLUMNS = ['record_id', 'record_type', 'title', 'buyer_or_utility', 'awardee', 'country', 'region',
    'transformer_scope_grade', 'scope_rationale', 'transformer_type', 'mva_rating', 'voltage_rating_kv',
    'unit_count', 'estimated_value', 'delivery_window', 'bid_deadline_at', 'expected_award_date',
    'source_date', 'source_checked_date', 'status', 'source', 'source_url', 'data_as_of'];
  function csvCell(v) {
    if (v === null || v === undefined) return ''; /* null stays empty, never 0 */
    var s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(records, asOf) {
    var lines = [CSV_COLUMNS.join(',')];
    records.forEach(function (r) {
      lines.push(CSV_COLUMNS.map(function (c) {
        if (c === 'source_url') return csvCell(r.source_urls[0] || null);
        if (c === 'data_as_of') return csvCell(asOf);
        return csvCell(r[c]);
      }).join(','));
    });
    return lines.join('\n') + '\n';
  }

  return {
    normalize: normalize, dedupe: dedupe, qa: qa, pipeline: pipeline,
    suggestScope: suggestScope, classifyType: classifyType,
    filterRecords: filterRecords, toCsv: toCsv, CSV_COLUMNS: CSV_COLUMNS,
    richness: richness
  };
});
