import { describe, expect, it } from "vitest";
import { loadEnv } from "@/config/env";

const live = ["sk", "live", "examplekey"].join("_");

describe("env", () => {
  it("boots with an empty environment on the mock adapters", () => {
    const env = loadEnv({});
    expect(env.paymentMode).toBe("mock");
    expect(env.renderMode).toBe("mock");
    expect(env.falLive).toBe(false);
    expect(env.supplierPrimary).toBe("mock");
    expect(env.spendCapFalCents).toBe(2500);
    expect(env.falPerJobCapCents).toBe(200);
    expect(env.allowLivePayments).toBe(false);
  });

  it("refuses a live Stripe key outside an explicit production switch", () => {
    expect(() => loadEnv({ NODE_ENV: "development", STRIPE_SECRET_KEY: live })).toThrow(/Refusing a live Stripe/);
    expect(() => loadEnv({ NODE_ENV: "production", STRIPE_SECRET_KEY: live })).toThrow(/Refusing a live Stripe/);
    const allowed = loadEnv({
      NODE_ENV: "production",
      STRIPE_SECRET_KEY: live,
      ALLOW_LIVE_PAYMENTS: "true",
    });
    expect(allowed.paymentMode).toBe("stripe");
    expect(allowed.allowLivePayments).toBe(true);
  });

  it("selects Stripe for a test key and refuses supplier modes without credentials", () => {
    expect(loadEnv({ STRIPE_SECRET_KEY: "sk_test_example" }).paymentMode).toBe("stripe");
    expect(() => loadEnv({ SUPPLIER_PRIMARY: "reloadly" })).toThrow(/credentials are missing/);
    expect(() => loadEnv({ SUPPLIER_FALLBACK: "bitrefill" })).toThrow(/credentials are missing/);
    expect(loadEnv({ FAL_LIVE: "1" }).falLive).toBe(false);
    expect(loadEnv({ FAL_LIVE: "1", FAL_KEY: "present", RENDER_MODE: "live" }).renderMode).toBe("live");
  });
});
