import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  exec(text: string): Promise<void>;
  transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

interface Queryable {
  query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
  exec(text: string): Promise<unknown>;
}

function wrapQueryable(db: Queryable, close: () => Promise<void>, transaction: Sql["transaction"]): Sql {
  return {
    async query(text, params = []) {
      const result = await db.query(text, params);
      return result.rows as never;
    },
    async exec(text) {
      await db.exec(text);
    },
    transaction,
    close,
  };
}

export function wrapPglite(db: PGlite): Sql {
  return wrapQueryable(db, () => db.close(), (fn) =>
    db.transaction(async (tx) => {
      let nested!: Sql;
      nested = wrapQueryable(tx as Queryable, async () => undefined, async (inner) => inner(nested));
      return fn(nested);
    }),
  );
}

export async function openMemoryDb(): Promise<Sql> {
  return wrapPglite(new PGlite());
}

export async function openPgliteFile(directory: string): Promise<Sql> {
  mkdirSync(directory, { recursive: true });
  return wrapPglite(new PGlite(directory));
}

export function openPostgres(databaseUrl: string): Sql {
  const client = postgres(databaseUrl, {
    max: 8,
    ssl: databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1") ? undefined : "require",
  });
  const wrap = (run: postgres.Sql): Sql => ({
    async query(text, params = []) {
      return run.unsafe(text, params as never[]) as Promise<never>;
    },
    async exec(text) {
      await run.unsafe(text);
    },
    async transaction(fn) {
      return run.begin(async (tx) => fn(wrap(tx))) as Promise<never>;
    },
    async close() {
      await client.end({ timeout: 5 });
    },
  });
  return wrap(client);
}
