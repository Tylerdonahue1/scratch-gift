import { afterAll, beforeAll, expect, it } from "vitest";
import { resetSupplierDrills, setSupplierStockOut } from "@/adapters/supplier-mock";
import { resetAdaptersForTests } from "@/adapters/registry";
import { createTestDatabase } from "@/db/client";
import { getGift, transitionGift } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { readCardSecret } from "@/services/cards";
import { manualBuy, startClaim } from "@/services/claims";
import { beginCheckout, confirmPayment, markOrderPaid } from "@/services/checkout";
import { loadOrCreateDraft, quoteDraft, saveDraft, type DraftPatch } from "@/services/drafts";
import { setCodeKeyForTests } from "@/services/keys";
import { dispatchOutbox } from "@/services/outbox";
import { resetEnvForTests } from "@/config/env";

const NOW = new Date("2026-12-17T18:00:00.000Z");
let sql: Sql;

beforeAll(async () => {
  process.env.ALLOW_TEST_HOOKS = "1";
  resetEnvForTests();
  setCodeKeyForTests(Buffer.alloc(32, 7));
  sql = await createTestDatabase();
});

afterAll(async () => {
  delete process.env.ALLOW_TEST_HOOKS;
  resetEnvForTests();
  resetSupplierDrills();
  resetAdaptersForTests();
  setCodeKeyForTests(null);
  await sql.close();
});

async function buy(patch: DraftPatch, email = `buyer-${crypto.randomUUID()}@example.com`) {
  const draft = await loadOrCreateDraft(sql, `anon-${crypto.randomUUID()}`, null, NOW);
  const saved = await saveDraft(sql, draft.id, patch);
  expect(saved.error).toBeNull();
  const quote = await quoteDraft(sql, draft.id, email, NOW);
  expect(quote.ok).toBe(true);
  if (!quote.ok) throw new Error(quote.error);
  const checkout = await beginCheckout(sql, quote.quoteId, email, NOW);
  expect(checkout.ok).toBe(true);
  if (!checkout.ok) throw new Error(checkout.error);
  const paid = await confirmPayment(sql, {
    providerRef: checkout.providerRef,
    clientSecret: checkout.clientSecret,
    outcome: "success",
    baseUrl: "http://localhost:3000",
    now: NOW,
  });
  return { paid, checkout, quote };
}

async function reveal(giftId: string) {
  const gift = await getGift(sql, giftId);
  if (!gift) throw new Error("missing gift");
  await transitionGift(sql, {
    giftId,
    from: gift.status,
    to: "opened",
    actor: "recipient",
    reason: "open",
    guard: { now: NOW, openAt: gift.open_at },
    patch: { openedAt: NOW },
  });
  await transitionGift(sql, {
    giftId,
    from: "opened",
    to: "revealed",
    actor: "recipient",
    reason: "scratch",
    guard: { now: NOW, openAt: gift.open_at },
    patch: { revealedAt: NOW },
  });
}

it("sells a classic gift once and keeps the code out of the receipt", async () => {
  const { paid, checkout } = await buy({
    amountCents: 5000,
    poolKey: "foodie",
    recipientFirstName: "Dave",
    giverName: "Tyler",
    note: "Scratch slow.",
  });
  expect(paid.ok).toBe(true);
  if (!paid.ok) return;
  expect(paid.created).toBe(true);
  expect(paid.giftUrl).toMatch(/\/g\/[0-9A-Za-z]{22}$/);
  expect(checkout.totalCents).toBe(7000);
  const gift = await getGift(sql, paid.giftId);
  expect(gift?.status).toBe("ready");
  expect(gift?.amount_cents).toBe(5000);
  const again = await confirmPayment(sql, {
    providerRef: checkout.providerRef,
    clientSecret: checkout.clientSecret,
    outcome: "success",
    baseUrl: "http://localhost:3000",
    now: NOW,
  });
  expect(again.ok && again.created).toBe(false);
  const gifts = await sql.query<{ count: string }>("select count(*)::text as count from gifts where order_id = $1", [
    paid.orderId,
  ]);
  expect(Number(gifts[0]?.count)).toBe(1);
  const payload = await sql.query<{ payload: unknown }>("select payload from email_outbox where dedupe_key = $1", [
    `receipt:${paid.giftId}`,
  ]);
  expect(JSON.stringify(payload[0]?.payload)).not.toContain("MOCK-");
  const eventsBefore = await sql.query<{ count: string }>("select count(*)::text as count from gift_events where gift_id = $1", [
    paid.giftId,
  ]);
  await getGift(sql, paid.giftId);
  const eventsAfter = await sql.query<{ count: string }>("select count(*)::text as count from gift_events where gift_id = $1", [
    paid.giftId,
  ]);
  expect(eventsAfter[0]?.count).toBe(eventsBefore[0]?.count);
});

it("refunds a captured payment that does not match the quote", async () => {
  const draft = await loadOrCreateDraft(sql, "anon-mismatch", null, NOW);
  await saveDraft(sql, draft.id, {
    amountCents: 2500,
    poolKey: "gamer",
    recipientFirstName: "Ada",
    giverName: "Tyler",
  });
  const quote = await quoteDraft(sql, draft.id, "mismatch@example.com", NOW);
  if (!quote.ok) throw new Error(quote.error);
  const checkout = await beginCheckout(sql, quote.quoteId, "mismatch@example.com", NOW);
  if (!checkout.ok) throw new Error(checkout.error);
  const paid = await markOrderPaid(sql, {
    providerRef: checkout.providerRef,
    amountCents: checkout.totalCents + 1,
    riskLevel: "normal",
    eventId: `bad:${checkout.orderId}`,
    baseUrl: "http://localhost:3000",
    now: NOW,
  });
  expect(paid.ok).toBe(false);
  const gifts = await sql.query("select id from gifts where order_id = $1", [checkout.orderId]);
  expect(gifts).toHaveLength(0);
  const refunds = await sql.query("select id from refunds where order_id = $1", [checkout.orderId]);
  expect(refunds.length).toBeGreaterThan(0);
});

it("refunds the whole order when the drill brand is out of stock", async () => {
  const { paid } = await buy({
    amountCents: 5000,
    exactBrandSlug: "chipotle",
    recipientFirstName: "Mia",
    giverName: "Tyler",
    drillSupplier: "out_of_stock",
  });
  expect(paid.ok).toBe(false);
  if (paid.ok) return;
  expect(paid.error).toBe("unavailable");
});

it("refunds a failed render and still leaves the gift usable", async () => {
  const { paid } = await buy({
    amountCents: 5000,
    poolKey: "foodie",
    recipientFirstName: "Nora",
    giverName: "Tyler",
    bundle: "party",
    drillRender: "fail_all",
  });
  expect(paid.ok).toBe(true);
  if (!paid.ok) return;
  const addons = await sql.query<{ status: string; price_cents: number }>(
    "select status, price_cents from addons where gift_id = $1 order by key",
    [paid.giftId],
  );
  expect(addons).toHaveLength(3);
  expect(addons.every((addon) => addon.status === "failed_refunded")).toBe(true);
  expect(addons.reduce((sum, addon) => sum + addon.price_cents, 0)).toBe(2200);
  const gift = await getGift(sql, paid.giftId);
  expect(gift?.status).toBe("ready");
});

it("falls back to the second render model without a refund", async () => {
  const { paid } = await buy({
    amountCents: 5000,
    poolKey: "treat",
    recipientFirstName: "Owen",
    giverName: "Tyler",
    addons: ["song"],
    drillRender: "fail_primary",
  });
  expect(paid.ok).toBe(true);
  if (!paid.ok) return;
  const addons = await sql.query<{ status: string }>("select status from addons where gift_id = $1", [paid.giftId]);
  expect(addons[0]?.status).toBe("ready");
  const refunds = await sql.query("select id from refunds where idempotency_key like $1", [`refund:%`]);
  const mine = await sql.query("select id from order_items where order_id = $1 and status = 'refunded'", [paid.orderId]);
  expect(mine).toHaveLength(0);
  expect(refunds.length).toBeGreaterThanOrEqual(0);
});

it("lets two claims buy exactly one card, and the fallback buys when the first supplier fails", async () => {
  const happy = await buy({
    amountCents: 5000,
    poolKey: "out",
    recipientFirstName: "June",
    giverName: "Tyler",
  });
  expect(happy.paid.ok).toBe(true);
  if (!happy.paid.ok) return;
  await reveal(happy.paid.giftId);
  const [first, second] = await Promise.all([
    startClaim(sql, happy.paid.giftId, NOW),
    startClaim(sql, happy.paid.giftId, NOW),
  ]);
  expect(first.status).toBe("succeeded");
  expect(second.status).toBe("succeeded");
  const orders = await sql.query<{ status: string; count: string }>(
    `select so.status, count(*)::text as count from supplier_orders so
     join claims c on c.id = so.claim_id
     where c.gift_id = $1
     group by so.status`,
    [happy.paid.giftId],
  );
  const succeeded = orders.find((row) => row.status === "succeeded");
  expect(Number(succeeded?.count ?? 0)).toBe(1);
  const secret = await readCardSecret(sql, happy.paid.giftId);
  expect(secret?.code.startsWith("MOCK-")).toBe(true);
  expect(secret?.isMock).toBe(true);
  const attempts = await sql.query<{ attempts: string }>("select attempts::text as attempts from claims where gift_id = $1", [
    happy.paid.giftId,
  ]);
  expect(attempts[0]?.attempts ?? "").not.toContain("MOCK-");
  await dispatchOutbox(sql, NOW);
  const stored = await sql.query<{ payload: string }>("select payload::text as payload from email_outbox where gift_id = $1", [
    happy.paid.giftId,
  ]);
  expect(stored.every((row) => !row.payload.includes(secret?.code ?? "MISSING"))).toBe(true);

  const fallback = await buy({
    amountCents: 5000,
    exactBrandSlug: "target",
    recipientFirstName: "Bea",
    giverName: "Tyler",
    drillSupplier: "primary_fails",
  });
  expect(fallback.paid.ok).toBe(true);
  if (!fallback.paid.ok) return;
  await reveal(fallback.paid.giftId);
  const claimed = await startClaim(sql, fallback.paid.giftId, NOW);
  expect(claimed.supplier).toBe("mock-secondary");
  expect(claimed.isMock).toBe(true);
});

it("fails both suppliers, then an admin mock buy finishes the gift", async () => {
  const { paid } = await buy({
    amountCents: 10000,
    poolKey: "home",
    recipientFirstName: "Chris",
    giverName: "Tyler",
    drillSupplier: "both_fail",
  });
  expect(paid.ok).toBe(true);
  if (!paid.ok) return;
  await reveal(paid.giftId);
  const failed = await startClaim(sql, paid.giftId, NOW);
  expect(failed.status).toBe("failed");
  const gift = await getGift(sql, paid.giftId);
  expect(gift?.status).toBe("failed");
  const alerts = await sql.query("select id from admin_alerts where gift_id = $1 and kind = 'claim_failed'", [paid.giftId]);
  expect(alerts.length).toBeGreaterThan(0);
  const manual = await manualBuy(sql, paid.giftId, NOW);
  expect(manual.status).toBe("manual");
  expect(manual.isMock).toBe(true);
  const secret = await readCardSecret(sql, paid.giftId);
  expect(secret?.code.startsWith("MOCK-")).toBe(true);
  const after = await getGift(sql, paid.giftId);
  expect(after?.status).toBe("claimed");
});

it("redraws a pool brand that is out of stock at claim time", async () => {
  const { paid } = await buy({
    amountCents: 5000,
    poolKey: "foodie",
    recipientFirstName: "Sam",
    giverName: "Tyler",
  });
  expect(paid.ok).toBe(true);
  if (!paid.ok) return;
  const before = await getGift(sql, paid.giftId);
  const slug = String((before?.locked_product_refs as { brandSlug?: string }).brandSlug);
  setSupplierStockOut(`mock-primary:${slug}`, true);
  setSupplierStockOut(`mock-secondary:${slug}`, true);
  await reveal(paid.giftId);
  const claimed = await startClaim(sql, paid.giftId, NOW);
  expect(claimed.status).toBe("succeeded");
  const after = await getGift(sql, paid.giftId);
  expect(String((after?.locked_product_refs as { brandSlug?: string }).brandSlug)).not.toBe(slug);
  setSupplierStockOut(`mock-primary:${slug}`, false);
  setSupplierStockOut(`mock-secondary:${slug}`, false);
});
