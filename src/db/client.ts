import path from "node:path";
import { getEnv } from "@/config/env";
import { migrate } from "@/db/migrate";
import { seed } from "@/db/seed";
import { openMemoryDb, openPgliteFile, openPostgres, type Sql } from "@/db/sql";

const globalForDb = globalThis as unknown as { scratchGiftDb?: Promise<Sql> };

async function openAppDatabase(): Promise<Sql> {
  const env = getEnv();
  const sql = env.databaseUrl ? openPostgres(env.databaseUrl) : await openPgliteFile(path.join(env.dataDir, "pglite"));
  await migrate(sql);
  await seed(sql);
  return sql;
}

export function getDb(): Promise<Sql> {
  if (!globalForDb.scratchGiftDb) {
    globalForDb.scratchGiftDb = openAppDatabase().catch((error: unknown) => {
      globalForDb.scratchGiftDb = undefined;
      throw error;
    });
  }
  return globalForDb.scratchGiftDb;
}

export async function createTestDatabase(): Promise<Sql> {
  const sql = await openMemoryDb();
  await migrate(sql);
  await seed(sql);
  return sql;
}

export function resetAppDatabaseForTests(): void {
  globalForDb.scratchGiftDb = undefined;
}
