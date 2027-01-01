'use strict';
/* RFQ Readiness Brief modal: from a 3D view / calculator to a structured
 * inquiry brief. Stated values are echoed verbatim and stay editable;
 * unstated fields stay "To confirm" — never guessed. The modal does not
 * submit anything: it copies a dated brief and routes to the RFQ
 * Readiness Checker / free RFQ Board carrying only explicitly stated
 * inputs. Informational drafting aid only — not a product certification
 * or formal engineering sign-off.
 * Adapted from supplied standalone modal code with corrections:
 * smart-quote delimiters (invalid JS/HTML/CSS) replaced with straight
 * quotes; invented URLs (/directory/components/, /directory/manufacturers/,
 * /directory/testing-labs/, /directory/service-and-repair/,
 * /directory/rental-and-emergency/, /rfq/, guide slugs read-the-nameplate /
 * write-the-inquiry / frequency-response-traces / insulating-liquid /
 * dissolved-gas-results) replaced with real site routes; innerHTML
 * rendering replaced with textContent; window.open demo triggers replaced
 * with in-page links carrying stated inputs only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TpRfqModal = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var FIELDS = [
    ['subsystem', 'Subsystem / scope focus'],
    ['rating', 'Rated power (MVA or kVA)'],
    ['hvKv', 'Primary voltage (kV)'],
    ['lvKv', 'Secondary voltage (kV)'],
    ['quantity', 'Unit quantity'],
    ['tapChanger', 'Tap changer (OLTC / off-circuit)'],
    ['vectorGroup', 'Vector group & phase displacement'],
    ['impedancePct', 'Short-circuit impedance (%)'],
    ['cooling', 'Cooling code & temperature-rise basis (IEC / IEEE-ANSI)'],
    ['standardsBasis', 'Standards basis (IEC / IEEE-ANSI)'],
    ['tests', 'Routine / type / special / site test scope'],
    ['delivery', 'Target delivery window'],
    ['country', 'Country / site context']
  ];
  var NON_CERTIFICATION = 'Inquiry-drafting checklist based on established practice and referenced IEC/IEEE designations — not a product certification, regulatory approval, or formal/stamped engineering sign-off. TransformerPath is a directory/intelligence platform, not a transformer factory or buyer; no quote is promised.';

  /* Deterministic part routing. Every URL is a real site route. */
  var SUBSYSTEMS = {
    core: { label: 'Core', suppliers: '/components.html', manufacturers: '/manufacturers.html', services: '/laboratories.html',
      guides: [['Read the nameplate', '/guides/reading-a-transformer-nameplate/'], ['Write the inquiry', '/guides/transformer-inquiry/'], ['Factory acceptance tests', '/guides/factory-acceptance-tests/']],
      confirmFields: ['ratedMVA', 'hvKV', 'lvKV', 'standardsBasis', 'coreLossSpec'] },
    windings: { label: 'Windings', suppliers: '/components.html', manufacturers: '/manufacturers.html', services: '/laboratories.html',
      guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Vector group and paralleling', '/guides/vector-group-and-paralleling/'], ['Factory acceptance tests', '/guides/factory-acceptance-tests/'], ['Frequency-response traces', '/guides/frequency-response-analysis/']],
      confirmFields: ['ratedMVA', 'hvKV', 'lvKV', 'impedancePct', 'vectorGroup', 'standardsBasis'] },
    tapChanger: { label: 'Tap-Changer (OLTC / Off-Circuit)', suppliers: '/components/oltc/', manufacturers: '/manufacturers.html', services: '/services.html',
      guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Vector group and paralleling', '/guides/vector-group-and-paralleling/'], ['Factory acceptance tests', '/guides/factory-acceptance-tests/']],
      confirmFields: ['tapType', 'tapRangePct', 'stepCount', 'standardsBasis'] },
    bushings: { label: 'Bushings', suppliers: '/components/bushings/', manufacturers: '/manufacturers.html', services: '/services.html',
      guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Read the nameplate', '/guides/reading-a-transformer-nameplate/'], ['Site tests before energization', '/guides/site-tests-before-energization/']],
      confirmFields: ['hvKV', 'lvKV', 'insulationLevel', 'creepageDistance', 'siteTests'] },
    cooling: { label: 'Cooling System', suppliers: '/components/radiators/', manufacturers: '/manufacturers.html', services: '/services.html',
      guides: [['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/'], ['Loading above nameplate', '/guides/loading-above-nameplate/']],
      confirmFields: ['coolingMode', 'standardsBasis', 'tempRiseLimits', 'ambientConditions'] },
    insulationOil: { label: 'Insulating Liquid & Solid Insulation', suppliers: '/components/insulation-materials.html', manufacturers: '/manufacturers.html', services: '/laboratories.html',
      guides: [['Insulating liquid', '/guides/insulating-liquid-acceptance/'], ['Dissolved-gas results', '/guides/dissolved-gas-analysis/'], ['Site tests before energization', '/guides/site-tests-before-energization/']],
      confirmFields: ['insulationSystem', 'voltageClass', 'dgaBaseline', 'oilOrEsterSpec'] },
    tankEnclosure: { label: 'Tank & Enclosure', suppliers: '/manufacturers.html', manufacturers: '/manufacturers.html', services: '/rental-emergency.html',
      guides: [['Write the inquiry', '/guides/transformer-inquiry/'], ['Site tests before energization', '/guides/site-tests-before-energization/'], ['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/']],
      confirmFields: ['constructionType', 'siteLogistics', 'deliveryWindow', 'standardsBasis'] }
  };
  var CONTEXT_FIELDS = ['ratedMVA', 'hvKV', 'lvKV', 'coolingMode', 'standardsBasis'];
  var PARAM_NAMES = { ratedMVA: 'mva', hvKV: 'hv_kv', lvKV: 'lv_kv', coolingMode: 'cooling', standardsBasis: 'standard' };
  function statedValue(v) {
    return (v === undefined || v === null || String(v).trim() === '') ? '' : String(v).trim();
  }
  /* Supplied routing helper, corrected: real routes, and an unknown
   * partKey returns null instead of silently falling back to core. */
  function buildTransformerEcosystemRoutes(partKey, designContext) {
    var entry = SUBSYSTEMS[partKey];
    if (!entry) return null;
    designContext = designContext || {};
    var statedInputs = {};
    var toConfirm = {};
    CONTEXT_FIELDS.forEach(function (field) {
      var v = statedValue(designContext[field]);
      if (v) statedInputs[field] = v;
      else toConfirm[field] = 'To confirm';
    });
    entry.confirmFields.forEach(function (field) {
      if (!(field in statedInputs)) toConfirm[field] = 'To confirm';
    });
    var params = new URLSearchParams();
    params.set('part', partKey);
    CONTEXT_FIELDS.forEach(function (field) {
      if (statedInputs[field]) params.set(PARAM_NAMES[field], statedInputs[field]);
    });
    return {
      partKey: partKey,
      partLabel: entry.label,
      links: {
        suppliers: entry.suppliers,
        manufacturers: entry.manufacturers,
        services: entry.services,
        rfq: '/rfq.html?' + params.toString(),
        guides: entry.guides.map(function (g) { return { title: g[0], url: g[1] }; })
      },
      briefPayload: {
        source: statedValue(designContext.source) || '3d_explorer',
        partKey: partKey,
        partLabel: entry.label,
        statedInputs: statedInputs,
        toConfirm: toConfirm,
        toConfirmFields: Object.keys(toConfirm),
        notes: statedValue(designContext.notes),
        nonCertificationNotice: NON_CERTIFICATION
      }
    };
  }

  /* Readiness tiers (supplied end-to-end package, corrected): Tier 1
   * ready to draft, Tier 2 needs core rating/standards basis, Tier 3
   * paralleling/thermal/diagnostic clarification flag. Precedence is
   * 3 > 2 > 1 so a context flag is never masked by stated ratings.
   * Unknown partKey returns null (never guessed as core); links are
   * real routes, not the supplied /directory/*, /rfq/ or /pricing. */
  var CORE_FIELDS = ['ratedMVA', 'hvKV', 'lvKV', 'standardsBasis'];
  var TIER_BANNERS = {
    1: 'Draft Ready \u2014 Unstated parameters remain "To confirm" rather than guessed. Verify against contract specs before RFQ submission.',
    2: 'Incomplete Spec \u2014 Key ratings, standards basis (IEC / IEEE), or test scope are "To confirm". Vendors may quote placeholders or request clarification.',
    3: 'Clarification Needed \u2014 Confirm vector group/impedance for paralleling, IEC/IEEE rise limits for cooling/loading, and baseline/multi-sample context before drawing conclusions.'
  };
  function evaluateRfqReadiness(partKey, inputs) {
    var routes = buildTransformerEcosystemRoutes(partKey, inputs || {});
    if (!routes) return null;
    inputs = inputs || {};
    var stated = {};
    Object.keys(inputs).forEach(function (k) {
      var v = statedValue(inputs[k]);
      if (v) stated[k] = v;
    });
    var toConfirm = routes.briefPayload.toConfirmFields.slice();
    var context = (statedValue(inputs.context) + ' ' + statedValue(inputs.notes)).toLowerCase();
    var flags = [];
    if ((inputs.paralleling === true || /parallel/.test(context)) && (!stated.vectorGroup || !stated.impedancePct)) {
      flags.push('Confirm vector group and impedance (%) before paralleling or short-circuit/fault study.');
    }
    if ((inputs.overload === true || /overload|loading above|hot.?spot/.test(context)) && (!stated.coolingMode || !stated.standardsBasis)) {
      flags.push('Confirm IEC vs. IEEE/ANSI temperature-rise basis and cooling code before sizing or overload checks.');
    }
    if ((inputs.diagnostic === true || /\bdga\b|dissolved.?gas|diagnostic/.test(context)) && !stated.dgaBaseline && !stated.baseline) {
      flags.push('Confirm baseline / multi-sample DGA context before drawing diagnostic conclusions from a single sample.');
    }
    var missingCore = CORE_FIELDS.filter(function (f) { return !stated[f]; });
    var tier = flags.length ? 3 : (missingCore.length ? 2 : 1);
    return {
      partKey: partKey,
      partLabel: routes.partLabel,
      tier: tier,
      tierLabel: tier === 1 ? 'Tier 1 \u2014 Ready to Draft' : tier === 2 ? 'Tier 2 \u2014 Needs Core Rating or Standards Basis' : 'Tier 3 \u2014 Paralleling / Thermal / Diagnostic Flag',
      banner: TIER_BANNERS[tier],
      stated: stated,
      toConfirm: toConfirm,
      missingCore: missingCore,
      flags: flags,
      guides: routes.links.guides,
      links: {
        suppliers: routes.links.suppliers,
        manufacturers: routes.links.manufacturers,
        services: routes.links.services,
        rfqBoard: routes.links.rfq,
        pricing: '/pricing.html'
      },
      nonCertificationNotice: NON_CERTIFICATION
    };
  }

  /* Unified 3D pick + calculator inputs -> RFQ brief payload (supplied
   * template, corrected): unknown partKey returns null instead of the
   * supplied silent core fallback, the canonical subsystem label wins
   * over a caller-supplied label, and readiness tier/flags ride along.
   * Stated values echo verbatim; unstated stay To confirm. */
  var CALCULATOR_FIELDS = [
    ['ratedMVA', 'Rated Power (MVA)'],
    ['hvKV', 'HV Rating (kV)'],
    ['lvKV', 'LV Rating (kV)'],
    ['coolingMode', 'Cooling Mode'],
    ['standardsBasis', 'Standards Basis (IEC / IEEE)'],
    ['impedancePct', 'Short-Circuit Impedance (%)'],
    ['vectorGroup', 'Vector Group'],
    ['requiredTests', 'FAT / Site Tests']
  ];
  function buildRfqBriefFrom3DAndCalculator(opts) {
    opts = opts || {};
    var entry = SUBSYSTEMS[opts.partKey];
    if (!entry) return null;
    var inputs = opts.calculatorInputs || {};
    var stated = {};
    var toConfirm = [];
    CALCULATOR_FIELDS.forEach(function (f) {
      var v = statedValue(inputs[f[0]]);
      if (v) stated[f[0]] = { label: f[1], value: v };
      else toConfirm.push({ key: f[0], label: f[1], status: 'To confirm' });
    });
    var flat = {};
    Object.keys(stated).forEach(function (k) { flat[k] = stated[k].value; });
    if (opts.notes) flat.notes = String(opts.notes);
    if (opts.context) flat.context = String(opts.context);
    var evaluation = evaluateRfqReadiness(opts.partKey, flat);
    var routes = buildTransformerEcosystemRoutes(opts.partKey, flat);
    var lines = [
      'TRANSFORMERPATH \u2014 RFQ READINESS BRIEF',
      'Subsystem Focus: ' + entry.label + ' (' + opts.partKey + ')',
      '--- Stated Inputs ---'
    ];
    var statedKeys = Object.keys(stated);
    if (statedKeys.length) statedKeys.forEach(function (k) { lines.push('- ' + stated[k].label + ': ' + stated[k].value); });
    else lines.push('- None entered yet (all engineering inputs marked To confirm)');
    lines.push('--- To Confirm ---');
    if (toConfirm.length) toConfirm.forEach(function (i) { lines.push('- ' + i.label + ': To confirm'); });
    else lines.push('- None of the calculator fields; subsystem items in the readiness check may still be To confirm');
    if (opts.notes && String(opts.notes).trim()) lines.push('--- Notes ---', String(opts.notes).trim());
    lines.push('--- Readiness ---', evaluation.tierLabel + '. ' + evaluation.banner);
    evaluation.flags.forEach(function (f) { lines.push('Flag: ' + f); });
    lines.push('--- Notice ---', NON_CERTIFICATION);
    return {
      partKey: opts.partKey,
      partLabel: entry.label,
      stated: stated,
      toConfirm: toConfirm,
      toConfirmCount: toConfirm.length,
      evaluation: evaluation,
      links: {
        suppliers: routes.links.suppliers,
        manufacturers: routes.links.manufacturers,
        services: routes.links.services,
        guides: routes.links.guides,
        rfqBoard: routes.links.rfq,
        readinessChecker: '/tools/rfq-readiness/'
      },
      nonCertificationNotice: NON_CERTIFICATION,
      plainTextBrief: lines.join('\n')
    };
  }

  function buildBrief(values, dateLabel, evaluation) {
    values = values || {};
    var lines = ['Transformer inquiry brief — drafted ' + (dateLabel || 'To confirm')];
    var gaps = [];
    FIELDS.forEach(function (f) {
      var v = values[f[0]] == null ? '' : String(values[f[0]]).trim();
      if (v) lines.push('- ' + f[1] + ': ' + v);
      else { lines.push('- ' + f[1] + ': To confirm'); gaps.push(f[1]); }
    });
    var notes = values.notes == null ? '' : String(values.notes).trim();
    if (notes) lines.push('Notes: ' + notes);
    lines.push(gaps.length
      ? 'To confirm before quoting: ' + gaps.join('; ') + '.'
      : 'All modal fields stated — verify against tender documents and the governing standard edition.');
    if (evaluation) {
      lines.push('Readiness: ' + evaluation.tierLabel + '. ' + evaluation.banner);
      evaluation.flags.forEach(function (f) { lines.push('Flag: ' + f); });
    }
    lines.push(NON_CERTIFICATION);
    return { text: lines.join('\n'), gaps: gaps, ready: gaps.length === 0, evaluation: evaluation || null };
  }

  function init(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc || doc.querySelector('[data-rfq-modal]')) return null;
    /* inline display:flex would otherwise beat [hidden] and leave the form open over the 3D view */
    var hide = doc.createElement('style');
    hide.textContent = '[data-rfq-modal][hidden]{display:none!important}';
    (doc.head || doc.body).appendChild(hide);
    var overlay = doc.createElement('div');
    overlay.setAttribute('data-rfq-modal', '');
    overlay.hidden = true;
    overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(5,12,22,.72);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px 12px';
    var box = doc.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'rfq-modal-title');
    box.style.cssText = 'background:#0f1f33;color:#e8edf4;border:1px solid #1e3a5c;border-radius:14px;max-width:720px;width:100%;padding:20px;font-family:system-ui,sans-serif;line-height:1.55';
    var title = doc.createElement('h2');
    title.id = 'rfq-modal-title';
    title.textContent = 'RFQ Readiness Brief';
    box.appendChild(title);
    var subtitle = doc.createElement('p');
    subtitle.setAttribute('data-rfq-subtitle', '');
    subtitle.textContent = 'Only explicitly provided values are pre-filled; anything left blank stays "To confirm" — never guessed. This modal does not submit or send anything.';
    box.appendChild(subtitle);
    var banner = doc.createElement('p');
    banner.setAttribute('data-rfq-banner', '');
    banner.setAttribute('aria-live', 'polite');
    banner.style.cssText = 'padding:10px 12px;border-radius:8px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);color:#fbbf24;font-size:.9rem';
    box.appendChild(banner);
    var inputs = {};
    FIELDS.forEach(function (f) {
      var label = doc.createElement('label');
      label.style.cssText = 'display:block;margin:10px 0 2px;font-size:.85rem';
      label.textContent = f[1];
      var input = doc.createElement('input');
      input.type = 'text';
      input.placeholder = 'To confirm';
      input.setAttribute('data-rfq-field', f[0]);
      input.style.cssText = 'width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #334155;background:#0a1624;color:#e8edf4';
      label.appendChild(input);
      box.appendChild(label);
      inputs[f[0]] = input;
    });
    var notesLabel = doc.createElement('label');
    notesLabel.style.cssText = 'display:block;margin:10px 0 2px;font-size:.85rem';
    notesLabel.textContent = 'Additional scope or clarification notes';
    var notes = doc.createElement('textarea');
    notes.rows = 2;
    notes.placeholder = 'Add project context without guessing unconfirmed ratings or test clauses';
    notes.setAttribute('data-rfq-notes', '');
    notes.style.cssText = 'width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #334155;background:#0a1624;color:#e8edf4';
    notesLabel.appendChild(notes);
    box.appendChild(notesLabel);
    var chipsTitle = doc.createElement('h3');
    chipsTitle.textContent = 'Items still marked "To confirm"';
    chipsTitle.style.cssText = 'font-size:.9rem;margin:14px 0 6px';
    box.appendChild(chipsTitle);
    var chips = doc.createElement('ul');
    chips.setAttribute('data-rfq-chips', '');
    chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0;list-style:none';
    box.appendChild(chips);
    var guidesTitle = doc.createElement('h3');
    guidesTitle.textContent = 'Related practical guides';
    guidesTitle.style.cssText = 'font-size:.9rem;margin:14px 0 6px';
    box.appendChild(guidesTitle);
    var guidesRow = doc.createElement('p');
    guidesRow.setAttribute('data-rfq-guides', '');
    box.appendChild(guidesRow);
    var out = doc.createElement('pre');
    out.setAttribute('aria-live', 'polite');
    out.style.cssText = 'white-space:pre-wrap;background:#0a1624;border:1px solid #1e3a5c;border-radius:8px;padding:12px;font-size:.85rem';
    out.textContent = 'Your dated brief will appear here.';
    box.appendChild(out);
    var status = doc.createElement('p');
    status.setAttribute('aria-live', 'polite');
    box.appendChild(status);
    var currentRoutes = null;
    var continueLink = null;
    function collect() {
      var v = {};
      FIELDS.forEach(function (f) { v[f[0]] = inputs[f[0]].value; });
      v.notes = notes.value;
      return v;
    }
    function rfqHref() {
      var v = collect();
      var params = new URLSearchParams();
      if (currentRoutes) params.set('part', currentRoutes.partKey);
      if (statedValue(v.rating)) params.set('mva', statedValue(v.rating));
      if (statedValue(v.hvKv)) params.set('hv_kv', statedValue(v.hvKv));
      if (statedValue(v.lvKv)) params.set('lv_kv', statedValue(v.lvKv));
      if (statedValue(v.cooling)) params.set('cooling', statedValue(v.cooling));
      if (statedValue(v.standardsBasis)) params.set('standard', statedValue(v.standardsBasis));
      var qs = params.toString();
      return '/rfq.html' + (qs ? '?' + qs : '');
    }
    function refresh() {
      var today = new Date().toISOString().slice(0, 10);
      var v = collect();
      var evaluation = currentRoutes ? evaluateRfqReadiness(currentRoutes.partKey, {
        ratedMVA: v.rating, hvKV: v.hvKv, lvKV: v.lvKv, coolingMode: v.cooling,
        standardsBasis: v.standardsBasis, vectorGroup: v.vectorGroup,
        impedancePct: v.impedancePct, notes: v.notes
      }) : null;
      var brief = buildBrief(v, today, evaluation);
      out.textContent = brief.text;
      banner.textContent = evaluation
        ? evaluation.tierLabel + ': ' + evaluation.banner + (evaluation.flags.length ? ' ' + evaluation.flags.join(' ') : '')
        : (brief.gaps.length
          ? 'Draft ready \u2014 ' + brief.gaps.length + ' item(s) remain "To confirm" rather than assumed. ' + NON_CERTIFICATION
          : 'All core fields in this brief have explicit values entered \u2014 verify against contract specs before RFQ submission.');
      while (chips.firstChild) chips.removeChild(chips.firstChild);
      brief.gaps.forEach(function (gap) {
        var li = doc.createElement('li');
        li.style.cssText = 'font-size:.8rem;padding:5px 9px;border-radius:999px;background:#0a1624;border:1px solid #334155';
        li.textContent = gap + ': To confirm';
        chips.appendChild(li);
      });
      if (continueLink) continueLink.href = rfqHref();
      return brief;
    }
    function renderGuides(guides) {
      while (guidesRow.firstChild) guidesRow.removeChild(guidesRow.firstChild);
      guides.forEach(function (g) {
        var a = doc.createElement('a');
        a.href = g.url;
        a.textContent = g.title;
        a.style.cssText = 'display:inline-block;margin:0 8px 8px 0;padding:5px 9px;border-radius:6px;background:#0a1624;border:1px solid #334155;color:#93c5fd';
        guidesRow.appendChild(a);
      });
    }
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener('input', refresh); });
    notes.addEventListener('input', refresh);
    function button(text, fn) {
      var b = doc.createElement('button');
      b.type = 'button'; b.textContent = text;
      b.style.cssText = 'margin:8px 8px 0 0;padding:9px 14px;border-radius:8px;border:1px solid #f5a623;background:transparent;color:#f5a623;cursor:pointer;font-weight:600';
      b.addEventListener('click', fn);
      box.appendChild(b);
      return b;
    }
    button('Copy brief text', function () {
      var brief = refresh();
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(brief.text).then(function () {
          status.textContent = 'Brief copied. Paste it into the RFQ Readiness Checker or RFQ Board.';
        }, function () { status.textContent = 'Copy failed — select the brief text manually.'; });
      } else status.textContent = 'Select the brief text above to copy it manually.';
    });
    [['Open RFQ Readiness Checker', '/tools/rfq-readiness/'],
     ['Read "Write the inquiry" guide', '/guides/transformer-inquiry/']].forEach(function (l) {
      var a = doc.createElement('a');
      a.href = l[1]; a.textContent = l[0];
      a.style.cssText = 'display:inline-block;margin:8px 12px 0 0;color:#f5a623;font-weight:600';
      box.appendChild(a);
    });
    continueLink = doc.createElement('a');
    continueLink.href = '/rfq.html';
    continueLink.textContent = 'Continue to free RFQ Board';
    continueLink.setAttribute('data-rfq-continue', '');
    continueLink.style.cssText = 'display:inline-block;margin:8px 12px 0 0;color:#f5a623;font-weight:600';
    box.appendChild(continueLink);
    var lastFocus = null;
    function close() {
      overlay.hidden = true;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    button('Close', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) close();
    });
    overlay.appendChild(box);
    doc.body.appendChild(overlay);
    /* Programmatic open with a part + explicitly stated design context.
     * Only stated values pre-fill; the rest stays "To confirm". */
    function open(partKey, designContext, opener) {
      designContext = designContext || {};
      currentRoutes = buildTransformerEcosystemRoutes(partKey, designContext);
      if (currentRoutes) {
        var stated = currentRoutes.briefPayload.statedInputs;
        subtitle.textContent = 'Selected: ' + currentRoutes.partLabel + ' · Only explicitly provided values are pre-filled';
        inputs.subsystem.value = currentRoutes.partLabel;
        if (stated.ratedMVA) inputs.rating.value = stated.ratedMVA;
        if (stated.hvKV) inputs.hvKv.value = stated.hvKV;
        if (stated.lvKV) inputs.lvKv.value = stated.lvKV;
        if (stated.coolingMode) inputs.cooling.value = stated.coolingMode;
        if (stated.standardsBasis) inputs.standardsBasis.value = stated.standardsBasis;
        renderGuides(currentRoutes.links.guides);
      } else {
        subtitle.textContent = 'Only explicitly provided values are pre-filled; anything left blank stays "To confirm" — never guessed. This modal does not submit or send anything.';
        renderGuides([{ title: 'Write the inquiry', url: '/guides/transformer-inquiry/' }]);
      }
      if (designContext.notes) notes.value = String(designContext.notes);
      status.textContent = '';
      lastFocus = opener || null;
      refresh();
      overlay.hidden = false;
      inputs.rating.focus();
      return currentRoutes;
    }
    overlay.tpOpen = open;
    /* Supplied standalone API name, so 3D raycast handlers can call
     * window.openRfqReadinessBriefModal(partKey, designContext). */
    if (typeof window !== 'undefined') window.openRfqReadinessBriefModal = open;
    var openers = doc.querySelectorAll('[data-rfq-modal-open]');
    Array.prototype.forEach.call(openers, function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.getAttribute('data-rfq-subsystem');
        var partKey = btn.getAttribute('data-rfq-part');
        var ctx = {};
        if (btn.getAttribute('data-rfq-mva')) ctx.ratedMVA = btn.getAttribute('data-rfq-mva');
        if (btn.getAttribute('data-rfq-hv-kv')) ctx.hvKV = btn.getAttribute('data-rfq-hv-kv');
        if (btn.getAttribute('data-rfq-lv-kv')) ctx.lvKV = btn.getAttribute('data-rfq-lv-kv');
        if (btn.getAttribute('data-rfq-cooling')) ctx.coolingMode = btn.getAttribute('data-rfq-cooling');
        if (btn.getAttribute('data-rfq-standard')) ctx.standardsBasis = btn.getAttribute('data-rfq-standard');
        open(partKey, ctx, btn);
        if (!partKey && preset && !inputs.subsystem.value) {
          inputs.subsystem.value = preset;
          refresh();
        }
      });
    });
    renderGuides([{ title: 'Write the inquiry', url: '/guides/transformer-inquiry/' }]);
    refresh();
    return overlay;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(document); });
    } else init(document);
  }
  return { FIELDS: FIELDS, SUBSYSTEMS: SUBSYSTEMS, NON_CERTIFICATION: NON_CERTIFICATION, buildBrief: buildBrief, buildTransformerEcosystemRoutes: buildTransformerEcosystemRoutes, evaluateRfqReadiness: evaluateRfqReadiness, buildRfqBriefFrom3DAndCalculator: buildRfqBriefFrom3DAndCalculator, TIER_BANNERS: TIER_BANNERS, init: init };
});
