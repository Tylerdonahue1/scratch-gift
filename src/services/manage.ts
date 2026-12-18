import { BRANDS } from "@/config/catalog";
import { ADDON_LABELS, type AddonKey } from "@/config/pricing";
import type { Sql } from "@/db/sql";
import { transitionGift } from "@/db/repo";
import { uuidv7 } from "@/domain/ids";
import { formatDollars } from "@/domain/money";
import { formatOpenLabel } from "@/domain/schedule";
import { PRE_OPEN_STATUSES } from "@/domain/state-machine";
import { generateToken, giftLink, hashToken } from "@/domain/tokens";
import { track } from "@/services/analytics";
import { ServiceError } from "@/services/errors";
import { findByRawToken } from "@/services/lookup";
import { enqueueEmail, receiptLinks } from "@/services/outbox";
import { deviceCanRebind } from "@/services/recipient";
import { refundOrder } from "@/services/refunds";
import { runTick } from "@/services/tick";

export interface ManageAddon {
  key: string;
  label: string;
  status: string;
}

export interface ManageView {
  giftId: string;
  status: string;
  giverName: string;
  recipientFirstName: string;
  occasion: string;
  amountCents: number;
  poolLabel: string;
  openLabel: string;
  note: string | null;
  giftUrl: string;
  replayUrl: string;
  addons: ManageAddon[];
  canRefund: boolean;
  canRevoke: boolean;
  canUnlock: boolean;
  canRemind: boolean;
  peekEnabled: boolean;
  brandName: string | null;
  riskHold: boolean;
}

function poolLabel(key: string | null, exactId: string | null): string {
  if (exactId) return "A specific brand";
  if (key === "foodie") return "Foodie";
  if (key === "treat") return "Treat yourself";
  if (key === "gamer") return "Gamer";
  if (key === "home") return "Home & maker";
  if (key === "out") return "Out & about";
  if (key === "surprise") return "Surprise me";
  return "A pool";
}

export async function manageView(sql: Sql, raw: string, now: Date): Promise<ManageView | null> {
  const hit = await findByRawToken(sql, raw, now);
  if (!hit || hit.kind !== "manage" || hit.revoked) return null;
  const gift = hit.gift;
  const links = await receiptLinks(sql, gift.id);
  const addons = await sql.query<{ key: string; status: string }>("select key, status from addons where gift_id = $1 order by created_at", [
    gift.id,
  ]);
  const brandRows = gift.locked_brand_id
    ? await sql.query<{ display_name: string }>("select display_name from catalog_brands where id = $1", [gift.locked_brand_id])
    : [];
  const preOpen = PRE_OPEN_STATUSES.includes(gift.status);
  return {
    giftId: gift.id,
    status: gift.status,
    giverName: gift.giver_name,
    recipientFirstName: gift.recipient_first_name,
    occasion: gift.occasion,
    amountCents: gift.amount_cents,
    poolLabel: poolLabel(gift.pool_key, gift.exact_brand_id),
    openLabel: formatOpenLabel(gift.open_at, gift.recipient_tz),
    note: gift.note_text,
    giftUrl: links.giftUrl,
    replayUrl: links.replayUrl,
    addons: addons.map((row) => ({ key: row.key, label: ADDON_LABELS[row.key as AddonKey] ?? row.key, status: row.status })),
    canRefund: preOpen,
    canRevoke: gift.status !== "risk_hold" && preOpen,
    canUnlock: deviceCanRebind(gift.status),
    canRemind: gift.occasion === "birthday",
    peekEnabled: gift.peek_enabled,
    brandName: gift.peek_enabled ? (brandRows[0]?.display_name ?? null) : null,
    riskHold: gift.status === "risk_hold",
  };
}

async function loadManage(sql: Sql, raw: string, now: Date) {
  const hit = await findByRawToken(sql, raw, now);
  if (!hit || hit.kind !== "manage" || hit.revoked) throw new ServiceError("not_found");
  return hit;
}

async function activeCents(sql: Sql, orderId: string): Promise<number> {
  const rows = await sql.query<{ cents: string }>(
    "select coalesce(sum(amount_cents - refunded_cents), 0)::text as cents from order_items where order_id = $1 and status = 'active'",
    [orderId],
  );
  return Number(rows[0]?.cents ?? 0);
}

export async function manageAction(
  sql: Sql,
  raw: string,
  action: string,
  baseUrl: string,
  now: Date,
): Promise<ManageView & { handoffUrl?: string; brandName?: string | null }> {
  const hit = await loadManage(sql, raw, now);
  const gift = hit.gift;
  if (action === "sync") await runTick(sql, now);
  if (action === "share") {
    if (gift.status === "ready" || gift.status === "scheduled") {
      await transitionGift(sql, {
        giftId: gift.id,
        from: gift.status,
        to: "delivered",
        actor: "giver",
        reason: "share",
        guard: { now, openAt: gift.open_at },
      });
    }
    await track(sql, { eventId: `shared:${gift.id}`, name: "link_shared", giftId: gift.id, orderId: gift.order_id });
  }
  if (action === "refund") {
    if (!PRE_OPEN_STATUSES.includes(gift.status)) throw new ServiceError("too_late");
    const amount = await activeCents(sql, gift.order_id);
    await sql.transaction(async (tx) => {
      await transitionGift(tx, {
        giftId: gift.id,
        from: gift.status,
        to: "refunded",
        actor: "giver",
        reason: "giver_refund",
        guard: { now, openAt: gift.open_at },
      });
      if (amount > 0) {
        await refundOrder(tx, {
          orderId: gift.order_id,
          amountCents: amount,
          reason: "giver_refund",
          idempotencyKey: `refund:giver:${gift.id}`,
          giftId: gift.id,
        });
      }
      await tx.query("update gift_tokens set revoked_at = $2 where gift_id = $1 and kind <> 'manage' and revoked_at is null", [gift.id, now]);
    });
    const buyer = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [gift.order_id]);
    if (buyer[0]) {
      await enqueueEmail(sql, {
        to: buyer[0].buyer_email,
        template: "refunded",
        giftId: gift.id,
        dedupeKey: `refunded:${gift.id}`,
        sendAt: now,
        payload: { recipientFirstName: gift.recipient_first_name, refundLabel: formatDollars(amount) },
      });
    }
  }
  if (action === "revoke") {
    if (gift.status === "risk_hold" || !PRE_OPEN_STATUSES.includes(gift.status)) throw new ServiceError("not_ready");
    await sql.transaction(async (tx) => {
      await transitionGift(tx, {
        giftId: gift.id,
        from: gift.status,
        to: "revoked",
        actor: "giver",
        reason: "revoke",
        guard: { now, openAt: gift.open_at },
      });
      await tx.query("update gift_tokens set revoked_at = $2 where gift_id = $1 and kind <> 'manage' and revoked_at is null", [gift.id, now]);
    });
  }
  if (action === "peek") {
    await sql.query("update gifts set peek_enabled = true where id = $1", [gift.id]);
    await sql.query(
      `insert into gift_events (id, gift_id, from_status, to_status, actor, reason)
       values ($1, $2, $3, $3, 'giver', 'peek')`,
      [uuidv7(), gift.id, gift.status],
    );
  }
  if (action === "unlock") {
    if (!deviceCanRebind(gift.status)) throw new ServiceError("too_late");
    await sql.query("delete from gift_devices where gift_id = $1", [gift.id]);
  }
  if (action === "remind") {
    if (gift.occasion !== "birthday") throw new ServiceError("not_birthday");
    const remindAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    await sql.query("update gifts set remind_next_year = true where id = $1", [gift.id]);
    const buyer = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [gift.order_id]);
    if (buyer[0]) {
      const existing = await sql.query("select id from reminders where gift_id = $1 and kind = 'next_year'", [gift.id]);
      if (existing.length > 0) {
        const view = await manageView(sql, raw, now);
        if (!view) throw new ServiceError("not_found");
        return view;
      }
      await sql.query(
        `insert into reminders (id, gift_id, email, kind, remind_at, status)
         values ($1, $2, $3, 'next_year', $4, 'queued')`,
        [uuidv7(), gift.id, buyer[0].buyer_email, remindAt],
      );
      await enqueueEmail(sql, {
        to: buyer[0].buyer_email,
        template: "next_year",
        giftId: gift.id,
        dedupeKey: `next_year:${gift.id}`,
        sendAt: remindAt,
        payload: { recipientFirstName: gift.recipient_first_name },
      });
    }
  }
  if (action === "resend") {
    const links = await receiptLinks(sql, gift.id);
    const buyer = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [gift.order_id]);
    if (buyer[0] && links.manageUrl) {
      await enqueueEmail(sql, {
        to: buyer[0].buyer_email,
        template: "receipt",
        giftId: gift.id,
        dedupeKey: `receipt_resend:${gift.id}:${now.getTime()}`,
        sendAt: now,
        payload: {
          recipientFirstName: gift.recipient_first_name,
          giverName: gift.giver_name,
          manageUrl: links.manageUrl,
          giftUrl: links.giftUrl,
          replayUrl: links.replayUrl,
          totalLabel: formatDollars(gift.amount_cents + gift.fee_cents),
          openLabel: formatOpenLabel(gift.open_at, gift.recipient_tz),
        },
      });
    }
  }
  let handoffUrl: string | undefined;
  if (action === "handoff") {
    const token = generateToken();
    const expires = new Date(now.getTime() + 15 * 60 * 1000);
    await sql.query("insert into gift_tokens (id, gift_id, kind, token_hash, expires_at) values ($1, $2, 'handoff', $3, $4)", [
      uuidv7(),
      gift.id,
      hashToken(token),
      expires,
    ]);
    handoffUrl = giftLink(baseUrl, token);
  }
  const view = await manageView(sql, raw, now);
  if (!view) throw new ServiceError("not_found");
  if (action === "peek") {
    const rows = await sql.query<{ display_name: string }>("select display_name from catalog_brands where id = $1", [gift.locked_brand_id]);
    view.brandName = rows[0]?.display_name ?? BRANDS[0]?.displayName ?? null;
    view.peekEnabled = true;
  }
  return handoffUrl ? { ...view, handoffUrl } : view;
}
