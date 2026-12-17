import { BRANDS } from "@/config/catalog";
import { giftSuppliers } from "@/adapters/registry";
import { setSupplierStockOut } from "@/adapters/supplier-mock";
import { drawBrand, eligibleBrands, findExactBrand, type DrawableBrand } from "@/domain/draw";

export function catalogBrands(): DrawableBrand[] {
  return BRANDS.map((brand) => ({
    id: brand.slug,
    slug: brand.slug,
    pools: brand.pools,
    allowedAmounts: [2500, 5000, 10000],
    inStock: true,
    weight: 1,
  }));
}

export function supplierRef(supplierId: string, slug: string): string {
  if (supplierId === "mock-secondary") return `mock-secondary:${slug}`;
  if (supplierId === "mock-primary" || supplierId === "mock") return `mock-primary:${slug}`;
  return `${supplierId}:${slug}`;
}

/** First in-stock brand. Exact picks do not redraw. Pool picks skip an out-of-stock draw. */
export function pickBrand(
  brands: readonly DrawableBrand[],
  input: { poolKey: string | null; exactBrandSlug: string | null; exclusions: readonly string[] },
  amountCents: number,
  random: () => number,
  inStock: (slug: string) => boolean,
): DrawableBrand | null {
  if (input.exactBrandSlug) {
    try {
      const exact = findExactBrand(brands, input.exactBrandSlug, amountCents);
      return inStock(exact.slug) ? exact : null;
    } catch {
      return null;
    }
  }
  const pool = input.poolKey ?? "surprise";
  const excluded = [...input.exclusions];
  for (let attempt = 0; attempt < brands.length; attempt += 1) {
    let drawn: DrawableBrand;
    try {
      drawn = drawBrand(brands, pool, amountCents, excluded, random);
    } catch {
      return null;
    }
    if (inStock(drawn.slug)) return drawn;
    excluded.push(drawn.slug);
  }
  return null;
}

export function countEligible(poolKey: string | null, amountCents: number | null, exclusions: readonly string[]): number {
  if (!amountCents) return BRANDS.length;
  if (!poolKey) return 0;
  return eligibleBrands(catalogBrands(), poolKey, amountCents, exclusions).length;
}

export async function brandIsInStock(slug: string, amountCents: number): Promise<boolean> {
  const [primary, fallback] = giftSuppliers();
  const checks = [primary, fallback].map((supplier) =>
    supplier.checkStock(supplierRef(supplier.id, slug), amountCents).catch(() => ({ inStock: false, costCents: amountCents })),
  );
  const results = await Promise.all(checks);
  return results.some((result) => result.inStock);
}

export function markBrandsOut(slugs: readonly string[]): () => void {
  for (const slug of slugs) {
    setSupplierStockOut(`mock-primary:${slug}`, true);
    setSupplierStockOut(`mock-secondary:${slug}`, true);
  }
  return () => {
    for (const slug of slugs) {
      setSupplierStockOut(`mock-primary:${slug}`, false);
      setSupplierStockOut(`mock-secondary:${slug}`, false);
    }
  };
}
