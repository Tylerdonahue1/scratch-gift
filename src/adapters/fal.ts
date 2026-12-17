import { getEnv } from "@/config/env";
import type { RenderResult } from "@/adapters/types";

/**
 * Live fal submit. Runs only when render mode is live and both FAL_LIVE and FAL_KEY are set.
 * Callers must reserveSpend first and stay under the cap.
 */
export async function submitFal(model: string): Promise<RenderResult> {
  const env = getEnv();
  if (!env.falLive || !env.falKey || env.renderMode !== "live") {
    throw new Error("fal_live_disabled");
  }
  const response = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: {
      authorization: `Key ${env.falKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ prompt: "Scratch Gift mock-safe placeholder" }),
  });
  if (!response.ok) return { ok: false, retryable: true, reason: "fal_http" };
  return {
    ok: true,
    retryable: false,
    output: { label: "fal", mime: "video/mp4", path: "/mock/clip.mp4" },
  };
}
