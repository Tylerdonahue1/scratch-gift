import { describe, expect, it, vi } from "vitest";
import { decryptString, encryptString } from "@/domain/crypto";
import { logInfo, redactValue } from "@/domain/redact";

describe("redaction and card encryption", () => {
  it("removes codes, pins, tokens, and emails from log fields", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    logInfo("issued MOCK-ABCD-EFGH", {
      code: "MOCK-ABCD-EFGH",
      pin: "4471",
      token: "abcdefghijklmnopqrstuv",
      buyerEmail: "tyler@example.com",
      status: "claimed",
    });
    const line = String(spy.mock.calls[0]?.[0]);
    expect(line).not.toContain("MOCK-ABCD-EFGH");
    expect(line).not.toContain("4471");
    expect(line).not.toContain("abcdefghijklmnopqrstuv");
    expect(line).not.toContain("tyler@");
    expect(line).toContain("claimed");
    expect(line).toContain("t***@example.com");
    spy.mockRestore();
    expect(redactValue({ nested: { card: "4111" } })).toEqual({ nested: { card: "[redacted]" } });
  });

  it("round-trips a code without putting it in the ciphertext as plaintext", () => {
    const key = Buffer.alloc(32, 7);
    const secret = "MOCK-WXYZ-1234";
    const encrypted = encryptString(secret, key, 1);
    expect(encrypted.ciphertext).not.toContain("MOCK");
    expect(decryptString(encrypted.ciphertext, key)).toBe(secret);
    expect(encrypted.keyVersion).toBe(1);
  });
});
