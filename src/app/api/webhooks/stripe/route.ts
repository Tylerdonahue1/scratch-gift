import { getPaymentAdapter } from "@/adapters/registry";
import { getDb } from "@/db/client";
import { logInfo } from "@/domain/redact";
import { markOrderPaid } from "@/services/checkout";
import { requestOrigin } from "@/services/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const raw = await request.text();
  let event;
  try {
    event = await getPaymentAdapter().parseWebhook(raw, request.headers);
  } catch {
    return Response.json({ error: "bad_signature" }, { status: 400 });
  }
  const sql = await getDb();
  const seen = await sql.query("select id from processed_events where id = $1", [event.id]);
  if (seen.length > 0) return Response.json({ received: true });
  if (event.type === "payment_intent.succeeded" || event.type === "review.opened" || event.type === "radar.early_fraud_warning.created") {
    const result = await markOrderPaid(sql, {
      providerRef: event.providerRef,
      amountCents: event.amountCents ?? 0,
      riskLevel: event.riskLevel ?? (event.type === "payment_intent.succeeded" ? "normal" : "highest"),
      eventId: event.id,
      baseUrl: requestOrigin(request),
      now: new Date(),
    });
    if (!result.ok) logInfo("webhook_not_applied", { error: result.error });
  }
  if (event.type === "payment_intent.payment_failed") {
    await sql.query(
      "update orders set status = 'failed' where payment_ref = $1 and status = 'pending_payment'",
      [event.providerRef],
    );
  }
  await sql.query("insert into processed_events (id, provider) values ($1, 'stripe') on conflict (id) do nothing", [event.id]);
  return Response.json({ received: true });
}
