import { createHash } from "node:crypto";
import { giftSuppliers } from "@/adapters/registry";
import { setSupplierDrill, setSupplierStockOut } from "@/adapters/supplier-mock";
import type { GiftCardSupplier, MockScenario, PurchaseResult } from "@/adapters/types";
import { configFlag, getGift, insertAlert, listBrands, transitionGift, type GiftRow } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { encryptString, last4, claimKeyForGift } from "@/domain/crypto";
import { uuidv7 } from "@/domain/ids";
import { track } from "@/services/analytics";
import { brandIsInStock, pickBrand } from "@/services/brand-lock";
import { codeKey } from "@/services/keys";
import { asObject } from "@/services/json";
import { enqueueEmail } from "@/services/outbox";
import { ServiceError } from "@/services/errors";

export interface ClaimSummary {
  status: "started" | "pending" | "succeeded" | "failed" | "manual";
  last4: string | null;
  isMock: boolean;
  supplier: string | null;
}

interface ClaimRow {
  id: string;
  gift_id: string;
  status: ClaimSummary["status"];
  claim_key: string;
  brand_id: string | null;
  card_last4: string | null;
  card_is_mock: boolean;
  supplier_used: string | null;
}

function summary(row: Pick<ClaimRow, "status" | "card_last4" | "card_is_mock" | "supplier_used">): ClaimSummary {
  return {
    status: row.status,
    last4: row.card_last4,
    isMock: Boolean(row.card_is_mock),
    supplier: row.supplier_used,
  };
}

function refsOf(gift: GiftRow): { primaryRef: string; fallbackRef: string; scenario: string; brandSlug: string } {
  const refs = asObject(gift.locked_product_refs);
  return {
    primaryRef: String(refs.primaryRef ?? ""),
    fallbackRef: String(refs.fallbackRef ?? ""),
    scenario: String(refs.scenario ?? "ok"),
    brandSlug: String(refs.brandSlug ?? ""),
  };
}

function arm(supplierId: string, key: string, scenario: string): void {
  if (scenario === "both_fail") {
    setSupplierDrill(supplierId, key, "both_fail");
    return;
  }
  if (supplierId !== "mock-primary") return;
  if (scenario === "primary_fails" || scenario === "timeout_then_success" || scenario === "slow" || scenario === "duplicate_submit") {
    setSupplierDrill(supplierId, key, scenario as MockScenario);
  }
}

export async function startClaim(sql: Sql, giftId: string, now: Date): Promise<ClaimSummary> {
  if (await configFlag(sql, "pause_claims")) throw new ServiceError("paused");
  return sql.transaction(async (tx) => {
    await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`claim:${giftId}`]);
    const gift = await getGift(tx, giftId);
    if (!gift) throw new ServiceError("not_found");
    if (gift.status === "risk_hold") throw new ServiceError("risk_hold");
    const existing = await tx.query<ClaimRow>("select * from claims where gift_id = $1 for update", [giftId]);
    const row = existing[0];
    if (row) {
      if (row.status === "succeeded" || row.status === "manual" || row.status === "failed") return summary(row);
      return fulfill(tx, gift, row, now);
    }
    if (gift.status !== "revealed") throw new ServiceError("not_ready");
    const claimId = uuidv7();
    const key = claimKeyForGift(giftId, codeKey());
    const inserted = await tx.query<{ id: string }>(
      `insert into claims (id, gift_id, status, claim_key, brand_id)
       values ($1, $2, 'started', $3, $4)
       on conflict (gift_id) do nothing
       returning id`,
      [claimId, giftId, key, gift.locked_brand_id],
    );
    if (inserted.length === 0) {
      const winner = await tx.query<ClaimRow>("select * from claims where gift_id = $1 for update", [giftId]);
      const won = winner[0];
      if (!won) throw new ServiceError("not_ready");
      if (won.status === "succeeded" || won.status === "manual" || won.status === "failed") return summary(won);
      return fulfill(tx, gift, won, now);
    }
    await transitionGift(tx, {
      giftId,
      from: "revealed",
      to: "claiming",
      actor: "recipient",
      reason: "claim",
      guard: { now, openAt: gift.open_at },
    });
    return fulfill(tx, gift, { id: claimId, gift_id: giftId, status: "started", claim_key: key, brand_id: gift.locked_brand_id, card_last4: null, card_is_mock: false, supplier_used: null }, now);
  });
}

async function fulfill(sql: Sql, gift: GiftRow, claim: ClaimRow, now: Date): Promise<ClaimSummary> {
  const ready = await ensureStock(sql, gift, now);
  if (ready === "failed") return failClaim(sql, gift, claim.id, now);
  const current = ready;
  const refs = refsOf(current);
  const [primary, secondary] = giftSuppliers();
  const first = await buyFrom(sql, primary, refs.primaryRef, claim, current, refs.scenario, now);
  if (first !== "next") return loadSummary(sql, claim.id);
  const second = await buyFrom(sql, secondary, refs.fallbackRef, claim, current, refs.scenario, now);
  if (second !== "next") return loadSummary(sql, claim.id);
  return failClaim(sql, current, claim.id, now);
}

async function ensureStock(sql: Sql, gift: GiftRow, now: Date): Promise<GiftRow | "failed"> {
  const refs = refsOf(gift);
  if (refs.scenario === "out_of_stock") {
    setSupplierStockOut(refs.primaryRef, true);
    setSupplierStockOut(refs.fallbackRef, true);
  }
  try {
    return await redrawIfNeeded(sql, gift, refs, now);
  } finally {
    if (refs.scenario === "out_of_stock") {
      setSupplierStockOut(refs.primaryRef, false);
      setSupplierStockOut(refs.fallbackRef, false);
    }
  }
}

async function redrawIfNeeded(
  sql: Sql,
  gift: GiftRow,
  refs: { primaryRef: string; fallbackRef: string; scenario: string; brandSlug: string },
  now: Date,
): Promise<GiftRow | "failed"> {
  const [primary, secondary] = giftSuppliers();
  const primaryStock = await primary.checkStock(refs.primaryRef, gift.amount_cents).catch(() => ({ inStock: false }));
  const secondaryStock = await secondary.checkStock(refs.fallbackRef, gift.amount_cents).catch(() => ({ inStock: false }));
  if (primaryStock.inStock || secondaryStock.inStock) return gift;
  if (gift.exact_brand_id) return "failed";
  const brands = await listBrands(sql);
  const stock = new Map<string, boolean>();
  for (const brand of brands) {
    stock.set(brand.slug, brand.slug === refs.brandSlug ? false : await brandIsInStock(brand.slug, gift.amount_cents));
  }
  const chosen = pickBrand(
    brands.map((brand) => ({
      id: brand.id,
      slug: brand.slug,
      pools: brand.pools,
      allowedAmounts: brand.allowed_amounts.map(Number),
      inStock: brand.in_stock,
      weight: 1,
    })),
    { poolKey: gift.pool_key, exactBrandSlug: null, exclusions: [...gift.exclusions, refs.brandSlug] },
    gift.amount_cents,
    Math.random,
    (slug) => stock.get(slug) === true,
  );
  if (!chosen) return "failed";
  await sql.query("update gifts set locked_brand_id = $2, locked_product_refs = $3::jsonb where id = $1", [
    gift.id,
    chosen.id,
    JSON.stringify({
      primaryRef: `mock-primary:${chosen.slug}`,
      fallbackRef: `mock-secondary:${chosen.slug}`,
      scenario: refs.scenario,
      brandSlug: chosen.slug,
    }),
  ]);
  const peeked = await sql.query("select id from gift_events where gift_id = $1 and reason = 'peek' limit 1", [gift.id]);
  if (peeked.length > 0) {
    const buyers = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [gift.order_id]);
    const buyer = buyers[0];
    if (buyer) {
      await enqueueEmail(sql, {
        to: buyer.buyer_email,
        template: "time_to_send",
        giftId: gift.id,
        dedupeKey: `redraw:${gift.id}`,
        sendAt: now,
        payload: {
          recipientFirstName: gift.recipient_first_name,
          note: "The brand we locked was out of stock, so we drew another from the same pool.",
        },
      });
    }
  }
  return (await getGift(sql, gift.id)) ?? "failed";
}

async function buyFrom(
  sql: Sql,
  supplier: GiftCardSupplier,
  productRef: string,
  claim: ClaimRow,
  gift: GiftRow,
  scenario: string,
  now: Date,
): Promise<"done" | "pending" | "next"> {
  arm(supplier.id, claim.claim_key, scenario);
  await sql.query(
    `insert into supplier_orders (id, claim_id, supplier, idempotency_key, status)
     values ($1, $2, $3, $4, 'intent')
     on conflict (claim_id, supplier) do nothing`,
    [uuidv7(), claim.id, supplier.id, claim.claim_key],
  );
  let result = await supplier.findByIdempotencyKey(claim.claim_key).catch(() => null);
  if (!result) {
    try {
      result = await supplier.purchase({
        idempotencyKey: claim.claim_key,
        productRef,
        faceCents: gift.amount_cents,
        senderName: gift.giver_name,
      });
    } catch {
      result = (await supplier.findByIdempotencyKey(claim.claim_key).catch(() => null)) ?? {
        status: "failed",
        failure: { retryable: true, reason: "timeout" },
      };
    }
  }
  if (result.status === "failed" && result.failure?.retryable) {
    try {
      result = await supplier.purchase({
        idempotencyKey: claim.claim_key,
        productRef,
        faceCents: gift.amount_cents,
        senderName: gift.giver_name,
      });
    } catch {
      result = (await supplier.findByIdempotencyKey(claim.claim_key).catch(() => null)) ?? result;
    }
  }
  await remember(sql, claim.id, supplier.id, result, now);
  if (result.status === "succeeded" && result.card?.code) {
    await complete(sql, gift, claim.id, supplier.id, result, now);
    return "done";
  }
  if (result.status === "pending") {
    await sql.query("update claims set status = 'pending', supplier_used = $2 where id = $1", [claim.id, supplier.id]);
    return "pending";
  }
  return "next";
}

async function remember(sql: Sql, claimId: string, supplierId: string, result: PurchaseResult, now: Date): Promise<void> {
  await sql.query("update claims set attempts = attempts || $2::jsonb where id = $1", [
    claimId,
    JSON.stringify([{ supplier: supplierId, status: result.status, at: now.toISOString() }]),
  ]);
  await sql.query(
    `update supplier_orders
     set status = $3, supplier_order_ref = $4, cost_cents = $5, error = $6::jsonb
     where claim_id = $1 and supplier = $2`,
    [
      claimId,
      supplierId,
      result.status === "succeeded" ? "succeeded" : result.status === "pending" ? "pending" : "failed",
      result.supplierOrderRef ?? null,
      result.costCents ?? null,
      result.failure ? JSON.stringify({ reason: result.failure.reason, retryable: result.failure.retryable }) : null,
    ],
  );
}

async function complete(sql: Sql, gift: GiftRow, claimId: string, supplierId: string, result: PurchaseResult, now: Date): Promise<void> {
  const card = result.card;
  if (!card?.code) return;
  const encrypted = encryptString(JSON.stringify({ code: card.code, pin: card.pin ?? null }), codeKey(), 1);
  await sql.query(
    `update claims
     set status = 'succeeded', card_ciphertext = $2, card_key_version = $3, card_last4 = $4,
         card_is_mock = $5, supplier_used = $6, completed_at = $7, brand_id = $8
     where id = $1`,
    [claimId, encrypted.ciphertext, encrypted.keyVersion, last4(card.code), card.isMock, supplierId, now, gift.locked_brand_id],
  );
  await transitionGift(sql, {
    giftId: gift.id,
    from: "claiming",
    to: "claimed",
    actor: "supplier",
    reason: "claimed",
    guard: { now, openAt: gift.open_at },
    patch: { claimedAt: now },
  });
  await sql.query("insert into ledger_entries (id, order_id, gift_id, kind, amount_cents) values ($1, $2, $3, 'card_cost', $4)", [
    uuidv7(),
    gift.order_id,
    gift.id,
    result.costCents ?? gift.amount_cents,
  ]);
  await track(sql, {
    eventId: `claimed:${gift.id}`,
    name: "claimed",
    giftId: gift.id,
    orderId: gift.order_id,
    props: { mock: card.isMock },
  });
}

async function failClaim(sql: Sql, gift: GiftRow, claimId: string, now: Date): Promise<ClaimSummary> {
  await sql.query("update claims set status = 'failed' where id = $1", [claimId]);
  const current = await getGift(sql, gift.id);
  if (current?.status === "claiming") {
    await transitionGift(sql, {
      giftId: gift.id,
      from: "claiming",
      to: "failed",
      actor: "supplier",
      reason: "both_failed",
      guard: { now, openAt: gift.open_at },
    });
  }
  await insertAlert(sql, "claim_failed", gift.id, { claimId });
  const buyers = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [gift.order_id]);
  const buyer = buyers[0];
  if (buyer) {
    await enqueueEmail(sql, {
      to: buyer.buyer_email,
      template: "card_on_the_way",
      giftId: gift.id,
      dedupeKey: `card-on-the-way:${gift.id}`,
      sendAt: new Date(now.getTime() + 15 * 60 * 1000),
      payload: { recipientFirstName: gift.recipient_first_name },
    });
  }
  return { status: "failed", last4: null, isMock: false, supplier: null };
}

async function loadSummary(sql: Sql, claimId: string): Promise<ClaimSummary> {
  const rows = await sql.query<ClaimRow>("select * from claims where id = $1", [claimId]);
  const row = rows[0];
  if (!row) return { status: "failed", last4: null, isMock: false, supplier: null };
  return summary(row);
}

function manualCode(giftId: string): string {
  const digest = createHash("sha256").update(`manual:${giftId}`).digest("hex").toUpperCase();
  return `MOCK-${digest.slice(0, 4)}-${digest.slice(4, 8)}`;
}

export async function manualBuy(sql: Sql, giftId: string, now: Date): Promise<ClaimSummary> {
  return sql.transaction(async (tx) => {
    const gift = await getGift(tx, giftId);
    if (!gift || gift.status !== "failed") throw new ServiceError("not_ready");
    const code = manualCode(giftId);
    const encrypted = encryptString(JSON.stringify({ code, pin: "0000" }), codeKey(), 1);
    const claims = await tx.query("select id from claims where gift_id = $1 for update", [giftId]);
    if (!claims[0]) throw new ServiceError("not_ready");
    await tx.query(
      `update claims
       set status = 'manual', card_ciphertext = $2, card_key_version = 1, card_last4 = $3,
           card_is_mock = true, supplier_used = 'manual', completed_at = $4
       where gift_id = $1`,
      [giftId, encrypted.ciphertext, last4(code), now],
    );
    await transitionGift(tx, {
      giftId,
      from: "failed",
      to: "claimed",
      actor: "admin",
      reason: "manual_buy",
      guard: { now, openAt: gift.open_at },
      patch: { claimedAt: now },
    });
    return { status: "manual", last4: last4(code), isMock: true, supplier: "manual" };
  });
}

export async function pollClaims(sql: Sql, now: Date): Promise<number> {
  const rows = await sql.query<{ id: string; gift_id: string; supplier: string; supplier_order_ref: string | null }>(
    `select c.id, c.gift_id, so.supplier, so.supplier_order_ref
     from claims c
     join supplier_orders so on so.claim_id = c.id
     where c.status = 'pending' and so.status = 'pending' and so.supplier_order_ref is not null
     limit 20`,
    [],
  );
  let finished = 0;
  for (const row of rows) {
    if (!row.supplier_order_ref) continue;
    const supplier = giftSuppliers().find((item) => item.id === row.supplier);
    if (!supplier) continue;
    const result = await supplier.getOrder(row.supplier_order_ref).catch(() => null);
    if (!result || result.status !== "succeeded" || !result.card?.code) continue;
    const gift = await getGift(sql, row.gift_id);
    if (!gift || gift.status !== "claiming") continue;
    await sql.transaction(async (tx) => {
      await complete(tx, gift, row.id, row.supplier, result, now);
      await tx.query("update supplier_orders set status = 'succeeded' where claim_id = $1 and supplier = $2", [row.id, row.supplier]);
    });
    finished += 1;
  }
  return finished;
}
