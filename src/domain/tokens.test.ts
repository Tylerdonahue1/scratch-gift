import { describe, expect, it } from "vitest";
import { giftLink, hashToken, referralCodeFromId, tokenHashesEqual, generateToken } from "@/domain/tokens";

describe("tokens", () => {
  it("builds a 22 character base62 token and stores only a hash", () => {
    const token = generateToken();
    expect(token).toMatch(/^[0-9A-Za-z]{22}$/);
    const hash = hashToken(token);
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain(token);
    expect(tokenHashesEqual(hash, hashToken(token))).toBe(true);
    const other = generateToken();
    expect(tokenHashesEqual(hash, hashToken(other))).toBe(false);
    expect(generateToken()).not.toBe(generateToken());
  });

  it("formats the public gift link", () => {
    expect(giftLink("https://scratch.link/", "abc")).toBe("https://scratch.link/g/abc");
    expect(referralCodeFromId("gift-1")).toMatch(/^[0-9A-Za-z]{8}$/);
  });
});
