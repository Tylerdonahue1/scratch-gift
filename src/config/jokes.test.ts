import { describe, expect, it } from "vitest";
import { BRANDS, POOLS } from "@/config/catalog";
import { JOKES } from "@/config/jokes";
import { estimateFalCents } from "@/config/fal-prices";

const BANNED = [/you lose/i, /better luck/i, /worthless/i, /jackpot/i, /lottery/i, /nothing for you/i, /every card wins/i];

describe("seed copy", () => {
  it("has 200 unique family-friendly fake-out lines and 36 brands", () => {
    expect(new Set(JOKES).size).toBe(200);
    expect(JOKES).toHaveLength(200);
    for (const joke of JOKES) {
      expect(joke.length).toBeGreaterThan(8);
      for (const pattern of BANNED) expect(joke).not.toMatch(pattern);
    }
    expect(BRANDS).toHaveLength(36);
    expect(POOLS.map((pool) => pool.key)).toContain("surprise");
  });

  it("keeps sample fal estimates under the per-job cap", () => {
    expect(estimateFalCents("fal-ai/minimax-music/v2.6", 1)).toBe(15);
    expect(estimateFalCents("fal-ai/bytedance/omnihuman/v2", 8)).toBeLessThanOrEqual(200);
    expect(estimateFalCents("fal-ai/kling-video/v3/image-to-video", 1)).toBe(84);
    expect(estimateFalCents("fal-ai/bytedance/omnihuman/v2", 20)).toBeGreaterThan(200);
  });
});
