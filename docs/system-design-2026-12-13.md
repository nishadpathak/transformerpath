# System design — queues, resilience, CDN/object storage (2026-12-13)

Scope of this slice: `lib/job-queue.js`, `lib/resilience.js`, one wired
path (`functions/notify.js`), and this plan. Everything else named here
is a plan with a trigger, not built work. Nothing in this document
claims durability, capacity, or traffic the current stack does not have.

## Where we actually are

- Static site built to `dist/`, served by Netlify's CDN; 29 Netlify
  functions for checkout, entitlement, notify, intel refresh, etc.
- Cache policy already exists in `netlify.toml`: content-hashed CSS/JS
  and `/vendor/*` are `immutable` for a year, HTML is
  `max-age=0, must-revalidate`, brand assets 7 days, intel/tenders short
  TTL with `stale-while-revalidate`.
- Binary weight in git is still small: `media/` ≈ 5.4 MB (largest file
  a 3.2 MB mp4), `brand/` ≈ 700 KB, `vendor/` ≈ 800 KB. `data/` is
  ≈ 24 MB of JSON — that is build input, not served objects.
- Outbound calls were bare `fetch()` with no timeout: Resend (notify,
  watchlist), Stripe (checkout/entitle/verify), RSS + EventRegistry
  (intel-source), a build hook (daily-rebuild). A hung upstream hung
  the function; a transient 500 silently lost the work.
- The intel briefing cache lives in `/tmp` — per-container, ephemeral.
  It is a cache, never a source of truth; `refresh-data.js` already
  treats it that way (last-good + `stale` flag).

## Implemented in this slice

### `lib/resilience.js`

- `fetchWithTimeout(url, opts, { timeoutMs })` — AbortController
  deadline; `TimeoutError` (`ETIMEDOUT`, retryable) is distinguished
  from a caller abort, which propagates untouched.
- `createCircuitBreaker({ failureThreshold, resetTimeoutMs, isFailure,
  onStateChange })` — closed → open after N consecutive failures →
  half-open single probe after cooldown → closed/re-open. Open-state
  rejections (`CircuitOpenError`, with `retryAfterMs`) never count as
  failures, so an open breaker cannot extend its own cooldown. For
  fetch-style calls, `isFailure: (err, res) => !!err ||
  isRetryableStatus(res.status)` keeps 4xx rejections from tripping it.
- `serveStaleOnError({ fetchFresh, readStale, maxStaleMs })` — fresh
  data, or last-good flagged `stale: true` **with its age**, or an
  honest rethrow. Stale data is never served unflagged or past
  `maxStaleMs`. Intended for intel/feed/price read paths; not yet wired
  into `refresh-data.js`, which already has equivalent last-good logic
  — adopt there only when that logic is next touched, to avoid two
  competing staleness rules.
- Timers are deliberately ref'd: an unref'd timer lets a bare Node
  process exit 0 while a retry/timeout is still awaited.

### `lib/job-queue.js`

- `enqueue({ type, payload, dedupeKey, maxAttempts, delayMs, priority })`,
  `process(handler, { waitForRetries, maxWaitMs, jobTimeoutMs })`,
  `deadLetters()`, `requeueDead(id)`, `stats()`.
- Deterministic ids: `type:sha256(canonical(type + dedupeKey))[0:32]`,
  canonical = recursively key-sorted JSON. Same logical job dedupes
  while pending/running; after completion/dead-letter the same payload
  may enqueue again (a repeated lead is not swallowed forever).
  Non-JSON payloads (circular, BigInt, functions) are rejected, not
  hashed into a misleading id.
- Retry: exponential backoff with equal jitter —
  `ceiling = min(maxMs, baseMs·2^(attempt-1))`,
  `delay = ceiling/2 + random·ceiling/2` — honouring a longer
  `retryAfterMs` (429 / circuit cooldown), capped at `maxMs`.
  `err.retryable === false` dead-letters immediately.
- Dead-letter: status `dead` with `lastError` + per-attempt `history`,
  plus an `onDeadLetter` hook for alerting.
- **Honest limit:** the default store is in-memory. It disciplines
  retries inside one invocation/process; it does not survive a cold
  start, deploy, or second container. Delivery is at-least-once —
  handlers must be idempotent, using the deterministic job id as the
  provider idempotency key where one exists.

### Wired path: `functions/notify.js`

Lead-notification email now runs as a `notify-email` job: 3 attempts,
300 ms base backoff (2 s cap), 5 s fetch timeout, module-level Resend
circuit breaker (5 consecutive failures → 30 s open; fail-fast
dead-letters instead of burning attempts, since the cooldown outlasts
the invocation). The deterministic job id is sent as Resend's
`Idempotency-Key`, hour-bucketed so retries cannot double-send but a
genuinely repeated enquiry an hour later still emails. Response
contract is unchanged (`{sent, reason}`), plus `attempts` /
`dead_lettered`. Dead-letters emit one PII-free structured log line:
`{"event":"notify_dead_letter","jobId":…,"attempts":…,"status":…}`.
Netlify Forms remains the durable record of the lead — if email
dead-letters, the lead is delayed, not lost. Worst-case added latency
is bounded (~3×5 s timeouts + backoff) and never blocks the form,
which posts fire-and-forget.

Not wired yet, in priority order when next touched: `watchlist-alerts`
+ `watchlist-subscribe` (same Resend shape), `intel-source` RSS/
EventRegistry fetches (timeout + per-feed breaker; a slow feed must not
stall the hourly refresh), `daily-rebuild` build hook. Stripe calls
get timeouts but **not** blind retries — see "What not to build".

## Queues: the durable step (plan, with trigger)

Trigger to build it: the first workload where losing the job on a cold
start loses money or a customer-visible promise — e.g. paid-listing
fulfilment emails, verified reminders at scale, or watchlist alerts
promised to paying users. Until then, in-invocation retry + dead-letter
logging is proportionate; a durable queue nobody monitors is worse.

Design when triggered (Supabase/Postgres already exists — no new
vendor):

```sql
create table public.jobs (
  id text primary key,              -- deterministic id from lib/job-queue
  type text not null,
  payload jsonb not null,
  status text not null default 'pending',  -- pending|running|completed|dead
  attempts int not null default 0,
  max_attempts int not null default 3,
  priority int not null default 0,
  next_run_at timestamptz not null default now(),
  lease_expires_at timestamptz,     -- visibility timeout for crashed workers
  last_error jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index jobs_due_idx on public.jobs (status, next_run_at, priority desc);
```

- Enqueue = `insert … on conflict (id) do nothing` (dedupe for free).
- Claim = one statement with `for update skip locked`, set
  `status='running'`, `lease_expires_at = now() + interval '2 minutes'`.
  Expired leases return to `pending` — that is the crash recovery.
- Worker = a scheduled Netlify function polling every minute (or
  `pg_cron` + `pg_net` if minute latency matters), draining a bounded
  batch through the same `process()` handler shape. The store seam in
  `lib/job-queue.js` (`get/put/list`) is where the adapter lands;
  callers do not change.
- Dead-letter = `status='dead'` rows, retained 90 days, requeue by
  flipping status — never delete the evidence of a failed customer job.
- RLS: service-role only; no anon/authenticated access to `jobs`.
- Payloads carry ids and references, not PII copies, wherever the
  handler can re-read the source record.

## CDN / object storage plan

Netlify's CDN is the CDN. There is no second CDN to add at this scale;
the work is cache policy and knowing when objects leave git.

Current policy is sound; keep these invariants:

| Class | Policy | Why |
|---|---|---|
| Content-hashed CSS/JS, `/vendor/*` | `immutable`, 1 y | URL changes when bytes change |
| HTML | `max-age=0, must-revalidate` | Daily intel must never sit stale |
| Intel/tenders | 300 s + SWR 60 s | Absorbs repeat hits, bounded staleness |
| Brand/og images | 7 d | Rarely change, not hashed |
| `sw.js`, `build.json` | revalidate | Update detection must work |

Gaps to close when media next changes (not built here): `media/*.mp4`
and poster images have no explicit rule — give them
`public, max-age=604800` (they are not content-hashed, so not
`immutable`), or hash their filenames at build time and then they can
be immutable like CSS/JS.

Move objects out of git when **any** trigger fires: total media
> ~50 MB, a single file > ~10 MB, user/supplier uploads exist, or paid
downloads (CSV/PDF packs) need per-buyer delivery. Then:

- **Store:** Supabase Storage (already a vendor; RLS + signed URLs) for
  private/paid objects; Cloudflare R2 only if egress volume makes
  Supabase pricing bite — decide on measured egress, not speculation.
  Netlify Blobs is acceptable for function-side cache artefacts
  (e.g. replacing the `/tmp` briefing cache) but is not a media CDN.
- **Keys:** content-addressed where possible
  (`media/<sha256-16>-<slug>.mp4`) so objects are immutable and cache
  forever; mutable names only behind short TTLs.
- **Paid/private:** signed URLs with short expiry, minted by a
  function after entitlement check — never public URLs "protected" by
  obscurity, and never CDN-cached (`Cache-Control: private, no-store`
  on the minting response).
- **Uploads (if/when supplier media arrives):** direct-to-storage
  signed upload, type/size validation server-side, quarantine prefix
  until reviewed — vendor-neutrality means unreviewed supplier media
  never publishes itself.
- **Lifecycle:** versioning or soft-delete on the bucket; a deleted
  paid asset must be recoverable. Lifecycle-expire only derived
  artefacts (thumbnails, transcodes), never originals.
- **Migration:** copy → verify checksums → flip references in one
  build → keep git copies for one release → remove. Rollback is
  reverting the reference flip.

## Monitoring signals

Alert on symptoms a customer would feel, log the rest. Minimum set:

| Signal | Source | Alert when |
|---|---|---|
| `notify_dead_letter` log line | notify queue | any occurrence (lead email lost; lead itself is in Netlify Forms) |
| Circuit transitions `closed>open` | breaker `onStateChange` | any open > 5 min, or > 3 opens/hour per upstream |
| Job stats: dead count, oldest pending age | `queue.stats()` / `jobs` table | dead > 0 unreviewed 24 h; oldest pending > 15 min (durable queue) |
| Intel staleness | `refresh-data` `lastSuccessfulFetch` / `stale` | stale > 26 h (existing threshold) |
| Function errors / duration p95 | Netlify function logs | error rate > 2% over 1 h; p95 approaching timeout |
| Checkout/entitlement failures | Stripe + function logs | any sustained `provider_error` — revenue path |
| CDN cache behaviour | Netlify analytics / response headers | HTML serving stale intel; asset cache-hit collapse after a deploy |
| Build duration / failure | Netlify deploys | build > 2× trailing median, or failed production build |

Every alert needs a named first action (check Resend status, requeue
dead jobs, read the stale flag) — an alert with no action is noise and
gets deleted. Dead-letter and breaker logs are PII-free by design;
keep them that way.

## What NOT to build

- **No Kafka/RabbitMQ/Redis/SQS** until the Postgres queue above is
  measurably insufficient (sustained > ~100 jobs/min or sub-second
  latency requirements). One vendor fewer beats theoretical scale.
- **No microservices / Kubernetes / own CDN / edge compute platform.**
  Static + functions fits the traffic; complexity here spends the
  revenue budget, not earns it.
- **No blind retries on Stripe mutations.** Checkout/session creation
  retries only with a Stripe idempotency key; entitlement reads may
  retry, writes must be reconciled, never assumed.
- **No queueing the synchronous user path.** RFQ/claim submission
  returns on the durable write (Netlify Forms / Supabase); only the
  side-effects (email, alerts, enrichment) queue.
- **No video transcoding/streaming platform.** A handful of short mp4s
  served as files is fine; revisit only with measured bandwidth pain.
- **No exactly-once claims.** At-least-once + idempotent handlers is
  the contract everywhere; any design doc promising exactly-once is
  faking it.
- **No second staleness system.** `serveStaleOnError` replaces ad-hoc
  last-good logic when a path is touched; two competing rules for
  "how stale is acceptable" will drift.
