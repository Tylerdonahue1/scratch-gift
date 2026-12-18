import Stripe from "stripe";
import type { PaymentAdapter, PaymentEvent, PaymentStatus } from "@/adapters/types";

export interface StripePaymentClient {
  paymentIntents: {
    create(params: Stripe.PaymentIntentCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.PaymentIntent>;
    retrieve(id: string): Promise<Stripe.PaymentIntent>;
  };
  refunds: {
    create(params: Stripe.RefundCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.Refund>;
  };
}

function mapStatus(status: Stripe.PaymentIntent.Status): PaymentStatus {
  if (status === "succeeded") return "succeeded";
  if (status === "processing") return "processing";
  if (status === "canceled") return "canceled";
  return "requires_payment";
}

function riskFrom(value: string | undefined): PaymentEvent["riskLevel"] {
  if (value === "normal" || value === "elevated" || value === "highest") return value;
  return undefined;
}

export function createStripePaymentAdapter(client: StripePaymentClient, webhookSecret: string): PaymentAdapter {
  return {
    id: "stripe",
    async createIntent(input) {
      const intent = await client.paymentIntents.create(
        {
          amount: input.amountCents,
          currency: "usd",
          automatic_payment_methods: { enabled: true },
          receipt_email: input.email,
          metadata: input.metadata,
        },
        { idempotencyKey: input.idempotencyKey },
      );
      if (!intent.client_secret) throw new Error("stripe_missing_client_secret");
      return { providerRef: intent.id, clientSecret: intent.client_secret };
    },
    async retrieve(providerRef) {
      const intent = await client.paymentIntents.retrieve(providerRef);
      return {
        status: mapStatus(intent.status),
        amountCents: intent.amount,
        riskLevel: riskFrom(intent.metadata.risk_level),
      };
    },
    async refund(input) {
      const refund = await client.refunds.create(
        {
          payment_intent: input.providerRef,
          amount: input.amountCents,
          metadata: { reason: input.reason },
        },
        { idempotencyKey: input.idempotencyKey },
      );
      const status = refund.status === "succeeded" || refund.status === "pending" ? refund.status : "failed";
      return { refundRef: refund.id, status };
    },
    async parseWebhook(rawBody, headers) {
      const signature = headers.get("stripe-signature");
      if (!signature || !webhookSecret) throw new Error("missing_stripe_signature");
      const event = Stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
      return normalizeStripeEvent(event);
    },
  };
}

export function normalizeStripeEvent(event: Stripe.Event): PaymentEvent {
  const object = event.data.object as { id?: string; payment_intent?: string; amount?: number; metadata?: Record<string, string> };
  const providerRef = object.payment_intent ?? object.id ?? "";
  const known = new Set([
    "payment_intent.succeeded",
    "payment_intent.payment_failed",
    "charge.refunded",
    "charge.dispute.created",
    "review.opened",
    "radar.early_fraud_warning.created",
  ]);
  const type = known.has(event.type) ? (event.type as PaymentEvent["type"]) : "payment_intent.payment_failed";
  let riskLevel = riskFrom(object.metadata?.risk_level);
  if (event.type === "review.opened" || event.type === "radar.early_fraud_warning.created" || event.type === "charge.dispute.created") {
    riskLevel = "highest";
  }
  if (!known.has(event.type)) {
    return { id: event.id, type: "payment_intent.payment_failed", providerRef, amountCents: object.amount, riskLevel };
  }
  return { id: event.id, type, providerRef, amountCents: object.amount, riskLevel };
}
