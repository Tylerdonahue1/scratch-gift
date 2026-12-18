import { getDb } from "@/db/client";
import { beginCheckout } from "@/services/checkout";
import { publicError, readJson } from "@/services/http";
import { asObject } from "@/services/json";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const quoteId = typeof body.quoteId === "string" ? body.quoteId : "";
    const buyerEmail = typeof body.buyerEmail === "string" ? body.buyerEmail : "";
    const sql = await getDb();
    const result = await beginCheckout(sql, quoteId, buyerEmail, new Date());
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json(result);
  } catch (error) {
    return publicError(error);
  }
}
