import { getMailer } from "@/adapters/registry";
import { uuidv7 } from "@/domain/ids";
import type { Sql } from "@/db/sql";
import { emailCopy, renderEmail, type EmailProps } from "@/emails/templates";
import { readCardSecret } from "@/services/cards";
import { asObject } from "@/services/json";

export async function enqueueEmail(
  sql: Sql,
  input: {
    to: string;
    template: string;
    giftId?: string | null;
    dedupeKey: string;
    sendAt: Date;
    payload: EmailProps;
  },
): Promise<void> {
  const payload = { ...input.payload };
  delete payload.code;
  delete payload.pin;
  await sql.query(
    `insert into email_outbox (id, to_email, template, gift_id, dedupe_key, send_at, status, payload)
     values ($1, $2, $3, $4, $5, $6, 'queued', $7::jsonb)
     on conflict (dedupe_key) do nothing`,
    [uuidv7(), input.to.trim().toLowerCase(), input.template, input.giftId ?? null, input.dedupeKey, input.sendAt, JSON.stringify(payload)],
  );
}

export async function receiptLinks(
  sql: Sql,
  giftId: string,
): Promise<{ manageUrl: string; giftUrl: string; replayUrl: string }> {
  const rows = await sql.query<{ payload: unknown }>("select payload from email_outbox where dedupe_key = $1", [`receipt:${giftId}`]);
  const payload = asObject(rows[0]?.payload);
  return {
    manageUrl: String(payload.manageUrl ?? ""),
    giftUrl: String(payload.giftUrl ?? ""),
    replayUrl: String(payload.replayUrl ?? ""),
  };
}

function propsFrom(value: unknown): EmailProps {
  const record = asObject(value);
  const props: EmailProps = {};
  for (const key of [
    "recipientFirstName",
    "giverName",
    "manageUrl",
    "giftUrl",
    "replayUrl",
    "totalLabel",
    "openLabel",
    "when",
    "device",
    "addonLabel",
    "refundLabel",
    "brandName",
    "howTo",
    "note",
  ] as const) {
    const field = record[key];
    if (typeof field === "string") props[key] = field;
  }
  return props;
}

/** Sends due mail. Card codes are decrypted here and are not written back to the outbox. */
export async function dispatchOutbox(sql: Sql, now: Date, limit = 20): Promise<number> {
  const rows = await sql.query<{
    id: string;
    to_email: string;
    template: string;
    gift_id: string | null;
    dedupe_key: string;
    payload: unknown;
  }>(
    `select id, to_email, template, gift_id, dedupe_key, payload
     from email_outbox
     where status = 'queued' and send_at <= $1
     order by send_at
     limit $2`,
    [now, limit],
  );
  let sent = 0;
  for (const row of rows) {
    const suppressed = await sql.query("select email from email_suppressions where email = $1", [row.to_email]);
    if (suppressed.length > 0) {
      await sql.query("update email_outbox set status = 'suppressed' where id = $1", [row.id]);
      continue;
    }
    const props = propsFrom(row.payload);
    if (row.template === "code_copy" && row.gift_id) {
      const secret = await readCardSecret(sql, row.gift_id);
      if (!secret) continue;
      props.code = secret.code;
      props.pin = secret.pin;
    }
    const stored = JSON.stringify(row.payload);
    if (stored.includes("MOCK-")) throw new Error("outbox_leaked_code");
    const email = await renderEmail(row.template, props);
    const delivery = await getMailer().send({
      to: row.to_email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      idempotencyKey: row.dedupe_key,
    });
    await sql.query("update email_outbox set status = 'sent', provider_id = $2 where id = $1", [row.id, delivery.providerId]);
    sent += 1;
  }
  return sent;
}

export function previewSubject(template: string, props: EmailProps): string {
  return emailCopy(template, props).subject;
}
