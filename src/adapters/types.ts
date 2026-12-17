export type PaymentStatus = "requires_payment" | "processing" | "succeeded" | "failed" | "canceled";

export interface PaymentEvent {
  id: string;
  type:
    | "payment_intent.succeeded"
    | "payment_intent.payment_failed"
    | "charge.refunded"
    | "charge.dispute.created"
    | "review.opened"
    | "radar.early_fraud_warning.created";
  providerRef: string;
  amountCents?: number;
  riskLevel?: "normal" | "elevated" | "highest";
}

export interface PaymentAdapter {
  id: "stripe" | "mock";
  createIntent(input: {
    quoteId: string;
    amountCents: number;
    email?: string;
    metadata: Record<string, string>;
    idempotencyKey: string;
  }): Promise<{ providerRef: string; clientSecret: string }>;
  retrieve(providerRef: string): Promise<{ status: PaymentStatus; amountCents: number; riskLevel?: "normal" | "elevated" | "highest" }>;
  refund(input: { providerRef: string; amountCents: number; reason: string; idempotencyKey: string }): Promise<{
    refundRef: string;
    status: "succeeded" | "pending" | "failed";
  }>;
  parseWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent>;
}

export interface SupplierCard {
  code: string;
  pin?: string;
  url?: string;
  expiresOn?: string;
  instructions?: string;
  isMock: boolean;
}

export interface PurchaseResult {
  status: "succeeded" | "pending" | "failed";
  supplierOrderRef?: string;
  card?: SupplierCard;
  costCents?: number;
  failure?: { retryable: boolean; reason: string };
}

export interface SupplierProduct {
  ref: string;
  brandHint: string;
  denominations: number[];
  inStock: boolean;
  costBpsOverFace: number;
}

export interface GiftCardSupplier {
  id: "reloadly" | "bitrefill" | "mock-primary" | "mock-secondary" | "mock";
  listProducts(country: "US"): Promise<SupplierProduct[]>;
  checkStock(ref: string, faceCents: number): Promise<{ inStock: boolean; costCents: number }>;
  purchase(req: {
    idempotencyKey: string;
    productRef: string;
    faceCents: number;
    senderName: string;
  }): Promise<PurchaseResult>;
  findByIdempotencyKey(key: string): Promise<PurchaseResult | null>;
  getOrder(ref: string): Promise<PurchaseResult>;
  balance(): Promise<{ availableCents: number }>;
}

export type MockScenario =
  | "ok"
  | "slow"
  | "primary_fails"
  | "both_fail"
  | "out_of_stock"
  | "duplicate_submit"
  | "timeout_then_success";

export interface RenderRequest {
  model: string;
  tier: "primary" | "fallback" | "none";
  scenario: string;
  label: string;
}

export interface RenderResult {
  ok: boolean;
  retryable: boolean;
  output?: { label: string; mime: string; path: string };
  reason?: string;
}

export interface RenderProvider {
  id: "fal" | "mock";
  submit(request: RenderRequest): Promise<RenderResult>;
}

export interface Moderator {
  id: "openai" | "mock";
  checkText(text: string): Promise<{ allowed: boolean; reason?: string }>;
}

export interface Mailer {
  id: "resend" | "outbox";
  send(input: { to: string; subject: string; html: string; text: string; idempotencyKey: string }): Promise<{ providerId: string }>;
}

export interface Clock {
  now(): Date;
}
