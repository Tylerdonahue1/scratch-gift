import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** 22 base62 characters, about 131 bits, rejection-sampled so the distribution is unbiased. */
export function generateToken(byteSource: (size: number) => Buffer = randomBytes): string {
  let token = "";
  while (token.length < 22) {
    const bytes = byteSource(32);
    for (const byte of bytes) {
      if (byte < 248) {
        token += ALPHABET[byte % 62];
        if (token.length === 22) break;
      }
    }
  }
  return token;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenHashesEqual(leftHex: string, rightHex: string): boolean {
  const left = Buffer.from(leftHex, "hex");
  const right = Buffer.from(rightHex, "hex");
  if (left.length === 0 || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function giftLink(baseUrl: string, token: string): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}/g/${token}`;
}

export function referralCodeFromId(giftId: string): string {
  const digest = createHash("sha256").update(`referral:${giftId}`).digest();
  let code = "";
  for (let index = 0; index < 8; index += 1) {
    code += ALPHABET[digest[index]! % 62];
  }
  return code;
}
