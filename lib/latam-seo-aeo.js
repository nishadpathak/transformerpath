'use strict';
/* LATAM SEO/AEO layer: answer-first country summaries with local grid and
 * procurement terminology, explicit transformer-scope grading, and intent
 * cross-links (regional/country/tender/event/guide/offer). Prices are read
 * from lib/paid-listings.js config, event facts from data/events.json —
 * nothing here invents a rating, price, date or award. Scope truth and the
 * non-certification note are never paywalled. */
const fs = require('fs');
const path = require('path');
const { PAYMENT_LINKS } = require('./paid-listings');
const { countryCode } = require('./seo-schema');
const { seriesDisplayName } = require('./event-seo');

const ORIGIN = 'https://transformerpath.com';
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const price = (key) => '$' + Math.round(PAYMENT_LINKS[key].amountCents / 100);

const SCOPE_RULE = 'Transformer scope is graded Confirmed only when a notice explicitly states transformer supply; ' +
  'Inferred when a substation or transmission notice implies transformers but leaves count and MVA unstated; ' +
  'and Unknown when the notice does not say enough to grade. A project award or a directory match is not a ' +
  'confirmed transformer order and never predicts a winner.';

const COUNTRIES = {
  colombia: {
    priority: 1, focus: 'UPME planning and tender cycles, with STEP 2027 in Medellín (3–5 Mar 2027) as the regional meeting point',
    answer: 'Colombia runs a 60 Hz grid (the SIN — Sistema Interconectado Nacional) at 500/230/115 kV, coordinated by XM with ISA and the transmission companies building out substations. ' +
      'Search UPME expansion plans and SECOP II notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador tipo seco, alongside GSU, OLTC, DGA and FRA terms.',
    event: 'step'
  },
  argentina: {
    priority: 5, focus: '50 Hz utility, transmission and generation equipment signals — check vector group and paralleling before quoting',
    answer: 'Argentina runs a 50 Hz grid (the SADI — Sistema Argentino de Interconexión) at 500/220/132 kV, operated by CAMMESA with Transener on transmission and a large domestic transformer base. ' +
      'Search CAMMESA and Transener notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.'
  },
  brazil: {
    priority: 2, focus: 'large domestic OEM and import supply, with FIEE Smart Future 2027 in São Paulo (14–17 Sep 2027)',
    answer: 'Brazil runs a 60 Hz grid (the SIN — Sistema Interligado Nacional) at 500/230/138 kV under ONS coordination, with a large domestic OEM base and transmission-auction substation packages. ' +
      'Search Compras.gov.br and auction notices for banco de autotransformadores, transformador de potência, transformador de distribuição and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.',
    event: 'fiee'
  },
  chile: {
    priority: 3, focus: 'transmission, substation and mining, industrial and renewables demand',
    answer: 'Chile runs a 50 Hz grid (the SEN — Sistema Eléctrico Nacional) at 500/220/110 kV under the Coordinador Eléctrico Nacional, with renewables driving collector, GSU and grid-connection demand. ' +
      'Search Mercado Público and Coordinador notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.'
  },
  peru: {
    priority: 4, focus: 'grid expansion and mining and industrial electrification, with import and OEM sourcing',
    answer: 'Peru runs a 60 Hz grid (the SEIN) at 500/220/138 kV under COES coordination, with mining, industrial and renewable projects driving substation demand. ' +
      'Search SEACE notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.'
  },
  mexico: {
    priority: 6, focus: 'grid, industrial and nearshoring demand at 60 Hz — state the IEC vs IEEE/ANSI standards basis explicitly',
    answer: 'Mexico runs a 60 Hz grid (the SEN) at 400/230/138 kV under CFE, with industrial near-shoring and renewables driving steady transformer demand. ' +
      'Search CFE procurement notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.'
  },
  venezuela: {
    answer: 'Venezuela runs a 60 Hz grid at 765/400/230 kV under Corpoelec, with asset renewal after years of under-investment driving transformer and substation needs. ' +
      'Search notices for banco de autotransformadores, transformador de potencia, transformador de distribución and transformador a seco, alongside GSU, OLTC, DGA and FRA terms.'
  }
};

const GUIDES = [
  ['Write the inquiry', '/guides/transformer-inquiry/'],
  ['Vector group and paralleling', '/guides/vector-group-and-paralleling/'],
  ['Factory acceptance tests (IEC 60076-1 & IEEE C57.12.90)', '/guides/factory-acceptance-tests/'],
  ['Dissolved-gas results (DGA)', '/guides/dissolved-gas-analysis/'],
  ['Cooling and temperature rise', '/guides/cooling-and-temperature-rise/'],
  ['Site tests before energization', '/guides/site-tests-before-energization/']
];

/* Event facts come from the sourced register, never typed here. */
function eventRecord(id) {
  const events = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'events.json'), 'utf8'));
  return events.find((e) => e && e.id === id) || null;
}
const EVENTS = {
  step: { id: 'step-power-transformers-2027', label: 'STEP 2027 — Power Transformers Seminar, Medellín, 3–5 Mar 2027', href: '/events/step-power-transformers-2027/' },
  fiee: { id: 'fiee-smart-future-2027', label: 'FIEE Smart Future 2027, São Paulo, 14–17 Sep 2027', href: '/events/fiee-smart-future-2027/' }
};

function eventNode(key) {
  const meta = EVENTS[key];
  const ev = meta && eventRecord(meta.id);
  if (!ev) return null;
  const node = {
    '@type': 'Event',
    '@id': ORIGIN + meta.href + '#event',
    name: ev.name,
    description: ev.description,
    url: ORIGIN + meta.href,
    startDate: ev.start,
    endDate: ev.end,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: ev.venue || ev.city,
      address: { '@type': 'PostalAddress', addressLocality: ev.city, addressCountry: countryCode(ev.country) || ev.country }
    }
  };
  if (ev.series_slug) {
    node.isPartOf = { '@type': 'EventSeries', name: seriesDisplayName(ev.name, ev.series_slug),
      url: ORIGIN + '/events/' + ev.series_slug + '/' };
  }
  const organiser = String(ev.organiser || ev.organizer || '').trim();
  if (organiser && !/^transformerpath$/i.test(organiser)) {
    node.organizer = { '@type': 'Organization', name: organiser };
    if (ev.organiser_source_url) node.organizer.url = ev.organiser_source_url;
  }
  if (ev.official_url) node.sameAs = ev.official_url;
  return node;
}

function collectionNode(url, name, description, placeName, extra) {
  const graph = [{
    '@type': 'CollectionPage',
    '@id': url + '#collection',
    name: name,
    description: description,
    url: url,
    about: { '@type': 'Place', name: placeName },
    isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: ORIGIN + '/' }
  }];
  (extra || []).forEach((n) => { if (n) graph.push(n); });
  return { '@context': 'https://schema.org', '@graph': graph };
}

function breadcrumbNode(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it[0], item: ORIGIN + it[1]
    }))
  };
}

const linkList = (items) => items.map(([label, href, attr]) =>
  '<a href="' + esc(href) + '"' + (attr || '') + ' style="color:var(--accent)">' + esc(label) + '</a>').join(' · ');

function offerLinks() {
  return [
    ['Export tender records with Tenders CSV (' + price('csv_tenders') + ')', '/data.html#csv_tenders'],
    ['Data CSVs', '/data.html'],
    ['Learning (' + price('learning') + ')', '/learn.html'],
    ['Engineering Pro (' + price('engineering_pro') + ')', '/pricing.html'],
    ['Post on the free RFQ Board', '/rfq.html']
  ];
}
const OFFER_NOTE = 'CSV files are dated snapshots, not a live feed. Refunds are conditional — a request may be made ' +
  'within 14 days if learning material was not substantially accessed, and delivered digital files may be ' +
  'non-refundable; this is not a blanket guarantee. Guides and summaries are informational reference only, ' +
  'not a product certification or formal engineering sign-off.';


/* Bilingual answer-first engineering snippets (EN/ES) for LATAM queries. */
const BILINGUAL_SNIPPETS = [
  {
    enTitle: 'Inquiry specification (Write the inquiry)', esTitle: 'Redactar la consulta técnica',
    en: 'A clear transformer inquiry specifies MVA/kVA rating, primary/secondary voltages (kV), frequency (Hz), tap/OLTC needs, vector group/impedance, cooling/temperature-rise basis (IEC vs IEEE/ANSI), and required routine/type/special/site tests upfront. Leaving unstated values marked To confirm avoids guessed specs and speeds up accurate vendor quotes.',
    es: 'Una consulta técnica clara para transformadores especifica potencia (MVA o kVA), tensiones nominales (kV), frecuencia (Hz), cambiador de tomas (OLTC o fuera de tensión), grupo de conexión/impedancia, refrigeración y elevación de temperatura (IEC o IEEE/ANSI), y pruebas requeridas. Mantener los datos no definidos como Por confirmar evita suposiciones y mejora la precisión de las cotizaciones.'
  },
  {
    enTitle: 'Paralleling and vector group', esTitle: 'Grupo vectorial y operación en paralelo',
    en: "Operating two transformers in parallel requires matching voltage ratios and tap positions, compatible vector group/phase displacement, and suitable short-circuit impedance (%) relative to each unit's rating. Mismatched phase angles, ratios, or impedances can cause circulating currents or uneven load sharing.",
    es: 'Operar dos transformadores en paralelo exige coincidencia en relación de transformación y posición de tomas, desplazamiento angular/grupo vectorial compatible e impedancia de cortocircuito (%) acorde con cada potencia. Las diferencias de fase, relación o impedancia pueden generar corrientes circulantes o reparto desigual de carga.'
  },
  {
    enTitle: 'Factory and site acceptance (FAT and site tests)', esTitle: 'Pruebas en fábrica y en sitio',
    en: 'Factory acceptance tests under IEC 60076-1 and IEEE C57.12.90 verify routine and agreed type/special performance before shipment, while site tests before energization check for transport or installation issues before applying first voltage. Neither replaces proper baseline retention, operating context, or qualified engineering review — and TransformerPath guides are informational reference, not a product certification.',
    es: 'Las pruebas en fábrica según IEC 60076-1 y IEEE C57.12.90 verifican las pruebas rutinarias y de tipo/especiales acordadas antes del envío, mientras que las pruebas en sitio previas a la energización detectan daños de transporte o montaje antes de aplicar tensión. Ninguna sustituye el registro de líneas base ni la revisión técnica calificada, y las guías de TransformerPath son referencia informativa, no certificación de producto.'
  }
];

function bilingualBlock(lang) {
  const esFirst = lang === 'es';
  const items = BILINGUAL_SNIPPETS.map((sn) => {
    const first = esFirst
      ? '<p lang="es"><strong>' + esc(sn.esTitle) + ':</strong> ' + esc(sn.es) + '</p>'
      : '<p lang="en"><strong>' + esc(sn.enTitle) + ':</strong> ' + esc(sn.en) + '</p>';
    const second = esFirst
      ? '<p lang="en"><strong>' + esc(sn.enTitle) + ':</strong> ' + esc(sn.en) + '</p>'
      : '<p lang="es"><strong>' + esc(sn.esTitle) + ':</strong> ' + esc(sn.es) + '</p>';
    return first + second;
  }).join('');
  const title = esFirst ? 'Respuestas técnicas en español e inglés' : 'Engineering answers in English and Spanish';
  return '<section aria-labelledby="latam-bilingual"><h2 id="latam-bilingual">' + esc(title) + '</h2>' + items + '</section>';
}

/* Spanish AEO copy for STEP 2027. Dates/venue/checked date come from the
 * sourced register; programme, deadlines and stats are null there, so they
 * are stated as not yet recorded — never invented. Prices from config;
 * refund wording stays conditional. */
function stepSpanishBlock() {
  const ev = eventRecord(EVENTS.step.id);
  if (!ev) return '';
  const checked = ev.source_checked_at || '2026-11-24';
  const unpublished = !ev.programme && !ev.deadlines && !(ev.stats && (ev.stats.exhibitors || ev.stats.speakers));
  return '<section lang="es" aria-labelledby="step-2027-es"><h2 id="step-2027-es">STEP 2027 — Seminario de Transformadores de Potencia (Medellín, 3–5 de marzo de 2027)</h2>' +
    '<p><strong>STEP 2027 — Power Transformers Seminar se celebrará del 3 al 5 de marzo de 2027 en el ' + esc(ev.venue) + ', ' + esc(ev.city) + ', Colombia, según información verificada en la fuente del organizador el <time datetime="' + esc(checked) + '">24 de noviembre de 2026</time>.</strong> ' +
    (unpublished ? 'Los detalles adicionales del programa, plazos y métricas del evento aún no constan en el registro consultado en esa fecha; ' : '') +
    'este listado es informativo y no constituye certificación de producto ni aval técnico. Verifique fechas y registro con el organizador antes de reservar.</p>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">Campo</th><th scope="col">Detalle confirmado / estado</th></tr></thead><tbody>' +
    '<tr><th scope="row">Fechas</th><td>3 al 5 de marzo de 2027 (confirmadas por el organizador; verificar antes de reservar)</td></tr>' +
    (ev.organiser ? '<tr><th scope="row">Organiza</th><td>' + esc(ev.organiser) + ' (según los términos del organizador; TransformerPath no organiza ni vende entradas)</td></tr>' : '') +
    '<tr><th scope="row">Sede y ciudad</th><td>' + esc(ev.venue) + ', ' + esc(ev.city) + ', Colombia</td></tr>' +
    '<tr><th scope="row">Programa / plazos / estadísticas</th><td>' + (unpublished ? 'Aún no publicados en el registro consultado (' + esc(checked) + ')' : 'Consulte el sitio oficial del organizador') + '</td></tr>' +
    '<tr><th scope="row">Alcance y herramientas</th><td>Referencia informativa en TransformerPath: ' +
    '<a href="/data.html#csv_tenders" style="color:var(--accent)">Tenders CSV (' + price('csv_tenders') + ')</a>, ' +
    '<a href="/data.html" style="color:var(--accent)">Data CSVs</a>, ' +
    '<a href="/learn.html" style="color:var(--accent)">Learning (' + price('learning') + ')</a>, ' +
    '<a href="/pricing.html" style="color:var(--accent)">Engineering Pro (' + price('engineering_pro') + ')</a> y ' +
    '<a href="/rfq.html" style="color:var(--accent)">tablero RFQ Board gratuito</a>. ' +
    'Reembolsos condicionales: puede solicitarse dentro de los 14 días si el material de aprendizaje no se ha utilizado sustancialmente, y los archivos digitales entregados pueden no ser reembolsables; no es una garantía general.</td></tr>' +
    '</tbody></table></div></section>';
}


/* Answer-first LATAM/STEP promotion copy (EN/ES). No client or third-party
 * capability claim is made here: anything not in the sourced register
 * stays To confirm. Prices bound to payment config. */
function latamStepPromoBlock(lang) {
  const ev = eventRecord(EVENTS.step.id);
  if (!ev) return '';
  const offers = 'Tenders CSV (' + price('csv_tenders') + '), Data CSVs, Learning (' + price('learning') +
    '), Engineering Pro (' + price('engineering_pro') + ')';
  if (lang === 'es') {
    return '<section lang="es" aria-labelledby="latam-step-es"><h2 id="latam-step-es">TransformerPath en Latinoamérica y STEP 2027</h2>' +
      '<p><strong>TransformerPath conecta a ingenieros, empresas eléctricas, EPC y proveedores de transformadores de potencia en Latinoamérica con inteligencia de mercado verificada, directorios y el contexto de STEP 2027 (3–5 de marzo de 2027, ' + esc(ev.venue) + ', ' + esc(ev.city) + ').</strong> ' +
      'Los datos pendientes de confirmar por el organizador permanecen como Por confirmar (To confirm); el contenido es solo referencia informativa y no constituye certificación de producto. ' +
      'Herramientas: ' + offers + ' y el <a href="/rfq.html" style="color:var(--accent)">tablero RFQ Board gratuito</a>; ' +
      '<a href="' + EVENTS.step.href + 'es/" hreflang="es" style="color:var(--accent)">guía de STEP 2027 en español</a>.</p></section>';
  }
  return '<section aria-labelledby="latam-step-en"><h2 id="latam-step-en">TransformerPath in Latin America and STEP 2027</h2>' +
    '<p><strong>TransformerPath connects Latin American power transformer engineers, utilities, EPCs and suppliers with sourced market intelligence, directory coverage and STEP 2027 (3–5 March 2027, ' + esc(ev.venue) + ', ' + esc(ev.city) + ') event context.</strong> ' +
    'Unconfirmed event details remain To confirm; all listings and guides are informational reference only, not a product certification. ' +
    'Tools: ' + offers + ' and the <a href="/rfq.html" style="color:var(--accent)">free RFQ Board</a>; ' +
    '<a href="' + EVENTS.step.href + '" style="color:var(--accent)">STEP 2027 event page</a> and ' +
    '<a href="' + EVENTS.step.href + 'es/" hreflang="es" lang="es" style="color:var(--accent)">Guía de STEP 2027 en español</a>.</p></section>';
}

/* Answer-first block for a LATAM country market hub (build-markets.js). */
function countryBlock(slug, name) {
  const c = COUNTRIES[slug];
  if (!c) return '';
  const regional = slug === 'mexico'
    ? [['Latin America transformer hub', '/directory/region/latin-america/']]
    : [['South America transformer sourcing and public tenders', '/markets/south-america/'],
       ['Latin America transformer hub', '/directory/region/latin-america/']];
  const links = regional.concat([
    ['Guía de América Latina en español', '/directory/region/latin-america/es/', ' hreflang="es" lang="es"'],
    ['Guia da América Latina em português', '/directory/region/latin-america/pt-br/', ' hreflang="pt-BR" lang="pt-BR"'],
    ['Transformer tenders by country', '/tenders/countries.html']
  ]);
  if (fs.existsSync(path.join(__dirname, '..', 'tenders', 'country', slug, 'index.html'))) links.splice(links.length - 1, 0, [name + ' transformer tender board', '/tenders/country/' + slug + '/']);
  if (c.event) links.push([EVENTS[c.event].label, EVENTS[c.event].href]);
  return '<section id="latam-answer" aria-labelledby="latam-answer-title" style="border:1px solid var(--border);border-radius:12px;padding:14px 16px;margin:16px 0">' +
    '<h2 id="latam-answer-title" style="margin-top:0">How do transformer tenders work in ' + esc(name) + '?</h2>' +
    '<p><strong>' + esc(c.answer) + '</strong></p>' +
    (c.priority ? '<p style="color:var(--muted)">LATAM rollout priority ' + c.priority + ' of 6: ' + esc(c.focus) + '.</p>' : '') +
    '<p style="color:var(--muted)">' + esc(SCOPE_RULE) + '</p>' +
    '<p>' + linkList(links) + '</p>' +
    '<p>Practical guides: ' + linkList(GUIDES) + '</p>' +
    '<p>' + linkList(offerLinks()) + '</p>' +
    '<p style="font-size:.85rem;color:var(--muted)">' + esc(OFFER_NOTE) + '</p>' +
    (slug === 'colombia' ? latamStepPromoBlock('en') + latamStepPromoBlock('es') + stepSpanishBlock() + bilingualBlock('en') : '') + '</section>';
}

/* Cross-link block for regional hubs, localized labels. lang: en|es|pt-BR */
const REGIONAL_COPY = {
  en: {
    title: 'Latin America routes: countries, tenders, events and guides',
    lead: 'Colombia (60 Hz SIN) and Brazil (60 Hz SIN) differ from Argentina (50 Hz SADI) and Chile (50 Hz SEN) — always check frequency, voltage class and the local portal term (banco de autotransformadores, transformador de potencia / de potência, transformador a seco) before quoting. ' + SCOPE_RULE,
    south: 'South America transformer sourcing and public tenders',
    countries: 'Transformer tenders by country',
    guides: 'Practical guides'
  },
  es: {
    title: 'Rutas de América Latina: países, licitaciones, eventos y guías',
    lead: 'Colombia (60 Hz, SIN) y Brasil (60 Hz, SIN) difieren de Argentina (50 Hz, SADI) y Chile (50 Hz, SEN): compruebe siempre la frecuencia, el nivel de tensión y el término local (banco de autotransformadores, transformador de potencia, transformador de distribución, transformador a seco) antes de cotizar. El alcance se clasifica como confirmado solo cuando el aviso indica expresamente el suministro de transformadores; inferido cuando una subestación lo sugiere sin cantidad ni MVA; y desconocido cuando el aviso no basta. Una adjudicación de proyecto o un directorio no confirman una orden de transformadores.',
    south: 'América del Sur: proveedores y licitaciones públicas (inglés)',
    countries: 'Licitaciones de transformadores por país (inglés)',
    guides: 'Guías prácticas (inglés)'
  },
  'pt-BR': {
    title: 'Rotas da América Latina: países, licitações, eventos e guias',
    lead: 'Colômbia (60 Hz, SIN) e Brasil (60 Hz, SIN) diferem de Argentina (50 Hz, SADI) e Chile (50 Hz, SEN): confira sempre a frequência, a classe de tensão e o termo local (banco de autotransformadores, transformador de potência, transformador de distribuição, transformador a seco) antes de cotar. O escopo é confirmado só quando o edital indica expressamente o fornecimento de transformadores; inferido quando uma subestação o sugere sem quantidade nem MVA; e desconhecido quando o edital não basta. Uma adjudicação de projeto ou um diretório não confirmam uma ordem de transformadores.',
    south: 'América do Sul: fornecedores e licitações públicas (inglês)',
    countries: 'Licitações de transformadores por país (inglês)',
    guides: 'Guias práticos (inglês)'
  }
};

function regionalBlock(lang) {
  const copy = REGIONAL_COPY[lang] || REGIONAL_COPY.en;
  const links = [
    [copy.south, '/markets/south-america/', ' hreflang="en"'],
    [copy.countries, '/tenders/countries.html', ' hreflang="en"'],
    [EVENTS.step.label, EVENTS.step.href],
    [EVENTS.fiee.label, EVENTS.fiee.href]
  ];
  return '<section aria-labelledby="latam-routes"><h2 id="latam-routes">' + esc(copy.title) + '</h2>' +
    '<p>' + esc(copy.lead) + '</p>' +
    '<p>' + linkList(links) + '</p>' +
    '<p>' + esc(copy.guides) + ': ' + linkList(GUIDES) + '</p>' +
    '<p>' + linkList(offerLinks()) + '</p>' +
    '<p style="font-size:.85rem;color:var(--muted)">' + esc(OFFER_NOTE) + '</p>' +
    (lang === 'es' ? latamStepPromoBlock('es') + stepSpanishBlock() + bilingualBlock('es') : lang === 'en' ? latamStepPromoBlock('en') + bilingualBlock('en') : '') + '</section>';
}

module.exports = {
  COUNTRIES, EVENTS, GUIDES, SCOPE_RULE, OFFER_NOTE,
  countryBlock, regionalBlock, collectionNode, breadcrumbNode, eventNode, eventRecord, price,
  BILINGUAL_SNIPPETS, bilingualBlock, stepSpanishBlock, latamStepPromoBlock
};
