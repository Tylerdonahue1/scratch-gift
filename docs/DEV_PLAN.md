# Scratch Gift: v1 dev plan (build-ready)
Dec 16, 2026 (PT) · Planning only. Nothing was signed up for, bought, generated or sent while writing this. Anything marked **[unverified]** was not confirmed against a live source.
Sources read: scratch-gift-workflow-v1.md, scratch-gift-audit.md, scratch-gift-addons.md, mystery-pack-suppliers.md, /workspace/scratch-gift-paper (artboards.json, 36 screens, exports), and the two outside audits (Claude and GPT) whose changes Tyler approved. Where this plan and an older doc disagree, **this plan wins** (it carries the v1.1 changes).

## 0. Decisions already made (do not reopen)
- Card is bought only when the recipient taps **Claim**. Reloadly first, Bitrefill fallback, idempotent order ID, invisible to both people. **No brand swap. No group packs.** Giver can exclude brands before the draw.
- Nothing is pre-selected. **Party is "Recommended"** (changed from Legend). Running total from the amount step onward. Classic checkout is 3 screens, plus a Quick send for repeat buyers.
- Copy: never "every card wins". Use "Every card is worth exactly $50. The brand is the surprise."
- Email only, never SMS. One merged "Dave opened it" email. "Remind me next year" on birthday gifts. Valentine's Day (Sun Feb 14, 2027) is the launch moment; Christmas is for test traffic and creative only.
- Prices: gift $25/$50/$100 with fee $15/$20/$30. Classic $0, Party $22 (fake-out + song + announcer), Legend $34 (all five). Singles: fake-out $6, song $15, announcer $12, trailer $12, pet $10. Legend without a pet photo is $30.
- **Payments:** Stripe in **TEST mode** is the real checkout path (Payment Element + webhooks, Apple Pay). A mock payment adapter is the fallback whenever STRIPE_SECRET_KEY is absent. Tyler connected a Stripe account approved for Scratch Gift; test keys arrive as env vars STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET. Live keys are never used until a separate go-live step (section 14).
- **Gift-card supplier:** MOCK adapter only for now. Reloadly and Bitrefill adapters are written against their public docs but cannot be exercised without accounts.
- **fal test renders:** approved up to **$25 total**. Plan has a hard budget guard (section 8.5). Live fal is OFF by default.
- **Hosting:** new **private** GitHub repo under Tylerdonahue1 (suggested name: scratch-gift). A private Vercel preview deploy is approved (Vercel Authentication stays on).

## 1. Recommended stack and why
| Layer | Choice | Why |
|---|---|---|
| App | Next.js (App Router, TypeScript strict) on Vercel | Mobile-first pages, route handlers for the API, OG image routes for link previews, one deploy target. Pin the latest stable version at scaffold time. |
| DB + files | Supabase: Postgres + Storage (private buckets) | Relational state machine and ledgers; signed upload/download URLs. **Server-only access**: RLS on, deny-all, all access through server code with the service role. No customer accounts in v1 (guest checkout, manage-link tokens), so Supabase Auth is not used. Admin is an email allowlist. |
| Data access | Drizzle or postgres.js behind a thin repository layer; SQL migrations in /supabase/migrations | Lets tests run on **PGlite** (in-process Postgres, no Docker, no account) and prod on Supabase with the same SQL. PGlite support for every feature used (row locks, jsonb) is **[unverified]**; fall back to a Postgres service container in CI if it breaks. |
| Payments | Stripe **Payment Element + Express Checkout Element** (Apple Pay, Google Pay, card, Link) with a server-created PaymentIntent. TEST keys first. | Keeps the one-page cart UX and works inside Meta's in-app browser better than a redirect. Stripe-hosted Checkout stays as a stretch fallback if in-app-browser tests show Apple Pay missing. Stripe Radar gives the fraud signal for risk_hold. |
| Email | Resend + React Email templates | Already in Tyler's toolset; React Email keeps templates testable. Dev uses an outbox table + preview route, no sending. |
| Generation | fal (queue API; polling baseline, webhooks as an accelerator) | One key for MiniMax Music, OmniHuman, Kling, FLUX Kontext. TTS and LLM through fal if fal hosts them **[unverified]**; otherwise mocked until Tyler approves a direct ElevenLabs/OpenAI key. |
| Queue | **Postgres jobs table** (SELECT ... FOR UPDATE SKIP LOCKED claim) driven by cron + webhooks + lazy "poke on read" | No extra vendor, fully testable offline, survives preview environments. Vercel Queues/Workflow exist but their maturity is **[unverified]**; the job interface is adapter-shaped so we can swap later. |
| Video compositing | Separate small **worker** (Node + ffmpeg in a Dockerfile) that polls the jobs table | Vercel functions are a poor home for ffmpeg. Needed for trailer, pet voice overlay, announcer captions and the 9:16 reaction export. Host is a Tyler decision (Fly, Railway, Cloud Run; cost **[unverified]**). Until then the Compositor adapter returns pre-built mock clips. |
| Analytics | Meta Pixel (browser) + Conversions API (server) + first-party analytics_events table | Same event_id on both sides for dedup. The first-party table gives a funnel even if the Pixel is blocked. |
| Moderation | OpenAI moderation endpoint (free, text + images), behind a Moderator adapter | Per the add-ons doc. Needs an OpenAI key; mock allow/deny rules until then. |
| Tests | Vitest (unit + integration on PGlite), Playwright (mobile viewport e2e), contract tests per adapter | Everything runs with no credentials. |
| Repo/CI | GitHub Actions: typecheck, lint, vitest, playwright (mock mode) on every PR | Gives the overnight agent a red/green loop. |

### Design principles that shape the code
1. **Adapters for every outside thing** (payment, supplier, render, moderation, email, storage, analytics, compositor, clock). Each has a Mock and a Real implementation, chosen by env. The app boots and the full flow works with zero credentials.
2. **Page loads never change state.** Only POSTs do. This is what keeps link previews and email scanners from burning a gift.
3. **Time-based transitions are lazy AND scheduled.** Cron applies them, and every read re-checks them, so previews (where Vercel cron may not run: cron on non-production deployments is **[unverified]**) still behave.
4. **Money in integer cents; prices computed only on the server** from one config table.
5. **Every side effect has an idempotency key** (Stripe events, supplier orders, emails, refunds, analytics events).
6. **Secrets and codes never logged.** A redacting logger is the only logger.

## 2. Repo layout
```
/src
  /app                 pages + route handlers (see section 5)
  /domain              pure TS: pricing, gift state machine, brand draw, scheduling, tokens
  /adapters            payment/ supplier/ render/ moderation/ email/ storage/ analytics/ compositor/ clock
  /jobs                render pipeline, claim orchestrator, scheduler tick, email dispatcher
  /db                  schema, migrations runner, repositories, test harness (PGlite)
  /ui                  design system: tokens, FoilCard, ScratchCanvas, Sticker, ProgressDots, PriceSummary...
  /config              pricing.ts, pools.ts, occasions.ts, fal-prices.ts, flags.ts, env.ts (zod)
/worker                ffmpeg worker (Dockerfile, polls render_jobs kind=composite)
/supabase/migrations   SQL migrations
/docs                  DEV_PLAN.md, source/ (workflow, audit, addons, suppliers, outside audits), designs/ (artboards.json, screens/, exports/), OVERNIGHT_REPORT.md
/scripts               seed, fal-smoke, budget-report, supplier-contract-check
/tests                 unit, integration, e2e, contract
```

## 3. Data model
All ids are uuid (v7 if available). All money is integer cents + currency "usd". Timestamps are timestamptz (UTC). Every table has created_at; mutable ones have updated_at. RLS enabled, no policies (server-only).

### 3.1 Tables
| Table | Key fields | Notes |
|---|---|---|
| drafts | id, anon_id (cookie), state jsonb (amount, names, occasion, pool/brand, exclusions, bundle/addons, personalize inputs, when/how), quote_id, utm jsonb, expires_at | Buyer's in-progress cart. Server validates every patch. |
| quotes | id, draft_id, lines jsonb (gift, fee, bundle/addon lines), total_cents, price_version, hash, expires_at | **Frozen price snapshot.** The PaymentIntent amount comes only from here. |
| orders | id, quote_id, buyer_email, buyer_name, status (pending_payment, paid, partially_refunded, refunded, failed), total_cents, payment_provider (stripe, mock), payment_ref, risk_level, buyer_device_hash, utm jsonb, referral_code_used | One order = one gift in v1 (no packs), but keep 1:N in the schema. |
| order_items | id, order_id, kind (gift_value, fee, addon, bundle), addon_key, amount_cents, status (active, refunded), refunded_cents | Add-on refunds are per item. |
| gifts | id, order_id, status (see 3.2), giver_name, recipient_first_name, occasion, amount_cents, fee_cents, pool_key, exact_brand_id, exclusions text[], locked_brand_id, locked_product_refs jsonb, note_text, note_video_asset_id, card_art_asset_id, open_at timestamptz, recipient_tz, delivery_mode (giver_shares, email_at_time), recipient_email, camera_prompted bool, peek_enabled bool, opened_at, revealed_at, claimed_at, risk_hold_until, remind_next_year bool | Core aggregate. |
| gift_tokens | id, gift_id, kind (gift, manage, reaction, replay), token_hash (sha256, unique), revoked_at, last_seen_at, created_at | Raw token is shown once and never stored. |
| gift_devices | id, gift_id, device_hash, bound_at, ua_summary, ip_prefix | At most one active binding. |
| gift_events | id, gift_id, from_status, to_status, actor (system, giver, recipient, admin, stripe, supplier), reason, meta jsonb | **Append-only audit log** of every transition. |
| addons | id, gift_id, key (fake_out, song, announcer, trailer, pet), status (not_started, rendering, ready, failed_refunded, skipped), inputs jsonb, output_asset_id, preview_viewed_at, rerolls_used, price_cents | One per purchased add-on. |
| render_jobs | id, addon_id, kind (llm, tts, music, video, composite, qa, card_art), provider, model, attempt, status (queued, submitted, processing, qa, succeeded, failed, canceled), provider_request_id, input jsonb, output jsonb, error jsonb, est_cost_cents, run_after, locked_until | The queue. Claimed with SKIP LOCKED. |
| spend_ledger | id, provider (fal, other), model, job_id, est_cents, actual_cents, status (reserved, committed, released), mode (live, mock) | **Budget guard** (section 8.5). |
| assets | id, gift_id, kind (photo, card_art, note_video, song, announcer_clip, pet_clip, trailer, reaction_raw, reaction_export, replay_json, email_asset), bucket, path, mime, bytes, duration_ms, sha256, moderation jsonb, expires_at, deleted_at | All private; signed URLs only. |
| catalog_brands | id, slug, display_name, pools text[], enabled, min/max/allowed_amounts, how_to_template, text_tile_style | Our curated list. Text tiles only, no logos until a lawyer clears them. |
| catalog_products | id, brand_id, supplier (reloadly, bitrefill, mock), supplier_product_ref, country, denominations jsonb, in_stock, cost_bps_over_face, refreshed_at | Cached hourly. Joined to brands by hand-curated mapping. |
| claims | id, gift_id (unique), status (started, pending, succeeded, failed, manual), claim_key (unique, = the idempotency ID sent to suppliers), brand_id, attempts jsonb, card_ciphertext, card_key_version, card_last4, supplier_used, completed_at | One claim per gift, enforced by unique(gift_id). |
| supplier_orders | id, claim_id, supplier, idempotency_key, request_hash, status (intent, submitted, pending, succeeded, failed), supplier_order_ref, cost_cents, error jsonb | **Intent row written before calling the supplier**, unique(claim_id, supplier). |
| reactions | id, gift_id, raw_asset_id, stage_asset_id, export_asset_id, replay_asset_id, status (uploaded, composing, ready, sent, deleted), show_amount bool (default false), sent_at, delete_after | |
| email_outbox | id, to_email, template, gift_id, dedupe_key (unique), send_at, status (queued, sent, failed, suppressed), provider_id, payload jsonb | Idempotent scheduling. |
| analytics_events | id, event_id (unique), name, session_id, gift_id, order_id, props jsonb, utm jsonb, sent_to_meta_at, meta_status | First-party funnel + CAPI outbox. |
| referral_codes | id, code (unique), gift_id (origin), credit_cents (config, TBD), uses | Attribution only until the credit amount is decided. |
| reminders | id, gift_id, email, remind_at, status | Remind me next year (explicit opt-in). |
| refunds | id, order_id, order_item_id, amount_cents, reason, stripe_refund_id, status | |
| ledger_entries | id, order_id, gift_id, kind (gift_value_held, fee_revenue, addon_revenue, card_cost, refund), amount_cents | Reconciliation: Stripe vs suppliers vs refunds. |
| admin_alerts | id, kind (claim_failed, low_balance, spend_cap_hit, render_failed, risk_flag, reconcile_diff), gift_id, payload, resolved_at | |
| rate_limits | key, window_start, count | Postgres-based limiter (swap for Upstash later **[unverified]** need). |
| jokes | id, text, tone, active | ~200 fake-out lines (agent drafts, Tyler reviews). |
| config_kv | key, value jsonb | Flags and price version. |

### 3.2 Gift status state machine
Statuses (from the workflow, plus two corrections): **paid, risk_hold, scheduled, ready, delivered, opened, revealed, claiming, claimed, failed, refunded, revoked**.

Corrections to the workflow's diagram, found while reading it end to end:
1. **opened must be reachable from ready and scheduled-after-time, not only delivered.** A giver can copy the link without us seeing a "share" event (for example pasting it into iMessage themselves). delivered is informational, not required.
2. **revoke and refund must work from paid, risk_hold, scheduled, ready and delivered**, not only delivered.
3. **A claim that has a result but no code shown** (claiming → claimed) is idempotent, and **claiming → claiming** (second tap) is a no-op returning current state.

| From | To | Trigger | Guard |
|---|---|---|---|
| (order paid) | paid | Stripe payment_intent.succeeded (or return-url reconcile) | order not already processed (idempotent on payment_ref) |
| paid | scheduled | open_at in the future | brand locked |
| paid | ready | open_at <= now | |
| paid | risk_hold | Radar flag / review.opened / rule hit | sharing allowed, purchase blocked |
| risk_hold | ready or scheduled | cleared by admin or auto after window | |
| risk_hold | refunded | dispute, fraud, or admin | |
| scheduled | ready | clock reaches open_at (cron + lazy) | |
| scheduled / ready | delivered | first share, copy, QR shown, or scheduled email sent | informational |
| ready / delivered | opened | POST open from a device | open_at <= now, device not bound or same device |
| opened | revealed | scratch complete or Reveal button | device matches |
| revealed | claiming | POST claim | device matches, no existing claim (else return it) |
| claiming | claimed | supplier success | card stored encrypted |
| claiming | failed | both suppliers failed | admin_alert raised, giver emailed "card on its way" |
| failed | claimed | admin manual buy / retry | |
| failed | refunded | unresolved after 24 h | gift value refunded to giver |
| paid..delivered | revoked | giver revokes | not yet opened; token rotated |
| paid..delivered | refunded | giver refunds | not yet opened; add-ons refundable until previewed |

Rules: transitions go through one function (transition(giftId, to, actor, reason)) that does an atomic UPDATE ... WHERE status = expected, writes gift_events, and fires side effects through an outbox (emails, analytics). Anything not in the table throws. The table is the unit-test oracle (every legal edge and every illegal pair).

## 4. Pricing engine (single source of truth)
```ts
// config/pricing.ts: the ONLY place prices live. UI, emails, quotes and tests import it.
export const PRICE_VERSION = "2026-12-v1.1";
export const GIFTS = { 2500: { fee: 1500 }, 5000: { fee: 2000, recommended: true }, 10000: { fee: 3000 } };
export const ADDONS = { fake_out: 600, song: 1500, announcer: 1200, trailer: 1200, pet: 1000 }; // a la carte
export const BUNDLES = {
  classic: { addons: [], price: 0 },
  party:   { addons: ["fake_out","song","announcer"], price: 2200, recommended: true },
  legend:  { addons: ["fake_out","song","announcer","trailer","pet"], price: 3400, priceNoPet: 3000 },
};
```
- **Never-raise rule:** the add-on subtotal is the cheapest way to cover the chosen set, using bundles where they fit plus a la carte for the rest. Removing an extra can never raise the total (a fix from the GPT audit). Property-test it.
- **Legend with no pet photo** drops to $30 automatically. Pet add-on removed means Legend becomes Party + trailer, priced by the rule above.
- Caps: per card $100; per buyer $300 per rolling 24 h (assumption) enforced at quote time; FinCEN-style limits are a lawyer item.
- Tax/sales tax on fees and add-ons is **not handled** in v1 code (Stripe Tax not set up). Lawyer/accountant item, blocking for launch.
- Running total from the amount step: the UI reads the draft and calls the pure pricing function on the client for display; the server recomputes in the quote.

## 5. Routes
### 5.1 Pages (mobile-first, each maps to a Paper screen)
| Route | Screens | Notes |
|---|---|---|
| / | A1 Landing | Try-it scratch (sock, then "Lunch is on me"), add-on band, price strip "$50 gift + $20 · from $40" |
| /send/amount, /who, /pick, /extras, /personalize, /when, /cart | A2, A3, N1+N2, U1+U2, A4+A5+U3, N5, U4/U5 | **Classic path = 3 screens** (amount+brand, names+note, review+pay). Optional steps are skippable. Quick send for repeat buyers (cookie sg_buyer): amount → name → pay. |
| /done/[manageToken] | N3, N3b, N4, N4b | Ready to give: share sheet, text/email/copy, in person (QR Mode A, hand-over Mode B) |
| /m/[manageToken] | N9, C2 | Gift manager and live status page: resend, revoke, refund, peek, re-roll add-ons, unlock now, remind next year |
| /g/[token] | B0, N6, N10, B1, B3, N7, B2, N7b, B4, N8, B5, N11a, B7, B8 | The recipient experience (one client app, server-driven steps) |
| /r/[reactionToken] | C2 | Giver's reaction page; /replay/[replayToken] is the spoiler-free scratch replay anyone can try |
| /admin/* | n/a | Claim queue, spend counter, funnel, alerts, gift lookup. Email allowlist + magic link. |
| /dev/* | n/a | Component gallery, email previews, mock controls. 404 in production. |

### 5.2 API route handlers (all JSON, zod-validated, origin-checked, rate limited)
| Route | Purpose |
|---|---|
| GET /api/catalog?amount= | Pools and brands eligible for the amount (cached) |
| POST /api/draft, PATCH /api/draft | Create/patch the cart draft |
| POST /api/uploads/sign | Signed upload URL (photo/video) with type and size limits |
| POST /api/uploads/finalize | Validates magic bytes, strips EXIF, resizes, runs moderation + quality check, returns accept/reject with a friendly reason |
| POST /api/card-art | Generate 3 card-art options (capped per session/IP; budget-guarded; mock by default) |
| POST /api/quote | Freeze a price quote from the draft |
| POST /api/checkout | Create PaymentIntent (Stripe) or mock session from a quote; returns client secret |
| POST /api/checkout/finalize | Return-URL reconcile: retrieve PI server-side and run the same idempotent "order paid" handler as the webhook. **Dual path so a missing webhook never loses a paid order.** |
| POST /api/checkout/mock/confirm | Mock payment only (needs PAYMENT_MODE=mock; 404 if Stripe key is set in production) |
| GET /api/orders/[id]/status | Poll until paid/gift created (auth: PI client secret or order cookie) |
| GET/POST /api/manage/[mt]/* | state, share-event, resend, revoke, refund, peek, reroll/[addon], unlock-now, handoff, remind-next-year, previews/viewed |
| GET /api/g/[t] | Sealed metadata only (names, occasion theme, open_at). **No state change, same response for every user agent** |
| POST /api/g/[t]/open | Bind device, status opened (idempotent) |
| POST /api/g/[t]/consent | Camera consent (yes/skip), recorded |
| GET /api/g/[t]/sequence | Ready add-on clips (signed URLs), note, song, in the playing order |
| POST /api/g/[t]/scratch | Stroke log + progress batches (optional live mirror), then POST /reveal |
| POST /api/g/[t]/claim | Idempotent: starts or returns the claim |
| GET /api/g/[t]/claim | Status poll (wrapping / pending / ready / delayed) |
| POST /api/g/[t]/code | Decrypts and returns the code (device-gated, rate limited, never cached) |
| POST /api/g/[t]/email-copy | Emails the code to an address the recipient types (one per gift, rate limited) |
| POST /api/g/[t]/reaction | Sign upload, finalize, choose show_amount, send or delete |
| POST /api/g/[t]/send-back | Starts a new draft with the giver's name prefilled and a referral code |
| GET /api/r/[rt] | Reaction metadata + signed URLs |

### 5.3 Webhooks (all verify signatures, store the raw event id first, process once)
| Route | Events handled |
|---|---|
| POST /api/webhooks/stripe | payment_intent.succeeded, payment_intent.payment_failed, charge.refunded, charge.dispute.created, review.opened, radar.early_fraud_warning.created. Verified with STRIPE_WEBHOOK_SECRET using the raw body. |
| POST /api/webhooks/fal | Job completion; optional. Baseline is polling, so a missing or blocked webhook (a Vercel-protected preview blocks it unless a bypass is configured **[unverified]**) only costs latency. |
| POST /api/webhooks/resend | Delivered, bounced, complained → email_outbox status and suppression list |
| POST /api/webhooks/supplier/[id] | Bitrefill invoice webhook (and Reloadly's callback if it has one **[unverified]**). Treated as a hint; the poller is the source of truth. |

### 5.4 Cron (protected by CRON_SECRET; also callable by admin in preview)
/api/cron/tick (scheduled → ready, outbox dispatch, reminder emails, 24 h failed → refund, 12-month), /render-poll, /claims-poll, /catalog-refresh (hourly), /reconcile (daily: Stripe vs ledger vs suppliers), /retention (delete photos, reactions, raw clips on schedule).

## 6. Adapter interfaces (the seams that make overnight work possible)
```ts
// adapters/payment.ts
export interface PaymentAdapter {
  id: "stripe" | "mock";
  createIntent(q: { quoteId: string; amountCents: number; email?: string; metadata: Record<string,string>; idempotencyKey: string }):
    Promise<{ providerRef: string; clientSecret: string }>;
  retrieve(providerRef: string): Promise<{ status: "requires_payment"|"processing"|"succeeded"|"failed"|"canceled"; amountCents: number; riskLevel?: "normal"|"elevated"|"highest" }>;
  refund(r: { providerRef: string; amountCents: number; reason: string; idempotencyKey: string }): Promise<{ refundRef: string; status: "succeeded"|"pending"|"failed" }>;
  parseWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent>; // throws on bad signature
}
// Selected by env: STRIPE_SECRET_KEY present => stripe, else mock. In non-production, a sk_live_ key is REFUSED at boot.

// adapters/supplier.ts
export interface GiftCardSupplier {
  id: "reloadly" | "bitrefill" | "mock";
  listProducts(country: "US"): Promise<SupplierProduct[]>;            // { ref, brandHint, denominations|range, inStock, costBpsOverFace }
  checkStock(ref: string, faceCents: number): Promise<{ inStock: boolean; costCents: number }>;
  purchase(req: { idempotencyKey: string; productRef: string; faceCents: number; senderName: string }):
    Promise<{ status: "succeeded"|"pending"|"failed"; supplierOrderRef?: string; card?: { code: string; pin?: string; url?: string; expiresOn?: string; instructions?: string }; costCents?: number; failure?: { retryable: boolean; reason: string } }>;
  findByIdempotencyKey(key: string): Promise<PurchaseResultOrNull>;   // MUST be called before any retry
  getOrder(ref: string): Promise<PurchaseResult>;                     // for polling pending
  balance(): Promise<{ availableCents: number }>;                     // low-balance alert
}
```
**Mock supplier** (adapters/supplier/mock.ts): ~36 fake brands across the six pools, denominations 2500/5000/10000, deterministic fake codes like MOCK-XXXX-XXXX (flagged is_mock so they can never be mistaken for real cards). Failure injection, by env MOCK_SUPPLIER_SCENARIO or by magic brand slug: ok, slow (pending for N seconds), primary_fails (fallback works), both_fail, out_of_stock, duplicate_submit (supplier returns the same order for the same key), timeout_then_success (response lost, order exists, tested via findByIdempotencyKey). The mock has two instances (mock-primary, mock-secondary) so Reloadly-then-Bitrefill orchestration is fully testable.

Other adapters, same pattern: RenderProvider (fal | mock), Moderator (openai | mock), Mailer (resend | outbox-console), Storage (supabase | local-fs), Analytics (meta-capi | log), Compositor (worker | mock), Clock (system | fake, for timezone and cron tests), LLM/TTS (fal-or-direct | mock). Each adapter ships with a **contract test suite** that runs against the Mock in CI and can be pointed at the real one with a flag.

## 7. Claim orchestrator (the invisible card purchase)
1. POST /api/g/[t]/claim, device must match, status revealed. In one transaction: insert claims (unique gift_id) with claim_key = HMAC(gift_id), move gift to claiming. A second tap hits the unique constraint and just returns the existing claim.
2. Re-check stock for locked_brand_id at the exact amount. **If the brand came from a pool draw** and is out of stock, silently redraw from the same pool (respecting exclusions) and update locked_brand_id (the recipient has seen the brand name only if the giver peeked, so email the giver if so). **If the giver chose an exact brand** and neither supplier has it: go straight to failed + admin alert + giver email (a person fixes it).
3. For supplier in [primary, fallback] for that brand: write supplier_orders row status=intent FIRST (unique claim_id+supplier), then call findByIdempotencyKey (a retry after a crash must never double-buy), then purchase(). pending: return control, claims-poll job polls getOrder every 10 s up to 2 min. failed + retryable: one retry. failed: next supplier.
4. On success: encrypt card (AES-256-GCM, key from CODE_ENCRYPTION_KEY, key version stored), write claim succeeded, gift claimed, ledger card_cost, fire analytics claimed, email giver (merged status page updates).
5. Both fail: claim failed, gift failed, admin alert, giver "card on its way" email after 15 min. 24 h unresolved → refund gift value (Stripe) → refunded.
6. UI: 1–3 s "wrapping" animation while polling GET claim; if delayed it shows "being wrapped, right here in a few minutes" with Email me a copy.
Reloadly (POST /orders with productId, quantity, unitPrice, customIdentifier = claim_key, senderName; then GET /orders/transactions/{id}/cards) and Bitrefill (POST /v2/invoices with payment_method balance, auto_pay true, send_email false, webhook_url; then GET /orders/{id} redemption_info) are taken from the workflow doc. Exact auth flows, sandbox availability, whether recipient email/phone are optional, and rate limits are **[unverified]** until accounts exist.
**Cash-flow note:** both suppliers are prepaid-balance style (**[unverified]** for Reloadly), and Stripe pays out days after the sale, so a funded supplier balance and a low-balance alert (admin_alerts.low_balance) are launch needs.

## 8. Render job pipeline
### 8.1 Flow
Render jobs are created **only after payment succeeds** (an anti-abuse rule: unpaid traffic can never trigger paid generation; the only pre-pay generation is the capped card-art step). Per add-on, jobs form a small graph:
| Add-on | Steps (job kinds) | Primary → fallback → last resort |
|---|---|---|
| Fake-out | pick joke from library (or LLM tailor if custom text) → moderate | LLM fails → library joke. No generation cost. |
| Song | moderate inputs → LLM lyrics → moderate lyrics → MiniMax Music 2.6 (fal, ~$0.15) → QA (duration, speech-to-text sings the name) | re-roll once → MiniMax Music 2.0 (~$0.03) → refund that add-on |
| Announcer | moderate → LLM 20–30 word script ending SCRATCH! → TTS stock voice (no clones) → OmniHuman v2 on fal (~$0.105/s, trim to ≤8 s on screen) → composite captions → QA | retry → OmniHuman v1.5 (~$0.14/s) → refund add-on |
| Trailer | moderate → LLM 4-beat script → TTS trailer voice → optional personalized Kling shot (~$0.42, only with photo + consent attestation) → composite (b-roll library, music bed, title cards) | personalized shot fails → template-only trailer (no refund) |
| Pet | photo gate (moderation + one-animal vision check) → LLM pet script → TTS goofy voice → Kling v3 image-to-video 10 s (~$0.84) → composite voice + captions; ~2 s intro cut for the sequence, full clip in Extras | retry simpler prompt → still photo with animated mouth overlay → refund add-on |
Prices from the add-ons doc; fal's published prices can change **[unverified today]**: keep them in config/fal-prices.ts with a source URL and a last-checked date.

### 8.2 Job engine rules
- Claim jobs with UPDATE ... SET locked_until = now()+lease WHERE id IN (SELECT ... FOR UPDATE SKIP LOCKED LIMIT n). A crashed worker's lease expires and the job is retried.
- Attempts: 2 on the primary model (second with a simplified prompt), then 1 on the fallback, then terminal. Backoff 15 s, 60 s. Each attempt is a new render_jobs row linked by addon_id + attempt number.
- Submit to fal queue, store provider_request_id, then poll status on cron and "poke on read" (the gift manager page polling also nudges jobs). Webhook, if it arrives, just triggers an immediate poll.
- QA gates: duration within tolerance, file decodes, output moderation pass, name sung/spoken check (speech-to-text, mock in dev). Fail = counts as a failed attempt.
- **Terminal failure:** addons.status = failed_refunded, partial Stripe refund of that add-on's price (idempotency key refund:{addon_id}), order_item refunded, ledger entry, email "Add-on couldn't be made" (the gift still works). Bundle refunds: the add-on's share of the bundle price is its a la carte price scaled by bundle_price / sum(a la carte); store that math in one function with tests.
- **Free re-roll:** one per add-on after preview; counts against the budget guard.
- **Not ready at open time:** the gift still opens; missing clips are skipped and appear later in Extras.
- **Wait or share now:** while any add-on is rendering, the share button opens a choice: "Wait (about N min)" or "Share now: anything not ready appears in Extras". N is a measured median after enough runs; until then "a few minutes". The choice is logged (share_wait_choice).
- Compositing jobs run on the worker; with Compositor=mock they return pre-built placeholder clips so the whole pipeline can be built and tested.

### 8.3 Mock mode
RENDER_MODE=mock (default): every render step returns a small committed placeholder asset (generated once with ffmpeg testsrc, silent or sine audio, labeled "MOCK SONG" etc.) after a configurable delay (default 3–20 s, with failure injection per add-on: fail_primary, fail_all, slow, bad_qa). This drives every UI state: rendering, ready, failed_refunded.

### 8.4 Moderation
OpenAI moderation (free) on every user text field, every photo, and every LLM output before it reaches TTS or a video model. Blocked inputs return a friendly rejection at the form, not a failed render. Prompts naming real artists, celebrities or "sound like" are blocked by a pre-filter. Mock moderator: blocklist of obvious words plus a magic string for tests.

### 8.5 fal budget guard (hard cap $25 for test renders)
- Defaults: FAL_LIVE=0, SPEND_CAP_FAL_CENTS=2500, FAL_PER_JOB_CAP_CENTS=200. Live calls require **both** FAL_LIVE=1 and a FAL_KEY.
- Every fal submission first calls reserveSpend(provider, model, estCents) (a single SQL function: inside a transaction, sum committed + reserved; if sum + est > cap, reject; else insert reserved row). Estimates come from config/fal-prices.ts (price × duration or per-image/per-song). On completion the row becomes committed (actual = estimate unless fal returns cost **[unverified]**); on failure before submission it is released. A rejected reserve **degrades to the mock output** and raises admin_alert spend_cap_hit. It never throws a user-visible error.
- Concurrency-safe (test with parallel reserves), and the cap counts re-rolls, fallbacks and the card-art step.
- /admin/spend shows live counter, remaining, per-model totals. scripts/budget-report prints the same. A 50%/80%/100% alert is raised.
- The counter is our estimate. Tyler should compare it against fal's billing page after test runs (it is **[unverified]** that estimates match billing exactly).
- Other paid APIs (ElevenLabs direct, OpenAI LLM) are **not approved**: they stay mocked unless Tyler approves a key and a cap (SPEND_CAP_OTHER_CENTS defaults to 0).
**Suggested $25 test plan (estimates, upper bounds):** card art 10 images $0.40 · songs 6×$0.15 + 2 fallback tests $0.96 · announcer 4 clean tests at 12 s $5.04 (or 4 s trimmed $1.68) · pet 4×10 s $3.36 · trailer personalized shot 2×$0.42 = $0.84 · trailer b-roll **one genre, 6 clips only** $2.52 (the full 40-clip library is $16.80 per genre and does NOT fit this budget; use placeholders and finish the library after launch approval) · announcer characters 6 images $0.24 · fal-hosted TTS/LLM if available ~$0.50 · two full Legend end-to-end runs ~$6.14. Total ≈ $20.00, leaving ~$5 reserve.

## 9. Link tokens and device lock
- **Format:** GIFT_LINK_BASE_URL + /g/ + 22 base62 characters (about 131 bits) from crypto.randomBytes. Only the SHA-256 hash is stored (gift_tokens.token_hash, unique). Separate tokens per kind: gift (recipient), manage (giver), reaction (giver sees clip), replay (public spoiler-free replay). The raw token is returned once at creation and shown to the giver in /done and the receipt email.
- **Placeholder domain** is scratch.link in the mocks; the real domain is a Tyler decision and only changes GIFT_LINK_BASE_URL.
- **GET never mutates.** GET /g/[t] and the OG image route return identical sealed content to every user agent: sealed foil card image with **no text in the image**, title "Tyler sent you something to scratch", description "Tap to open. It's sealed until you scratch." Never the amount, brand, last name or add-on content. Headers: X-Robots-Tag noindex, Referrer-Policy no-referrer, Cache-Control private no-store for state, long cache for the generic OG image.
- **Open = POST.** POST /api/g/[t]/open runs one atomic statement: bind this device if gift_devices has none, status → opened. The device is a random 128-bit value in an httpOnly Secure SameSite=Lax cookie (sg_dev), stored hashed. Same cookie again = idempotent success. A different device gets the N10 "already opened" page (sealed art only: no brand, no amount, no code).
- **Forwarded before opening:** first tap wins (like any e-gift); the giver sees "Opened 8:02 AM on an iPhone" (UA summary only).
- **Rebinding:** the giver may reset the device binding from /m only while the code has not been revealed.
- **Revoke:** sets revoked_at, issues a new gift token, old one shows a neutral "this gift was cancelled" page. Not possible after opened.
- **Code access:** POST /api/g/[t]/code requires the device cookie, status claimed, and is rate limited (5 per minute per gift); the response is no-store and the code is masked until "Show code".
- **Mode B (hand them your phone):** the giver's manage page mints a short-lived handoff session (separate token, 15-minute life) that serves only the recipient flow; after the claim, the code is wiped from that client and cannot be fetched again from the giver's session after 2 minutes (the claim page then offers a QR or email copy).
- **Lookup abuse:** rate limit by IP and by token hash prefix; constant-time compare; identical timing/response for unknown tokens.

## 10. Scheduling and time zones
- Store open_at as an absolute UTC instant plus recipient_tz (IANA name). The UI always shows the recipient's zone.
- Presets are computed in the recipient's zone: Christmas Dec 25 8:00, Hanukkah **[needs a date table, lunar calendar]**, New Year Jan 1 8:00, Valentine's Feb 14 8:00, birthday 9:00, custom. Use Luxon or date-fns-tz with the tz database; test DST edges (spring forward gap, fall back repeat) and past-time blocking.
- **Last-minute variant:** from Dec 24 6:00 PM in the **visitor's** zone, "Right now" is the default and the landing copy shifts to "Too late to ship? Send a scratch." The server picks the zone from Vercel's geo/timezone header **[unverified header name]**, falling back to the client-reported zone.
- **Lazy + cron:** the tick job moves scheduled → ready, dispatches the email outbox (send_at <= now), and fires time-based emails. Reads call the same function for the single gift, so a preview with no cron still works.
- **Early opens:** the N6 sealed countdown shows add-to-calendar (.ics) and an optional "Remind me" email (recipient types their email; it is used only for that reminder).
- **Delivery mode "email at time":** needs the recipient email; scheduled via the outbox at open_at, plus one reminder 3 days later if unopened.
- **Remind me next year:** on birthday gifts only. Explicit opt-in recorded in reminders with the giver's email; email sent 7 days before the anniversary with a one-tap "send another" link and an unsubscribe link (CAN-SPAM item).
- Unopened for 12 months: email the giver, offer resend or refund of the gift value (escheat/unclaimed property is a lawyer item).

## 11. Emails (email only, never SMS)
Templates in React Email, all with plain-text parts, from a verified domain. Dedupe key = template + gift_id + variant. No code, brand or amount is in any recipient email before claim.
| # | Template | To | Trigger |
|---|---|---|---|
| 1 | Receipt + manage link | Giver | Payment succeeded |
| 2 | Add-ons ready (previews, re-roll) | Giver | All renders pass QA |
| 3 | Add-on couldn't be made (auto-refund) | Giver | Terminal render failure |
| 4 | It's time to send | Giver | open_at reached and link not shared |
| 5 | Not opened yet | Giver | 24 h, 3 d, 7 d after open time |
| 6 | **Dave opened it** (merged; live status link, time and "on an iPhone"; later states update the status page, not new emails) | Giver | opened |
| 7 | Dave's reaction is here | Giver | Recipient taps Send (reaction link). Announced only after it is actually sent |
| 8 | Card on its way | Giver | Claim delayed more than 15 min |
| 9 | Refund / revoke confirmation | Giver | Done |
| 10 | Still unopened after 12 months | Giver | 12 months |
| 11 | Your gift from Tyler | Recipient | Open time, only if email delivery chosen |
| 12 | Reminder: still sealed | Recipient | 3 days after #11, once |
| 13 | It's open now | Recipient | Open time, only if they tapped Remind me |
| 14 | Your code (copy) | Recipient | They tap Email me a copy |
| 15 | Remind me next year | Giver | 7 days before anniversary (opt-in) |
| 16 | Admin alert digest | Tyler | claim_failed, low balance, spend cap, reconcile diffs |
Dropped vs the workflow: the separate "Dave scratched" and "reaction on its way" emails (merged into #6 and the status page). Marketing emails are out of scope for v1 (only the opt-in reminder).

## 12. Analytics events (Meta Pixel + CAPI + first-party)
- **One event_id per event**, generated client-side when the browser fires it (or server-side for server-origin events), sent to both fbq and CAPI for dedup. Capture fbp/fbc cookies and the first-touch UTM set (utm_source, medium, campaign, content, term, plus referral code and ad ids) into a first-party cookie, then onto drafts/orders. CAPI user_data uses SHA-256 normalized email only when we have the buyer's email; client IP and user agent from the request.
- Server-origin events come from the webhook handlers (purchase) so a purchase is counted exactly once even if the browser closes.
| Event | Fires when | Key properties | Meta mapping |
|---|---|---|---|
| landing_view | Landing loads | utm, variant | PageView + ViewContent |
| amount_selected | Amount tapped | gift_cents | custom |
| pool_selected | Pool or exact brand chosen | pool or "exact", exclusions_count | custom |
| bundle_selected | Bundle or add-on chosen | bundle, addons[], cart_total | AddToCart (value = cart total) |
| checkout_start | Pay step shown | value, bundle | InitiateCheckout |
| purchase | Payment succeeded | **value (total), currency usd**, order_id, bundle, gift_cents | Purchase |
| link_shared | share, text, email, copy, QR | method | custom |
| gift_opened | Tap to open | hours_since_open_at | custom |
| claimed | Card issued | gift_cents tier (no brand) | custom |
| reaction_sent | Recipient sends clip | show_amount | custom |
| send_back | Recipient starts a new gift | referral_code | custom (and flows into the next draft) |
Extras for the funnel: step_viewed, try_scratch_completed, addon_toggled, payment_failed, share_wait_choice, skip_to_card. Never send recipient names, brands, codes or card values to Meta. An admin funnel page reads analytics_events (visit → purchase → shared → opened → claimed → reaction → send_back). Consent and cookie-banner requirements are a lawyer item.

## 13. Security and fraud basics
- **Payments:** amount from the frozen quote only; Stripe Radar signals feed risk_hold (purchase waits up to 24 h, sharing still works); velocity rules (cards or emails per IP/device per hour, repeated declines); caps from section 4; webhook signature + replay protection (event id table); disputes → refund path + token revoke.
- **Data:** field-level AES-256-GCM for card codes with key versioning; private buckets + short-lived signed URLs; DB RLS deny-all; redacting logger (codes, PINs, tokens, emails masked); no codes in analytics, error reports or emails to the giver.
- **Uploads:** allow-list MIME and magic bytes, size limits, EXIF strip, resize, virus scan **[optional, unverified provider]**, moderation. Photos deleted after a retention window (assumption: 30 days after the gift is claimed); reaction clips 90 days (assumption, from the workflow).
- **Web:** CSP, HSTS, SameSite cookies, origin check on every mutating route, CSRF-safe JSON-only APIs, noindex on token pages, no-referrer.
- **Abuse:** per-IP and per-session limits on card-art and uploads; pre-pay generation capped (3 card-art sets per session, 10 per IP per day) and always behind the budget guard; prompt inputs go into structured templates (names and details are data, not instructions).
- **Suppliers:** reconciliation job compares claims vs supplier orders vs Stripe daily; low-balance alert; manual-buy admin queue with audit trail; kill switches in config_kv (pause claims, pause renders, pause new orders).
- **US-only:** soft notice if the recipient is outside the US at open; giver can refund. Geo-block decisions (EU pre-selected paid defaults rule) are lawyer items.
- **Admin:** email allowlist + magic link, all actions logged to gift_events with actor=admin.

## 14. Stripe plan (test mode now, live later)
- **Adapter selection:** STRIPE_SECRET_KEY present → Stripe adapter; absent → mock adapter. Boot check: outside production a key starting sk_live_ is refused; in production a live key additionally requires ALLOW_LIVE_PAYMENTS=true (the go-live step Tyler flips deliberately).
- **Env vars supplied by Tyler:** STRIPE_SECRET_KEY (sk_test_...), NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (pk_test_...), STRIPE_WEBHOOK_SECRET (whsec_... from the endpoint registered for the preview URL).
- **Flow:** quote → PaymentIntent (idempotency key = quote id) → Payment Element + Express Checkout Element → return_url /done/... → POST /api/checkout/finalize (retrieve, idempotent) **and** the webhook both run the same handler. Declined card: stay on the page, keep everything.
- **Apple Pay:** needs the domain registered with Stripe and HTTPS (a *.vercel.app preview domain's eligibility is **[unverified]**; a real domain is cleaner). Apple Pay and the camera inside Meta's in-app browsers are **[unverified]**; test and keep the card form as the fallback.
- **Test cards:** 4242 4242 4242 4242 (success), 4000 0000 0000 9995 (decline), 4000 0000 0000 0341 (attach fail on later charge), Radar test numbers for risk flags **[confirm current list in Stripe docs]**.
- **Refunds:** partial refunds per add-on and full refund of the gift value; whether Stripe returns its processing fee on refunds is **[unverified]** (margin table assumes it is lost).
- **Webhook on a protected preview:** Vercel Authentication will block Stripe unless a protection-bypass token is configured in the endpoint URL **[unverified]**; the return-url finalize path means checkout still completes if the webhook is blocked.

## 15. Recipient experience engine
- **ScratchCanvas** (shared by landing try-it, the recipient flow and the replay): pointer events, one foil layer, auto-complete at about 55–60% cleared (sample alpha on a downscaled copy), a "Reveal" button for accessibility, reduced-motion = fades instead of confetti, tap alternative. Optional **layer 0** for the fake-out (joke prize + JK stamp + "keep going", always followed by the real gift, never a losing card). It records a compact **stroke log** (timestamps + coordinates) for the replay.
- **Sequence player:** at most about 14 s before the scratch: pet intro **~2 s** (full clip in Extras), the giver's note, announcer cue (≤8 s). A visible **"Skip to my card"** on every screen. Loads only clips already rendered; a clip that fails to load is skipped after 3 s. Song starts at the reveal (autoplay allowed because the user has tapped); reveal chord ducks under it.
- **In-app browsers:** every buyer step through payment must work inside the Instagram/Facebook webview (test with their user-agent strings). Only the recipient's camera step suggests "Open in Safari".
- **Camera:** consent before any clip plays. getUserMedia only after Yes. **Recording stops when the reveal finishes, before Claim and before any code or PIN renders** (enforced in code, covered by an e2e test). Declined/unsupported = continue with no guilt.
- **Reaction export (9:16 split-screen):** the browser records the camera and, separately, a clean "stage" canvas (the scratch and reveal with **the dollar amount hidden by default**) with canvas.captureStream + MediaRecorder; iOS Safari support for this combination is **[unverified]** and is the top technical risk for M10. The worker composites 1080×1920: face on top, scratch below, song audio, end card "What was underneath?" plus referral code. The recipient previews and chooses Send or Delete; a separate toggle (default off) shows the amount.
- **Camera-off replay:** if there is no video, the stroke log drives a spoiler-free **replay page** (/replay/[token]) that anyone can scratch themselves, with the amount and brand hidden. This also works when the in-app browser blocks the camera, and needs no video processing at all, so it ships first.
- **Late add-ons:** the song and trailer download live in the Extras shelf on the claim page.
- **Brand wall:** text tiles only (no logos). The giver sees "Dave gets one of these, worth exactly $50", can untick brands (exclusions) before the draw, and the draw is weighted-random among eligible in-stock brands, locked at checkout. "Peek at the brand" is off by default.

## 16. Testing plan (all runnable with no credentials)
| Layer | What | Tools |
|---|---|---|
| Unit | pricing (never-raise rule, no-pet Legend, caps, property tests), state machine (every legal edge, every illegal pair), token generation/hash, timezone and DST presets, brand draw with exclusions, refund math for bundle add-ons, redaction | Vitest |
| Integration (PGlite) | quote → paid → gift creation idempotent under duplicate webhooks; **concurrent double-claim yields one supplier order**; supplier failover (every mock scenario); crash between intent row and purchase then recovery; job engine lease expiry; budget guard under parallel reserves; outbox dedupe; lazy transitions | Vitest + PGlite |
| Contract | each adapter's shared suite against its Mock (and the real one behind a flag) | Vitest |
| API security | GET never changes state (crawler UA suite), wrong-device open, expired/revoked tokens, rate limits, webhook signature rejects | Vitest |
| E2E | mobile viewport (iPhone 14 size) full journey: landing try-it → 3-screen Classic → mock pay → share → open → scratch → claim → code; Party and Legend with mock renders; failure drills (render fails → refund email, both suppliers fail → failed → manual buy → claimed, declined card); scheduled gift countdown with fake clock; in-person QR and Mode B; reaction record/skip; in-app-browser UA run | Playwright |
| Visual | key screens vs the Paper exports (manual diff first, snapshots later) | Playwright screenshots |
| Accessibility | reduced motion, keyboard Reveal, contrast, labels; Lighthouse mobile on landing | axe, Lighthouse |
| Stripe test-mode smoke (once keys exist) | scripts/stripe-smoke: pay with 4242, decline card, refund, duplicate webhook replay | script + manual |
| Live-render smoke (supervised, budget-capped) | scripts/fal-smoke: one render per add-on with the cost printed before and after | script |
| Launch rehearsals | the GPT checklist: delayed claims, duplicate taps, refunds, device changes, phone hand-back, five giver–recipient walkthroughs | manual |
CI blocks merges on typecheck, lint, unit, integration, e2e (mock mode).

## 17. Milestones and PR-sized chunks
Order is chosen so an AI coding agent can run M0–M9 overnight with **no real accounts**. Each PR leaves main green (CI passes) and includes tests and a short entry in docs/PROGRESS.md. **Tier A = must reach by morning. Tier B = stretch.**

| # | Milestone | PRs (each one PR) | Acceptance |
|---|---|---|---|
| M0 | Scaffold and rails (A) | 0.1 Next.js + TS strict + lint + Vitest + Playwright + zod env + feature flags + .env.example. 0.2 GitHub Actions CI. 0.3 docs/ with all source docs and designs, README, PROGRESS.md, pre-commit secret scan | CI green on an empty app; boots with zero env vars |
| M1 | Design system (A) | 1.1 tokens (Ink #16131C, Paper #F5EEE3, Ember #FF5A36, Candle #FFC27A, Fraunces, DM Mono, Bricolage Grotesque; Caveat only for the giver's signature; drop SF Pro). 1.2 FoilCard (CSS holographic gradient, grain), Sticker, Button, ProgressDots (one consistent bar), PriceSummary, Sheet. 1.3 ScratchCanvas with stroke log + a11y + reduced motion. 1.4 /dev component gallery | Gallery renders on a 393px viewport; ScratchCanvas has unit tests |
| M2 | Domain core (A) | 2.1 config/pricing + pricing engine + property tests. 2.2 gift state machine + transition function + tests. 2.3 tokens/hash + device-lock logic. 2.4 scheduling/time zones. 2.5 brand draw with exclusions | 100% of the transition table covered; pricing never-raise property holds |
| M3 | Database (A) | 3.1 schema + migrations for section 3. 3.2 PGlite harness + repositories. 3.3 seed: catalog, pools, jokes, mock config. 3.4 spend_ledger reserve function + concurrency test | Migrations apply on PGlite; seed runs |
| M4 | Adapters and mocks (A) | 4.1 adapter interfaces + registry by env. 4.2 mock payment. 4.3 mock supplier (all scenarios) + contract suite. 4.4 mock render/moderation/mailer/storage/analytics/compositor/clock. 4.5 redacting logger | Contract suites pass on mocks |
| M5 | Buyer flow (A) | 5.1 landing with try-it scratch and add-on band. 5.2 amount + who/occasion + running total. 5.3 pool/brand wall + exclusions + exact brand. 5.4 bundles/add-ons gallery (nothing pre-selected, Party Recommended). 5.5 personalize (uploads with mock moderation, card art with cap). 5.6 when & how. 5.7 cart (mobile + desktop), **Classic in 3 screens**, Quick send | A buyer can reach pay with the draft saved server-side; screens match artboards |
| M6 | Checkout and orders (A) | 6.1 quote + PaymentIntent route + mock confirm page. 6.2 Stripe adapter + Payment Element + Express Checkout (activates when keys exist). 6.3 "order paid" handler (idempotent), brand draw + lock, tokens, gift row, render jobs queued, receipt email to outbox. 6.4 Stripe webhook + return-url finalize. 6.5 risk_hold path | Duplicate webhook = one gift; works fully in mock mode |
| M7 | Giver after purchase (A) | 7.1 Ready to give + share sheet (Web Share, sms:, mailto:, copy). 7.2 in-person QR Mode A + Mode B hand-over. 7.3 gift manager and live status (resend, revoke, refund, peek, unlock now, previews). 7.4 wait-or-share-now | Revoke/refund work from every pre-open state |
| M8 | Recipient flow and claim (A) | 8.1 link preview/OG + sealed countdown + already-opened. 8.2 open + device lock + consent. 8.3 sequence player (pet 2 s, note, announcer) with skip. 8.4 scratch + fake-out + reveal. 8.5 claim orchestrator + wrapping + code screen + email copy. 8.6 admin claim queue (manual buy) | Full journey passes in Playwright on mocks; double-tap claim = one order |
| M9 | Render pipeline (A) | 9.1 job engine (lease, retry, fallback, refund, outbox). 9.2 fake-out + song pipelines. 9.3 announcer + pet pipelines. 9.4 trailer pipeline + compositor interface. 9.5 fal adapter **behind FAL_LIVE** + price table + budget guard + /admin/spend. 9.6 previews + re-roll + Extras shelf | Failure drills produce refund + email; guard blocks at the cap in tests |
| M10 | Reactions and referrals (B) | 10.1 stroke-log replay page (ships first). 10.2 recording + consent + stop-before-code. 10.3 worker (Dockerfile, ffmpeg graph for 9:16) + mock compositor. 10.4 reaction page for the giver + download/share. 10.5 send back + referral codes | Replay works without camera; recording stops before code (e2e) |
| M11 | Scheduler and emails (B) | 11.1 outbox + dispatcher + tick. 11.2 all templates with previews. 11.3 reminders (remind me next year, 12-month, unopened ladder) | Fake-clock tests for every time-based email |
| M12 | Analytics (B) | 12.1 events table + client tracker + UTM capture. 12.2 Meta Pixel + CAPI adapter (no-op without IDs) with event_id dedup. 12.3 admin funnel page | Every event in section 12 fires once with a stable event_id |
| M13 | Ops (B) | 13.1 admin dashboard (alerts, gift lookup, kill switches). 13.2 reconcile + low-balance + retention jobs. 13.3 Reloadly + Bitrefill real adapters written from docs, **disabled**, contract tests skipped without creds | Adapters compile and unit-test against recorded fixtures |
| M14 | Hardening (B) | 14.1 security headers, rate limits, origin checks. 14.2 a11y + reduced motion + in-app-browser run. 14.3 runbook + launch checklist + OVERNIGHT_REPORT | All suites green |
**Deploy points (done by the parent bot, not the overnight agent):** private Vercel preview after M6 (mock + Stripe test once keys are set) and again after M8/M9. Preview needs a Supabase project (see Tyler list).

### What each real credential unlocks
| Credential / account | Unlocks | Until then |
|---|---|---|
| Stripe TEST keys + webhook secret | Real test checkout, Apple Pay on Safari, refunds, Radar test flags | Mock payment adapter |
| Supabase project (DB URL + service role + storage) | Persistent preview deploy, real storage | PGlite + local-fs storage (tests and local only) |
| FAL_KEY with FAL_LIVE=1 (cap $25) | Real songs, announcer, pet, trailer shots, card art | Mock outputs |
| OpenAI key (moderation; LLM spend needs approval) | Real moderation and lyrics/scripts | Mock moderator/LLM |
| ElevenLabs key (needs approval) or fal-hosted TTS **[unverified]** | Real voices | Mock audio |
| Resend key + verified sending domain | Real emails | Outbox + console previews |
| Meta Pixel ID + CAPI token | Real tracking | Events logged only |
| Gift-link domain | Real short links | scratch.link placeholder via env |
| Reloadly and/or Bitrefill production access (KYB) + funded balance | Real card purchases | Mock supplier (**launch-blocking**) |
| Worker host | Real ffmpeg compositing and reaction exports | Mock compositor + replay page |
| Lawyer sign-off | Launch | n/a |

## 18. What Tyler must provide
| # | Item | Why | Blocking? | How to get it |
|---|---|---|---|---|
| 1 | New private GitHub repo Tylerdonahue1/scratch-gift, with the Cursor/cloud agent given access | The overnight build lives there | **Blocks the overnight run** | Parent creates it (approved) and installs/links the agent's GitHub access |
| 2 | Stripe TEST keys as env vars: STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET (webhook endpoint registered for the preview URL) | Real checkout in test mode | Not blocking the build (mock fallback); blocking for a real test checkout | Stripe dashboard in test mode: API keys, then Developers → Webhooks |
| 3 | Supabase project for preview (DB URL, service role key, URL) | Persistent preview deploy | Not blocking the build; blocks the preview | New project in Tyler's Supabase org; free tier or cost **[unverified]**, so confirm before creating |
| 4 | FAL_KEY set in the environment where live smoke tests run (cap $25 already approved) | Real add-on renders | Not blocking | Already held; the budget guard is in code. Run live tests only in a supervised session |
| 5 | OpenAI API key (moderation is free; LLM calls need a small approved cap) | Real moderation and script/lyric writing | Not blocking | platform.openai.com |
| 6 | Decision on TTS: fal-hosted ElevenLabs if it exists, or a direct ElevenLabs key with a cap | Announcer, pet and trailer voices | Not blocking | Parent checks fal's model list; otherwise create a key |
| 7 | Resend: confirm which account/key to use and a **verified sending domain** | Real emails | Not blocking; blocks real emails | DNS records at the registrar. Preview can send only to Tyler's own address |
| 8 | Meta Pixel ID and a Conversions API access token | Ad tracking | Not blocking the build; **blocks paid ads** | Meta Events Manager |
| 9 | Gift-link domain (e.g. a short domain) | Links, OG previews, Apple Pay domain, email deliverability | Not blocking | Vercel Domains or any registrar.|
| 10 | Reloadly account (KYB) and Bitrefill Business application; funded supplier balance later | Real card purchases | Not blocking the build; **blocks launch** | Apply now (approval times are not public). Needs business details Tyler provides |
| 11 | Worker host choice (Fly, Railway, Cloud Run) | ffmpeg compositing | Not blocking until M10 live | Pick one; small container |
| 12 | Referral credit amount ($5 was an assumption) | Send-back and referral | Not blocking | Decision |
| 13 | Support email address, company legal name, terms/privacy/refund wording (lawyer drafts) | Footer, receipts, Stripe | Not blocking build; **blocks launch** | Tyler + lawyer |
| 14 | Admin email allowlist (Tyler's email) | Admin login | Not blocking | Decision |
| 15 | Reviews: the 200-line joke library, announcer character picks, occasion copy | Brand quality | Not blocking | Agent drafts; Tyler skims |
| 16 | Confirmation of the lawyer hour (list in section 19) | Launch | Blocks launch | Find a lawyer experienced in gift cards/promotions |
Valentine's Day timing (**proposed, assumptions**): supplier applications this week; closed beta with friends in early January; paid test late January; launch push about Feb 1–14, 2027. Supplier approval time is the unknown that can slip this.

## 19. Open legal items (do not block building; block launch)
- Sweepstakes/lottery: equal real value on every card, fake-out is a gag, no "every card wins" copy, no double-or-nothing.
- Gift-card rules: CARD Act and Reg E 1005.20, FinCEN prepaid access and caps, state money-transmitter laws, unclaimed property and escheat, refund policy wording, sales tax on fees and add-ons.
- Supplier reseller terms (Reloadly review of how its terms appear in ours; Bitrefill Business terms not public); whether the sellers are authorized for each brand (Amazon).
- Brand names and logos in ads, landing and brand walls (we use text tiles only for now).
- Likeness and consent for photos (trailer, card art, pet), minors, takedowns; reaction clip ownership and posting rights.
- Music and voice licensing for generated songs and voices (MiniMax/fal terms, ElevenLabs resale clause); no voice clones or soundalikes.
- "Recommended" labels and paid bundles (pre-selected defaults rules; EU), geo-blocking decision.
- Email rules (CAN-SPAM) for reminders; cookie/Pixel consent; SMS is out entirely.
- Stripe terms for this business model (gift cards resold) **[unverified]**: confirm the approved account's use case covers it.

## 20. Known unknowns (all **[unverified]**)
Reloadly US catalog, discounts, sandbox and whether recipient fields are optional; Bitrefill Business catalog and pricing; render times for every add-on; fal cost fields in responses; whether fal hosts TTS/LLM; iOS Safari canvas.captureStream + MediaRecorder; Apple Pay and camera in Meta in-app browsers; Vercel cron on previews and protection-bypass for webhooks; PGlite coverage; Stripe fee on refunds; worker hosting cost.

## 21. Cloud coding agent prompt (overnight, milestones M0 to M14)
Also saved on its own at /workspace/money-finder/scratch-gift-cloud-agent-prompt.md. Attach: this plan (as docs/DEV_PLAN.md), the four source docs, the two outside audits, and /workspace/scratch-gift-paper (artboards.json, screens/, exports/).

```text
You are building "Scratch Gift" v1, a mobile-first web app where someone buys a digital mystery gift card wrapped in a scratch-off experience and shares a private link; the recipient scratches, sees the brand, and claims a code. You are working in a NEW private GitHub repo (Tylerdonahue1/scratch-gift). Work autonomously overnight. Nobody is available to answer questions, so make reasonable choices, write them down in docs/DECISIONS.md, and keep going.

## Files attached to this task (copy them into the repo first, under /docs)
- docs/DEV_PLAN.md = scratch-gift-dev-plan.md. THIS IS THE AUTHORITY. Sections 1 to 20 define the stack, data model, state machine, routes, adapters, render pipeline, tokens, scheduling, emails, analytics, security, tests and milestones.
- docs/source/: scratch-gift-workflow-v1.md (23 stages, emails, 38 issue fixes), scratch-gift-audit.md, scratch-gift-addons.md, mystery-pack-suppliers.md, and the two outside audits. Where they conflict with DEV_PLAN.md, DEV_PLAN.md wins.
- docs/designs/: artboards.json, screens/*.html (36 mobile/desktop artboards as HTML), exports/*.png (overview images). Treat them as the visual spec. The v1.1 changes in DEV_PLAN.md section 0 override anything they show (for example: Party is "Recommended", nothing is pre-selected, no "every card wins" copy, no swap, no group packs, text brand tiles with no logos).

## Hard rules (never break these)
1. **No real accounts, no real spending.** Do not sign up for anything, do not call real Reloadly, Bitrefill, fal, ElevenLabs, OpenAI, Resend or Meta APIs, and do not use any real credentials even if you find some. Everything external goes through an adapter with a working Mock, selected by environment variables. The app must boot and the whole journey must work with ZERO env vars set.
2. **Stripe:** checkout uses a PaymentAdapter. If STRIPE_SECRET_KEY exists, use Stripe in TEST mode (Payment Element + Express Checkout Element for Apple Pay/Google Pay, server-created PaymentIntent, webhook at /api/webhooks/stripe verified with STRIPE_WEBHOOK_SECRET, plus a return-url finalize route that runs the same idempotent handler). If it is absent, use the mock payment adapter and a mock pay screen. Refuse any key starting with sk_live_ outside production, and in production unless ALLOW_LIVE_PAYMENTS=true. Test keys will be supplied later as STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_WEBHOOK_SECRET. You cannot test against real Stripe tonight; write the code from Stripe's public docs, unit-test it with generated signatures and a stubbed client, and mark anything unconfirmed in docs/UNVERIFIED.md.
3. **Gift-card supplier is MOCK only.** Implement the GiftCardSupplier interface, a rich mock (two instances, failure scenarios, deterministic fake codes labeled MOCK), and the claim orchestrator. Write the Reloadly and Bitrefill adapters from the public doc details in DEV_PLAN.md section 7 but leave them disabled (they must not run without credentials) and test them only against recorded/hand-written fixtures.
4. **fal is behind a flag and a budget guard.** FAL_LIVE defaults to 0 and RENDER_MODE defaults to mock. Build the fal adapter, the price table (config/fal-prices.ts) and the spend ledger with the reserveSpend guard: hard cap SPEND_CAP_FAL_CENTS=2500 ($25 total for all test renders), per-job cap 200 cents, rejected reserves degrade to mock output and raise an admin alert. Do NOT run any live fal call tonight unless FAL_LIVE=1 AND FAL_KEY are both present in your environment, and even then never exceed the cap. Tests must prove the guard under parallel reserves.
5. **Secrets:** never print, log, commit, or write a secret or card code anywhere. Provide .env.example with names only. Add a pre-commit/CI secret scan. Use the redacting logger.
6. **Do not deploy, do not create cloud projects, do not send email or messages, do not contact anyone.** A private Vercel preview will be deployed by someone else after your milestones land. Make sure the app builds with next build and has a working /api/health route and a README section "Deploying a preview".
7. **Page loads never change gift state.** Only POST routes do. Prices are computed only on the server from config/pricing.ts. Card purchase happens ONLY when the recipient taps Claim. Email only, never SMS.

## Stack (details in DEV_PLAN.md sections 1 to 3)
Next.js (App Router, TypeScript strict) for Vercel; Postgres schema as SQL migrations in /supabase/migrations (Supabase later; tonight tests and local dev run on PGlite, falling back to a Postgres service container in CI if PGlite cannot do something); data access through a repository layer (Drizzle or postgres.js); Stripe, Resend + React Email, fal, OpenAI moderation, Meta Pixel + CAPI all behind adapters; jobs are a Postgres table claimed with SKIP LOCKED, driven by cron routes, webhooks and lazy "poke on read"; a separate /worker package (Dockerfile + ffmpeg) for compositing with a mock compositor in the app; Vitest + Playwright (mobile viewport) with CI on GitHub Actions.

## How to work
- Create the repo scaffold, then work milestone by milestone in the order below. One branch and one PR per numbered chunk in DEV_PLAN.md section 17 (for example 2.1, 2.2). Merge each PR to main yourself once CI is green (typecheck, lint, unit, integration, e2e in mock mode). If you cannot fix a red check after two honest attempts, stop that chunk, record it in docs/OVERNIGHT_REPORT.md, and move to the next independent chunk.
- Tier A is mandatory: M0 scaffold and CI, M1 design system, M2 domain core, M3 database, M4 adapters and mocks, M5 buyer flow, M6 checkout and orders, M7 giver after purchase, M8 recipient flow and claim, M9 render pipeline. Then Tier B in this order: M11 scheduler and emails, M12 analytics, M10 reactions and referrals (the stroke-log replay page first), M13 ops, M14 hardening.
- Write tests with each chunk: the state machine table, the never-raise pricing property, duplicate-webhook idempotency, concurrent double-claim yielding exactly one supplier order, supplier failover scenarios, render retry/fallback/refund, GET-never-mutates for crawler user agents, token and device-lock rules, time-zone/DST presets with a fake clock, budget-guard concurrency.
- Build UI mobile-first at 393x852 following docs/designs. Design tokens: Ink #16131C, Paper #F5EEE3, Ember #FF5A36, Candle #FFC27A; Fraunces headlines, DM Mono labels, Bricolage Grotesque body; Caveat only for the giver's signature. The foil card is the brand: holographic gradient + grain. Respect prefers-reduced-motion. Use text tiles for brands, never logos.
- Seed data: ~36 mock brands across six pools (Surprise me, Foodie, Treat yourself, Gamer, Home & maker, Out & about), amounts 25/50/100, a 200-line fake-out joke library you write yourself (family-friendly, never reading as a losing outcome), occasion presets and starter notes. Generate placeholder media for mock renders with ffmpeg if available, otherwise commit tiny sample files.
- Keep docs current: docs/PROGRESS.md (what shipped, per PR), docs/DECISIONS.md (judgment calls), docs/UNVERIFIED.md (every guess about an outside API), and at the end docs/OVERNIGHT_REPORT.md with: milestones done and not done, test counts, how to run everything locally with zero env vars, a table of env vars and which feature each unlocks, known gaps, and the exact next steps for each credential Tyler will supply.

## Definition of done for tonight
From a clean clone with no env vars: npm install, npm run dev, and a person can go landing (try-it scratch) -> 3-screen Classic purchase with mock payment -> share link -> open on a second browser profile -> scratch (with and without the fake-out) -> claim a MOCK card -> see the code; Party and Legend purchases produce mock add-ons through the render pipeline, including a drill where an add-on fails and is auto-refunded; a drill where both mock suppliers fail leads to the failed state and an admin manual-buy path. npm test and the Playwright suite pass in CI.

## Spec snapshot (in case an attachment is missing; DEV_PLAN.md is still the authority)
Prices: gift $25/$50/$100 with fee $15/$20/$30; Classic $0; Party $22 (fake-out, song, announcer); Legend $34 (fake-out, song, announcer, trailer, pet; $30 without pet); singles fake-out $6, song $15, announcer $12, trailer $12, pet $10. Nothing pre-selected; Party is marked "Recommended" (also the $50 amount). Copy rule: "Every card is worth exactly $50. The brand is the surprise." Gift statuses: paid, risk_hold, scheduled, ready, delivered, opened, revealed, claiming, claimed, failed, refunded, revoked. Gift link = base URL + /g/ + 22 base62 chars, stored as SHA-256 hash; open is a POST that binds a device cookie. Pet intro about 2 seconds, "Skip to my card" on every recipient screen, recording stops before the code is shown, one merged "opened" email, "Remind me next year" on birthday gifts, giver can exclude brands before the draw, no brand swap, no group packs. Analytics events: landing_view, amount_selected, pool_selected, bundle_selected, checkout_start, purchase (with value), link_shared, gift_opened, claimed, reaction_sent, send_back, each with a shared event_id for Pixel and Conversions API dedup, plus UTM capture.

Start now: scaffold (M0), then keep going through the milestones until Tier A is done and as much of Tier B as you can finish well. Finish by writing docs/OVERNIGHT_REPORT.md and opening a final summary PR.

```
