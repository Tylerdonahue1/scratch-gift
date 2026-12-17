import { describe, expect, it } from "vitest";
import { drawBrand, eligibleBrands, type DrawableBrand } from "@/domain/draw";

const brands: DrawableBrand[] = [
  { id: "1", slug: "chipotle", pools: ["foodie"], allowedAmounts: [2500, 5000, 10000], inStock: true, weight: 1 },
  { id: "2", slug: "starbucks", pools: ["foodie"], allowedAmounts: [2500, 5000, 10000], inStock: true, weight: 1 },
  { id: "3", slug: "nike", pools: ["treat"], allowedAmounts: [5000], inStock: true, weight: 3 },
  { id: "4", slug: "steam", pools: ["gamer"], allowedAmounts: [2500, 5000], inStock: false, weight: 1 },
];

describe("brand draw", () => {
  it("respects the pool, the amount, stock, and exclusions", () => {
    const foodie = eligibleBrands(brands, "foodie", 5000, ["starbucks"]);
    expect(foodie.map((brand) => brand.slug)).toEqual(["chipotle"]);
    expect(eligibleBrands(brands, "surprise", 10000, []).map((brand) => brand.slug)).toEqual(["chipotle", "starbucks"]);
    expect(eligibleBrands(brands, "gamer", 5000, [])).toEqual([]);
    const drawn = drawBrand(brands, "foodie", 5000, ["starbucks"], () => 0);
    expect(drawn.slug).toBe("chipotle");
    expect(() => drawBrand(brands, "foodie", 5000, ["chipotle", "starbucks"], () => 0)).toThrow(/no_eligible_brand/);
  });

  it("uses weights", () => {
    const heavy = drawBrand(
      [
        { id: "a", slug: "a", pools: ["treat"], allowedAmounts: [5000], inStock: true, weight: 1 },
        { id: "b", slug: "b", pools: ["treat"], allowedAmounts: [5000], inStock: true, weight: 9 },
      ],
      "treat",
      5000,
      [],
      () => 0.5,
    );
    expect(heavy.slug).toBe("b");
  });
});
