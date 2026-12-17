import { describe, expect, it } from "vitest";
import { applyBrush, clearedRatio, compactStrokes, createScratchGrid, isRevealed } from "@/domain/scratch";

describe("scratch grid", () => {
  it("stays sealed after one small brush and reveals after a full sweep", () => {
    const grid = createScratchGrid(20, 30);
    applyBrush(grid, 0.5, 0.5, 0.05);
    expect(isRevealed(grid)).toBe(false);
    for (let y = 0; y <= 10; y += 1) {
      for (let x = 0; x <= 10; x += 1) {
        applyBrush(grid, x / 10, y / 10, 0.18);
      }
    }
    expect(clearedRatio(grid)).toBeGreaterThan(0.58);
    expect(isRevealed(grid)).toBe(true);
  });

  it("compacts a long stroke log", () => {
    const points = Array.from({ length: 800 }, (_, index) => ({ t: index, x: index / 800, y: 0.2 }));
    expect(compactStrokes(points)).toHaveLength(400);
  });
});
