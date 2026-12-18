import { decryptString } from "@/domain/crypto";
import type { Sql } from "@/db/sql";
import { codeKey } from "@/services/keys";

export interface CardSecret {
  code: string;
  pin?: string;
  last4: string | null;
  isMock: boolean;
}

export async function readCardSecret(sql: Sql, giftId: string): Promise<CardSecret | null> {
  const rows = await sql.query<{ card_ciphertext: string | null; card_last4: string | null; card_is_mock: boolean }>(
    "select card_ciphertext, card_last4, card_is_mock from claims where gift_id = $1",
    [giftId],
  );
  const row = rows[0];
  if (!row?.card_ciphertext) return null;
  const parsed = JSON.parse(decryptString(row.card_ciphertext, codeKey())) as { code?: string; pin?: string };
  if (!parsed.code) return null;
  return { code: parsed.code, pin: parsed.pin, last4: row.card_last4, isMock: Boolean(row.card_is_mock) };
}
