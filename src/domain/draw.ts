export interface DrawableBrand {
  id: string;
  slug: string;
  pools: readonly string[];
  allowedAmounts: readonly number[];
  inStock: boolean;
  weight: number;
}

export function eligibleBrands(
  brands: readonly DrawableBrand[],
  poolKey: string,
  amountCents: number,
  exclusions: readonly string[],
): DrawableBrand[] {
  const excluded = new Set(exclusions);
  return brands.filter((brand) => {
    if (!brand.inStock || brand.weight <= 0) return false;
    if (excluded.has(brand.slug) || excluded.has(brand.id)) return false;
    if (!brand.allowedAmounts.includes(amountCents)) return false;
    if (poolKey === "surprise") return true;
    return brand.pools.includes(poolKey);
  });
}

/** Weighted draw. `random` returns a number in [0, 1). */
export function drawBrand(
  brands: readonly DrawableBrand[],
  poolKey: string,
  amountCents: number,
  exclusions: readonly string[],
  random: () => number,
): DrawableBrand {
  const pool = eligibleBrands(brands, poolKey, amountCents, exclusions);
  if (pool.length === 0) throw new Error("no_eligible_brand");
  const total = pool.reduce((sum, brand) => sum + brand.weight, 0);
  let cursor = random() * total;
  for (const brand of pool) {
    cursor -= brand.weight;
    if (cursor < 0) return brand;
  }
  return pool[pool.length - 1]!;
}

export function findExactBrand(
  brands: readonly DrawableBrand[],
  slug: string,
  amountCents: number,
): DrawableBrand {
  const brand = brands.find((item) => item.slug === slug);
  if (!brand || !brand.inStock || !brand.allowedAmounts.includes(amountCents)) {
    throw new Error("exact_brand_unavailable");
  }
  return brand;
}
