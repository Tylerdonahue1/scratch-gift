import { timingSafeEqual } from "node:crypto";
import { getEnv } from "@/config/env";
import { ADDON_LABELS } from "@/config/pricing";
import { getPaymentAdapter } from "@/adapters/registry";
import { insertAlert, listBrands, transitionGift } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { uuidv7 } from "@/domain/ids";
import { formatDollars } from "@/domain/money";
import { withinBuyerCap } from "@/domain/pricing";
import { formatOpenLabel } from "@/domain/schedule";
import { initialStatus } from "@/domain/state-machine";
import { generateToken, giftLink, hashToken, referralCodeFromId } from "@/domain/tokens";
import { brandIsInStock, markBrandsOut, pickBrand } from "@/services/brand-lock";
import { track } from "@/services/analytics";
import { isEmail, priceFor, readQuote, type DraftState } from "@/services/drafts";
import { enqueueEmail, receiptLinks } from "@/services/outbox";
import { refundOrder } from "@/services/refunds";
import { enqueueAddonJobs, pumpJobs } from "@/services/render";

export interface PaidGift {
  ok: true;
  created: boolean;
  giftId: string;
  orderId: string;
  eventId: string;
  manageUrl: string;
  giftUrl: string;
  replayUrl: string;
}

export type PayResult = PaidGift | { ok: false; error: string };

export type CheckoutResult =
  | {
      ok: true;
      orderId: string;
      providerRef: string;
      clientSecret: string;
      mode: "mock" | "stripe";
      publishableKey: string | null;
      totalCents: number;
      eventId: string;
    }
  | { ok: false; error: string };

interface OrderRow {
  id: string;
  quote_id: string;
  buyer_email: string;
  buyer_name: string;
  status: string;
  total_cents: number;
  payment_provider: "mock" | "stripe";
  payment_ref: string | null;
  payment_client_secret: string | null;
  analytics_event_id: string | null;
}

function secretsMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function emptyLinks(): { manageUrl: string; giftUrl: string; replayUrl: string } {
  return { manageUrl: "", giftUrl: "", replayUrl: "" };
}

async function buyerSpent(sql: Sql, email: string, now: Date): Promise<number> {
  const rows = await sql.query<{ spent: string }>(
    `select coalesce(sum(total_cents), 0)::text as spent
     from orders
     where lower(buyer_email) = lower($1)
       and status in ('paid', 'partially_refunded')
       and created_at > $2::timestamptz - interval '24 hours'`,
    [email, now],
  );
  return Number(rows[0]?.spent ?? 0);
}

export async function beginCheckout(sql: Sql, quoteId: string, buyerEmail: string, now: Date): Promise<CheckoutResult> {
  const email = buyerEmail.trim().toLowerCase();
  if (!isEmail(email)) return { ok: false, error: "bad_email" };
  const quote = await readQuote(sql, quoteId);
  if (!quote) return { ok: false, error: "not_found" };
  if (quote.expiresAt.getTime() <= now.getTime()) return { ok: false, error: "expired" };
  const drafts = await sql.query<{ quote_id: string | null }>("select quote_id from drafts where id = $1", [quote.draftId]);
  if (drafts[0]?.quote_id !== quoteId) return { ok: false, error: "stale_quote" };
  const recomputed = priceFor(quote.snapshot.state);
  if (!recomputed || recomputed.totalCents !== quote.snapshot.price.totalCents) return { ok: false, error: "bad_quote" };
  const adapter = getPaymentAdapter();
  const session = await sql.transaction(async (tx) => {
    let rows = await tx.query<OrderRow>("select * from orders where quote_id = $1 for update", [quoteId]);
    if (rows.length === 0) {
      const orderId = uuidv7();
      try {
        await tx.query(
          `insert into orders
            (id, quote_id, buyer_email, buyer_name, status, total_cents, payment_provider, analytics_event_id, utm)
           values ($1, $2, $3, $4, 'pending_payment', $5, $6, $7, $8::jsonb)`,
          [
            orderId,
            quoteId,
            email,
            quote.snapshot.state.giverName,
            quote.snapshot.price.totalCents,
            adapter.id,
            uuidv7(),
            JSON.stringify(quote.snapshot.state.utm),
          ],
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.includes("duplicate") && !message.includes("unique")) throw error;
      }
      rows = await tx.query<OrderRow>("select * from orders where quote_id = $1 for update", [quoteId]);
    }
    const order = rows[0];
    if (!order) return { ok: false as const, error: "not_found" };
    if (order.status !== "pending_payment") return { ok: false as const, error: "order_closed" };
    let providerRef = order.payment_ref;
    let clientSecret = order.payment_client_secret;
    if (!providerRef || !clientSecret) {
      const intent = await adapter.createIntent({
        quoteId,
        amountCents: Number(order.total_cents),
        email,
        metadata: { quote_id: quoteId, order_id: order.id },
        idempotencyKey: quoteId,
      });
      providerRef = intent.providerRef;
      clientSecret = intent.clientSecret;
      await tx.query(
        `update orders
         set payment_ref = $2, payment_client_secret = $3, payment_provider = $4, buyer_email = $5
         where id = $1`,
        [order.id, providerRef, clientSecret, adapter.id, email],
      );
    }
    return {
      ok: true as const,
      orderId: order.id,
      providerRef,
      clientSecret,
      mode: adapter.id,
      publishableKey: getEnv().stripePublishableKey ?? null,
      totalCents: Number(order.total_cents),
      eventId: order.analytics_event_id ?? order.id,
    };
  });
  if (session.ok) {
    await track(sql, {
      eventId: `checkout:${session.orderId}`,
      name: "checkout_start",
      orderId: session.orderId,
      props: { value: session.totalCents / 100, currency: "usd" },
      utm: quote.snapshot.state.utm,
    });
  }
  return session;
}

async function refusePaid(
  sql: Sql,
  orderId: string,
  amountCents: number,
  reason: string,
  error: string,
): Promise<PayResult> {
  await refundOrder(sql, {
    orderId,
    amountCents,
    reason,
    idempotencyKey: `refund:${reason}:${orderId}`,
  });
  await insertAlert(sql, "reconcile_diff", null, { dedupe: `${reason}:${orderId}`, reason });
  return { ok: false, error };
}

export async function markOrderPaid(
  sql: Sql,
  input: {
    providerRef: string;
    amountCents: number;
    riskLevel: "normal" | "elevated" | "highest";
    eventId: string;
    baseUrl: string;
    now: Date;
  },
): Promise<PayResult> {
  const result = await sql.transaction((tx) => applyPayment(tx, input));
  if (result.ok && result.created) await pumpJobs(sql, input.now);
  return result;
}

async function applyPayment(
  sql: Sql,
  input: {
    providerRef: string;
    amountCents: number;
    riskLevel: "normal" | "elevated" | "highest";
    eventId: string;
    baseUrl: string;
    now: Date;
  },
): Promise<PayResult> {
  const orders = await sql.query<OrderRow>("select * from orders where payment_ref = $1 for update", [input.providerRef]);
  const order = orders[0];
  if (!order) return { ok: false, error: "unknown_payment" };
  const existing = await sql.query<{ id: string }>("select id from gifts where order_id = $1", [order.id]);
  if (existing[0]) {
    const links = await receiptLinks(sql, existing[0].id);
    return {
      ok: true,
      created: false,
      giftId: existing[0].id,
      orderId: order.id,
      eventId: order.analytics_event_id ?? input.eventId,
      ...links,
    };
  }
  if (order.status === "failed" || order.status === "refunded") return { ok: false, error: "order_failed" };
  await sql.query("insert into processed_events (id, provider) values ($1, 'payment') on conflict (id) do nothing", [input.eventId]);
  if (Number(order.total_cents) !== input.amountCents) {
    return refusePaid(sql, order.id, input.amountCents, "amount", "amount_mismatch");
  }
  const quote = await readQuote(sql, order.quote_id);
  if (!quote) return refusePaid(sql, order.id, input.amountCents, "quote", "bad_quote");
  const state = quote.snapshot.state;
  const price = priceFor(state);
  if (!price || price.totalCents !== input.amountCents) return refusePaid(sql, order.id, input.amountCents, "quote", "bad_quote");
  await sql.query("select pg_advisory_xact_lock(hashtext($1))", [`buyer:${order.buyer_email}`]);
  const spent = await buyerSpent(sql, order.buyer_email, input.now);
  if (!withinBuyerCap(spent, price.totalCents, getEnv().buyerDailyCapCents)) {
    return refusePaid(sql, order.id, input.amountCents, "cap", "over_cap");
  }
  const locked = await lockBrand(sql, state, price.giftCents);
  if (!locked) return refusePaid(sql, order.id, input.amountCents, "stock", "unavailable");
  await sql.query("update orders set status = 'paid', risk_level = $2 where id = $1", [order.id, input.riskLevel]);
  const giftId = await insertGift(sql, { order, state, price, locked, riskLevel: input.riskLevel, now: input.now });
  const links = await mintLinks(sql, giftId, input.baseUrl);
  await writeCommerceRows(sql, { order, giftId, state, price, links, now: input.now, openAt: state.openAt ? new Date(state.openAt) : null });
  return {
    ok: true,
    created: true,
    giftId,
    orderId: order.id,
    eventId: order.analytics_event_id ?? input.eventId,
    ...links,
  };
}

async function lockBrand(
  sql: Sql,
  state: DraftState,
  amountCents: number,
): Promise<{ id: string; slug: string } | null> {
  const brands = await listBrands(sql);
  const release = state.drillSupplier === "out_of_stock" ? markBrandsOut(brands.map((brand) => brand.slug)) : () => undefined;
  try {
    const stock = new Map<string, boolean>();
    for (const brand of brands) stock.set(brand.slug, await brandIsInStock(brand.slug, amountCents));
    const chosen = pickBrand(
      brands.map((brand) => ({
        id: brand.id,
        slug: brand.slug,
        pools: brand.pools,
        allowedAmounts: brand.allowed_amounts.map(Number),
        inStock: brand.in_stock,
        weight: 1,
      })),
      state,
      amountCents,
      Math.random,
      (slug) => stock.get(slug) === true,
    );
    if (!chosen) return null;
    return { id: chosen.id, slug: chosen.slug };
  } finally {
    release();
  }
}

async function insertGift(
  sql: Sql,
  input: {
    order: OrderRow;
    state: DraftState;
    price: NonNullable<ReturnType<typeof priceFor>>;
    locked: { id: string; slug: string };
    riskLevel: "normal" | "elevated" | "highest";
    now: Date;
  },
): Promise<string> {
  const giftId = uuidv7();
  const openAt = input.state.openAt ? new Date(input.state.openAt) : null;
  const riskHold = input.riskLevel === "highest";
  const exactId = input.state.exactBrandSlug ? input.locked.id : null;
  await sql.query(
    `insert into gifts (
      id, order_id, status, giver_name, recipient_first_name, occasion, amount_cents, fee_cents,
      pool_key, exact_brand_id, exclusions, locked_brand_id, locked_product_refs, note_text,
      open_at, recipient_tz, delivery_mode, recipient_email, risk_hold_until, remind_next_year
    ) values (
      $1, $2, 'paid', $3, $4, $5, $6, $7,
      $8, $9, $10, $11, $12::jsonb, $13,
      $14, $15, $16, $17, $18, $19
    )`,
    [
      giftId,
      input.order.id,
      input.state.giverName,
      input.state.recipientFirstName,
      input.state.occasion,
      input.price.giftCents,
      input.price.feeCents,
      input.state.poolKey,
      exactId,
      input.state.exclusions,
      input.locked.id,
      JSON.stringify({
        primaryRef: `mock-primary:${input.locked.slug}`,
        fallbackRef: `mock-secondary:${input.locked.slug}`,
        scenario: input.state.drillSupplier ?? "ok",
        brandSlug: input.locked.slug,
      }),
      input.state.note || null,
      openAt,
      input.state.recipientTz,
      input.state.deliveryMode,
      input.state.recipientEmail,
      riskHold ? new Date(input.now.getTime() + 24 * 60 * 60 * 1000) : null,
      input.state.remindNextYear,
    ],
  );
  const next = initialStatus(openAt, input.now, riskHold);
  await transitionGift(sql, {
    giftId,
    from: "paid",
    to: next,
    actor: riskHold ? "stripe" : "system",
    reason: riskHold ? "risk_hold" : "paid",
    guard: { now: input.now, openAt },
  });
  return giftId;
}

async function mintLinks(sql: Sql, giftId: string, baseUrl: string): Promise<{ manageUrl: string; giftUrl: string; replayUrl: string }> {
  const base = baseUrl.replace(/\/$/, "");
  const gift = await mint(sql, giftId, "gift");
  const manage = await mint(sql, giftId, "manage");
  const replay = await mint(sql, giftId, "replay");
  return {
    giftUrl: giftLink(base, gift),
    manageUrl: `${base}/m/${manage}`,
    replayUrl: `${base}/r/${replay}`,
  };
}

async function mint(sql: Sql, giftId: string, kind: "gift" | "manage" | "replay"): Promise<string> {
  const raw = generateToken();
  await sql.query("insert into gift_tokens (id, gift_id, kind, token_hash) values ($1, $2, $3, $4)", [
    uuidv7(),
    giftId,
    kind,
    hashToken(raw),
  ]);
  return raw;
}

async function writeCommerceRows(
  sql: Sql,
  input: {
    order: OrderRow;
    giftId: string;
    state: DraftState;
    price: NonNullable<ReturnType<typeof priceFor>>;
    links: { manageUrl: string; giftUrl: string; replayUrl: string };
    now: Date;
    openAt: Date | null;
  },
): Promise<void> {
  await sql.query(
    `insert into order_items (id, order_id, kind, label, amount_cents, status) values ($1, $2, 'gift_value', $3, $4, 'active')`,
    [uuidv7(), input.order.id, `${input.price.giftCents / 100} gift card`, input.price.giftCents],
  );
  await sql.query(
    `insert into order_items (id, order_id, kind, label, amount_cents, status) values ($1, $2, 'fee', $3, $4, 'active')`,
    [uuidv7(), input.order.id, "Scratch card & experience", input.price.feeCents],
  );
  await sql.query("insert into ledger_entries (id, order_id, gift_id, kind, amount_cents) values ($1, $2, $3, 'gift_value_held', $4)", [
    uuidv7(),
    input.order.id,
    input.giftId,
    input.price.giftCents,
  ]);
  await sql.query("insert into ledger_entries (id, order_id, gift_id, kind, amount_cents) values ($1, $2, $3, 'fee_revenue', $4)", [
    uuidv7(),
    input.order.id,
    input.giftId,
    input.price.feeCents,
  ]);
  const jobs: Array<{ addonId: string; giftId: string; addonKey: (typeof input.price.addons)[number]; scenario: string }> = [];
  for (const key of input.price.addons) {
    const share = input.price.shares[key] ?? 0;
    const addonId = uuidv7();
    await sql.query(
      `insert into order_items (id, order_id, kind, addon_key, label, amount_cents, status) values ($1, $2, 'addon', $3, $4, $5, 'active')`,
      [uuidv7(), input.order.id, key, ADDON_LABELS[key], share],
    );
    await sql.query("insert into ledger_entries (id, order_id, gift_id, kind, amount_cents) values ($1, $2, $3, 'addon_revenue', $4)", [
      uuidv7(),
      input.order.id,
      input.giftId,
      share,
    ]);
    await sql.query(
      `insert into addons (id, gift_id, key, status, inputs, price_cents) values ($1, $2, $3, 'not_started', $4::jsonb, $5)`,
      [
        addonId,
        input.giftId,
        key,
        JSON.stringify({
          scenario: input.state.drillRender ?? "ok",
          petName: input.state.petName,
          songFacts: input.state.songFacts,
          songStyle: input.state.songStyle,
          announcerPronounce: input.state.announcerPronounce,
          hypeLine: input.state.hypeLine,
          trailerStyle: input.state.trailerStyle,
          favoriteMovie: input.state.favoriteMovie,
          photoConsent: input.state.photoConsent,
        }),
        share,
      ],
    );
    jobs.push({ addonId, giftId: input.giftId, addonKey: key, scenario: input.state.drillRender ?? "ok" });
  }
  await enqueueAddonJobs(sql, jobs, input.now);
  const artId = uuidv7();
  await sql.query("insert into assets (id, gift_id, kind, bucket, path, mime) values ($1, $2, 'card_art', 'public', '/mock/foil.svg', 'image/svg+xml')", [
    artId,
    input.giftId,
  ]);
  await sql.query("update gifts set card_art_asset_id = $2 where id = $1", [input.giftId, artId]);
  await sql.query("insert into referral_codes (id, code, gift_id) values ($1, $2, $3) on conflict (code) do nothing", [
    uuidv7(),
    referralCodeFromId(input.giftId),
    input.giftId,
  ]);
  await enqueueEmail(sql, {
    to: input.order.buyer_email,
    template: "receipt",
    giftId: input.giftId,
    dedupeKey: `receipt:${input.giftId}`,
    sendAt: input.now,
    payload: {
      recipientFirstName: input.state.recipientFirstName,
      giverName: input.state.giverName,
      manageUrl: input.links.manageUrl,
      giftUrl: input.links.giftUrl,
      replayUrl: input.links.replayUrl,
      totalLabel: formatDollars(input.price.totalCents),
      openLabel: formatOpenLabel(input.openAt, input.state.recipientTz),
    },
  });
  if (input.state.deliveryMode === "email_at_time" && input.state.recipientEmail) {
    const sendAt = input.openAt && input.openAt.getTime() > input.now.getTime() ? input.openAt : input.now;
    await enqueueEmail(sql, {
      to: input.state.recipientEmail,
      template: "recipient_gift",
      giftId: input.giftId,
      dedupeKey: `recipient:${input.giftId}`,
      sendAt,
      payload: { giverName: input.state.giverName, recipientFirstName: input.state.recipientFirstName, giftUrl: input.links.giftUrl },
    });
    await enqueueEmail(sql, {
      to: input.state.recipientEmail,
      template: "recipient_reminder",
      giftId: input.giftId,
      dedupeKey: `recipient-reminder:${input.giftId}`,
      sendAt: new Date(sendAt.getTime() + 3 * 24 * 60 * 60 * 1000),
      payload: { giverName: input.state.giverName, giftUrl: input.links.giftUrl },
    });
  }
  await track(sql, {
    eventId: input.order.analytics_event_id ?? `purchase:${input.order.id}`,
    name: "purchase",
    giftId: input.giftId,
    orderId: input.order.id,
    props: {
      value: input.price.totalCents / 100,
      currency: "usd",
      gift_cents: input.price.giftCents,
      bundle: input.price.bundleLabel,
    },
    utm: input.state.utm,
  });
}

export async function confirmPayment(
  sql: Sql,
  input: {
    providerRef: string;
    clientSecret: string;
    outcome: "success" | "decline" | "review";
    baseUrl: string;
    now: Date;
  },
): Promise<PayResult> {
  const rows = await sql.query<OrderRow>("select * from orders where payment_ref = $1", [input.providerRef]);
  const order = rows[0];
  if (!order) return { ok: false, error: "unknown_payment" };
  if (order.payment_provider !== "mock") return { ok: false, error: "use_stripe" };
  if (!order.payment_client_secret || !secretsMatch(order.payment_client_secret, input.clientSecret)) {
    return { ok: false, error: "bad_secret" };
  }
  if (input.outcome === "decline") {
    await sql.query("update orders set status = 'failed' where id = $1 and status = 'pending_payment'", [order.id]);
    return { ok: false, error: "declined" };
  }
  return markOrderPaid(sql, {
    providerRef: input.providerRef,
    amountCents: Number(order.total_cents),
    riskLevel: input.outcome === "review" ? "highest" : "normal",
    eventId: `mock:${input.providerRef}`,
    baseUrl: input.baseUrl,
    now: input.now,
  });
}

export async function linksForGift(sql: Sql, giftId: string): Promise<{ manageUrl: string; giftUrl: string; replayUrl: string }> {
  const links = await receiptLinks(sql, giftId);
  return links.manageUrl ? links : emptyLinks();
}
