import { getEnv } from "@/config/env";
import { getDb } from "@/db/client";
import { publicError } from "@/services/http";
import { runTick } from "@/services/tick";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const env = getEnv();
    const header = request.headers.get("authorization");
    const allowed = env.cronSecret ? header === `Bearer ${env.cronSecret}` : env.nodeEnv !== "production";
    if (!allowed) return Response.json({ error: "unauthorized" }, { status: 401 });
    const sql = await getDb();
    const result = await runTick(sql, new Date());
    return Response.json(result);
  } catch (error) {
    return publicError(error);
  }
}
