// Netlify function: email a human-readable lead notification for any site form
// submission. Forms still POST to Netlify Forms (which stores submissions); this
// function sends you a formatted email so a high-intent lead like a manufacturer
// software enquiry never sits unnoticed.
//
// Environment variables:
//   RESEND_API_KEY  — Resend API key (https://resend.com/api-keys). Required to send.
//   RESEND_FROM     — verified sender, e.g. "TransformerPath <noreply@transformerpath.com>"
//                     (default: "TransformerPath <onboarding@resend.dev>")
//   NOTIFY_TO       — where notifications go (default: hello@transformerpath.com)
//
// If RESEND_API_KEY is not set the function does NOT fail the form: it logs the
// lead and returns { sent:false, reason:'not_configured' } so the visitor still
// sees success. To flip on real email, set the key and redeploy.
//
// Recipients are only NOTIFY_TO (the site inbox). The form's email is a field
// in the body, never a recipient. An RFQ email is sent only when Netlify's
// CONTEXT is production and the request host is this site (or absent, as in
// a direct function test). Deploy previews, branch deploys, and a missing
// CONTEXT are recorded and not sent, including when a Resend key is present.
//
// Reliability (2026-12-13 system design): the Resend call goes through
// lib/job-queue (deterministic job id, exponential backoff + jitter,
// dead-letter log line) and lib/resilience (5s timeout, circuit breaker
// shared across warm invocations). Transient failures (network, timeout,
// 408/429/5xx) retry up to 3 attempts inside this invocation — the queue
// store is in-memory, so nothing is promised beyond it; Netlify Forms
// remains the durable record of the lead. A 4xx rejection is not retried.
// The deterministic job id is sent as the provider Idempotency-Key
// (hour-bucketed, so a genuinely repeated enquiry an hour later still
// emails, while retries of this submission cannot double-send).

const { createJobQueue } = require('../lib/job-queue');
const { fetchWithTimeout, createCircuitBreaker, isRetryableStatus } = require('../lib/resilience');

const resendBreaker = createCircuitBreaker({
  name: 'resend',
  failureThreshold: 5,
  resetTimeoutMs: 30000,
  isFailure: (err, res) => !!err || isRetryableStatus(res && res.status),
  onStateChange: (e) => console.warn('notify: resend circuit ' + e.from + ' -> ' + e.to),
});

const idempotency = require('../lib/idempotency');
const rateLimit = require('../lib/rate-limit');

function envMail() {
  return {
    key: (process.env.RESEND_API_KEY || '').trim(),
    to: (process.env.NOTIFY_TO || 'hello@transformerpath.com').trim(),
    from: (process.env.RESEND_FROM || 'TransformerPath <onboarding@resend.dev>').trim(),
    context: (process.env.CONTEXT || '').trim()
  };
}

// Nicely printable field order for the email body.
const FIELD_ORDER = ['form', 'form-name', 'reference', 'name', 'company', 'email', 'phone', 'country', 'request_path', 'category', 'quantity', 'rating', 'voltage', 'standard', 'details', 'deadline', 'delivery_by', 'budget', 'destination', 'slot_confirmed', 'slot_confirmed_on', 'slot_reference', 'spec_freeze_date', 'price_impact_after_freeze', 'delivery_impact_after_freeze', 'consent', 'consent_version', 'consent_at', 'range', 'interest', 'service', 'product', 'seats', 'standards', 'message', 'url', 'note'];
const OMIT = { 'bot-field': 1, bot_field: 1, consent_text: 1, attachment: 1 };

function formName(data) {
  return String((data && (data.form || data['form-name'])) || '').trim();
}

const PRODUCTION_HOSTS = {
  'transformerpath.com': 1,
  'www.transformerpath.com': 1,
  'transformerpath.netlify.app': 1
};

function requestHost(event) {
  const headers = (event && event.headers) || {};
  const raw = headers.host || headers.Host || headers['x-forwarded-host'] || headers['X-Forwarded-Host'] || '';
  return String(raw).split(',')[0].trim().toLowerCase();
}

function productionDestination(mail, event) {
  if (mail.context !== 'production') return false;
  const host = requestHost(event);
  if (!host) return true;
  return !!PRODUCTION_HOSTS[host];
}

function previewRfq(data, mail, event) {
  return formName(data) === 'rfq' && !productionDestination(mail, event);
}

function fmtVal(field, v, labelOverride) {
  if (v === undefined || v === null || v === '') return null;
  const label = labelOverride || field.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return `${label}: ${Array.isArray(v) ? v.join(', ') : v}`;
}

function linesFor(data) {
  const keys = FIELD_ORDER.slice();
  Object.keys(data || {}).forEach((k) => {
    if (keys.indexOf(k) === -1 && !OMIT[k]) keys.push(k);
  });
  const rfqDates = formName(data) === 'rfq' && Object.prototype.hasOwnProperty.call(data, 'delivery_by');
  return keys.map((f) => {
    const label = rfqDates && f === 'deadline' ? 'Quote by'
      : rfqDates && f === 'delivery_by' ? 'Delivery needed by'
      : rfqDates && f === 'slot_confirmed' ? 'Written slot confirmation'
      : rfqDates && f === 'slot_confirmed_on' ? 'Slot confirmation date'
      : rfqDates && f === 'slot_reference' ? 'Slot confirmation reference'
      : rfqDates && f === 'spec_freeze_date' ? 'Spec-freeze deadline'
      : rfqDates && f === 'price_impact_after_freeze' ? 'Price impact after the spec freeze'
      : rfqDates && f === 'delivery_impact_after_freeze' ? 'Delivery or slot impact after the spec freeze'
      : rfqDates && f === 'request_path' ? 'Request path'
      : rfqDates && f === 'sst_architecture' ? 'SST / 800 V architecture'
      : rfqDates && f === 'sst_800v_arrangement' ? 'Monopolar 800 V or ±400 V'
      : rfqDates && f === 'sst_upstream_unit' ? 'Power or GSU unit still required'
      : rfqDates && f === 'sst_listing_status' ? 'UL 2877 / IEEE P3105 / OCP status, with source'
      : rfqDates && f === 'sst_utility_standard' ? 'Utility interconnection or type-test standard'
      : null;
    return fmtVal(f, data[f], label);
  }).filter(Boolean).join('\n');
}

exports.recipient = function () {
  return [envMail().to];
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }
  const mail = envMail();

  let data;
  try { data = JSON.parse(event.body || '{}'); } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  if (previewRfq(data, mail, event)) {
    console.log('RFQ notification withheld on ' + (mail.context || 'unset') + ' host=' + (requestHost(event) || 'none') + ' (no email sent). reference=' + (data.reference || ''));
    return {
      statusCode: 200,
      body: JSON.stringify({ sent: false, reason: 'preview_withheld', notification_prepared: true, to: 'site-inbox' })
    };
  }

  if (!mail.key) {
    console.log('Notifying form lead (RESEND_API_KEY not set — email not sent):', event.body || '(no body)');
    return { statusCode: 200, body: JSON.stringify({ sent: false, reason: 'not_configured' }) };
  }

  /* Identical resubmission inside 10 minutes (double-click, retry, the
   * same RFQ posted twice) replays the first send instead of emailing
   * the inbox again. Any changed field is a new enquiry. The primary
   * Netlify Forms submission is unaffected either way. */
  const idem = idempotency.resolveKey(event, 'notify', data);
  if (idempotency.seen(idem.key)) {
    return { statusCode: 200, body: JSON.stringify({ sent: true, deduped: true }) };
  }

  const limit = rateLimit.check(event, 'notify', { capacity: 10, refillPerMinute: 10 });
  if (!limit.allowed) return rateLimit.tooManyRequests(limit);

  const bodyText = `New TransformerPath enquiry\n\n${linesFor(data) || '(no fields captured)'}\n\n—\nSent from the TransformerPath website.`;
  const subject = '🔔 TransformerPath enquiry' + (data.form ? ` — ${data.form}` : '');
  const hourBucket = Math.floor(Date.now() / 3600000);

  const queue = createJobQueue({
    defaultMaxAttempts: 3,
    baseDelayMs: 300,
    maxDelayMs: 2000,
    onDeadLetter: (job) => {
      /* Structured, PII-free: ids/status only, never the lead's fields.
       * This log line is the dead-letter record until a durable store
       * lands; alert on "notify_dead_letter" (docs/system-design-2026-12-13.md). */
      console.error(JSON.stringify({
        event: 'notify_dead_letter', jobId: job.id, type: job.type,
        attempts: job.attempts, status: job.lastError && job.lastError.status,
        code: job.lastError && job.lastError.code,
      }));
    },
  });
  const { job } = queue.enqueue({
    type: 'notify-email',
    payload: { form: formName(data) || null, reference: data.reference || null },
    dedupeKey: { to: mail.to, subject, text: bodyText },
  });

  let providerStatus = null;
  const summary = await queue.process(async () => {
    let res;
    try {
      res = await resendBreaker.exec(() => fetchWithTimeout('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mail.key}`,
        'Idempotency-Key': job.id + ':' + hourBucket,
      },
      body: JSON.stringify({ from: mail.from, to: [mail.to], subject, text: bodyText }),
      }, { timeoutMs: 5000 }));
    } catch (err) {
      /* Breaker open: the 30s cooldown outlasts this invocation's retry
       * budget, so dead-letter now (lead is safe in Netlify Forms)
       * instead of burning attempts against a known-down upstream. */
      if (err && err.code === 'ECIRCUITOPEN') err.retryable = false;
      throw err;
    }
    if (!res.ok) {
      providerStatus = res.status;
      const t = typeof res.text === 'function' ? await res.text().catch(() => '') : '';
      console.error('Resend error:', res.status, t);
      const err = new Error('Resend HTTP ' + res.status);
      err.status = res.status;
      err.retryable = isRetryableStatus(res.status);
      const retryAfter = res.headers && typeof res.headers.get === 'function'
        ? Number(res.headers.get('retry-after')) : NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) err.retryAfterMs = retryAfter * 1000;
      throw err;
    }
    return { status: res.status || 200 };
  }, { waitForRetries: true, maxWaitMs: 10000 });

  const done = queue.get(job.id);
  if (done.status === 'completed') {
    idempotency.record(idem.key, { sent: true });
    return { statusCode: 200, body: JSON.stringify({ sent: true, attempts: done.attempts }) };
  }
  console.error('Notify failed after ' + done.attempts + ' attempt(s):',
    done.lastError && done.lastError.message);
  return {
    statusCode: 200,
    body: JSON.stringify({
      sent: false,
      reason: providerStatus ? 'provider_error' : 'error',
      attempts: done.attempts,
      dead_lettered: summary.deadLettered > 0,
    }),
  };
};
