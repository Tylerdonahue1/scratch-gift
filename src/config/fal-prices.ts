/**
 * fal list prices used by the budget guard.
 * Source URL and date are recorded so a human can re-check them.
 * The cents below are rounded up from the add-ons doc. Live billing may differ.
 * [unverified] against fal's current pricing page.
 */
export const FAL_PRICE_SOURCE = "https://fal.ai/models";
export const FAL_PRICES_CHECKED = "2026-12-16";

export type FalUnit = "song" | "second" | "image" | "shot" | "clip";

export interface FalPrice {
  unit: FalUnit;
  cents: number;
  note: string;
}

export const FAL_PRICES: Record<string, FalPrice> = {
  "fal-ai/minimax-music/v2.6": { unit: "song", cents: 15, note: "MiniMax Music 2.6, about $0.15 a song" },
  "fal-ai/minimax-music/v2": { unit: "song", cents: 3, note: "MiniMax Music 2.0 fallback, about $0.03" },
  "fal-ai/bytedance/omnihuman/v2": { unit: "second", cents: 11, note: "OmniHuman v2, $0.105/s rounded up" },
  "fal-ai/bytedance/omnihuman/v1.5": { unit: "second", cents: 14, note: "OmniHuman v1.5 fallback, about $0.14/s" },
  "fal-ai/kling-video/v3/image-to-video": { unit: "clip", cents: 84, note: "Kling v3 10s image-to-video, about $0.84" },
  "fal-ai/kling-video/personalized-shot": { unit: "shot", cents: 42, note: "Personalized trailer shot, about $0.42" },
  "fal-ai/flux-pro/kontext": { unit: "image", cents: 4, note: "Card art / character still, about $0.04" },
};

export function estimateFalCents(model: string, units: number): number {
  const price = FAL_PRICES[model];
  if (!price) {
    throw new Error(`Unknown fal model: ${model}`);
  }
  if (!Number.isInteger(units) || units < 1) {
    throw new Error("fal units must be a positive integer");
  }
  return price.cents * units;
}
