/* TP Sourcing Desk: mixed accessory RFQ matching, masking, and queue helpers.
 *
 * Buyers see supplier names and listing links only. Buyer contact details
 * never appear in a public match payload. Verified means a reviewed
 * verified_manufacturer row in data/paid-listings.json, not a directory
 * website check. Elin companies stay ordinary listings and are omitted
 * from match results so an enquiry is never linked to them.
 *
 * Nothing in this module emails a supplier.
 */
'use strict';

const { accessoryPublicSlug } = require('./accessory-slug');

const PART_TYPES = [
  { id: 'bushings', label: 'Bushings' },
  { id: 'breathers', label: 'Breathers' },
  { id: 'air-cells', label: 'Air cells' },
  { id: 'oti-wti', label: 'OTI / WTI gauges' },
  { id: 'prvs', label: 'Pressure-relief devices' },
  { id: 'buchholz', label: 'Buchholz relays' },
  { id: 'radiators', label: 'Radiators' },
  { id: 'gaskets', label: 'Gaskets' },
  { id: 'oltc', label: 'OLTC parts' },
  { id: 'other', label: 'Other accessories' }
];

const PART_IDS = PART_TYPES.reduce(function (acc, row) {
  acc[row.id] = row;
  return acc;
}, {});

const MATCH_CAP = 12;
const MAX_ITEMS = 12;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = {
  'image/jpeg': true,
  'image/png': true,
  'image/webp': true,
  'application/pdf': true
};
const ALLOWED_FILE_EXT = /\.(jpe?g|png|webp|pdf)$/i;

const CATEGORY_RULES = {
  bushings: [/bushing/i],
  breathers: [/breather/i],
  'air-cells': [/conservator/i, /air cell/i, /diaphragm/i, /compensator/i, /rubber bag/i],
  'oti-wti': [/temperature indicator/i, /\boti\b/i, /\bwti\b/i, /thermometer/i],
  prvs: [/pressure-relief/i, /pressure relief/i, /\bprv\b/i],
  buchholz: [/buchholz/i],
  radiators: [/radiator/i, /cooling system/i, /oil cooler/i],
  gaskets: [/gasket/i, /cork composite/i, /sealant/i],
  oltc: [/tap changer/i, /\boltc\b/i, /\bdetc\b/i],
  other: [/transformer fitting/i, /accessor/i]
};

const REGION_BY_COUNTRY = {
  Algeria: 'Africa', Angola: 'Africa', Egypt: 'Africa', Ethiopia: 'Africa', Ghana: 'Africa',
  Kenya: 'Africa', Morocco: 'Africa', Nigeria: 'Africa', 'South Africa': 'Africa', Tanzania: 'Africa',
  Tunisia: 'Africa', Uganda: 'Africa', Zambia: 'Africa', Zimbabwe: 'Africa',
  Australia: 'Oceania', 'New Zealand': 'Oceania', 'Papua New Guinea': 'Oceania',
  Argentina: 'Americas', Brazil: 'Americas', Canada: 'Americas', Chile: 'Americas', Colombia: 'Americas',
  Mexico: 'Americas', Peru: 'Americas', USA: 'Americas', 'United States': 'Americas', Uruguay: 'Americas',
  Bangladesh: 'Asia', China: 'Asia', India: 'Asia', Indonesia: 'Asia', Japan: 'Asia', Malaysia: 'Asia',
  Pakistan: 'Asia', Philippines: 'Asia', Singapore: 'Asia', 'South Korea': 'Asia', 'Sri Lanka': 'Asia',
  Thailand: 'Asia', Vietnam: 'Asia',
  Austria: 'Europe', Belgium: 'Europe', Bulgaria: 'Europe', Croatia: 'Europe', Czechia: 'Europe',
  Denmark: 'Europe', Finland: 'Europe', France: 'Europe', Germany: 'Europe', Greece: 'Europe',
  Hungary: 'Europe', Ireland: 'Europe', Italy: 'Europe', Netherlands: 'Europe', Norway: 'Europe',
  Poland: 'Europe', Portugal: 'Europe', Romania: 'Europe', Serbia: 'Europe', Slovakia: 'Europe',
  Slovenia: 'Europe', Spain: 'Europe', Sweden: 'Europe', Switzerland: 'Europe', Turkiye: 'Europe',
  Ukraine: 'Europe', 'United Kingdom': 'Europe',
  Bahrain: 'Middle East', Iraq: 'Middle East', Israel: 'Middle East', Jordan: 'Middle East',
  Kuwait: 'Middle East', Oman: 'Middle East', Qatar: 'Middle East', 'Saudi Arabia': 'Middle East',
  'United Arab Emirates': 'Middle East'
};

function clip(value, max) {
  const s = String(value == null ? '' : value).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, max) : '';
}

function validEmail(email) {
  const s = String(email || '').trim();
  return s.length > 3 && s.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function isElinCompany(supplier) {
  const slug = accessoryPublicSlug(supplier || {});
  const name = String((supplier && (supplier.name || supplier.canonical_company_name)) || '');
  if (slug === 'elinser' || slug.indexOf('elin-') === 0) return true;
  return /^elin\b/i.test(name);
}

function verifiedSlugSet(paid, now) {
  const at = now ? new Date(now).getTime() : Date.now();
  const out = new Set();
  const rows = paid && Array.isArray(paid.listings) ? paid.listings : [];
  rows.forEach(function (row) {
    if (!row || row.product !== 'verified_manufacturer') return;
    if (row.status !== 'verified') return;
    if (!row.reviewer || !row.reviewed_at || !row.verification_evidence) return;
    if (row.expires_at && Date.parse(row.expires_at) < at) return;
    const slug = String(row.company_slug || '').trim().toLowerCase();
    if (slug) out.add(slug);
  });
  return out;
}

function haystack(supplier) {
  const cats = Array.isArray(supplier.categories) ? supplier.categories.join(' ') : '';
  return [cats, supplier.description, supplier.product_family, supplier.manufacturer_product_name]
    .map(function (v) { return String(v || ''); })
    .join(' ');
}

function matchesPart(supplier, partType, reference) {
  const rules = CATEGORY_RULES[partType] || CATEGORY_RULES.other;
  const text = haystack(supplier);
  if (rules.some(function (re) { return re.test(text); })) return true;
  if (partType === 'other') {
    const ref = clip(reference, 80).toLowerCase();
    if (ref.length >= 3 && text.toLowerCase().indexOf(ref) !== -1) return true;
  }
  return false;
}

function publicSupplier(supplier, verified) {
  const slug = accessoryPublicSlug(supplier);
  return {
    name: String(supplier.name || supplier.canonical_company_name || slug),
    href: '/accessories/' + slug + '/',
    verified: verified === true
  };
}

function sortMatches(rows) {
  return rows.slice().sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    return String(a.name).localeCompare(String(b.name));
  });
}

function matchLineItem(item, suppliers, verifiedSlugs) {
  const partType = PART_IDS[item.part_type] ? item.part_type : 'other';
  const verified = [];
  const listed = [];
  (suppliers || []).forEach(function (supplier) {
    if (!supplier || isElinCompany(supplier)) return;
    if (!matchesPart(supplier, partType, item.reference)) return;
    const slug = accessoryPublicSlug(supplier);
    const row = publicSupplier(supplier, verifiedSlugs.has(slug));
    if (row.verified) verified.push(row);
    else listed.push(row);
  });
  return {
    part_type: partType,
    part_label: PART_IDS[partType].label,
    quantity: item.quantity,
    rating: item.rating || '',
    reference: item.reference || '',
    verified: sortMatches(verified).slice(0, MATCH_CAP),
    listed: sortMatches(listed).slice(0, MATCH_CAP)
  };
}

function parseItems(raw) {
  let items = raw;
  if (typeof raw === 'string') {
    try { items = JSON.parse(raw); } catch (e) { return []; }
  }
  if (!Array.isArray(items)) return [];
  return items.slice(0, MAX_ITEMS).map(function (row) {
    const part = clip(row && row.part_type, 40).toLowerCase();
    const qty = Number(row && row.quantity);
    return {
      part_type: PART_IDS[part] ? part : 'other',
      quantity: Number.isFinite(qty) && qty > 0 ? Math.min(Math.round(qty), 100000) : 0,
      rating: clip(row && row.rating, 80),
      reference: clip(row && row.reference, 120)
    };
  }).filter(function (row) { return row.quantity > 0; });
}

function matchRfq(input, suppliers, paid, now) {
  const items = parseItems(input && input.items);
  const verifiedSlugs = verifiedSlugSet(paid, now);
  return {
    items: items.map(function (item) { return matchLineItem(item, suppliers, verifiedSlugs); }),
    match_note: 'Listed names come from the accessories directory. A listing is not a quote, stock check, or product approval.'
  };
}

function quantityBand(quantity) {
  const n = Number(quantity) || 0;
  if (n <= 1) return '1';
  if (n <= 5) return '2-5';
  if (n <= 20) return '6-20';
  if (n <= 100) return '21-100';
  return '100+';
}

function regionOf(country) {
  const name = clip(country, 80);
  return REGION_BY_COUNTRY[name] || 'Region not stated';
}

function maskForUnverified(rfq) {
  const items = parseItems(rfq && rfq.items);
  return {
    items: items.map(function (item) {
      return {
        part_type: item.part_type,
        part_label: (PART_IDS[item.part_type] || PART_IDS.other).label,
        quantity_band: quantityBand(item.quantity),
        region: regionOf(rfq && rfq.country)
      };
    }),
    buyer_identity: null
  };
}

function fullForVerified(rfq) {
  return {
    country: clip(rfq && rfq.country, 80),
    email: clip(rfq && rfq.email, 160),
    company: clip(rfq && rfq.company, 160),
    notes: clip(rfq && rfq.notes, 2000),
    attachment_name: clip(rfq && rfq.attachment_name, 180),
    items: parseItems(rfq && rfq.items)
  };
}

function validateBuyer(input) {
  const reasons = [];
  if (!validEmail(input && input.email)) reasons.push('A valid email is required.');
  if (!clip(input && input.country, 80)) reasons.push('Delivery country is required.');
  const items = parseItems(input && input.items);
  if (!items.length) reasons.push('Add at least one line item with a quantity.');
  return { ok: reasons.length === 0, reasons: reasons, items: items };
}

function validateFile(file) {
  if (!file) return { ok: true };
  const name = String(file.name || '');
  const type = String(file.type || '');
  const size = Number(file.size) || 0;
  if (size > MAX_FILE_BYTES) return { ok: false, reason: 'The file must be 5 MB or smaller.' };
  if (type && !ALLOWED_FILE_TYPES[type] && !ALLOWED_FILE_EXT.test(name)) {
    return { ok: false, reason: 'Use a JPEG, PNG, WebP or PDF file.' };
  }
  if (!type && !ALLOWED_FILE_EXT.test(name)) {
    return { ok: false, reason: 'Use a JPEG, PNG, WebP or PDF file.' };
  }
  return { ok: true };
}

function publicMatchPayload(result) {
  return {
    items: (result.items || []).map(function (item) {
      return {
        part_type: item.part_type,
        part_label: item.part_label,
        verified: item.verified,
        listed: item.listed
      };
    }),
    match_note: result.match_note
  };
}

function supplierView(rfq, supplier, paid, now) {
  const slug = accessoryPublicSlug(supplier || {});
  const verified = verifiedSlugSet(paid, now).has(slug);
  if (verified) {
    return { access: 'full', rfq: fullForVerified(rfq) };
  }
  return {
    access: 'teaser',
    teaser: maskForUnverified(rfq),
    cta: 'Get Verified to receive this RFQ',
    verified_href: '/verified.html'
  };
}

module.exports = {
  PART_TYPES: PART_TYPES,
  MATCH_CAP: MATCH_CAP,
  MAX_ITEMS: MAX_ITEMS,
  MAX_FILE_BYTES: MAX_FILE_BYTES,
  isElinCompany: isElinCompany,
  verifiedSlugSet: verifiedSlugSet,
  matchRfq: matchRfq,
  matchLineItem: matchLineItem,
  parseItems: parseItems,
  quantityBand: quantityBand,
  regionOf: regionOf,
  maskForUnverified: maskForUnverified,
  fullForVerified: fullForVerified,
  validateBuyer: validateBuyer,
  validateFile: validateFile,
  publicMatchPayload: publicMatchPayload,
  supplierView: supplierView,
  validEmail: validEmail
};
