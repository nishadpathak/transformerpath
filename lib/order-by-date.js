/* Latest PO date from a need-on-site date and one published lead-time figure.
 *
 * Every duration below is a substring of /lead-times/ or /buy-early/.
 * Historical comparison figures (2019, 2021, "less than a year" before 2020)
 * are not planning bounds. Breaker, switchgear, genset, and UPS weeks on the
 * buying guide are not transformer lead times and are not listed here.
 * The only confirmation interval is 16 weeks before production start.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TPOrderByDate = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CONFIRM_WEEKS = 16;
  var CONFIRM_QUOTE = '16 weeks before production start';

  var WOOD_JUNE = 'https://www.woodmac.com/news/opinion/4-years-into-a-difficult-transformers-market-in-the-us-is-there-a-potential-end-in-sight/';
  var WOOD_APRIL = 'https://www.woodmac.com/news/opinion/supply-shortages-and-an-inflexible-market-give-rise-to-high-power-transformer-lead-times/';
  var WOOD_OCT = 'https://www.woodmac.com/news/opinion/mind-the-gap-tackling-supply-chain-challenges-in-the-electric-td-sector/';
  var DOE_ARTICLE = 'https://www.energy.gov/oe/articles/doe-and-industry-team-keep-lights-america';
  var DOE_REPORT = 'https://www.energy.gov/sites/default/files/2024-10/EXEC-2022-001242%20-%20Large%20Power%20Transformer%20Resilience%20Report%207-10-24.pdf';
  var CWIEME = 'https://berlin.cwiemeevents.com/articles/new-normal-component-suppliers';
  var IEA = 'https://www.iea.org/news/rising-component-prices-and-supply-chain-pressures-are-hindering-the-development-of-transmission-grid-infrastructure';
  var NIAC = 'https://www.cisa.gov/sites/default/files/2024-09/NIAC_Addressing%20the%20Critical%20Shortage%20of%20Power%20Transformers%20to%20Ensure%20Reliability%20of%20the%20U.S.%20Grid_Report_06112024_508c_pdf_0.pdf';
  var POWERMAG = 'https://www.powermag.com/wp-content/uploads/2026/01/making-the-connection-executive-summary-september-2025.pdf';
  var PVMAG = 'https://pv-magazine-usa.com/2026/05/11/u-s-transformer-market-faces-severe-supply-constraints-as-lead-times-extend-to-four-years/';
  var WATT = 'https://newsletter.wattanalysis.com/the-transformer-sets-the-date/';

  function fig(row) {
    row.usable = row.kind !== 'none';
    return row;
  }

  var FIGURES = [
    fig({
      id: 'dist-us-12-30',
      group: 'Distribution',
      label: 'United States — 12 to 30 months in 2023',
      quote: '12 to 30 months in 2023',
      pages: ['lead-times/index.html', 'buy-early/index.html'],
      sourceUrl: DOE_ARTICLE,
      sourceLabel: 'U.S. DOE Office of Electricity',
      kind: 'range',
      min: { n: 12, unit: 'months' },
      max: { n: 30, unit: 'months' }
    }),
    fig({
      id: 'dist-us-22-33',
      group: 'Distribution',
      label: 'United States — 22 to 33 months (trade members, 2020–2022)',
      quote: '22 to 33 months',
      pages: ['lead-times/index.html'],
      sourceUrl: DOE_ARTICLE,
      sourceLabel: 'U.S. DOE Office of Electricity',
      kind: 'range',
      min: { n: 22, unit: 'months' },
      max: { n: 33, unit: 'months' }
    }),
    fig({
      id: 'pad-mount-75',
      group: 'Distribution',
      label: 'Pad-mount — about 75 weeks after receipt of order',
      quote: '75 weeks after receipt of order',
      pages: ['lead-times/index.html', 'buy-early/index.html'],
      sourceUrl: WOOD_JUNE,
      sourceLabel: 'Wood Mackenzie, 27 June 2024',
      kind: 'point',
      min: { n: 75, unit: 'weeks' },
      max: { n: 75, unit: 'weeks' }
    }),
    fig({
      id: 'pole-top-none',
      group: 'Distribution',
      label: 'Pole-top — no week count published',
      quote: 'The article states no week count for pole-top units.',
      pages: ['lead-times/index.html'],
      sourceUrl: WOOD_JUNE,
      sourceLabel: 'Wood Mackenzie, 27 June 2024',
      kind: 'none'
    }),
    fig({
      id: 'dist-eased-none',
      group: 'Distribution',
      label: 'Distribution — eased figure not published',
      quote: 'peaked above 100 weeks in 2023 and have since eased. It does not state the eased figure',
      pages: ['lead-times/index.html'],
      sourceUrl: CWIEME,
      sourceLabel: 'CWIEME Berlin, 17 March 2026',
      kind: 'none'
    }),
    fig({
      id: 'medium-none',
      group: 'Medium power',
      label: 'Medium power — no duration published',
      quote: 'Medium power has no duration in these sources.',
      pages: ['lead-times/index.html'],
      sourceUrl: '',
      sourceLabel: 'Lead-time tracker',
      kind: 'none'
    }),
    fig({
      id: 'large-us-150',
      group: 'Large power / GSU',
      label: 'United States — about 150 weeks after receipt of order',
      quote: '150 weeks after receipt of order',
      pages: ['lead-times/index.html', 'buy-early/index.html'],
      sourceUrl: WOOD_JUNE,
      sourceLabel: 'Wood Mackenzie, 27 June 2024',
      kind: 'point',
      min: { n: 150, unit: 'weeks' },
      max: { n: 150, unit: 'weeks' }
    }),
    fig({
      id: 'lpt-36-60',
      group: 'Large power / GSU',
      label: '100 MVA and above — 36 months commonly quoted, maximum 60 months',
      quote: '36-month lead times are commonly quoted and maximum lead times reach as much as 60 months',
      pages: ['lead-times/index.html', 'buy-early/index.html'],
      sourceUrl: DOE_REPORT,
      sourceLabel: 'U.S. Department of Energy, July 2024',
      kind: 'range',
      min: { n: 36, unit: 'months' },
      max: { n: 60, unit: 'months' }
    }),
    fig({
      id: 'gsu-143',
      group: 'Large power / GSU',
      label: 'Generator step-up — 143 weeks average',
      quote: 'eased to 143 weeks',
      pages: ['lead-times/index.html'],
      sourceUrl: WOOD_OCT,
      sourceLabel: 'Wood Mackenzie, 15 October 2025',
      kind: 'point',
      min: { n: 143, unit: 'weeks' },
      max: { n: 143, unit: 'weeks' }
    }),
    fig({
      id: 'gsu-q2-143',
      group: 'Large power / GSU',
      label: 'Generator step-up, second quarter of 2025 — average 143 weeks',
      quote: 'Average lead time eased to 143 weeks',
      pages: ['buy-early/index.html'],
      sourceUrl: POWERMAG,
      sourceLabel: 'Power Magazine executive summary, September 2025',
      kind: 'point',
      min: { n: 143, unit: 'weeks' },
      max: { n: 143, unit: 'weeks' }
    }),
    fig({
      id: 'gsu-2-3-years',
      group: 'Large power / GSU',
      label: 'Generator step-up — 2 to 3 years',
      quote: '2 to 3 year lead times',
      pages: ['lead-times/index.html'],
      sourceUrl: WOOD_OCT,
      sourceLabel: 'Wood Mackenzie, 15 October 2025',
      kind: 'range',
      min: { n: 2, unit: 'years' },
      max: { n: 3, unit: 'years' }
    }),
    fig({
      id: 'europe-48-60',
      group: 'Large power / GSU',
      label: 'Europe — 48 to 60 months',
      quote: 'range from 48 to 60 months',
      pages: ['lead-times/index.html'],
      sourceUrl: CWIEME,
      sourceLabel: 'CWIEME Berlin, 17 March 2026',
      kind: 'range',
      min: { n: 48, unit: 'months' },
      max: { n: 60, unit: 'months' }
    }),
    fig({
      id: 'apac-12',
      group: 'Large power / GSU',
      label: 'Asia-Pacific — around 12 months',
      quote: 'average around 12 months',
      pages: ['lead-times/index.html'],
      sourceUrl: CWIEME,
      sourceLabel: 'CWIEME Berlin, 17 March 2026',
      kind: 'point',
      min: { n: 12, unit: 'months' },
      max: { n: 12, unit: 'months' }
    }),
    fig({
      id: 'iea-four-years',
      group: 'Large power / GSU',
      label: 'Not split by region — up to four years',
      quote: 'up to four years',
      pages: ['lead-times/index.html'],
      sourceUrl: IEA,
      sourceLabel: 'International Energy Agency, 25 February 2025',
      kind: 'ceiling',
      min: null,
      max: { n: 4, unit: 'years', word: 'four' }
    }),
    fig({
      id: 'substation-80-210',
      group: 'Large power / GSU',
      label: 'Large substation power and GSU — 80 to 210 weeks',
      quote: '80 to 210 weeks',
      pages: ['lead-times/index.html', 'buy-early/index.html'],
      sourceUrl: WOOD_APRIL,
      sourceLabel: 'Wood Mackenzie, 2 April 2024',
      kind: 'range',
      min: { n: 80, unit: 'weeks' },
      max: { n: 210, unit: 'weeks' }
    }),
    fig({
      id: 'all-class-120',
      group: 'Not limited to one class',
      label: 'All-transformer average — about 120 weeks in 2024',
      quote: 'all-transformer average of about 120 weeks in 2024',
      pages: ['lead-times/index.html'],
      sourceUrl: WOOD_APRIL,
      sourceLabel: 'Wood Mackenzie, 2 April 2024',
      kind: 'point',
      min: { n: 120, unit: 'weeks' },
      max: { n: 120, unit: 'weeks' }
    }),
    fig({
      id: 'power-128-unsplit',
      group: 'Not limited to one class',
      label: 'Power transformers — 128-week average, class not split',
      quote: '128-week average for power transformers',
      pages: ['lead-times/index.html'],
      sourceUrl: WOOD_OCT,
      sourceLabel: 'Wood Mackenzie, 15 October 2025',
      kind: 'point',
      min: { n: 128, unit: 'weeks' },
      max: { n: 128, unit: 'weeks' }
    }),
    fig({
      id: 'niac-120',
      group: 'Large power / GSU',
      label: 'Power and GSU — 120 weeks average in 2024',
      quote: '120 weeks on average in 2024',
      pages: ['buy-early/index.html'],
      sourceUrl: NIAC,
      sourceLabel: 'NIAC report, June 2024',
      kind: 'point',
      min: { n: 120, unit: 'weeks' },
      max: { n: 120, unit: 'weeks' }
    }),
    fig({
      id: 'niac-2-4-years',
      group: 'Large power / GSU',
      label: 'Buyer wait — 2 to 4 years',
      quote: 'a buyer may wait 2 to 4 years',
      pages: ['buy-early/index.html'],
      sourceUrl: NIAC,
      sourceLabel: 'NIAC report, June 2024',
      kind: 'range',
      min: { n: 2, unit: 'years' },
      max: { n: 4, unit: 'years' }
    }),
    fig({
      id: 'niac-5-year',
      group: 'Large power / GSU',
      label: 'One U.S. factory — a 5-year wait for new orders',
      quote: 'a 5-year wait for new orders',
      pages: ['buy-early/index.html'],
      sourceUrl: NIAC,
      sourceLabel: 'NIAC report, June 2024',
      kind: 'point',
      min: { n: 5, unit: 'years' },
      max: { n: 5, unit: 'years' }
    }),
    fig({
      id: 'power-q2-128',
      group: 'Large power / GSU',
      label: 'Power transformers, second quarter of 2025 — average 128 weeks',
      quote: 'Average lead time 128 weeks',
      pages: ['buy-early/index.html'],
      sourceUrl: POWERMAG,
      sourceLabel: 'Power Magazine executive summary, September 2025',
      kind: 'point',
      min: { n: 128, unit: 'weeks' },
      max: { n: 128, unit: 'weeks' }
    }),
    fig({
      id: 'power-q2-2-3',
      group: 'Large power / GSU',
      label: 'Power transformers and GSU — sustained 2 to 3 years',
      quote: 'sustained lead times of 2 to 3 years',
      pages: ['buy-early/index.html'],
      sourceUrl: POWERMAG,
      sourceLabel: 'Power Magazine executive summary, September 2025',
      kind: 'range',
      min: { n: 2, unit: 'years' },
      max: { n: 3, unit: 'years' }
    }),
    fig({
      id: 'high-capacity-four',
      group: 'Large power / GSU',
      label: 'High-capacity units, 2026 — as long as four years',
      quote: 'as long as four years',
      pages: ['buy-early/index.html'],
      sourceUrl: PVMAG,
      sourceLabel: 'pv magazine USA, 11 May 2026',
      kind: 'ceiling',
      min: null,
      max: { n: 4, unit: 'years', word: 'four' }
    }),
    fig({
      id: 'campus-128',
      group: 'Campus power chain',
      label: 'Power transformer — 128 weeks on the cited survey mean',
      quote: '128 weeks on the cited survey mean',
      pages: ['buy-early/index.html'],
      sourceUrl: WATT,
      sourceLabel: 'WattAnalysis, 28 November 2026',
      kind: 'point',
      min: { n: 128, unit: 'weeks' },
      max: { n: 128, unit: 'weeks' }
    }),
    fig({
      id: 'campus-160',
      group: 'Campus power chain',
      label: 'Step-up — more than 160 weeks',
      quote: 'More than 160 weeks for step-up units',
      pages: ['buy-early/index.html'],
      sourceUrl: WATT,
      sourceLabel: 'WattAnalysis, 28 November 2026',
      kind: 'floor',
      min: { n: 160, unit: 'weeks' },
      max: null
    }),
    fig({
      id: 'campus-140',
      group: 'Campus power chain',
      label: 'Step-up through 2027 — at or above 140 weeks',
      quote: 'at or above 140 weeks',
      pages: ['buy-early/index.html'],
      sourceUrl: WATT,
      sourceLabel: 'WattAnalysis, 28 November 2026',
      kind: 'floor',
      min: { n: 140, unit: 'weeks' },
      max: null
    })
  ];

  var BANDS = {
    'on-track': 'On Track',
    tight: 'Tight',
    critical: 'Critical — expedite or check spare capacity',
    'no-figure': 'No published duration'
  };

  function isIso(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    var y = +value.slice(0, 4);
    var m = +value.slice(5, 7);
    var d = +value.slice(8, 10);
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function shiftIso(iso, bound, sign) {
    if (!isIso(iso) || !bound || !bound.n || !bound.unit) return '';
    var y = +iso.slice(0, 4);
    var m = +iso.slice(5, 7);
    var d = +iso.slice(8, 10);
    var dt = new Date(Date.UTC(y, m - 1, d));
    var dir = sign || -1;
    if (bound.unit === 'years' || bound.unit === 'months') {
      dt.setUTCDate(1);
      if (bound.unit === 'years') dt.setUTCFullYear(dt.getUTCFullYear() + dir * bound.n);
      else dt.setUTCMonth(dt.getUTCMonth() + dir * bound.n);
      var last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
      dt.setUTCDate(Math.min(d, last));
    } else if (bound.unit === 'weeks') dt.setUTCDate(dt.getUTCDate() + dir * bound.n * 7);
    else return '';
    var mm = String(dt.getUTCMonth() + 1);
    var dd = String(dt.getUTCDate());
    if (mm.length < 2) mm = '0' + mm;
    if (dd.length < 2) dd = '0' + dd;
    return dt.getUTCFullYear() + '-' + mm + '-' + dd;
  }

  function figureById(id) {
    for (var i = 0; i < FIGURES.length; i++) {
      if (FIGURES[i].id === id) return FIGURES[i];
    }
    return null;
  }

  function confirmDate(productionStart) {
    if (!productionStart) return '';
    if (!isIso(productionStart)) return '';
    return shiftIso(productionStart, { n: CONFIRM_WEEKS, unit: 'weeks' });
  }

  function plan(input) {
    var data = input || {};
    var figure = figureById(data.figureId);
    if (!figure) return { error: 'Select a published transformer class.' };
    if (!isIso(data.needOnSite)) return { error: 'Enter a need-on-site date.' };
    if (!isIso(data.asOf)) return { error: 'Enter the planning date.' };
    if (data.productionStart && !isIso(data.productionStart)) return { error: 'Production start must be a calendar date.' };

    var meeting = confirmDate(data.productionStart);
    var base = {
      error: '',
      figure: figure,
      confirmDate: meeting,
      confirmWeeks: CONFIRM_WEEKS,
      confirmQuote: CONFIRM_QUOTE
    };
    if (!figure.usable) {
      base.band = 'no-figure';
      base.bandLabel = BANDS['no-figure'];
      base.latestPo = '';
      base.note = 'This class has no published duration on the lead-time tracker or the buying guide. No purchase-order date is calculated.';
      return base;
    }

    var poLong = figure.max ? shiftIso(data.needOnSite, figure.max) : '';
    var poShort = figure.min ? shiftIso(data.needOnSite, figure.min) : '';
    var latest = (figure.kind === 'floor') ? poShort : poLong;
    var band = 'critical';
    if (figure.kind === 'range') {
      if (data.asOf <= poLong) band = 'on-track';
      else if (data.asOf <= poShort) band = 'tight';
    } else if (figure.kind === 'floor') {
      if (data.asOf <= poShort) band = 'tight';
    } else if (data.asOf <= poLong) {
      band = 'on-track';
    }

    base.band = band;
    base.bandLabel = BANDS[band];
    base.latestPo = latest;
    base.poForLong = poLong;
    base.poForShort = poShort;
    base.note = bandNote(figure, band);
    return base;
  }

  function bandNote(figure, band) {
    if (figure.kind === 'floor' && band === 'tight') {
      return 'The published figure is a floor, not a ceiling. Releasing a purchase order on this date still meets that floor. A longer wait is not ruled out.';
    }
    if (figure.kind === 'ceiling' && band === 'on-track') {
      return 'The published figure is a ceiling. Releasing a purchase order on this date still meets that ceiling.';
    }
    if (figure.kind === 'point' && band === 'on-track') {
      return 'The published figure is a stated average or point. Releasing a purchase order on this date matches that figure.';
    }
    if (band === 'on-track') return 'The long end of the published range still fits.';
    if (band === 'tight') return 'Only the shorter end of the published range still fits.';
    return 'The published duration no longer fits this need-on-site date.';
  }

  return {
    CONFIRM_WEEKS: CONFIRM_WEEKS,
    CONFIRM_QUOTE: CONFIRM_QUOTE,
    FIGURES: FIGURES,
    BANDS: BANDS,
    isIso: isIso,
    shiftIso: shiftIso,
    figureById: figureById,
    confirmDate: confirmDate,
    plan: plan
  };
});
