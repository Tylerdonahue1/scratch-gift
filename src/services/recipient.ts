import { createHash } from "node:crypto";
import { OCCASIONS } from "@/config/catalog";
import { ADDON_LABELS, type AddonKey } from "@/config/pricing";
import { readPrivate, writePrivate } from "@/adapters/storage";
import { bumpRateLimit, getGift, transitionGift, type GiftRow } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { applyBrush, clearedRatio, compactStrokes, createScratchGrid, isRevealed, type StrokePoint } from "@/domain/scratch";
import { PRE_OPEN_STATUSES } from "@/domain/state-machine";
import { canRebind, decideOpen, ipPrefix, summarizeUserAgent } from "@/domain/device";
import { uuidv7 } from "@/domain/ids";
import { tokenHashesEqual } from "@/domain/tokens";
import { track } from "@/services/analytics";
import { readCardSecret } from "@/services/cards";
import { startClaim, type ClaimSummary } from "@/services/claims";
import { ServiceError } from "@/services/errors";
import { findByRawToken, type TokenHit } from "@/services/lookup";
import { enqueueEmail } from "@/services/outbox";
import { asObject } from "@/services/json";

const BRUSH = 0.08;
const SHOWN = new Set(["revealed", "claiming", "claimed", "failed"]);

export interface SealedView {
  kind: "sealed" | "too_early" | "cancelled";
  giverName: string;
  recipientFirstName: string;
  occasion: string;
  openAt: string | null;
  status: string;
}

export interface BrandView {
  name: string;
  amountCents: number;
  background: string;
  color: string;
  howTo: string;
}

export interface AddonView {
  key: string;
  label: string;
  status: string;
  line: string | null;
}

export interface Experience {
  kind: "experience";
  status: string;
  giverName: string;
  recipientFirstName: string;
  occasion: string;
  note: string | null;
  openAt: string | null;
  addons: AddonView[];
  brand: BrandView | null;
  claimed: boolean;
  failed: boolean;
  giftNumber: string;
}

export type OpenResult =
  | { kind: "cancelled" }
  | { kind: "too_early"; giverName: string; recipientFirstName: string; openAt: string }
  | { kind: "already_opened"; recipientFirstName: string }
  | { kind: "holding" }
  | Experience;

function deviceHash(cookie: string): string {
  return createHash("sha256").update(cookie).digest("hex");
}

function occasionLabel(key: string): string {
  return OCCASIONS.find((item) => item.key === key)?.label ?? "Just because";
}

function giftNumber(id: string): string {
  return id.replace(/-/g, "").slice(-4).toUpperCase();
}

async function brandFor(sql: Sql, gift: GiftRow): Promise<BrandView | null> {
  if (!gift.locked_brand_id || !SHOWN.has(gift.status)) return null;
  const rows = await sql.query<{
    display_name: string;
    how_to_template: string;
    text_tile_style: { background?: string; color?: string };
  }>("select display_name, how_to_template, text_tile_style from catalog_brands where id = $1", [gift.locked_brand_id]);
  const row = rows[0];
  if (!row) return null;
  const tile = asObject(row.text_tile_style);
  return {
    name: row.display_name,
    amountCents: gift.amount_cents,
    background: String(tile.background ?? "#FF5A36"),
    color: String(tile.color ?? "#16131C"),
    howTo: row.how_to_template,
  };
}

async function addonsFor(sql: Sql, giftId: string): Promise<AddonView[]> {
  const rows = await sql.query<{ key: string; status: string; inputs: unknown }>(
    "select key, status, inputs from addons where gift_id = $1 order by created_at",
    [giftId],
  );
  return rows.map((row) => {
    const result = asObject(asObject(row.inputs).result);
    const line = typeof result.label === "string" ? result.label : null;
    const key = row.key as AddonKey;
    return { key: row.key, label: ADDON_LABELS[key] ?? row.key, status: row.status, line };
  });
}

async function experience(sql: Sql, gift: GiftRow): Promise<Experience> {
  const fresh = gift;
  return {
    kind: "experience",
    status: fresh.status,
    giverName: fresh.giver_name,
    recipientFirstName: fresh.recipient_first_name,
    occasion: occasionLabel(fresh.occasion),
    note: fresh.note_text,
    openAt: fresh.open_at ? fresh.open_at.toISOString() : null,
    addons: await addonsFor(sql, fresh.id),
    brand: await brandFor(sql, fresh),
    claimed: fresh.status === "claimed",
    failed: fresh.status === "failed",
    giftNumber: giftNumber(fresh.id),
  };
}

async function boundDevice(sql: Sql, giftId: string): Promise<string | null> {
  const rows = await sql.query<{ device_hash: string }>("select device_hash from gift_devices where gift_id = $1", [giftId]);
  return rows[0]?.device_hash ?? null;
}

function requireGiftToken(hit: TokenHit | null): TokenHit {
  if (!hit || (hit.kind !== "gift" && hit.kind !== "handoff")) throw new ServiceError("not_found");
  return hit;
}

export async function sealedView(sql: Sql, raw: string, now: Date): Promise<SealedView | null> {
  const hit = await findByRawToken(sql, raw, now);
  if (!hit || (hit.kind !== "gift" && hit.kind !== "handoff")) return null;
  if (hit.revoked || hit.gift.status === "revoked" || hit.gift.status === "refunded") {
    return {
      kind: "cancelled",
      giverName: hit.gift.giver_name,
      recipientFirstName: hit.gift.recipient_first_name,
      occasion: occasionLabel(hit.gift.occasion),
      openAt: null,
      status: hit.gift.status,
    };
  }
  const early = hit.gift.open_at !== null && hit.gift.open_at.getTime() > now.getTime() && PRE_OPEN_STATUSES.includes(hit.gift.status);
  return {
    kind: early ? "too_early" : "sealed",
    giverName: hit.gift.giver_name,
    recipientFirstName: hit.gift.recipient_first_name,
    occasion: occasionLabel(hit.gift.occasion),
    openAt: hit.gift.open_at ? hit.gift.open_at.toISOString() : null,
    status: hit.gift.status,
  };
}

export async function openGift(
  sql: Sql,
  raw: string,
  deviceCookie: string,
  userAgent: string,
  ip: string | null,
  now: Date,
): Promise<OpenResult> {
  const hit = requireGiftToken(await findByRawToken(sql, raw, now));
  const hash = deviceHash(deviceCookie);
  const decision = decideOpen({
    status: hit.gift.status,
    openAt: hit.gift.open_at,
    now,
    boundDeviceHash: await boundDevice(sql, hit.gift.id),
    requestDeviceHash: hash,
    revoked: hit.revoked,
  });
  if (decision.type === "revoked") return { kind: "cancelled" };
  if (decision.type === "too_early") {
    return {
      kind: "too_early",
      giverName: hit.gift.giver_name,
      recipientFirstName: hit.gift.recipient_first_name,
      openAt: decision.openAt.toISOString(),
    };
  }
  if (decision.type === "already_opened") return { kind: "already_opened", recipientFirstName: hit.gift.recipient_first_name };
  if (decision.type === "not_openable") return { kind: "holding" };
  if (decision.type === "bind_and_open") {
    const summary = summarizeUserAgent(userAgent);
    await sql.query(
      `insert into gift_devices (id, gift_id, device_hash, ua_summary, ip_prefix)
       values ($1, $2, $3, $4, $5)
       on conflict (gift_id) do nothing`,
      [uuidv7(), hit.gift.id, hash, summary, ipPrefix(ip)],
    );
    const bound = await boundDevice(sql, hit.gift.id);
    if (!bound || !tokenHashesEqual(bound, hash)) return { kind: "already_opened", recipientFirstName: hit.gift.recipient_first_name };
    let openedNow = false;
    try {
      await transitionGift(sql, {
        giftId: hit.gift.id,
        from: hit.gift.status,
        to: "opened",
        actor: "recipient",
        reason: "open",
        guard: { now, openAt: hit.gift.open_at },
        patch: { openedAt: now },
      });
      openedNow = true;
      hit.gift.status = "opened";
      hit.gift.opened_at = now;
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "gift_conflict") throw error;
      const fresh = await getGift(sql, hit.gift.id);
      if (!fresh || fresh.status === hit.gift.status) return { kind: "already_opened", recipientFirstName: hit.gift.recipient_first_name };
      hit.gift = fresh;
    }
    if (openedNow) {
      const buyer = await sql.query<{ buyer_email: string }>("select buyer_email from orders where id = $1", [hit.gift.order_id]);
      if (buyer[0]) {
        await enqueueEmail(sql, {
          to: buyer[0].buyer_email,
          template: "opened",
          giftId: hit.gift.id,
          dedupeKey: `opened:${hit.gift.id}`,
          sendAt: now,
          payload: { recipientFirstName: hit.gift.recipient_first_name, when: now.toISOString(), device: summary },
        });
      }
      await track(sql, { eventId: `opened:${hit.gift.id}`, name: "gift_opened", giftId: hit.gift.id });
    }
  }
  return experience(sql, hit.gift);
}

function parsePoints(value: unknown): StrokePoint[] {
  if (!Array.isArray(value)) throw new ServiceError("bad_strokes");
  const points: StrokePoint[] = [];
  for (const item of value.slice(0, 400)) {
    const point = asObject(item);
    const x = Number(point.x);
    const y = Number(point.y);
    const t = Number(point.t);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(t)) continue;
    if (x < 0 || x > 1 || y < 0 || y > 1) continue;
    points.push({ t, x, y });
  }
  if (points.length === 0) throw new ServiceError("bad_strokes");
  return points;
}

async function sameDevice(sql: Sql, giftId: string, deviceCookie: string): Promise<void> {
  const bound = await boundDevice(sql, giftId);
  const hash = deviceHash(deviceCookie);
  if (!bound || !tokenHashesEqual(bound, hash)) throw new ServiceError("wrong_device");
}

export async function scratchGift(
  sql: Sql,
  raw: string,
  deviceCookie: string,
  points: unknown,
  now: Date,
): Promise<{ ratio: number; revealed: boolean; experience: Experience }> {
  const hit = requireGiftToken(await findByRawToken(sql, raw, now));
  if (hit.revoked) throw new ServiceError("revoked");
  await sameDevice(sql, hit.gift.id, deviceCookie);
  if (hit.gift.status === "opened" || hit.gift.status === "revealed" || SHOWN.has(hit.gift.status)) {
    const incoming = parsePoints(points);
    const key = `scratch/${hit.gift.id}.json`;
    const existing = await readPrivate(key);
    const prior = existing ? (JSON.parse(existing) as { points?: StrokePoint[] }).points ?? [] : [];
    const log = compactStrokes([...prior, ...incoming]);
    await writePrivate(key, JSON.stringify({ points: log }));
    const grid = createScratchGrid();
    for (const point of log) applyBrush(grid, point.x, point.y, BRUSH);
    const ratio = clearedRatio(grid);
    const done = isRevealed(grid);
    if (done && hit.gift.status === "opened") {
      await transitionGift(sql, {
        giftId: hit.gift.id,
        from: "opened",
        to: "revealed",
        actor: "recipient",
        reason: "scratch",
        guard: { now, openAt: hit.gift.open_at },
        patch: { revealedAt: now },
      });
      hit.gift.status = "revealed";
      hit.gift.revealed_at = now;
    }
    return { ratio, revealed: done || SHOWN.has(hit.gift.status), experience: await experience(sql, hit.gift) };
  }
  throw new ServiceError("not_open");
}

export async function claimGift(sql: Sql, raw: string, deviceCookie: string, now: Date): Promise<ClaimSummary> {
  const hit = requireGiftToken(await findByRawToken(sql, raw, now));
  if (hit.revoked) throw new ServiceError("revoked");
  await sameDevice(sql, hit.gift.id, deviceCookie);
  if (hit.kind === "handoff" && hit.gift.claimed_at && now.getTime() - hit.gift.claimed_at.getTime() > 2 * 60 * 1000) {
    throw new ServiceError("handoff_expired");
  }
  return startClaim(sql, hit.gift.id, now);
}

export async function showCode(
  sql: Sql,
  raw: string,
  deviceCookie: string,
  now: Date,
): Promise<{ code: string; pin: string | null; brandName: string; last4: string }> {
  const hit = requireGiftToken(await findByRawToken(sql, raw, now));
  if (hit.revoked) throw new ServiceError("revoked");
  await sameDevice(sql, hit.gift.id, deviceCookie);
  if (hit.kind === "handoff" && hit.gift.claimed_at && now.getTime() - hit.gift.claimed_at.getTime() > 2 * 60 * 1000) {
    throw new ServiceError("handoff_expired");
  }
  const allowed = await bumpRateLimit(sql, `code:${hit.gift.id}`, 5, 60);
  if (!allowed) throw new ServiceError("rate_limited");
  const secret = await readCardSecret(sql, hit.gift.id);
  if (!secret) throw new ServiceError("not_ready");
  const brand = await brandFor(sql, { ...hit.gift, status: "claimed" });
  return { code: secret.code, pin: secret.pin ?? null, brandName: brand?.name ?? "Gift card", last4: secret.code.slice(-4) };
}

export async function emailCodeCopy(sql: Sql, raw: string, deviceCookie: string, email: string, now: Date): Promise<void> {
  const hit = requireGiftToken(await findByRawToken(sql, raw, now));
  await sameDevice(sql, hit.gift.id, deviceCookie);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ServiceError("bad_email");
  const brand = await brandFor(sql, { ...hit.gift, status: hit.gift.status === "failed" ? hit.gift.status : "claimed" });
  await enqueueEmail(sql, {
    to: email,
    template: "code_copy",
    giftId: hit.gift.id,
    dedupeKey: `code:${hit.gift.id}`,
    sendAt: now,
    payload: { brandName: brand?.name ?? "your card", howTo: brand?.howTo ?? "Paste the code at checkout." },
  });
}

export function deviceCanRebind(status: GiftRow["status"]): boolean {
  return canRebind(status);
}
