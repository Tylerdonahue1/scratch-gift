import { getDb } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const sql = await getDb();
  await sql.query("select 1 as ok");
  return Response.json({ ok: true });
}
