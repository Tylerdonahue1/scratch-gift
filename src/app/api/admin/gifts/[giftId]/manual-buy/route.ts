import { getDb } from "@/db/client";
import { manualBuy } from "@/services/claims";
import { isAdmin, publicError, readCookie, readJson } from "@/services/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ giftId: string }> }) {
  try {
    await readJson(request);
    if (!isAdmin(request, await readCookie("sg_admin"))) return Response.json({ error: "unauthorized" }, { status: 401 });
    const { giftId } = await context.params;
    const sql = await getDb();
    const result = await manualBuy(sql, giftId, new Date());
    return Response.json(result);
  } catch (error) {
    return publicError(error);
  }
}
