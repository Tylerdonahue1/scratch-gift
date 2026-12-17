import { getDb } from "@/db/client";
import { loadOwnedDraft, quoteDraft } from "@/services/drafts";
import { publicError, readCookie, readJson } from "@/services/http";
import { asObject } from "@/services/json";
import { anonId } from "@/services/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const email = typeof body.buyerEmail === "string" ? body.buyerEmail : null;
    const sql = await getDb();
    const owner = await anonId(request);
    const draftId = await readCookie("sg_draft");
    if (!draftId) return Response.json({ error: "need_draft" }, { status: 400 });
    const owned = await loadOwnedDraft(sql, owner, draftId, new Date());
    if (!owned) return Response.json({ error: "need_draft" }, { status: 400 });
    const quote = await quoteDraft(sql, owned.id, email, new Date());
    if (!quote.ok) return Response.json({ error: quote.error, draft: quote.draft }, { status: 400 });
    return Response.json({ quoteId: quote.quoteId, price: quote.price });
  } catch (error) {
    return publicError(error);
  }
}
