import { createHash } from "node:crypto";
import {
  ADDONS,
  ADDON_KEYS,
  BUNDLES,
  GIFT_FEES,
  PRICE_VERSION,
  type AddonKey,
  type GiftCents,
} from "@/config/pricing";

export interface PriceLine {
  kind: "gift_value" | "fee" | "bundle" | "addon";
  key: string;
  label: string;
  amountCents: number;
}

export interface PricedSelection {
  priceVersion: string;
  giftCents: GiftCents;
  feeCents: number;
  addonCents: number;
  totalCents: number;
  addons: AddonKey[];
  bundleLabel: string | null;
  pricedFromLargerSet: boolean;
  lines: PriceLine[];
  /** Discounted cents per selected add-on. Sums to addonCents. */
  shares: Partial<Record<AddonKey, number>>;
}

interface BundleOption {
  id: "party" | "legend" | "legend_no_pet";
  label: string;
  addons: readonly AddonKey[];
  price: number;
}

const OPTIONS: BundleOption[] = [
  { id: "party", label: "Party", addons: BUNDLES.party.addons, price: BUNDLES.party.price },
  { id: "legend", label: "Legend", addons: BUNDLES.legend.addons, price: BUNDLES.legend.price },
  {
    id: "legend_no_pet",
    label: "Legend, no pet",
    addons: ["fake_out", "song", "announcer", "trailer"],
    price: BUNDLES.legend.priceNoPet,
  },
];

function uniqueAddons(selected: readonly AddonKey[]): AddonKey[] {
  return ADDON_KEYS.filter((key) => selected.includes(key));
}

function sumSingles(keys: readonly AddonKey[]): number {
  return keys.reduce((sum, key) => sum + ADDONS[key], 0);
}

function isSubset(needles: readonly AddonKey[], haystack: readonly AddonKey[]): boolean {
  return needles.every((key) => haystack.includes(key));
}

interface RawPrice {
  cents: number;
  label: string | null;
}

/** Cheapest single bundle that fits inside the set, plus singles for the rest. */
export function rawAddonPrice(selected: readonly AddonKey[]): RawPrice {
  const set = uniqueAddons(selected);
  let best: RawPrice = { cents: sumSingles(set), label: set.length === 0 ? "Classic" : null };
  for (const bundle of OPTIONS) {
    if (!isSubset(bundle.addons, set)) continue;
    const rest = set.filter((key) => !bundle.addons.includes(key));
    const cents = bundle.price + sumSingles(rest);
    if (cents < best.cents) {
      best = { cents, label: rest.length === 0 ? bundle.label : `${bundle.label} + extras` };
    }
  }
  return best;
}

function masksCovering(set: readonly AddonKey[]): number[] {
  const required = ADDON_KEYS.map((key) => (set.includes(key) ? 1 : 0));
  const masks: number[] = [];
  for (let mask = 0; mask < 32; mask += 1) {
    let covers = true;
    for (let index = 0; index < ADDON_KEYS.length; index += 1) {
      if (required[index] === 1 && (mask & (1 << index)) === 0) covers = false;
    }
    if (covers) masks.push(mask);
  }
  return masks;
}

function setFromMask(mask: number): AddonKey[] {
  return ADDON_KEYS.filter((_, index) => (mask & (1 << index)) !== 0);
}

/**
 * Add-on subtotal for a chosen set.
 * Price is the minimum raw price over every superset, so removing an add-on
 * can never make the total go up. The buyer still only receives the add-ons they kept.
 */
export function addonSubtotal(selected: readonly AddonKey[]): {
  cents: number;
  label: string | null;
  pricedFromLargerSet: boolean;
} {
  const set = uniqueAddons(selected);
  const own = rawAddonPrice(set);
  let best = own;
  let pricedFromLargerSet = false;
  for (const mask of masksCovering(set)) {
    const superset = setFromMask(mask);
    if (superset.length === set.length) continue;
    const priced = rawAddonPrice(superset);
    if (priced.cents < best.cents) {
      best = priced;
      pricedFromLargerSet = true;
    }
  }
  return { cents: best.cents, label: best.label, pricedFromLargerSet };
}

/** Largest-remainder split so shares are integers and sum to the charged amount. */
export function allocateShares(keys: readonly AddonKey[], chargedCents: number): Partial<Record<AddonKey, number>> {
  const set = uniqueAddons(keys);
  const shares: Partial<Record<AddonKey, number>> = {};
  if (set.length === 0 || chargedCents <= 0) return shares;
  const weights = set.map((key) => ADDONS[key]);
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (weight * chargedCents) / weightSum);
  const floors = exact.map((value) => Math.floor(value));
  let leftover = chargedCents - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const item of order) {
    if (leftover <= 0) break;
    floors[item.index] = (floors[item.index] ?? 0) + 1;
    leftover -= 1;
  }
  set.forEach((key, index) => {
    shares[key] = floors[index] ?? 0;
  });
  return shares;
}

export function addonsForBundle(
  bundle: "classic" | "party" | "legend",
  hasPetPhoto: boolean,
): AddonKey[] {
  if (bundle === "classic") return [];
  if (bundle === "party") return [...BUNDLES.party.addons];
  const legend = [...BUNDLES.legend.addons];
  return hasPetPhoto ? legend : legend.filter((key) => key !== "pet");
}

export function priceSelection(giftCents: GiftCents, selected: readonly AddonKey[]): PricedSelection {
  const addons = uniqueAddons(selected);
  const addon = addonSubtotal(addons);
  const feeCents = GIFT_FEES[giftCents];
  const shares = allocateShares(addons, addon.cents);
  const lines: PriceLine[] = [
    {
      kind: "gift_value",
      key: "gift",
      label: `$${giftCents / 100} gift card`,
      amountCents: giftCents,
    },
    {
      kind: "fee",
      key: "fee",
      label: "Scratch card & experience",
      amountCents: feeCents,
    },
  ];
  if (addon.cents > 0) {
    lines.push({
      kind: addon.label && addon.label !== "Classic" ? "bundle" : "addon",
      key: addon.label ?? "extras",
      label: addon.pricedFromLargerSet ? `${addon.label ?? "Bundle"} price` : (addon.label ?? "Extras"),
      amountCents: addon.cents,
    });
  }
  return {
    priceVersion: PRICE_VERSION,
    giftCents,
    feeCents,
    addonCents: addon.cents,
    totalCents: giftCents + feeCents + addon.cents,
    addons,
    bundleLabel: addon.label,
    pricedFromLargerSet: addon.pricedFromLargerSet,
    lines,
    shares,
  };
}

export function quoteHash(priced: PricedSelection): string {
  const payload = JSON.stringify({
    version: priced.priceVersion,
    total: priced.totalCents,
    lines: priced.lines.map((line) => [line.kind, line.key, line.amountCents]),
  });
  return createHash("sha256").update(payload).digest("hex");
}

export function withinBuyerCap(alreadySpentCents: number, nextTotalCents: number, capCents: number): boolean {
  return alreadySpentCents + nextTotalCents <= capCents;
}
