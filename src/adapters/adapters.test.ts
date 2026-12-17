import { describe, expect, it } from "vitest";
import Stripe from "stripe";
import { createMockSupplier, resetSupplierDrills, setSupplierDrill } from "@/adapters/supplier-mock";
import { createStripePaymentAdapter, type StripePaymentClient } from "@/adapters/stripe-payment";
import { bitrefillInvoiceBody, parseBitrefillRedemption, parseReloadlyCards, reloadlyOrderBody } from "@/adapters/suppliers-disabled";
import { pickBrand, catalogBrands } from "@/services/brand-lock";
import { emailCopy } from "@/emails/templates";

describe("adapters", () => {
  it("parses supplier fixtures and never needs the network", () => {
    expect(
      reloadlyOrderBody({ productId: "42", faceCents: 5000, claimKey: "claim-key", senderName: "Tyler" }),
    ).toEqual({
      productId: 42,
      quantity: 1,
      unitPrice: 50,
      customIdentifier: "claim-key",
      senderName: "Tyler",
    });
    expect(parseReloadlyCards({ cards: [{ cardNumber: "ABC", pinCode: "1234" }] })?.code).toBe("ABC");
    expect(bitrefillInvoiceBody({ productRef: "amazon", faceCents: 2500, claimKey: "k", webhookUrl: "https://example.test/hook" }).send_email).toBe(
      false,
    );
    expect(parseBitrefillRedemption({ redemption_info: { code: "XYZ", pin: "9", link: "https://example.test" } })?.code).toBe("XYZ");
  });

  it("returns the same mock card for a duplicate submit and recovers a timeout", async () => {
    resetSupplierDrills();
    const supplier = createMockSupplier("mock-primary");
    setSupplierDrill("mock-primary", "same-key", "duplicate_submit");
    const first = await supplier.purchase({ idempotencyKey: "same-key", productRef: "mock-primary:chipotle", faceCents: 5000, senderName: "Tyler" });
    const second = await supplier.purchase({ idempotencyKey: "same-key", productRef: "mock-primary:chipotle", faceCents: 5000, senderName: "Tyler" });
    expect(first.card?.code).toMatch(/^MOCK-/);
    expect(second.card?.code).toBe(first.card?.code);

    const other = createMockSupplier("mock-primary");
    setSupplierDrill("mock-primary", "lost", "timeout_then_success");
    await expect(
      other.purchase({ idempotencyKey: "lost", productRef: "mock-primary:nike", faceCents: 5000, senderName: "Tyler" }),
    ).rejects.toThrow(/timeout/);
    const recovered = await other.findByIdempotencyKey("lost");
    expect(recovered?.status).toBe("succeeded");
    expect(recovered?.card?.code.startsWith("MOCK-")).toBe(true);
    resetSupplierDrills();
  });

  it("verifies a Stripe webhook signature with the official helper", async () => {
    const secret = "whsec_" + "testsecretvalue";
    const payload = JSON.stringify({
      id: "evt_test_checkout",
      object: "event",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_test_checkout", object: "payment_intent", amount: 7000, metadata: {} } },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
    const client = {
      paymentIntents: { create: async () => ({ id: "pi_x", client_secret: "sec", amount: 1, status: "requires_payment", metadata: {} }), retrieve: async () => ({ id: "pi_x", client_secret: "sec", amount: 1, status: "succeeded", metadata: {} }) },
      refunds: { create: async () => ({ id: "re_x", status: "succeeded" }) },
    } as unknown as StripePaymentClient;
    const adapter = createStripePaymentAdapter(client, secret);
    const event = await adapter.parseWebhook(payload, new Headers({ "stripe-signature": signature }));
    expect(event.type).toBe("payment_intent.succeeded");
    expect(event.providerRef).toBe("pi_test_checkout");
    expect(event.amountCents).toBe(7000);
    await expect(adapter.parseWebhook(payload, new Headers({ "stripe-signature": "bad" }))).rejects.toThrow();
  });

  it("redraws past the first out-of-stock brand", () => {
    const brands = catalogBrands();
    let calls = 0;
    const chosen = pickBrand(
      brands,
      { poolKey: "foodie", exactBrandSlug: null, exclusions: [] },
      5000,
      () => {
        calls += 1;
        return 0;
      },
      (slug) => slug !== "chipotle",
    );
    expect(chosen?.slug).toBe("doordash");
    expect(calls).toBeGreaterThan(1);
    expect(
      pickBrand(brands, { poolKey: null, exactBrandSlug: "steam", exclusions: [] }, 5000, () => 0, () => false),
    ).toBeNull();
  });

  it("keeps the recipient gift email free of the brand, amount, and code", () => {
    const copy = emailCopy("recipient_gift", { giverName: "Tyler", giftUrl: "http://localhost:3000/g/abc" });
    const text = copy.lines.join(" ");
    expect(text).not.toMatch(/Chipotle|\$50|MOCK-/);
    const code = emailCopy("code_copy", { brandName: "Chipotle", code: "MOCK-TEST-CODE", pin: "1234" });
    expect(code.lines.join(" ")).toContain("MOCK-TEST-CODE");
  });
});
