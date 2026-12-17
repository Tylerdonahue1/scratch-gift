/** The only place gift prices live. UI, quotes, emails, and tests import this. */
export const PRICE_VERSION = "2026-12-v1.1";

export const GIFT_AMOUNTS = [2500, 5000, 10000] as const;
export type GiftCents = (typeof GIFT_AMOUNTS)[number];

export const GIFT_FEES: Record<GiftCents, number> = {
  2500: 1500,
  5000: 2000,
  10000: 3000,
};

export const RECOMMENDED_GIFT_CENTS: GiftCents = 5000;

export const ADDON_KEYS = ["fake_out", "song", "announcer", "trailer", "pet"] as const;
export type AddonKey = (typeof ADDON_KEYS)[number];

/** A la carte prices in cents. */
export const ADDONS: Record<AddonKey, number> = {
  fake_out: 600,
  song: 1500,
  announcer: 1200,
  trailer: 1200,
  pet: 1000,
};

export const ADDON_LABELS: Record<AddonKey, string> = {
  fake_out: "Sock fake-out",
  song: "Their song",
  announcer: "Hype announcer",
  trailer: "Movie trailer",
  pet: "Pet delivers it",
};

export const BUNDLES = {
  classic: { addons: [] as AddonKey[], price: 0, label: "Classic" },
  party: {
    addons: ["fake_out", "song", "announcer"] as AddonKey[],
    price: 2200,
    label: "Party",
    recommended: true,
  },
  legend: {
    addons: ["fake_out", "song", "announcer", "trailer", "pet"] as AddonKey[],
    price: 3400,
    priceNoPet: 3000,
    label: "Legend",
  },
} as const;

export const BUYER_DAILY_CAP_CENTS = 30_000;

export function isGiftCents(value: number): value is GiftCents {
  return value === 2500 || value === 5000 || value === 10000;
}

export function isAddonKey(value: string): value is AddonKey {
  return (ADDON_KEYS as readonly string[]).includes(value);
}
