import { randomBytes } from "node:crypto";
import { sniffImage } from "@/adapters/moderation";
import { writePrivate } from "@/adapters/storage";
import { getDb } from "@/db/client";
import { loadOwnedDraft, saveDraft } from "@/services/drafts";
import { ServiceError } from "@/services/errors";
import { assertOrigin, publicError, readCookie, writeCookie } from "@/services/http";
import { anonId } from "@/services/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const form = await request.formData();
    const photo = form.get("photo");
    if (!(photo instanceof File)) throw new ServiceError("bad_photo");
    if (photo.size > 8_000_000) throw new ServiceError("bad_photo");
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const mime = sniffImage(bytes);
    if (!mime) throw new ServiceError("bad_photo");
    const sql = await getDb();
    const owner = await anonId(request);
    const owned = await loadOwnedDraft(sql, owner, await readCookie("sg_draft"), new Date());
    if (!owned) throw new ServiceError("need_draft");
    const key = `photos/${owned.id}-${randomBytes(4).toString("hex")}`;
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    await writePrivate(key, btoa(binary));
    const purpose = form.get("purpose");
    const draft = purpose === "pet" ? await saveDraft(sql, owned.id, { hasPetPhoto: true }) : owned;
    await writeCookie(request, "sg_draft", draft.id, 60 * 60 * 24 * 7);
    return Response.json({ ok: true, mime });
  } catch (error) {
    return publicError(error);
  }
}
