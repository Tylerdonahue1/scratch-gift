import { getDb } from "@/db/client";
import { dispatchOutbox } from "@/services/outbox";
import { publicError, readJson } from "@/services/http";
import { asObject } from "@/services/json";
import { emailCodeCopy, showCode } from "@/services/recipient";
import { requireDevice } from "@/services/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const body = asObject(await readJson(request));
    const { token } = await context.params;
    const sql = await getDb();
    const device = await requireDevice();
    const now = new Date();
    if (typeof body.email === "string" && body.email.length > 0) {
      await emailCodeCopy(sql, token, device, body.email, now);
      await dispatchOutbox(sql, now);
      return Response.json({ sent: true });
    }
    const code = await showCode(sql, token, device, now);
    return Response.json(code);
  } catch (error) {
    return publicError(error);
  }
}
