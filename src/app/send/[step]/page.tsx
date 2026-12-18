import { notFound } from "next/navigation";
import { Buyer, type SendStep } from "@/components/buyer";

const STEPS = new Set<SendStep>(["amount", "who", "cart", "quick", "extras", "pick", "when"]);

export default async function SendPage({
  params,
  searchParams,
}: {
  params: Promise<{ step: string }>;
  searchParams: Promise<{ focus?: string }>;
}) {
  const { step } = await params;
  const query = await searchParams;
  if (!STEPS.has(step as SendStep)) notFound();
  const focus = query.focus === "amount" || query.focus === "pool" ? query.focus : null;
  return <Buyer step={step as SendStep} focus={focus} />;
}
