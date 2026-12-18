import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export function encryptString(plain: string, key: Buffer, keyVersion: number): { ciphertext: string; keyVersion: number } {
  if (key.length !== 32) throw new Error("encryption key must be 32 bytes");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { ciphertext: Buffer.concat([iv, tag, encrypted]).toString("base64"), keyVersion };
}

export function decryptString(ciphertext: string, key: Buffer): string {
  if (key.length !== 32) throw new Error("encryption key must be 32 bytes");
  const payload = Buffer.from(ciphertext, "base64");
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const encrypted = payload.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export function claimKeyForGift(giftId: string, secret: Buffer): string {
  return createHmac("sha256", secret).update(`claim:${giftId}`).digest("hex");
}

export function last4(value: string): string {
  const compact = value.replace(/[^A-Za-z0-9]/g, "");
  return compact.slice(-4);
}
