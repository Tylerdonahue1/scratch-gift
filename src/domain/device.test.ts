import { describe, expect, it } from "vitest";
import { canRebind, decideOpen, isInAppBrowser, summarizeUserAgent } from "@/domain/device";

const now = new Date("2026-12-17T18:00:00.000Z");
const device = "device-a";

describe("device lock", () => {
  it("binds the first device and refuses a second one", () => {
    expect(
      decideOpen({ status: "ready", openAt: null, now, boundDeviceHash: null, requestDeviceHash: device, revoked: false }).type,
    ).toBe("bind_and_open");
    expect(
      decideOpen({
        status: "opened",
        openAt: null,
        now,
        boundDeviceHash: "device-a",
        requestDeviceHash: "device-a",
        revoked: false,
      }).type,
    ).toBe("continue");
    expect(
      decideOpen({
        status: "opened",
        openAt: null,
        now,
        boundDeviceHash: "device-a",
        requestDeviceHash: "device-b",
        revoked: false,
      }).type,
    ).toBe("already_opened");
  });

  it("keeps a future gift sealed and a revoked gift cancelled", () => {
    const early = decideOpen({
      status: "scheduled",
      openAt: new Date("2027-02-14T16:00:00.000Z"),
      now,
      boundDeviceHash: null,
      requestDeviceHash: device,
      revoked: false,
    });
    expect(early.type).toBe("too_early");
    expect(decideOpen({ status: "revoked", openAt: null, now, boundDeviceHash: null, requestDeviceHash: device, revoked: false }).type).toBe(
      "revoked",
    );
    expect(canRebind("revealed")).toBe(true);
    expect(canRebind("claimed")).toBe(false);
  });

  it("recognizes in-app browsers without changing the buyer path", () => {
    expect(isInAppBrowser("Mozilla/5.0 Instagram 123")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe(false);
    expect(summarizeUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe("an iPhone");
  });
});
