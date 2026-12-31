'use strict';

const { reviewAuth, json } = require('./lib/verified-auth');
const { client, isConfigured } = require('./lib/supabase-server');
const { listingProduct } = require('../lib/paid-listings');
const { cleanLeadId } = require('../lib/checkout-gate');
const products = new Set(['featured_listing', 'featured_verified', 'verified_manufacturer', 'component_sponsor']);
const placements = new Set(['directory_claim', 'directory_promotion', 'directory_nav', 'country_directory', 'company_profile', 'specialist_directory']);

function leadId(session) {
  return cleanLeadId(String(session.client_reference_id || '').replace(/~ref_TP[A-Z0-9]{6,14}$/i, '').split(':')[0]);
}

async function fallbackLeads(sessions) {
  const ids = sessions.filter(s => s.payment_link && !s.metadata?.directory_placement).map(leadId).filter(Boolean);
  if (!ids.length || !isConfigured()) return new Map();
  const result = await client().from('checkout_leads').select('id,page_path,product_name').in('id', ids);
  if (result.error) throw new Error('lead lookup failed');
  return new Map(result.data.map(row => [row.id, row]));
}

function collect(groups, sessions, leads) {
  for (const s of sessions) {
    if (!s.livemode || s.payment_status !== 'paid' || !(s.amount_total > 0)) continue;
    const lead = leads.get(leadId(s));
    const product = listingProduct(s) || lead?.product_name;
    if (!products.has(product)) continue;
    let placement = s.metadata?.directory_placement;
    if (!placement && lead) placement = new URL(lead.page_path || '/', 'https://transformerpath.com').searchParams.get('tp_placement');
    if (!placements.has(placement)) placement = 'unattributed';
    const currency = String(s.currency).toUpperCase();
    const key = [placement, product, currency].join('/');
    if (!groups.has(key)) groups.set(key, { placement, product, currency, orders: 0, amount_minor: 0, customers: new Set() });
    const group = groups.get(key);
    group.orders++;
    group.amount_minor += s.amount_total;
    const buyer = (s.customer_details?.email || s.customer_email || s.customer || '').trim().toLowerCase();
    if (buyer) group.customers.add(buyer);
  }
}

exports.collect = collect;
exports.handler = async function (event) {
  if (event.httpMethod !== 'GET') return json(405, { error: 'method' });
  const auth = reviewAuth(event);
  if (!auth.configured) return json(503, { error: 'not configured' });
  if (!auth.ok) return json(401, { error: 'unauthorized' });
  if (!process.env.STRIPE_SECRET_KEY) return json(503, { error: 'not configured' });
  const end = Math.floor(Date.now() / 1000);
  const params = new URLSearchParams({ limit: '100', 'created[gte]': end - 30 * 86400, 'created[lte]': end, 'expand[]': 'data.payment_link' });
  const groups = new Map();
  try {
    while (true) {
      const res = await fetch('https://api.stripe.com/v1/checkout/sessions?' + params, {
        headers: { Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY }
      });
      if (!res.ok) throw new Error('sessions unavailable');
      const page = await res.json();
      const paid = page.data.filter(s => s.livemode && s.payment_status === 'paid' && s.amount_total > 0);
      collect(groups, paid, await fallbackLeads(paid));
      if (!page.has_more) break;
      params.set('starting_after', page.data[page.data.length - 1].id);
    }
    return json(200, { rows: Array.from(groups.values(), g => ({ ...g, customers: g.customers.size })) });
  } catch {
    return json(502, { error: 'report unavailable' });
  }
};
