import { describe, expect, it } from "vitest";
import {
  GIFT_STATUSES,
  TRANSITIONS,
  assertLegalTransition,
  assertTransition,
  initialStatus,
  isLegalTransition,
} from "@/domain/state-machine";

describe("gift state machine", () => {
  it("covers every legal edge and rejects every illegal pair", () => {
    for (const from of GIFT_STATUSES) {
      for (const to of GIFT_STATUSES) {
        const legal = TRANSITIONS[from].includes(to);
        expect(isLegalTransition(from, to)).toBe(legal);
        if (legal) {
          expect(() => assertLegalTransition(from, to)).not.toThrow();
        } else {
          expect(() => assertLegalTransition(from, to)).toThrow(/Illegal gift transition/);
        }
      }
    }
  });

  it("lets a scheduled gift open once the time has passed, and not before", () => {
    const future = new Date("2027-02-14T16:00:00.000Z");
    const now = new Date("2026-12-17T18:00:00.000Z");
    const later = new Date("2027-02-14T16:00:01.000Z");
    expect(() => assertTransition("scheduled", "opened", { now, openAt: future })).toThrow(/Guard blocked/);
    expect(() => assertTransition("scheduled", "opened", { now: later, openAt: future })).not.toThrow();
    expect(() => assertTransition("ready", "opened", { now, openAt: null })).not.toThrow();
    expect(initialStatus(future, now, false)).toBe("scheduled");
    expect(initialStatus(null, now, false)).toBe("ready");
    expect(initialStatus(null, now, true)).toBe("risk_hold");
  });

  it("treats a second claim tap as a legal no-op", () => {
    expect(isLegalTransition("claiming", "claiming")).toBe(true);
    expect(isLegalTransition("claimed", "claiming")).toBe(false);
    expect(isLegalTransition("revealed", "failed")).toBe(false);
  });
});
