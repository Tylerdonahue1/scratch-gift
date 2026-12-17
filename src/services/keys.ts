import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getEnv } from "@/config/env";

let testKey: Buffer | null = null;

export function setCodeKeyForTests(key: Buffer | null): void {
  testKey = key;
}

/** 32-byte AES key. Tests inject one. Local dev stores a generated key outside git. */
export function codeKey(): Buffer {
  if (testKey) return testKey;
  const configured = getEnv().codeEncryptionKey;
  if (configured) {
    const key = Buffer.from(configured, "base64");
    if (key.length !== 32) throw new Error("CODE_ENCRYPTION_KEY must decode to 32 bytes");
    return key;
  }
  const directory = getEnv().dataDir;
  const file = path.join(directory, "dev-code.key");
  try {
    const existing = readFileSync(file);
    if (existing.length === 32) return existing;
  } catch {
    // Generate below.
  }
  mkdirSync(directory, { recursive: true });
  const key = randomBytes(32);
  writeFileSync(file, key, { mode: 0o600 });
  return key;
}
