import { getDb } from "@/db/client";
import { confirmPayment } from "@/services/checkout";
import { publicError, readJson, requestOrigin } from "@/services/http";
import { asObject } from "@/services/json";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const providerRef = typeof body.providerRef === "string" ? body.providerRef : "";
    const clientSecret = typeof body.clientSecret === "string" ? body.clientSecret : "";
    const outcome = body.outcome === "decline" || body.outcome === "review" ? body.outcome : "success";
    const sql = await getDb();
    const result = await confirmPayment(sql, {
      providerRef,
      clientSecret,
      outcome,
      baseUrl: requestOrigin(request),
      now: new Date(),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({
      created: result.created,
      manageUrl: result.manageUrl,
      giftUrl: result.giftUrl,
      replayUrl: result.replayUrl,
    });
  } catch (error) {
    return publicError(error);
  }
}
