export const SCRATCH_THRESHOLD = 0.58;

export interface StrokePoint {
  t: number;
  x: number;
  y: number;
}

export interface ScratchGrid {
  cols: number;
  rows: number;
  cleared: Uint8Array;
}

export function createScratchGrid(cols = 40, rows = 70): ScratchGrid {
  return { cols, rows, cleared: new Uint8Array(cols * rows) };
}

/** Mark an ellipse of cells. x and y are 0–1 across the card. radius is a fraction of width. */
export function applyBrush(grid: ScratchGrid, x: number, y: number, radius: number): void {
  const cx = x * grid.cols;
  const cy = y * grid.rows;
  const rx = Math.max(1, radius * grid.cols);
  const ry = Math.max(1, radius * grid.rows);
  const minCol = Math.max(0, Math.floor(cx - rx));
  const maxCol = Math.min(grid.cols - 1, Math.ceil(cx + rx));
  const minRow = Math.max(0, Math.floor(cy - ry));
  const maxRow = Math.min(grid.rows - 1, Math.ceil(cy + ry));
  for (let row = minRow; row <= maxRow; row += 1) {
    for (let col = minCol; col <= maxCol; col += 1) {
      const dx = (col + 0.5 - cx) / rx;
      const dy = (row + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) grid.cleared[row * grid.cols + col] = 1;
    }
  }
}

export function clearedRatio(grid: ScratchGrid): number {
  let count = 0;
  for (const cell of grid.cleared) count += cell;
  return count / grid.cleared.length;
}

export function isRevealed(grid: ScratchGrid, threshold = SCRATCH_THRESHOLD): boolean {
  return clearedRatio(grid) >= threshold;
}

/** Keep the log short enough to store and replay. */
export function compactStrokes(points: readonly StrokePoint[], limit = 400): StrokePoint[] {
  if (points.length <= limit) return points.map((point) => ({ ...point }));
  const step = points.length / limit;
  const kept: StrokePoint[] = [];
  for (let index = 0; index < limit; index += 1) {
    const point = points[Math.floor(index * step)];
    if (point) kept.push({ ...point });
  }
  return kept;
}
