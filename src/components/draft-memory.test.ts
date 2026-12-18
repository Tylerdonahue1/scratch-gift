import { describe, expect, it } from "vitest";
import { readStoredDraft } from "@/components/draft-memory";

describe("draft storage", () => {
  it("drops an unversioned draft instead of restoring a broken form", () => {
    const stale = JSON.stringify({ recipientFirstName: "Dave", poolKey: null, amountCents: 5000 });
    expect(readStoredDraft(stale)).toBeNull();
  });

  it("keeps a versioned draft and strips an unknown pool", () => {
    const raw = JSON.stringify({
      version: 2,
      state: { amountCents: 5000, poolKey: "vibes", recipientFirstName: "Dave", addons: ["song", "nope"] },
    });
    expect(readStoredDraft(raw)).toMatchObject({
      amountCents: 5000,
      poolKey: null,
      recipientFirstName: "Dave",
      addons: ["song"],
    });
  });
});
