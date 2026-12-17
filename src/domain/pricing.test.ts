import { describe, expect, it } from "vitest";
import { ADDONS, ADDON_KEYS, BUNDLES, GIFT_AMOUNTS, type AddonKey } from "@/config/pricing";
import { addonSubtotal, allocateShares, priceSelection, quoteHash, rawAddonPrice, withinBuyerCap } from "@/domain/pricing";

function setFromMask(mask: number): AddonKey[] {
  return ADDON_KEYS.filter((_, index) => (mask & (1 << index)) !== 0);
}

describe("pricing", () => {
  it("charges the published gift, bundle, and single prices", () => {
    expect(priceSelection(5000, []).totalCents).toBe(7000);
    expect(priceSelection(2500, []).totalCents).toBe(4000);
    expect(priceSelection(10000, []).totalCents).toBe(13000);
    expect(addonSubtotal(["fake_out", "song", "announcer"]).cents).toBe(BUNDLES.party.price);
    expect(addonSubtotal(["fake_out", "song", "announcer", "trailer", "pet"]).cents).toBe(BUNDLES.legend.price);
    expect(addonSubtotal(["fake_out", "song", "announcer", "trailer"]).cents).toBe(BUNDLES.legend.priceNoPet);
    for (const key of ADDON_KEYS) {
      expect(addonSubtotal([key]).cents).toBe(ADDONS[key]);
    }
    expect(priceSelection(5000, ["fake_out", "song", "announcer"]).totalCents).toBe(9200);
    expect(priceSelection(5000, ["fake_out", "song", "announcer", "trailer", "pet"]).totalCents).toBe(10400);
  });

  it("never raises the add-on total when one extra is removed", () => {
    for (let mask = 0; mask < 32; mask += 1) {
      const set = setFromMask(mask);
      const price = addonSubtotal(set).cents;
      expect(price).toBeLessThanOrEqual(rawAddonPrice(set).cents);
      for (const key of set) {
        const without = set.filter((item) => item !== key);
        expect(addonSubtotal(without).cents).toBeLessThanOrEqual(price);
      }
    }
  });

  it("never charges more than the singles, and adding one extra costs at most its single price", () => {
    for (let mask = 0; mask < 32; mask += 1) {
      const set = setFromMask(mask);
      const price = addonSubtotal(set).cents;
      const singles = set.reduce((sum, key) => sum + ADDONS[key], 0);
      expect(price).toBeLessThanOrEqual(singles);
      for (const key of ADDON_KEYS) {
        if (set.includes(key)) continue;
        const withExtra = addonSubtotal([...set, key]).cents;
        expect(withExtra).toBeLessThanOrEqual(price + ADDONS[key]);
        expect(withExtra).toBeGreaterThanOrEqual(price);
      }
    }
  });

  it("splits a bundle into integer shares that add back up", () => {
    const shares = allocateShares(["fake_out", "song", "announcer"], 2200);
    const total = Object.values(shares).reduce((sum, value) => sum + (value ?? 0), 0);
    expect(total).toBe(2200);
    expect(shares.fake_out).toBeLessThan(shares.song ?? 0);
  });

  it("freezes a stable quote hash and enforces the buyer cap", () => {
    const priced = priceSelection(5000, ["song"]);
    expect(quoteHash(priced)).toBe(quoteHash(priced));
    expect(quoteHash(priced)).not.toBe(quoteHash(priceSelection(2500, ["song"])));
    expect(withinBuyerCap(20000, 7000, 30000)).toBe(true);
    expect(withinBuyerCap(25000, 7000, 30000)).toBe(false);
    expect(GIFT_AMOUNTS).toContain(5000);
  });
});
