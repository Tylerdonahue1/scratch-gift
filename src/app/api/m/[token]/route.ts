import { getDb } from "@/db/client";
import { manageAction, manageView } from "@/services/manage";
import { publicError, readJson, requestOrigin } from "@/services/http";
import { asObject } from "@/services/json";
import { dispatchOutbox } from "@/services/outbox";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const sql = await getDb();
    const view = await manageView(sql, token, new Date());
    if (!view) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json(view);
  } catch (error) {
    return publicError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const body = asObject(await readJson(request));
    const action = typeof body.action === "string" ? body.action : "";
    const { token } = await context.params;
    const sql = await getDb();
    const now = new Date();
    const view = await manageAction(sql, token, action, requestOrigin(request), now);
    if (action === "resend" || action === "refund" || action === "sync") await dispatchOutbox(sql, now);
    return Response.json(view);
  } catch (error) {
    return publicError(error);
  }
}
