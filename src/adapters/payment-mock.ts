import { uuidv7 } from "@/domain/ids";
import type { PaymentAdapter, PaymentStatus } from "@/adapters/types";

interface Intent {
  amountCents: number;
  status: PaymentStatus;
  riskLevel?: "normal" | "elevated" | "highest";
  clientSecret: string;
}

export function createMockPaymentAdapter(): PaymentAdapter {
  const intents = new Map<string, Intent>();
  return {
    id: "mock",
    async createIntent(input) {
      const providerRef = `mock_pi_${input.idempotencyKey.replace(/[^a-zA-Z0-9]/g, "").slice(0, 24)}`;
      const existing = intents.get(providerRef);
      if (existing) return { providerRef, clientSecret: existing.clientSecret };
      const clientSecret = `mock_secret_${providerRef}`;
      intents.set(providerRef, { amountCents: input.amountCents, status: "requires_payment", clientSecret });
      return { providerRef, clientSecret };
    },
    async retrieve(providerRef) {
      const intent = intents.get(providerRef);
      if (!intent) throw new Error("unknown_payment");
      return { status: intent.status, amountCents: intent.amountCents, riskLevel: intent.riskLevel };
    },
    async refund() {
      return { refundRef: `mock_re_${uuidv7()}`, status: "succeeded" as const };
    },
    async parseWebhook() {
      throw new Error("mock payments have no webhook");
    },
  };
}
