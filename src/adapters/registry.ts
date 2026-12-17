import Stripe from "stripe";
import { getEnv } from "@/config/env";
import { createMockPaymentAdapter } from "@/adapters/payment-mock";
import { createStripePaymentAdapter } from "@/adapters/stripe-payment";
import { mockPrimary, mockSecondary } from "@/adapters/supplier-mock";
import { createBitrefillAdapter, createReloadlyAdapter } from "@/adapters/suppliers-disabled";
import type { GiftCardSupplier, Mailer, PaymentAdapter } from "@/adapters/types";

let payment: PaymentAdapter | undefined;
let mailer: Mailer | undefined;

export function getPaymentAdapter(): PaymentAdapter {
  if (payment) return payment;
  const env = getEnv();
  if (env.paymentMode === "stripe" && env.stripeSecretKey) {
    payment = createStripePaymentAdapter(new Stripe(env.stripeSecretKey), env.stripeWebhookSecret ?? "");
  } else {
    payment = createMockPaymentAdapter();
  }
  return payment;
}

export function giftSuppliers(): [GiftCardSupplier, GiftCardSupplier] {
  const env = getEnv();
  const primary = env.supplierPrimary === "reloadly" ? createReloadlyAdapter() : mockPrimary();
  const fallback = env.supplierFallback === "bitrefill" ? createBitrefillAdapter() : mockSecondary();
  return [primary, fallback];
}

const sentMessages: Array<{ to: string; subject: string; idempotencyKey: string }> = [];

export function getMailer(): Mailer {
  if (mailer) return mailer;
  mailer = {
    id: "outbox",
    async send(input) {
      sentMessages.push({ to: input.to, subject: input.subject, idempotencyKey: input.idempotencyKey });
      return { providerId: `outbox:${input.idempotencyKey}` };
    },
  };
  return mailer;
}

export function sentMailSubjects(): string[] {
  return sentMessages.map((message) => message.subject);
}

export function resetAdaptersForTests(): void {
  payment = undefined;
  mailer = undefined;
  sentMessages.length = 0;
}
