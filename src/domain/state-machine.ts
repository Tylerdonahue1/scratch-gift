export const GIFT_STATUSES = [
  "paid",
  "risk_hold",
  "scheduled",
  "ready",
  "delivered",
  "opened",
  "revealed",
  "claiming",
  "claimed",
  "failed",
  "refunded",
  "revoked",
] as const;

export type GiftStatus = (typeof GIFT_STATUSES)[number];

export const PRE_OPEN_STATUSES: readonly GiftStatus[] = [
  "paid",
  "risk_hold",
  "scheduled",
  "ready",
  "delivered",
];

/**
 * Legal edges. Anything absent throws.
 * opened is reachable from ready and from scheduled (once open_at has passed).
 * revoke and refund reach every pre-open status, plus failed -> refunded.
 * claiming -> claiming is the second-tap no-op.
 */
export const TRANSITIONS: Record<GiftStatus, readonly GiftStatus[]> = {
  paid: ["scheduled", "ready", "risk_hold", "revoked", "refunded"],
  risk_hold: ["ready", "scheduled", "refunded"],
  scheduled: ["ready", "delivered", "opened", "revoked", "refunded"],
  ready: ["delivered", "opened", "revoked", "refunded"],
  delivered: ["opened", "revoked", "refunded"],
  opened: ["revealed"],
  revealed: ["claiming"],
  claiming: ["claimed", "failed", "claiming"],
  failed: ["claimed", "refunded"],
  claimed: [],
  refunded: [],
  revoked: [],
};

export function isGiftStatus(value: string): value is GiftStatus {
  return (GIFT_STATUSES as readonly string[]).includes(value);
}

export function isLegalTransition(from: GiftStatus, to: GiftStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertLegalTransition(from: GiftStatus, to: GiftStatus): void {
  if (!isLegalTransition(from, to)) {
    throw new Error(`Illegal gift transition ${from} -> ${to}`);
  }
}

export interface TransitionGuard {
  now: Date;
  openAt: Date | null;
}

/** Time guards on top of the legal table. Non-time edges stay legal. */
export function guardAllows(from: GiftStatus, to: GiftStatus, guard: TransitionGuard): boolean {
  const openAt = guard.openAt;
  const future = openAt !== null && openAt.getTime() > guard.now.getTime();
  if (from === "paid" && to === "scheduled") return future;
  if (from === "paid" && to === "ready") return !future;
  if (from === "risk_hold" && to === "scheduled") return future;
  if (from === "risk_hold" && to === "ready") return !future;
  if ((from === "scheduled" && (to === "ready" || to === "opened")) || (from === "ready" && to === "opened") || (from === "delivered" && to === "opened")) {
    return !future;
  }
  return true;
}

export function assertTransition(from: GiftStatus, to: GiftStatus, guard: TransitionGuard): void {
  assertLegalTransition(from, to);
  if (!guardAllows(from, to, guard)) {
    throw new Error(`Guard blocked gift transition ${from} -> ${to}`);
  }
}

export function initialStatus(openAt: Date | null, now: Date, riskHold: boolean): GiftStatus {
  if (riskHold) return "risk_hold";
  if (openAt && openAt.getTime() > now.getTime()) return "scheduled";
  return "ready";
}
