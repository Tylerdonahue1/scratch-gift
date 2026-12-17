import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Sql } from "@/db/sql";

export async function migrate(sql: Sql, directory = path.join(process.cwd(), "supabase/migrations")): Promise<string[]> {
  await sql.exec(`
    create table if not exists schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    )
  `);
  const applied = await sql.query<{ id: string }>("select id from schema_migrations");
  const seen = new Set(applied.map((row) => row.id));
  const files = readdirSync(/*turbopackIgnore: true*/ directory)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const ran: string[] = [];
  for (const file of files) {
    if (seen.has(file)) continue;
    const script = readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ directory, file), "utf8");
    await sql.transaction(async (tx) => {
      await tx.exec(script);
      await tx.query("insert into schema_migrations (id) values ($1)", [file]);
    });
    ran.push(file);
  }
  return ran;
}
