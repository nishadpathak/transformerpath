#!/usr/bin/env node
/* check-seo.js — fail the build on duplicate or out-of-range titles and
 * descriptions, missing self-canonicals, or JSON-LD that invents a firm
 * event date, a rating, a review, or a street address.
 *
 * Run after build-seo-pass.js: node check-seo.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const schema = require('./lib/seo-schema');
const html = require('./lib/seo-html');
const catalog = require('./lib/seo-catalog');
const { resolveStatus, platformToday } = require('./lib/event-status');
const eventSeo = require('./lib/event-seo');
const cwv = require('./lib/seo-cwv');
const stepLocale = require('./lib/step-locale');
const latamHub = require('./lib/latam-hub');
const latamHubLocales = Object.fromEntries(Object.entries(latamHub.FILES).map(([lang, file]) => [file, lang]));
const latamHubAlternates = Object.fromEntries(Object.entries({ ...latamHub.PATHS, 'x-default': latamHub.ROOT }).map(([lang, page]) => [lang, schema.ORIGIN + page]));
/* Regional language hubs (PR #692): MT-labelled landing pages in one
 * hreflang cluster with the English homepage. Reviewed set — any other
 * non-English page still fails below. */
const regionalHubs = {
  'index.html': 'en', 'ar/index.html': 'ar', 'tr/index.html': 'tr',
  'fr/index.html': 'fr', 'de/index.html': 'de', 'hi/index.html': 'hi',
  'es/index.html': 'es', 'pt-br/index.html': 'pt-BR'
};
const regionalAlternates = {
  en: schema.ORIGIN + '/', ar: schema.ORIGIN + '/ar/', tr: schema.ORIGIN + '/tr/',
  fr: schema.ORIGIN + '/fr/', de: schema.ORIGIN + '/de/', hi: schema.ORIGIN + '/hi/',
  es: schema.ORIGIN + '/es/', 'pt-BR': schema.ORIGIN + '/pt-br/',
  'x-default': schema.ORIGIN + '/'
};
/* Bilingual formulas cheat sheet (en/ar reciprocal pair, reviewed set). */
const formulasPages = {
  'tools/power-transformer-formulas/index.html': 'en',
  'ar/power-transformer-formulas/index.html': 'ar'
};
const formulasAlternates = {
  en: schema.ORIGIN + '/tools/power-transformer-formulas/',
  ar: schema.ORIGIN + '/ar/power-transformer-formulas/',
  'x-default': schema.ORIGIN + '/tools/power-transformer-formulas/'
};
/* Bilingual OLTC guide (en/es reciprocal pair, reviewed set — PR #791).
 * Registered by the 2026-12-25 deep audit (WS1): without this set, this
 * check fails both guide pages and the Netlify chain dies at this step. */
const oltcGuidePages = {
  'guides/oltc-hunting-tap-changer/index.html': 'en',
  'es/oltc-hunting-tap-changer/index.html': 'es'
};
const oltcGuideAlternates = {
  en: schema.ORIGIN + '/guides/oltc-hunting-tap-changer/',
  es: schema.ORIGIN + '/es/oltc-hunting-tap-changer/',
  'x-default': schema.ORIGIN + '/guides/oltc-hunting-tap-changer/'
};

const DIST = process.argv[2] || 'dist';
const problems = [];

function fail(msg) { problems.push(msg); }

/* Empty pads ("Published by —", "07 05") and a title that starts without its
 * subject ("for HVDC", "Why years") are template failures. */
function findTemplateFault(title, description) {
  const blob = String(title || '') + '\n' + String(description || '');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|\u26A1/u.test(title)) return 'emoji in title';
  if (/Published by\s+—/.test(blob)) return 'empty publisher';
  if (/—\s+\d{2}\s+\d{2}\b/.test(blob)) return 'bare date fragment';
  if (/\bindustry pages\b/.test(title)) return 'dangling industry pages';
  const head = String(title || '')
    .replace(/\s+\|\s+Transformer Events\s+\|\s+TransformerPath$/, '')
    .replace(/\s+\|\s+TransformerPath$/, '');
  if (/^for\s+(?:HVDC|&)/i.test(head)) return 'title is missing its subject';
  if (/\bWhy years\b/.test(head)) return 'title is missing a word';
  if (/—\s*$/.test(head) || /\s—\s+—/.test(head)) return 'empty dash';
  return '';
}

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html') && e.name !== 'fo-verify.html' && e.name !== 'yandex_3a60c13f0b62b4c1.html') out.push(p);
  });
  return out;
}

function relOf(file) {
  return path.relative(DIST, file).split(path.sep).join('/');
}

function forbiddenFacts(node, rel) {
  const blob = JSON.stringify(node);
  if (/"aggregateRating"/.test(blob) || /"reviewCount"/.test(blob)) {
    fail(rel + ': JSON-LD includes a rating');
  }
  if (/"@type":"Review"/.test(blob) || /"@type":"AggregateRating"/.test(blob)) {
    fail(rel + ': JSON-LD includes a review');
  }
  if (/"streetAddress"/.test(blob) && rel !== 'events/ep-shanghai-2026/index.html') {
    fail(rel + ': JSON-LD includes a street address');
  }
}

function hasSearchAction(nodes) {
  return nodes.some(function (n) {
    if (n['@type'] !== 'WebSite' || !n.potentialAction) return false;
    const action = n.potentialAction;
    const target = action.target && (action.target.urlTemplate || action.target);
    return action['@type'] === 'SearchAction' &&
      String(target).indexOf('/search.html?q={search_term_string}') !== -1;
  });
}

function breadcrumbsOk(nodes) {
  const b = nodes.filter(function (n) { return n['@type'] === 'BreadcrumbList'; })[0];
  if (!b || !Array.isArray(b.itemListElement) || !b.itemListElement.length) return false;
  return b.itemListElement.every(function (item, i) {
    return item.position === i + 1 && item.name && item.item;
  });
}

if (!fs.existsSync(DIST)) {
  console.error('check-seo: missing ' + DIST);
  process.exit(1);
}

const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
if (!/Sitemap:\s*https:\/\/transformerpath\.com\/sitemap\.xml/i.test(robots)) {
  fail('robots.txt does not point at https://transformerpath.com/sitemap.xml');
}

const cat = catalog.create();
const files = walk(DIST, []);
const titles = {};
const descs = {};
const stepPages = new Set();
const companyLocales = require('./lib/company-profile-locales');
const checkedCompanyLocales = new Set();
const inbound = {};

files.forEach(function (file) {
  const rel = relOf(file);
  const source = fs.readFileSync(file, 'utf8');
  const pub = html.publicPath(rel);
  inbound[pub] = inbound[pub] || 0;
  const title = html.stripTags((source.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const description = html.metaContent(source, 'description');
  const canon = (source.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
    source.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i) || [])[1] || '';
  const noindex = html.isNoindex(source);
  const lang = (source.match(/<html[^>]*\blang=["']([^"']+)["']/i) || [])[1] || 'en';
  const stepLang = rel === stepLocale.ES_FILE ? 'es' : (rel === stepLocale.EN_FILE ? 'en' : '');
  if (stepLang && lang !== stepLang) fail(rel + ': expected html lang=' + stepLang);
  const hubLang = latamHubLocales[rel];
  if (hubLang && lang !== hubLang) fail(rel + ': expected html lang=' + hubLang);
  const companyLocale = companyLocales.forRel(rel);
  if (companyLocale && lang !== companyLocales.localeForRel(rel)) {
    fail(rel + ': wrong HTML language for company profile');
  }
  const regionalLang = regionalHubs[rel];
  if (regionalLang && lang !== regionalLang) fail(rel + ': expected html lang=' + regionalLang);
  const formulasLang = formulasPages[rel];
  if (formulasLang && lang !== formulasLang) fail(rel + ': expected html lang=' + formulasLang);
  const oltcLang = oltcGuidePages[rel];
  if (oltcLang && lang !== oltcLang) fail(rel + ': expected html lang=' + oltcLang);
  if (!stepLang && !hubLang && !companyLocale && !regionalLang && !formulasLang && !oltcLang && lang && lang.toLowerCase().indexOf('en') !== 0) {
    fail(rel + ': non-English page outside the reviewed translation map');
  }

  const eventProfile = /data-tp-event-role="(?:hub|edition)"/.test(source);
  const titleMax = 60; /* FIX-ALL 2026-12-26 title budget (was 65) */
  const escLen = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
  const geoTitle = /^directory\/(?:region|country)\/[^/]+\/index\.html$/.test(rel) &&
    /^.+ transformer manufacturers \| TransformerPath$/.test(title);
  const templatedTitle = /^(?:manufacturers|markets|guides)\//.test(rel) ||
    /^tenders\/(?:category|country)\//.test(rel) ||
    /^tenders\/[^/]+\/index\.html$/.test(rel);
  const approvedTitle = templatedTitle ? '' : require('./lib/title-defect-fixes').forRel(rel);
  if (approvedTitle && title !== approvedTitle) fail(rel + ': flagged title differs (' + title + ')');
  const approvedLong = !!(approvedTitle && title === approvedTitle && escLen(title) > titleMax);
  const intelTitle = rel === 'intel.html' &&
    title === 'Daily Transformer Intel — tenders and awards | TransformerPath';
  const sitePrepTitle = rel === 'knowledge/transformer-site-preparation.html' &&
    title === 'What Site Preparation Does a Transformer Need?';
  const fullHitachiTitle = /^events\/hitachi-energy-transformer-connect(?:-2026)?\/index\.html$/.test(rel) &&
    /Transformer Connect(?: 20\d{2})?: Uncovering the new operating reality of distribution grids/.test(title) &&
    /\| Transformer Events \| TransformerPath$/.test(title) &&
    title.length <= 140;
  const hydrogenExpoTitle = rel === 'events/hydrogen-and-carbon-capture-technology-expo-mena-2027/index.html' &&
    title === 'Hydrogen & CCUS Expo MENA 2027, Abu | TransformerPath';
  if (/[—–-]\s+(?:site guide|transformer industry(?: platform)?|guide)\b/i.test(title)) fail(rel + ': template title suffix (' + title + ')');
  if (/[—–-]\s+editions\b/.test(title)) fail(rel + ': em dash editions (' + title + ')');
  if (/[—–-]\s+Transformer (?:Project|Tender)\b/.test(title)) fail(rel + ': cut project or tender title (' + title + ')');
  const keepsBrand = /\|\s*TransformerPath$/.test(title);
  if (!approvedLong && !geoTitle && !intelTitle && !sitePrepTitle && !fullHitachiTitle && !hydrogenExpoTitle && title.length < 12) fail(rel + ': title length ' + title.length + ' (' + title + ')');
  if (!approvedLong && !geoTitle && !intelTitle && !sitePrepTitle && !fullHitachiTitle && !hydrogenExpoTitle && escLen(title) > titleMax && keepsBrand) fail(rel + ': title length ' + escLen(title) + ' (' + title + ')');
  if (!fullHitachiTitle && !hydrogenExpoTitle && !intelTitle && !sitePrepTitle && escLen(title) + ' | TransformerPath'.length <= titleMax && !/\|\s*TransformerPath$/.test(title) && title.indexOf('TransformerPath') === -1) {
    fail(rel + ': title omits the brand though it fits (' + title + ')');
  }
  if (eventProfile) {
    const brands = title.match(/TransformerPath/g) || [];
    if (brands.length > 1) fail(rel + ': event title brand count ' + brands.length + ' (' + title + ')');
    if (escLen(title) + ' | TransformerPath'.length <= titleMax && !/\|\s*TransformerPath$/.test(title)) fail(rel + ': event title suffix (' + title + ')');
    if (/\sprofile\b/i.test(title) || /\| transformer event\b/i.test(title)) {
      fail(rel + ': old event title (' + title + ')');
    }
  }
  const templateFault = findTemplateFault(title, description);
  if (templateFault) fail(rel + ': ' + templateFault + ' (' + title + ')');
  if (rel === 'events.html') {
    const brands = title.match(/TransformerPath/g) || [];
    if (brands.length !== 1) fail('events.html title brand count ' + brands.length + ' (' + title + ')');
    if (/TransformerPath\s*\|\s*TransformerPath/.test(title)) fail('events.html duplicates the brand (' + title + ')');
  }
  if (description.length < 140 || description.length > 160) {
    fail(rel + ': description length ' + description.length);
  }
  if (titles[title]) fail(rel + ': duplicate title with ' + titles[title]);
  else titles[title] = rel;
  if (descs[description]) fail(rel + ': duplicate description with ' + descs[description]);
  else descs[description] = rel;

  if (!canon) fail(rel + ': missing canonical');
  else if (!noindex && canon !== html.publicUrl(rel)) fail(rel + ': canonical ' + canon + ' is not self');
  else if (noindex && canon.indexOf(schema.ORIGIN) !== 0) fail(rel + ': canonical is not on-site');

  const alternateLinks = (source.match(/<link\b[^>]*>/gi) || []).filter(function (tag) {
    return /\brel=["']alternate["']/i.test(tag) && /\bhreflang\s*=/i.test(tag);
  });
  if (stepLang && !noindex) {
    stepPages.add(rel);
    const expected = Object.keys(stepLocale.LANGUAGES);
    if (alternateLinks.length !== expected.length || expected.some(function (l) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === l &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === stepLocale.LANGUAGES[l];
      }).length !== 1;
    })) fail(rel + ': incorrect or non-reciprocal STEP language links');
  } else if (hubLang && !noindex) {
    const expected = Object.keys(latamHubAlternates);
    if (alternateLinks.length !== expected.length || expected.some(function (l) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === l &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === latamHubAlternates[l];
      }).length !== 1;
    })) fail(rel + ': invalid Latin America hub language links');
  } else if (regionalLang && !noindex) {
    const expected = Object.keys(regionalAlternates);
    if (alternateLinks.length !== expected.length || expected.some(function (l) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === l &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === regionalAlternates[l];
      }).length !== 1;
    })) fail(rel + ': invalid regional hub language links');
  } else if (formulasLang && !noindex) {
    const expected = Object.keys(formulasAlternates);
    if (alternateLinks.length !== expected.length || expected.some(function (l) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === l &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === formulasAlternates[l];
      }).length !== 1;
    })) fail(rel + ': invalid formulas language links');
  } else if (oltcLang && !noindex) {
    const expected = Object.keys(oltcGuideAlternates);
    if (alternateLinks.length !== expected.length || expected.some(function (l) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === l &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === oltcGuideAlternates[l];
      }).length !== 1;
    })) fail(rel + ': invalid OLTC guide language links');
  } else if (companyLocale && !noindex) {
    checkedCompanyLocales.add(rel);
    const links = Object.entries(companyLocale.alternates);
    if (alternateLinks.length !== links.length || links.some(function ([language, url]) {
      return alternateLinks.filter(function (tag) {
        return (tag.match(/\bhreflang=["']([^"']+)["']/i) || [])[1] === language &&
          (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] === url;
      }).length !== 1;
    })) fail(rel + ': incorrect or non-reciprocal company language links');
  } else if (alternateLinks.length) {
    fail(rel + ': hreflang is present outside a reviewed translation set');
  }

  const blocks = schema.extractJsonLd(source);
  blocks.forEach(function (b) {
    if (b && b.__invalid) fail(rel + ': invalid JSON-LD ' + b.error);
  });
  const nodes = schema.flatten(blocks);
  nodes.forEach(function (n) { if (!n.__invalid) forbiddenFacts(n, rel); });
  const siteOrg = nodes.some(function (n) {
    return n['@type'] === 'Organization' && n.name === 'TransformerPath' && n.url === schema.ORIGIN + '/';
  });
  if (!siteOrg) fail(rel + ': missing TransformerPath Organization');
  if (hasSearchAction(nodes)) fail(rel + ': WebSite SearchAction target is the robots-blocked /search.html (removed by the 2026-12-25 AEO pack)');
  if (!breadcrumbsOk(nodes)) fail(rel + ': BreadcrumbList is missing or unordered');

  if (rel === 'faq.html') {
    const faqs = nodes.filter(function (n) { return n['@type'] === 'FAQPage'; });
    if (faqs.length !== 1) fail(rel + ': expected exactly one FAQPage node');
    else {
      const visible = [];
      const re = /<details\b[^>]*class=["'][^"']*\bfaq\b[^"']*["'][^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/details>/gi;
      let match;
      while ((match = re.exec(source))) visible.push({
        name: html.stripTags(match[1]), answer: html.stripTags(match[2])
      });
      const questions = faqs[0].mainEntity || [];
      if (questions.length !== visible.length) fail(rel + ': FAQPage count differs from visible questions and answers');
      questions.forEach(function (q, i) {
        if (!visible[i] || q['@type'] !== 'Question' || q.name !== visible[i].name ||
            !q.acceptedAnswer || q.acceptedAnswer['@type'] !== 'Answer' ||
            q.acceptedAnswer.text !== visible[i].answer) {
          fail(rel + ': FAQPage question/answer mismatch at ' + (i + 1));
        }
      });
    }
  }

  if (/^events\/[^/]+\/index\.html$/.test(rel)) {
    const role = catalog.eventRoleOf(source);
    const eventNodes = nodes.filter(function (n) { return n['@type'] === 'Event'; });
    if (role === 'hub') {
      const seriesNodes = nodes.filter(function (n) { return n['@type'] === 'CollectionPage'; });
      if (!seriesNodes.length) fail(rel + ': series hub is missing CollectionPage');
      if (eventNodes.length) fail(rel + ': series hub is typed as Event');
      seriesNodes.forEach(function (n) {
        if (n.startDate) fail(rel + ': series hub claims a dated occurrence');
      });
    } else if (!eventNodes.length) {
      /* An edition without a confirmed date or place is a WebPage about the
       * event. It must not be an Event, which needs startDate and location. */
      const listing = nodes.filter(function (n) { return n['@type'] === 'WebPage' && n.about && n.about.name; });
      if (!listing.length) fail(rel + ': missing Event');
    } else if (!/http-equiv=["']refresh["']/i.test(source)) {
      eventNodes.forEach(function (n) {
        if (!n.startDate) fail(rel + ': Event without startDate');
        if (!n.location) fail(rel + ': Event without location');
      });
      const id = catalog.eventIdOf(source);
      const byId = id ? cat.events.filter(function (ev) { return ev && ev.id === id; }) : [];
      const rec = byId.length === 1 ? byId[0] : catalog.matchEvent(cat.events, html.h1(source));
      const status = rec ? resolveStatus(rec).key : 'MONITORING';
      const firm = status === 'CONFIRMED_UPCOMING' || status === 'LIVE' || status === 'COMPLETED';
      eventNodes.forEach(function (n) {
        const scheduled = String(n.eventStatus || '').indexOf('EventScheduled') !== -1;
        if (status === 'COMPLETED' && scheduled) fail(rel + ': past event marked as upcoming');
        const online = !!(rec && schema.isOnlineEvent({ type: rec.type, city: rec.c || rec.city, venue: rec.v || rec.venue }));
        const hasPlace = !online && !!(rec && ((rec.c && !/^online\b/i.test(rec.c)) || (rec.city && !/^online\b/i.test(rec.city)) || rec.co || rec.country || schema.venueIsReal(rec.v || rec.venue)));
        const webinar = online && !!(rec && /^https?:\/\//i.test(rec.official_url || rec.u || ''));
        if (firm && rec && (rec.s || rec.start) && (hasPlace || webinar)) {
          if (status !== 'COMPLETED' && !scheduled) fail(rel + ': confirmed event missing EventScheduled');
          const start = rec.s || rec.start;
          const gotStart = String(n.startDate || '');
          if (gotStart.slice(0, 10) !== start) fail(rel + ': startDate ' + gotStart + ' != ' + start);
          /* A plain calendar date is a valid schema.org Date; date+offset
           * without a time is invalid ISO 8601, so timezone is only
           * required when a clock time is actually published. */
          if (gotStart.indexOf('T') !== -1 && !/T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/.test(gotStart)) fail(rel + ': startDate datetime missing timezone ' + gotStart);
          const clocks = schema.clocksIn((rec.v || rec.venue || '') + ' ' + (rec.d || rec.description || ''));
          if (clocks.length && gotStart.indexOf('T') === -1) fail(rel + ': start time missing ' + gotStart);
          const end = rec.e || rec.end;
          if (end && n.endDate && String(n.endDate).slice(0, 10) !== end) fail(rel + ': endDate ' + n.endDate + ' != ' + end);
          if (end && end !== start && !n.endDate) fail(rel + ': endDate missing');
          if (online) {
            if (String(n.eventAttendanceMode || '').indexOf('OnlineEventAttendanceMode') === -1) {
              fail(rel + ': online event is not OnlineEventAttendanceMode');
            }
            if (!n.location || n.location['@type'] !== 'VirtualLocation' || !/^https?:\/\//i.test(n.location.url || '')) {
              fail(rel + ': online event missing VirtualLocation');
            }
          } else if (hasPlace) {
            if (!n.location || n.location['@type'] !== 'Place') fail(rel + ': scheduled event missing Place');
            if (n.location && n.location.address && n.location.address['@type'] !== 'PostalAddress') {
              fail(rel + ': location address is not PostalAddress');
            }
          }
          if (!n.eventAttendanceMode) fail(rel + ': scheduled event missing eventAttendanceMode');
          const org = rec.organiser || rec.organizer || '';
          if (org) {
            const list = Array.isArray(n.organizer) ? n.organizer : (n.organizer ? [n.organizer] : []);
            const names = list.map(function (item) { return item && item.name; }).filter(Boolean);
            if (!names.length || names.some(function (name) { return String(org).indexOf(name) === -1; })) {
              fail(rel + ': organizer missing');
            }
          }
          const official = rec.official_url || '';
          const registrationUrl = (rec.registration && rec.registration.url) || '';
          // The public EP Shanghai offer should stay usable when the time-limited
          // invitation link stops. Accept only the configured organiser fallback.
          const visitorFallback = rel === 'events/ep-shanghai-2026/index.html' && /^(https:\/\/www\.epchinashow\.com\/EP\/)/.test(rec.visitor_cta && rec.visitor_cta.href_after || '')
            ? rec.visitor_cta.href_after : '';
          const offers = Array.isArray(n.offers) ? n.offers : (n.offers ? [n.offers] : []);
          if (/^https?:\/\//i.test(official) && !offers.some(function (o) {
            return o && (o.url === official || (registrationUrl && o.url === registrationUrl) || (visitorFallback && o.url === visitorFallback));
          })) {
            fail(rel + ': offers.url is not the official site');
          }
          const paper = (rec.deadlines || []).find(function (d) {
            return d && d.kind === 'call_for_papers' && /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || '')) && /^https?:\/\//i.test(String(d.source_url || ''));
          });
          if (paper && !offers.some(function (o) {
            return o && o['@type'] === 'Offer' && o.name === 'Call for papers' &&
              String(o.validThrough || '').slice(0, 10) === paper.date && o.url === paper.source_url;
          })) {
            fail(rel + ': call for papers validThrough missing');
          }
        } else if (scheduled || n.startDate) {
          fail(rel + ': unconfirmed event claims a firm date or EventScheduled');
        }
        schema.validateEventNode(n).forEach(function (err) { fail(rel + ': ' + err); });
        const recordedImage = rec && (rec.image || rec.image_url) || '';
        if (eventSeo.isRealEventImage(recordedImage)) {
          if (n.image !== recordedImage) fail(rel + ': recorded event image missing');
        } else if (n.image) {
          fail(rel + ': image set without an event image on the record');
        }
      });
    }
  }

  if (rel === 'events.html') {
    const lists = nodes.filter(function (n) { return n['@type'] === 'ItemList'; });
    const events = nodes.filter(function (n) { return n['@type'] === 'Event'; });
    if (lists.length !== 1) fail('events.html: expected one ItemList, found ' + lists.length);
    if (!events.length) fail('events.html: missing Event');
    const today = platformToday();
    if (lists[0] && lists[0].numberOfItems !== (lists[0].itemListElement || []).length) {
      fail('events.html: ItemList count does not match its events');
    }
    events.forEach(function (n) {
      if (!n.name || !n.startDate || !n.location || !n.eventAttendanceMode || !n.url) {
        fail('events.html: Event is missing a field the record should support (' + (n.name || 'unnamed') + ')');
      }
      const end = String(n.endDate || n.startDate || '').slice(0, 10);
      if (end && end < today && String(n.eventStatus || '').indexOf('EventScheduled') !== -1) {
        fail('events.html: past event marked as upcoming (' + n.name + ')');
      }
      schema.validateEventNode(n).forEach(function (err) { fail('events.html: ' + err); });
    });
  }

  if (rel === 'intel.html') {
    cat.intelArticles.forEach(function (it) {
      const found = nodes.find(function (n) {
        return n['@type'] === 'NewsArticle' && String(n['@id'] || '').indexOf('#' + it.id) !== -1;
      }) || nodes.find(function (n) {
        return n['@type'] === 'NewsArticle' &&
          n.headline === it.headline &&
          n.datePublished === it.datePublished &&
          ((n.author && (n.author.name || n.author)) || (n.publisher && n.publisher.name));
      });
      if (!found) fail('intel.html: missing NewsArticle for ' + it.id);
      else {
        if (!found.image) fail('intel.html: NewsArticle missing image for ' + it.id);
        const key = String(it.sourceUrl || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '').split('?')[0].toLowerCase();
        const canonical = (key && cat.intelPageByUrl && cat.intelPageByUrl[key]) || '';
        if (canonical && found.url !== canonical) fail('intel.html: NewsArticle missing canonical url for ' + it.id);
      }
    });
  }

  if (/^intel\/\d{4}\/\d{2}\/[^/]+\/index\.html$/.test(rel)) {
    const article = nodes.find(function (n) { return n['@type'] === 'NewsArticle'; });
    if (!article) fail(rel + ': missing NewsArticle');
    else if (!article.image) fail(rel + ': NewsArticle missing image');
  }

  if (/^manufacturers\/[^/]+\/index\.html$/.test(rel) && cat.companies[rel.split('/')[1]]) {
    const c = cat.companies[rel.split('/')[1]];
    const entry = nodes.find(function (n) {
      return (n['@type'] === 'Organization' || n['@type'] === 'LocalBusiness') && n.name === c.name;
    });
    if (!entry) fail(rel + ': missing Organization for ' + c.name);
    else if (entry['@type'] === 'LocalBusiness') fail(rel + ': LocalBusiness without a sourced street');
  }

  if (source.indexOf('fonts.googleapis.com/css2') !== -1 && source.indexOf('rel="preload" as="style"') === -1) {
    fail(rel + ': Google font stylesheet is not preloaded');
  }
  // Only a static <script src=...adsbygoogle.js> tag counts: the consent-gated
  // slot creates the loader dynamically (async) after Accept, which is deferred.
  if (/<script\b[^>]*\bsrc\s*=\s*["'][^"']*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/.test(source) &&
      !/defer[^>]*adsbygoogle|adsbygoogle\.js[^>]*defer/.test(source)) {
    fail(rel + ': AdSense loader is not deferred');
  }
  if (/s\.async=1;s\.src="https:\/\/emrldtp\.com/.test(source)) {
    fail(rel + ': Travelpayouts loader still loads during parse');
  }
  const scriptRe = /<script\b([^>]*)>/gi;
  let sm;
  while ((sm = scriptRe.exec(source))) {
    const attrs = sm[1];
    if (!/\bsrc\s*=/i.test(attrs)) continue;
    if (/\b(?:defer|async)\b/i.test(attrs)) continue;
    if (/type\s*=\s*["']module["']/i.test(attrs)) continue;
    // 3D boot files stay blocking so the inline scene script sees THREE.
    if (cwv.scriptKeepsParserOrder(attrs)) continue;
    fail(rel + ': blocking script ' + attrs.slice(0, 80));
    break;
  }

  const imgRe = /<img(?=[\s>])[^>]*>/gi;
  let im;
  let imgIndex = 0;
  while ((im = imgRe.exec(source))) {
    imgIndex++;
    const tag = im[0];
    const src = (tag.match(/\bsrc=["']([^"']+)["']/i) || [])[1] || '';
    if (/^(?:https?:|data:)/i.test(src)) continue;
    const local = path.resolve(path.dirname(file), src.split('?')[0].split('#')[0].replace(/^\//, ''));
    // Root-absolute src is relative to dist, not the file directory.
    const abs = src.charAt(0) === '/' ? path.join(DIST, src.split('?')[0]) : local;
    if (!fs.existsSync(abs)) continue;
    const dim = cwv.imageSize(abs);
    if (dim && dim.w && (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag))) {
      fail(rel + ': image missing dimensions ' + src);
    }
    if (imgIndex > 1 && !/\bloading=/.test(tag)) fail(rel + ': image missing loading ' + src);
  }
});

// Inbound links. Re-read stamped HTML.
files.forEach(function (file) {
  const rel = relOf(file);
  const source = fs.readFileSync(file, 'utf8');
  const re = /\shref=["']([^"'#?]+)["']/gi;
  let m;
  while ((m = re.exec(source))) {
    let href = m[1];
    if (/^(?:mailto:|tel:|javascript:|data:)/i.test(href)) continue;
    if (/^https?:\/\//i.test(href)) {
      if (href.indexOf(schema.ORIGIN) !== 0) continue;
      href = href.slice(schema.ORIGIN.length) || '/';
    } else if (href.charAt(0) !== '/') {
      const dir = path.posix.dirname(rel);
      href = '/' + path.posix.normalize((dir === '.' ? '' : dir + '/') + href);
    }
    if (href.endsWith('/index.html')) href = href.slice(0, -10);
    if (href === '/index.html') href = '/';
    if (inbound[href] != null) inbound[href]++;
    else if (inbound[href + '/'] != null) inbound[href + '/']++;
    else if (href.endsWith('/') && inbound[href.slice(0, -1)] != null) inbound[href.slice(0, -1)]++;
  }
});

files.forEach(function (file) {
  const rel = relOf(file);
  const source = fs.readFileSync(file, 'utf8');
  if (html.isNoindex(source)) return;
  const pub = html.publicPath(rel);
  if (pub === '/') return;
  if (!inbound[pub]) fail(rel + ': orphan page (no internal link)');
});

if (stepPages.size && stepPages.size !== 2) fail('STEP language pair is incomplete');
companyLocales.allPairs().forEach(function (p) {
  if (!checkedCompanyLocales.has(p.rel) || !checkedCompanyLocales.has(p.native)) {
    fail(p.rel + ': reviewed bilingual company profile pair is incomplete');
  }
});

if (problems.length) {
  console.error('SEO CHECK FAILED — ' + problems.length + ' problem(s):');
  problems.slice(0, 40).forEach(function (p) { console.error('  - ' + p); });
  if (problems.length > 40) console.error('  … and ' + (problems.length - 40) + ' more');
  process.exit(1);
}
console.log('SEO CHECK OK — ' + files.length + ' pages, unique titles and descriptions, schema rules held');
