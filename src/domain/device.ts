import type { GiftStatus } from "@/domain/state-machine";

export type OpenDecision =
  | { type: "revoked" }
  | { type: "unknown" }
  | { type: "too_early"; openAt: Date }
  | { type: "not_openable"; status: GiftStatus }
  | { type: "bind_and_open" }
  | { type: "continue"; status: GiftStatus }
  | { type: "already_opened" };

const CONTINUABLE: readonly GiftStatus[] = ["opened", "revealed", "claiming", "claimed", "failed"];

/**
 * Pure device-lock decision. Opening is a POST; this function does not write.
 * Same device after open is idempotent. A different device sees the sealed already-opened state.
 */
export function decideOpen(input: {
  status: GiftStatus;
  openAt: Date | null;
  now: Date;
  boundDeviceHash: string | null;
  requestDeviceHash: string;
  revoked: boolean;
}): OpenDecision {
  if (input.revoked || input.status === "revoked" || input.status === "refunded") {
    return { type: "revoked" };
  }
  const tooEarly = input.openAt !== null && input.openAt.getTime() > input.now.getTime();
  if (tooEarly && input.status !== "opened" && input.status !== "revealed" && input.status !== "claiming" && input.status !== "claimed") {
    return { type: "too_early", openAt: input.openAt as Date };
  }
  const sameDevice = input.boundDeviceHash !== null && input.boundDeviceHash === input.requestDeviceHash;
  if (CONTINUABLE.includes(input.status)) {
    if (input.boundDeviceHash === null || sameDevice) return { type: "continue", status: input.status };
    return { type: "already_opened" };
  }
  const canOpen = input.status === "ready" || input.status === "delivered" || input.status === "scheduled" || input.status === "paid";
  if (!canOpen) return { type: "not_openable", status: input.status };
  if (input.boundDeviceHash && !sameDevice) return { type: "already_opened" };
  return { type: "bind_and_open" };
}

export function canRebind(status: GiftStatus): boolean {
  return status === "opened" || status === "revealed";
}

export function summarizeUserAgent(userAgent: string): string {
  const agent = userAgent.toLowerCase();
  if (agent.includes("iphone") || agent.includes("ipad")) return "an iPhone";
  if (agent.includes("android")) return "an Android phone";
  if (agent.includes("mac os")) return "a Mac";
  if (agent.includes("windows")) return "a Windows PC";
  return "another device";
}

export function isInAppBrowser(userAgent: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|TikTok|Line\//i.test(userAgent);
}

export function ipPrefix(address: string | null): string | null {
  if (!address) return null;
  if (address.includes(".")) {
    const parts = address.split(".");
    if (parts.length !== 4) return null;
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  const halves = address.split(":");
  return `${halves.slice(0, 4).join(":")}::/64`;
}
