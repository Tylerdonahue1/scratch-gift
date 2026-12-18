import { getDb } from "@/db/client";
import { publicError, readJson } from "@/services/http";
import { claimGift } from "@/services/recipient";
import { requireDevice } from "@/services/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    await readJson(request);
    const { token } = await context.params;
    const sql = await getDb();
    const result = await claimGift(sql, token, await requireDevice(), new Date());
    return Response.json(result);
  } catch (error) {
    return publicError(error);
  }
}
