'use strict';

/* Organic events-hub spotlight for STEP 2027. Not a paid placement:
 * do not route this through paidListings.featuredEventHtml, and do not
 * add a partner, featured, or sponsored badge. Promo materials need
 * approval before any referral commission is live. */
const ID = 'step-power-transformers-2027';
const EDITION = '/events/' + ID + '/';
/* Outbound registration URL. Replace this one line with a tracked
 * referral link after promo materials are approved. */
const STEP_REGISTRATION_URL = 'https://step-latam.com/en/';

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function registrationUrl() {
  try {
    const url = new URL(STEP_REGISTRATION_URL);
    return url.protocol === 'https:' && !url.username && !url.password ? STEP_REGISTRATION_URL : '';
  } catch (e) {
    return '';
  }
}

function active(event, today) {
  return !!(event && event.id === ID && event.date_status === 'CONFIRMED' &&
    event.relevance_tier === 'CORE' && event.city === 'Medellín' &&
    event.venue === 'Hotel InterContinental Medellín' && event.country === 'Colombia' &&
    event.start === '2027-03-03' && event.end === '2027-03-05' && today <= event.end);
}

function spotlight(event, today, placement) {
  const href = registrationUrl();
  if (!href || !active(event, today)) return '';
  const hub = placement === 'events_hub';
  return `<aside class="card" id="step-registration" aria-labelledby="step-registration-title" style="margin:16px 0;padding:16px;border-inline-start:3px solid var(--accent)">
  <p style="margin:0 0 4px;color:var(--muted);font-size:.85rem">Industry event spotlight</p>
  <p id="step-registration-title" style="margin:0 0 8px;font-size:1.25rem;font-weight:700">STEP 2027 — Power Transformers Seminar</p>
  <p>3–5 March 2027 · Hotel InterContinental Medellín, Colombia. Organiser-confirmed power-transformer seminar. This link opens the organiser site. TransformerPath does not sell tickets for this event.</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center">
    <a class="btn btn-amber btn-sm" style="min-height:44px;white-space:normal" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" data-track="event_registration_click" data-track-event_id="${ID}" data-track-registration_type="organiser" data-track-placement="${escAttr(placement)}">Register with the organiser</a>
    ${hub ? '<a href="' + EDITION + '" style="display:inline-flex;align-items:center;min-height:44px">Event details</a>' : ''}
  </div>
</aside>`;
}

module.exports = { ID, EDITION, STEP_REGISTRATION_URL, registrationUrl, active, spotlight };
