"use client";

import { useEffect, useRef } from "react";
import { applyBrush, clearedRatio, createScratchGrid, type StrokePoint } from "@/domain/scratch";

export function coverPoints(): StrokePoint[] {
  const points: StrokePoint[] = [];
  let t = 0;
  for (let y = 0.02; y <= 0.98; y += 0.06) {
    for (let x = 0.02; x <= 0.98; x += 0.07) {
      points.push({ t, x, y });
      t += 12;
    }
  }
  return points;
}

export function ScratchSurface({
  onPoints,
  onReveal,
  testId = "scratch-canvas",
}: {
  onPoints?: (points: StrokePoint[]) => void;
  onReveal?: () => void;
  testId?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef(createScratchGrid());
  const batchRef = useRef<StrokePoint[]>([]);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width));
    canvas.height = Math.max(1, Math.floor(rect.height));
    const context = canvas.getContext("2d");
    if (!context) return;
    const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#ff5a36");
    gradient.addColorStop(0.35, "#ffc27a");
    gradient.addColorStop(0.62, "#f5eee3");
    gradient.addColorStop(1, "#16131c");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  function paint(point: StrokePoint) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.ellipse(point.x * canvas.width, point.y * canvas.height, canvas.width * 0.08, canvas.height * 0.05, 0, 0, Math.PI * 2);
    context.fill();
    applyBrush(gridRef.current, point.x, point.y, 0.08);
    batchRef.current.push(point);
    if (clearedRatio(gridRef.current) >= 0.58) onReveal?.();
  }

  function at(event: React.PointerEvent<HTMLCanvasElement>): StrokePoint {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      t: event.timeStamp,
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  }

  return (
    <canvas
      ref={canvasRef}
      data-testid={testId}
      aria-label="Scratch the foil"
      onPointerDown={(event) => {
        drawing.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        paint(at(event));
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        paint(at(event));
      }}
      onPointerUp={() => {
        drawing.current = false;
        const batch = batchRef.current.splice(0);
        if (batch.length > 0) onPoints?.(batch);
      }}
    />
  );
}
