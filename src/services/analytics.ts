import { uuidv7 } from "@/domain/ids";
import type { Sql } from "@/db/sql";

const EVENT_NAMES = new Set([
  "landing_view",
  "amount_selected",
  "pool_selected",
  "bundle_selected",
  "checkout_start",
  "purchase",
  "link_shared",
  "gift_opened",
  "claimed",
  "reaction_sent",
  "send_back",
]);

export function isAnalyticsEvent(name: string): boolean {
  return EVENT_NAMES.has(name);
}

export async function track(
  sql: Sql,
  input: {
    eventId: string;
    name: string;
    giftId?: string | null;
    orderId?: string | null;
    sessionId?: string | null;
    props?: Record<string, unknown>;
    utm?: Record<string, string>;
  },
): Promise<void> {
  if (!isAnalyticsEvent(input.name)) return;
  await sql.query(
    `insert into analytics_events (id, event_id, name, session_id, gift_id, order_id, props, utm)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)
     on conflict (event_id) do nothing`,
    [
      uuidv7(),
      input.eventId,
      input.name,
      input.sessionId ?? null,
      input.giftId ?? null,
      input.orderId ?? null,
      JSON.stringify(input.props ?? {}),
      JSON.stringify(input.utm ?? {}),
    ],
  );
}
