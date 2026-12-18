import type { AddonKey } from "@/config/pricing";
import { assertTransition, type GiftStatus, type TransitionGuard } from "@/domain/state-machine";
import { uuidv7 } from "@/domain/ids";
import type { Sql } from "@/db/sql";

export interface GiftRow {
  id: string;
  order_id: string;
  status: GiftStatus;
  giver_name: string;
  recipient_first_name: string;
  occasion: string;
  amount_cents: number;
  fee_cents: number;
  pool_key: string | null;
  exact_brand_id: string | null;
  exclusions: string[];
  locked_brand_id: string | null;
  locked_product_refs: Record<string, unknown>;
  note_text: string | null;
  open_at: Date | null;
  recipient_tz: string;
  delivery_mode: "giver_shares" | "email_at_time";
  recipient_email: string | null;
  camera_prompted: boolean;
  peek_enabled: boolean;
  opened_at: Date | null;
  revealed_at: Date | null;
  claimed_at: Date | null;
  risk_hold_until: Date | null;
  remind_next_year: boolean;
}

export interface BrandRow {
  id: string;
  slug: string;
  display_name: string;
  pools: string[];
  allowed_amounts: number[];
  how_to_template: string;
  text_tile_style: { background: string; color: string };
  in_stock: boolean;
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  return new Date(String(value));
}

function asFlag(value: unknown): boolean {
  return value === true || value === "true" || value === "t";
}

export async function listBrands(sql: Sql): Promise<BrandRow[]> {
  const rows = await sql.query<{
    id: string;
    slug: string;
    display_name: string;
    pools: string[];
    allowed_amounts: number[];
    how_to_template: string;
    text_tile_style: { background: string; color: string };
    in_stock: unknown;
  }>(
    `select b.id, b.slug, b.display_name, b.pools, b.allowed_amounts, b.how_to_template, b.text_tile_style,
            bool_and(p.in_stock) as in_stock
     from catalog_brands b
     join catalog_products p on p.brand_id = b.id
     where b.enabled
     group by b.id
     order by b.display_name`,
  );
  return rows.map((row) => ({ ...row, in_stock: asFlag(row.in_stock) }));
}

export async function transitionGift(
  sql: Sql,
  input: {
    giftId: string;
    from: GiftStatus;
    to: GiftStatus;
    actor: "system" | "giver" | "recipient" | "admin" | "stripe" | "supplier";
    reason: string;
    meta?: Record<string, unknown>;
    guard: TransitionGuard;
    patch?: { openedAt?: Date; revealedAt?: Date; claimedAt?: Date };
  },
): Promise<void> {
  assertTransition(input.from, input.to, input.guard);
  if (input.from === input.to) return;
  const updated = await sql.query<{ id: string }>(
    `update gifts
     set status = $2,
         opened_at = coalesce($4, opened_at),
         revealed_at = coalesce($5, revealed_at),
         claimed_at = coalesce($6, claimed_at)
     where id = $1 and status = $3
     returning id`,
    [
      input.giftId,
      input.to,
      input.from,
      input.patch?.openedAt ?? null,
      input.patch?.revealedAt ?? null,
      input.patch?.claimedAt ?? null,
    ],
  );
  if (updated.length === 0) throw new Error("gift_conflict");
  await sql.query(
    `insert into gift_events (id, gift_id, from_status, to_status, actor, reason, meta)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [uuidv7(), input.giftId, input.from, input.to, input.actor, input.reason, JSON.stringify(input.meta ?? {})],
  );
}

export async function getGift(sql: Sql, giftId: string): Promise<GiftRow | null> {
  const rows = await sql.query<GiftRow>("select * from gifts where id = $1", [giftId]);
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    open_at: asDate(row.open_at),
    opened_at: asDate(row.opened_at),
    revealed_at: asDate(row.revealed_at),
    claimed_at: asDate(row.claimed_at),
    risk_hold_until: asDate(row.risk_hold_until),
    exclusions: row.exclusions ?? [],
    locked_product_refs: row.locked_product_refs ?? {},
  };
}

export interface ReserveResult {
  ok: boolean;
  reason: string;
  ledgerId: string | null;
  totalCents: number;
}

export async function reserveSpend(
  sql: Sql,
  input: {
    provider: string;
    model: string;
    jobId: string | null;
    estCents: number;
    capCents: number;
    perJobCapCents: number;
    mode: "live" | "mock";
  },
): Promise<ReserveResult> {
  const rows = await sql.query<{ ok: boolean; reason: string; ledger_id: string | null; total_cents: number }>(
    `select ok, reason, ledger_id, total_cents
     from reserve_spend($1, $2, $3, $4, $5, $6, $7, $8)`,
    [uuidv7(), input.provider, input.model, input.jobId, input.estCents, input.capCents, input.perJobCapCents, input.mode],
  );
  const row = rows[0];
  if (!row) return { ok: false, reason: "empty", ledgerId: null, totalCents: 0 };
  return { ok: row.ok, reason: row.reason, ledgerId: row.ledger_id, totalCents: Number(row.total_cents) };
}

export async function commitSpend(sql: Sql, ledgerId: string, actualCents: number): Promise<void> {
  await sql.query("update spend_ledger set status = 'committed', actual_cents = $2 where id = $1 and status = 'reserved'", [
    ledgerId,
    actualCents,
  ]);
}

export async function releaseSpend(sql: Sql, ledgerId: string): Promise<void> {
  await sql.query("update spend_ledger set status = 'released' where id = $1 and status = 'reserved'", [ledgerId]);
}

export async function spendSnapshot(sql: Sql, provider: string): Promise<{ reserved: number; committed: number; live: number }> {
  const rows = await sql.query<{ reserved: string; committed: string }>(
    `select
       coalesce(sum(case when status = 'reserved' and mode = 'live' then est_cents else 0 end), 0)::text as reserved,
       coalesce(sum(case when status = 'committed' and mode = 'live' then coalesce(actual_cents, est_cents) else 0 end), 0)::text as committed
     from spend_ledger
     where provider = $1`,
    [provider],
  );
  const reserved = Number(rows[0]?.reserved ?? 0);
  const committed = Number(rows[0]?.committed ?? 0);
  return { reserved, committed, live: reserved + committed };
}

export async function countTable(sql: Sql, table: "catalog_brands" | "jokes" | "gifts" | "supplier_orders" | "claims"): Promise<number> {
  const rows = await sql.query<{ count: string }>(`select count(*)::text as count from ${table}`);
  return Number(rows[0]?.count ?? 0);
}

export async function insertAlert(
  sql: Sql,
  kind: "claim_failed" | "low_balance" | "spend_cap_hit" | "render_failed" | "risk_flag" | "reconcile_diff",
  giftId: string | null,
  payload: Record<string, unknown>,
): Promise<void> {
  const dedupe = typeof payload.dedupe === "string" ? payload.dedupe : null;
  if (dedupe) {
    const existing = await sql.query<{ id: string }>(
      "select id from admin_alerts where kind = $1 and resolved_at is null and payload->>'dedupe' = $2 limit 1",
      [kind, dedupe],
    );
    if (existing.length > 0) return;
  } else if (kind === "claim_failed" || kind === "low_balance" || kind === "risk_flag") {
    const open = await sql.query<{ id: string }>(
      "select id from admin_alerts where kind = $1 and resolved_at is null and ($2::uuid is null or gift_id is not distinct from $2::uuid) limit 1",
      [kind, giftId],
    );
    if (open.length > 0) return;
  }
  await sql.query("insert into admin_alerts (id, kind, gift_id, payload) values ($1, $2, $3, $4::jsonb)", [
    uuidv7(),
    kind,
    giftId,
    JSON.stringify(payload),
  ]);
}

export async function bumpRateLimit(sql: Sql, key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const rows = await sql.query<{ count: number }>(
    `insert into rate_limits (key, window_start, count)
     values ($1, to_timestamp(floor(extract(epoch from now()) / $2) * $2), 1)
     on conflict (key, window_start)
     do update set count = rate_limits.count + 1
     returning count`,
    [key, windowSeconds],
  );
  return Number(rows[0]?.count ?? 1) <= limit;
}

export async function configFlag(sql: Sql, key: string): Promise<boolean> {
  const rows = await sql.query<{ value: boolean | string }>("select value from config_kv where key = $1", [key]);
  const value = rows[0]?.value;
  if (typeof value === "boolean") return value;
  return value === "true";
}

export async function setConfigFlag(sql: Sql, key: string, value: boolean): Promise<void> {
  await sql.query(
    `insert into config_kv (key, value) values ($1, $2::jsonb)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

export type { AddonKey };
