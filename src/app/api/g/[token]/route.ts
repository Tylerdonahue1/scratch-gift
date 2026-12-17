import { getDb } from "@/db/client";
import { publicError } from "@/services/http";
import { sealedView } from "@/services/recipient";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const sql = await getDb();
    const sealed = await sealedView(sql, token, new Date());
    if (!sealed) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json(sealed);
  } catch (error) {
    return publicError(error);
  }
}
