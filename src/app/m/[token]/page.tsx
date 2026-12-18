import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ManagePanel } from "@/components/manage-panel";
import { getDb } from "@/db/client";
import { manageView } from "@/services/manage";

export const dynamic = "force-dynamic";

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sql = await getDb();
  const view = await manageView(sql, token, new Date());
  if (!view) notFound();
  const qrDataUrl = view.giftUrl ? await QRCode.toDataURL(view.giftUrl, { margin: 1, width: 280 }) : null;
  return <ManagePanel token={token} initial={view} qrDataUrl={qrDataUrl} />;
}
