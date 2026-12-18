import { getPaymentAdapter } from "@/adapters/registry";
import { uuidv7 } from "@/domain/ids";
import type { Sql } from "@/db/sql";
import { ServiceError } from "@/services/errors";

export async function refundOrder(
  sql: Sql,
  input: {
    orderId: string;
    amountCents: number;
    reason: string;
    idempotencyKey: string;
    addonKey?: string;
    itemKind?: "gift_value" | "fee";
    giftId?: string | null;
  },
): Promise<void> {
  const existing = await sql.query("select id from refunds where idempotency_key = $1", [input.idempotencyKey]);
  if (existing.length > 0) return;
  const orders = await sql.query<{ payment_ref: string | null }>("select payment_ref from orders where id = $1", [input.orderId]);
  const paymentRef = orders[0]?.payment_ref;
  if (!paymentRef) throw new ServiceError("unknown_payment");
  const refund = await getPaymentAdapter().refund({
    providerRef: paymentRef,
    amountCents: input.amountCents,
    reason: input.reason,
    idempotencyKey: input.idempotencyKey,
  });
  await sql.query(
    `insert into refunds (id, order_id, amount_cents, reason, stripe_refund_id, idempotency_key, status)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [uuidv7(), input.orderId, input.amountCents, input.reason, refund.refundRef, input.idempotencyKey, refund.status],
  );
  if (input.addonKey) {
    await sql.query(
      `update order_items set status = 'refunded', refunded_cents = amount_cents
       where order_id = $1 and addon_key = $2 and status = 'active'`,
      [input.orderId, input.addonKey],
    );
  } else if (input.itemKind) {
    await sql.query(
      `update order_items set status = 'refunded', refunded_cents = amount_cents
       where order_id = $1 and kind = $2 and status = 'active'`,
      [input.orderId, input.itemKind],
    );
  } else {
    await sql.query(
      `update order_items set status = 'refunded', refunded_cents = amount_cents
       where order_id = $1 and status = 'active'`,
      [input.orderId],
    );
  }
  const open = await sql.query<{ count: string }>(
    "select count(*)::text as count from order_items where order_id = $1 and status = 'active'",
    [input.orderId],
  );
  const next = Number(open[0]?.count ?? 0) === 0 ? "refunded" : "partially_refunded";
  await sql.query("update orders set status = $2 where id = $1 and status in ('pending_payment', 'paid', 'partially_refunded')", [
    input.orderId,
    next,
  ]);
  await sql.query(
    "insert into ledger_entries (id, order_id, gift_id, kind, amount_cents) values ($1, $2, $3, 'refund', $4)",
    [uuidv7(), input.orderId, input.giftId ?? null, input.amountCents],
  );
}
