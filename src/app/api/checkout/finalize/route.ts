import { getPaymentAdapter } from "@/adapters/registry";
import { getDb } from "@/db/client";
import { logInfo } from "@/domain/redact";
import { markOrderPaid } from "@/services/checkout";
import { requestOrigin } from "@/services/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const providerRef = url.searchParams.get("payment_intent") ?? "";
  const cart = new URL("/send/cart", requestOrigin(request));
  if (!providerRef) return Response.redirect(cart);
  try {
    const retrieved = await getPaymentAdapter().retrieve(providerRef);
    if (retrieved.status !== "succeeded" && retrieved.status !== "processing") {
      cart.searchParams.set("error", "declined");
      return Response.redirect(cart);
    }
    const sql = await getDb();
    const result = await markOrderPaid(sql, {
      providerRef,
      amountCents: retrieved.amountCents,
      riskLevel: retrieved.riskLevel ?? "normal",
      eventId: `return:${providerRef}`,
      baseUrl: requestOrigin(request),
      now: new Date(),
    });
    if (!result.ok || !result.manageUrl) {
      cart.searchParams.set("error", result.ok ? "missing_link" : result.error);
      return Response.redirect(cart);
    }
    return Response.redirect(result.manageUrl);
  } catch {
    logInfo("finalize_failed", {});
    cart.searchParams.set("error", "finalize");
    return Response.redirect(cart);
  }
}
