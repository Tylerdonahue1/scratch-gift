import { getGift, type GiftRow } from "@/db/repo";
import type { Sql } from "@/db/sql";
import { hashToken } from "@/domain/tokens";

const TOKEN = /^[0-9A-Za-z]{22}$/;

export interface TokenHit {
  gift: GiftRow;
  kind: "gift" | "manage" | "reaction" | "replay" | "handoff";
  revoked: boolean;
  expiresAt: Date | null;
}

/** Hash lookup only. Does not touch last_seen or gift status. */
export async function findByRawToken(sql: Sql, raw: string, now: Date): Promise<TokenHit | null> {
  if (!TOKEN.test(raw)) return null;
  const rows = await sql.query<{
    gift_id: string;
    kind: TokenHit["kind"];
    revoked_at: Date | string | null;
    expires_at: Date | string | null;
  }>("select gift_id, kind, revoked_at, expires_at from gift_tokens where token_hash = $1", [hashToken(raw)]);
  const hit = rows[0];
  if (!hit) return null;
  const gift = await getGift(sql, hit.gift_id);
  if (!gift) return null;
  const expiresAt = hit.expires_at ? new Date(hit.expires_at) : null;
  const expired = expiresAt !== null && expiresAt.getTime() <= now.getTime();
  return {
    gift,
    kind: hit.kind,
    revoked: Boolean(hit.revoked_at) || expired,
    expiresAt,
  };
}
