import { getDb } from "@/db/client";
import { loadOrCreateDraft, loadOwnedDraft, saveDraft, type DraftPatch } from "@/services/drafts";
import { publicError, readCookie, readJson, writeCookie } from "@/services/http";
import { asObject } from "@/services/json";
import { anonId } from "@/services/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = await getDb();
    const owner = await readCookie("sg_anon");
    const draftId = await readCookie("sg_draft");
    if (!owner || !draftId) return Response.json({ draft: null });
    const draft = await loadOwnedDraft(sql, owner, draftId, new Date());
    return Response.json({ draft });
  } catch (error) {
    return publicError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const patch = asObject(body.patch) as DraftPatch;
    const sql = await getDb();
    const owner = await anonId(request);
    const existing = await readCookie("sg_draft");
    const now = new Date();
    const owned = existing ? await loadOwnedDraft(sql, owner, existing, now) : null;
    const draft = owned ? await saveDraft(sql, owned.id, patch) : await loadOrCreateDraft(sql, owner, null, now);
    if (!owned && Object.keys(patch).length > 0) {
      const saved = await saveDraft(sql, draft.id, patch);
      await writeCookie(request, "sg_draft", saved.id, 60 * 60 * 24 * 7);
      return Response.json({ draft: saved });
    }
    await writeCookie(request, "sg_draft", draft.id, 60 * 60 * 24 * 7);
    return Response.json({ draft });
  } catch (error) {
    return publicError(error);
  }
}
