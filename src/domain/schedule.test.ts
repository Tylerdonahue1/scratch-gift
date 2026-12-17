import { describe, expect, it } from "vitest";
import { assertFuture, isLastMinuteSeason, resolveZonedTime, upcomingPreset } from "@/domain/schedule";

describe("scheduling", () => {
  it("resolves the spring-forward gap and the fall-back repeat", () => {
    const gap = resolveZonedTime({ year: 2026, month: 3, day: 8, hour: 2, minute: 30, zone: "America/New_York" });
    expect(gap.toISOString()).toBe("2026-03-08T07:30:00.000Z");
    const fold = resolveZonedTime({ year: 2026, month: 11, day: 1, hour: 1, minute: 30, zone: "America/New_York" });
    expect(fold.toISOString()).toBe("2026-11-01T06:30:00.000Z");
  });

  it("picks upcoming holiday mornings in the recipient zone", () => {
    const now = new Date("2026-12-17T20:00:00.000Z");
    expect(upcomingPreset("christmas", "America/Los_Angeles", now)?.toISOString()).toBe("2026-12-25T16:00:00.000Z");
    expect(upcomingPreset("valentine", "America/Los_Angeles", now)?.toISOString()).toBe("2027-02-14T16:00:00.000Z");
    expect(upcomingPreset("new_year", "America/Los_Angeles", now)?.toISOString()).toBe("2027-01-01T16:00:00.000Z");
    expect(upcomingPreset("birthday", "America/New_York", now, { month: 6, day: 15 })?.toISOString()).toBe("2027-06-15T13:00:00.000Z");
    expect(upcomingPreset("now", "America/Los_Angeles", now)).toBeNull();
    expect(() => assertFuture(new Date("2026-12-01T00:00:00.000Z"), now)).toThrow(/past_time/);
  });

  it("turns on the last-minute landing after Dec 24 at 6pm local", () => {
    expect(isLastMinuteSeason(new Date("2026-12-25T01:59:00.000Z"), "America/Los_Angeles")).toBe(false);
    expect(isLastMinuteSeason(new Date("2026-12-25T02:00:00.000Z"), "America/Los_Angeles")).toBe(true);
    expect(isLastMinuteSeason(new Date("2026-12-26T07:00:00.000Z"), "America/Los_Angeles")).toBe(true);
    expect(isLastMinuteSeason(new Date("2026-12-26T08:00:00.000Z"), "America/Los_Angeles")).toBe(false);
  });
});
