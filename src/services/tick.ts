import { giftSuppliers } from "@/adapters/registry";
import { insertAlert, transitionGift } from "@/db/repo";
import type { Sql } from "@/db/sql";
import type { GiftStatus } from "@/domain/state-machine";
import { dispatchOutbox, enqueueEmail } from "@/services/outbox";
import { pollClaims } from "@/services/claims";
import { pumpJobs } from "@/services/render";
import { refundOrder } from "@/services/refunds";

async function promoteScheduled(sql: Sql, now: Date): Promise<number> {
  const rows = await sql.query<{ id: string; open_at: Date | string }>(
    "select id, open_at from gifts where status = 'scheduled' and open_at is not null and open_at <= $1",
    [now],
  );
  let count = 0;
  for (const row of rows) {
    const openAt = new Date(row.open_at);
    try {
      await transitionGift(sql, {
        giftId: row.id,
        from: "scheduled",
        to: "ready",
        actor: "system",
        reason: "open_at",
        guard: { now, openAt },
      });
      count += 1;
    } catch {
      count += 0;
    }
  }
  return count;
}

async function refundStaleClaims(sql: Sql, now: Date): Promise<number> {
  const rows = await sql.query<{ id: string; order_id: string; amount_cents: number; status: GiftStatus; recipient_first_name: string; buyer_email: string }>(
    `select g.id, g.order_id, g.amount_cents, g.status, g.recipient_first_name, o.buyer_email
     from gifts g
     join claims c on c.gift_id = g.id
     join orders o on o.id = g.order_id
     where g.status = 'failed' and c.status = 'failed' and c.updated_at <= $1::timestamptz - interval '24 hours'`,
    [now],
  );
  let count = 0;
  for (const row of rows) {
    try {
      await sql.transaction(async (tx) => {
        await transitionGift(tx, {
          giftId: row.id,
          from: "failed",
          to: "refunded",
          actor: "system",
          reason: "claim_timeout",
          guard: { now, openAt: null },
        });
        await refundOrder(tx, {
          orderId: row.order_id,
          amountCents: row.amount_cents,
          reason: "claim_timeout",
          idempotencyKey: `refund:claim-timeout:${row.id}`,
          itemKind: "gift_value",
          giftId: row.id,
        });
      });
      await enqueueEmail(sql, {
        to: row.buyer_email,
        template: "refunded",
        giftId: row.id,
        dedupeKey: `refunded:timeout:${row.id}`,
        sendAt: now,
        payload: { recipientFirstName: row.recipient_first_name },
      });
      count += 1;
    } catch {
      count += 0;
    }
  }
  return count;
}

async function unopenedNudges(sql: Sql, now: Date): Promise<void> {
  const rows = await sql.query<{
    id: string;
    recipient_first_name: string;
    created_at: Date | string;
    open_at: Date | string | null;
    buyer_email: string;
    gift_url: string | null;
  }>(
    `select g.id, g.recipient_first_name, g.created_at, g.open_at, o.buyer_email,
            e.payload->>'giftUrl' as gift_url
     from gifts g
     join orders o on o.id = g.order_id
     left join email_outbox e on e.dedupe_key = 'receipt:' || g.id::text
     where g.status in ('ready', 'delivered', 'scheduled')`,
  );
  const day = 24 * 60 * 60 * 1000;
  for (const row of rows) {
    const start = new Date(row.open_at ?? row.created_at).getTime();
    const age = now.getTime() - start;
    const windows: Array<[string, number]> = [
      ["24h", day],
      ["3d", 3 * day],
      ["7d", 7 * day],
    ];
    for (const [label, wait] of windows) {
      if (age < wait) continue;
      await enqueueEmail(sql, {
        to: row.buyer_email,
        template: "not_opened",
        giftId: row.id,
        dedupeKey: `unopened:${row.id}:${label}`,
        sendAt: now,
        payload: { recipientFirstName: row.recipient_first_name, giftUrl: row.gift_url ?? "" },
      });
    }
    if (age >= 365 * day) {
      await enqueueEmail(sql, {
        to: row.buyer_email,
        template: "unopened_year",
        giftId: row.id,
        dedupeKey: `unopened:${row.id}:365d`,
        sendAt: now,
        payload: { recipientFirstName: row.recipient_first_name },
      });
    }
  }
}

async function lowBalance(sql: Sql): Promise<void> {
  const suppliers = giftSuppliers();
  for (const supplier of suppliers) {
    try {
      const balance = await supplier.balance();
      if (balance.availableCents < 10_000) {
        await insertAlert(sql, "low_balance", null, { dedupe: `balance:${supplier.id}`, supplier: supplier.id, cents: balance.availableCents });
      }
    } catch {
      // Disabled suppliers throw instead of calling the network.
    }
  }
}

/** Cron and explicit sync only. Page reads never call this. */
export async function runTick(sql: Sql, now: Date): Promise<{ promoted: number; jobs: number; refunded: number; mailed: number }> {
  const promoted = await promoteScheduled(sql, now);
  const pumped = await pumpJobs(sql, now);
  const polled = await pollClaims(sql, now);
  const refunded = await refundStaleClaims(sql, now);
  await unopenedNudges(sql, now);
  await lowBalance(sql);
  const mailed = await dispatchOutbox(sql, now);
  return { promoted, jobs: pumped + polled, refunded, mailed };
}
