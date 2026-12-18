import { notFound } from "next/navigation";
import { ReplayCard } from "@/components/replay-card";
import { getDb } from "@/db/client";
import { findByRawToken } from "@/services/lookup";

export const dynamic = "force-dynamic";

export default async function ReplayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sql = await getDb();
  const hit = await findByRawToken(sql, token, new Date());
  if (!hit || hit.kind !== "replay" || hit.revoked) notFound();
  return <ReplayCard />;
}
