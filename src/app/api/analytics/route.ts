import { randomUUID } from "node:crypto";
import { getDb } from "@/db/client";
import { isAnalyticsEvent, track } from "@/services/analytics";
import { publicError, readJson } from "@/services/http";
import { asObject } from "@/services/json";

export const dynamic = "force-dynamic";

const CLIENT_EVENTS = new Set(["landing_view", "amount_selected", "pool_selected", "bundle_selected", "reaction_sent", "send_back"]);

export async function POST(request: Request) {
  try {
    const body = asObject(await readJson(request));
    const name = typeof body.name === "string" ? body.name : "";
    if (!isAnalyticsEvent(name) || !CLIENT_EVENTS.has(name)) return Response.json({ error: "bad_event" }, { status: 400 });
    const props = asObject(body.props);
    const utm = asObject(body.utm);
    const utmStrings: Record<string, string> = {};
    for (const [key, value] of Object.entries(utm)) {
      if (typeof value === "string") utmStrings[key] = value.slice(0, 80);
    }
    const sql = await getDb();
    await track(sql, { eventId: randomUUID(), name, props, utm: utmStrings });
    return Response.json({ ok: true });
  } catch (error) {
    return publicError(error);
  }
}
