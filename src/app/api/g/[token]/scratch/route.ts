import { getDb } from "@/db/client";
import { publicError, readJson } from "@/services/http";
import { asObject } from "@/services/json";
import { scratchGift } from "@/services/recipient";
import { requireDevice } from "@/services/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const body = asObject(await readJson(request));
    const { token } = await context.params;
    const sql = await getDb();
    const result = await scratchGift(sql, token, await requireDevice(), body.points, new Date());
    return Response.json(result);
  } catch (error) {
    return publicError(error);
  }
}
