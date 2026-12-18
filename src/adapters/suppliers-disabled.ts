import type { GiftCardSupplier, SupplierCard } from "@/adapters/types";

/**
 * Request shapes from the workflow doc. Auth, sandbox, and field units are unverified.
 * These adapters never call the network.
 */

export interface ReloadlyOrderBody {
  productId: number;
  quantity: 1;
  unitPrice: number;
  customIdentifier: string;
  senderName: string;
}

export function reloadlyOrderBody(input: {
  productId: string;
  faceCents: number;
  claimKey: string;
  senderName: string;
}): ReloadlyOrderBody {
  return {
    productId: Number(input.productId),
    quantity: 1,
    unitPrice: input.faceCents / 100,
    customIdentifier: input.claimKey,
    senderName: input.senderName,
  };
}

export function parseReloadlyCards(body: unknown): SupplierCard | null {
  if (!body || typeof body !== "object") return null;
  const record = body as { cards?: Array<{ cardNumber?: string; pinCode?: string }> };
  const card = record.cards?.[0];
  if (!card?.cardNumber) return null;
  return { code: card.cardNumber, pin: card.pinCode, isMock: false };
}

export interface BitrefillInvoiceBody {
  payment_method: "balance";
  auto_pay: true;
  send_email: false;
  webhook_url: string;
  custom_id: string;
  products: Array<{ product_id: string; value: number; quantity: 1 }>;
}

export function bitrefillInvoiceBody(input: {
  productRef: string;
  faceCents: number;
  claimKey: string;
  webhookUrl: string;
}): BitrefillInvoiceBody {
  return {
    payment_method: "balance",
    auto_pay: true,
    send_email: false,
    webhook_url: input.webhookUrl,
    custom_id: input.claimKey,
    products: [{ product_id: input.productRef, value: input.faceCents / 100, quantity: 1 }],
  };
}

export function parseBitrefillRedemption(body: unknown): SupplierCard | null {
  if (!body || typeof body !== "object") return null;
  const info = (body as { redemption_info?: { code?: string; pin?: string; link?: string } }).redemption_info;
  if (!info?.code) return null;
  return { code: info.code, pin: info.pin, url: info.link, isMock: false };
}

function disabledSupplier(id: "reloadly" | "bitrefill"): GiftCardSupplier {
  const refuse = async (): Promise<never> => {
    throw new Error(`${id} adapter is disabled and will not call the network`);
  };
  return {
    id,
    listProducts: refuse,
    checkStock: refuse,
    purchase: refuse,
    findByIdempotencyKey: refuse,
    getOrder: refuse,
    balance: refuse,
  };
}

export function createReloadlyAdapter(): GiftCardSupplier {
  return disabledSupplier("reloadly");
}

export function createBitrefillAdapter(): GiftCardSupplier {
  return disabledSupplier("bitrefill");
}
