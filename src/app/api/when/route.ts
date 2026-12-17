import { getDb } from "@/db/client";
import { loadOwnedDraft, saveDraft } from "@/services/drafts";
import { publicError, readCookie, readJson, writeCookie } from "@/services/http";
import { asObject } from "@/services/json";
import { upcomingPreset, type OccasionPreset } from "@/domain/schedule";
import { anonId } from "@/services/session";
import { ServiceError } from "@/services/errors";

export const dynamic = "force-dynamic";

const PRESETS = new Set(["christmas", "new_year", "valentine", "birthday", "hanukkah", "now"]);

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const preset = typeof body.preset === "string" ? body.preset : "";
    if (!PRESETS.has(preset)) throw new ServiceError("bad_time");
    const zone = typeof body.zone === "string" ? body.zone : "America/Los_Angeles";
    const month = Number(body.month);
    const day = Number(body.day);
    const birthday = Number.isInteger(month) && Number.isInteger(day) ? { month, day } : undefined;
    const instant = upcomingPreset(preset as OccasionPreset, zone, new Date(), birthday);
    const sql = await getDb();
    const owner = await anonId(request);
    const draftId = await readCookie("sg_draft");
    const owned = await loadOwnedDraft(sql, owner, draftId, new Date());
    if (!owned) throw new ServiceError("need_draft");
    const draft = await saveDraft(sql, owned.id, { openAt: instant ? instant.toISOString() : null, recipientTz: zone });
    await writeCookie(request, "sg_draft", draft.id, 60 * 60 * 24 * 7);
    return Response.json({ draft, openAt: instant ? instant.toISOString() : null });
  } catch (error) {
    return publicError(error);
  }
}
