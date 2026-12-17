import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/config/env";

function root(): string {
  return path.join(getEnv().dataDir, "private");
}

export async function writePrivate(key: string, body: string): Promise<string> {
  const safe = key.replace(/[^a-zA-Z0-9/_-]/g, "");
  const file = path.join(root(), safe);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body, { mode: 0o600 });
  return safe;
}

export async function readPrivate(key: string): Promise<string | null> {
  const safe = key.replace(/[^a-zA-Z0-9/_-]/g, "");
  try {
    return await readFile(path.join(root(), safe), "utf8");
  } catch {
    return null;
  }
}
