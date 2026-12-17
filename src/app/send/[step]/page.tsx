import { notFound } from "next/navigation";
import { Buyer, type SendStep } from "@/components/buyer";

const STEPS = new Set<SendStep>(["amount", "who", "cart", "quick", "extras", "pick", "when"]);

export default async function SendPage({ params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  if (!STEPS.has(step as SendStep)) notFound();
  return <Buyer step={step as SendStep} />;
}
