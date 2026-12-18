import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecipientFlow } from "@/components/recipient-flow";
import { getDb } from "@/db/client";
import { sealedView } from "@/services/recipient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const sql = await getDb();
  const sealed = await sealedView(sql, token, new Date());
  const title = sealed ? `${sealed.giverName} sent you a Plot Twist` : "A sealed Plot Twist";
  return {
    title,
    description: "Tap to open. It's sealed until you scratch.",
    openGraph: { title, siteName: "Plot Twist" },
    robots: { index: false, follow: false },
  };
}

export default async function GiftPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sql = await getDb();
  const sealed = await sealedView(sql, token, new Date());
  if (!sealed) notFound();
  return <RecipientFlow token={token} sealed={sealed} />;
}
