import { createHash } from "node:crypto";
import { BRANDS, howToUse } from "@/config/catalog";
import { JOKES } from "@/config/jokes";
import { PRICE_VERSION } from "@/config/pricing";
import type { Sql } from "@/db/sql";

function stableId(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export async function seed(sql: Sql): Promise<void> {
  const existing = await sql.query<{ count: string }>("select count(*)::text as count from catalog_brands");
  if (Number(existing[0]?.count ?? 0) > 0) return;

  for (const brand of BRANDS) {
    const id = stableId(`brand:${brand.slug}`);
    await sql.query(
      `insert into catalog_brands
        (id, slug, display_name, pools, enabled, min_amount, max_amount, allowed_amounts, how_to_template, text_tile_style)
       values ($1, $2, $3, $4, true, 2500, 10000, $5, $6, $7::jsonb)`,
      [
        id,
        brand.slug,
        brand.displayName,
        brand.pools,
        [2500, 5000, 10000],
        howToUse(brand.displayName),
        JSON.stringify({ background: brand.tileBackground, color: brand.tileColor }),
      ],
    );
    for (const supplier of ["primary", "secondary"] as const) {
      await sql.query(
        `insert into catalog_products
          (id, brand_id, supplier, supplier_product_ref, country, denominations, in_stock, cost_bps_over_face, refreshed_at)
         values ($1, $2, 'mock', $3, 'US', $4::jsonb, true, 0, now())`,
        [
          stableId(`product:${supplier}:${brand.slug}`),
          id,
          `mock-${supplier}:${brand.slug}`,
          JSON.stringify([2500, 5000, 10000]),
        ],
      );
    }
  }

  for (const [index, text] of JOKES.entries()) {
    await sql.query("insert into jokes (id, text, tone, active) values ($1, $2, 'gag', true)", [
      stableId(`joke:${index}`),
      text,
    ]);
  }

  const flags: Record<string, unknown> = {
    pause_claims: false,
    pause_renders: false,
    pause_orders: false,
    price_version: PRICE_VERSION,
  };
  for (const [key, value] of Object.entries(flags)) {
    await sql.query(
      `insert into config_kv (key, value) values ($1, $2::jsonb)
       on conflict (key) do nothing`,
      [key, JSON.stringify(value)],
    );
  }
}
