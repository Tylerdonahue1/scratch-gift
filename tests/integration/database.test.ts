import { describe, expect, it } from "vitest";
import { createTestDatabase } from "@/db/client";
import { countTable, reserveSpend, spendSnapshot } from "@/db/repo";

describe("database", () => {
  it("migrates and seeds the catalog and joke library", async () => {
    const sql = await createTestDatabase();
    expect(await countTable(sql, "catalog_brands")).toBe(36);
    expect(await countTable(sql, "jokes")).toBe(200);
    const products = await sql.query<{ count: string }>("select count(*)::text as count from catalog_products");
    expect(Number(products[0]?.count)).toBe(72);
    await sql.close();
  });

  it("lets parallel reserves stop at the cap", async () => {
    const sql = await createTestDatabase();
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        reserveSpend(sql, {
          provider: "fal",
          model: "fal-ai/minimax-music/v2.6",
          jobId: null,
          estCents: 200,
          capCents: 2500,
          perJobCapCents: 200,
          mode: "live",
        }),
      ),
    );
    const accepted = results.filter((result) => result.ok);
    expect(accepted).toHaveLength(12);
    expect(results.filter((result) => !result.ok).every((result) => result.reason === "cap")).toBe(true);
    const snapshot = await spendSnapshot(sql, "fal");
    expect(snapshot.live).toBe(2400);

    const overJob = await reserveSpend(sql, {
      provider: "fal",
      model: "too-big",
      jobId: null,
      estCents: 201,
      capCents: 2500,
      perJobCapCents: 200,
      mode: "live",
    });
    expect(overJob.ok).toBe(false);
    expect(overJob.reason).toBe("per_job_cap");
    await sql.close();
  });
});
