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

function paintFoil(context: CanvasRenderingContext2D, width: number, height: number) {
  const base = context.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, "#f7f3ea");
  base.addColorStop(0.18, "#d5e4ff");
  base.addColorStop(0.36, "#f6c6ea");
  base.addColorStop(0.52, "#ffe7a8");
  base.addColorStop(0.7, "#c8f0e4");
  base.addColorStop(0.86, "#f4b7d4");
  base.addColorStop(1, "#efe6ff");
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.35;
  context.lineWidth = 1;
  for (let offset = -height; offset < width + height; offset += 6) {
    context.strokeStyle = offset % 12 === 0 ? "rgba(255,255,255,0.85)" : "rgba(70,50,110,0.28)";
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset + height * 0.42, height);
    context.stroke();
  }
  context.restore();

  const sheen = context.createLinearGradient(0, 0, width, height * 0.8);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.42, "rgba(255,255,255,0.62)");
  sheen.addColorStop(0.55, "rgba(255,255,255,0.05)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = sheen;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 36; index += 1) {
    const x = ((index * 97) % 100) / 100 * width;
    const y = ((index * 53) % 100) / 100 * height;
    context.fillStyle = index % 3 === 0 ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.45)";
    context.beginPath();
    context.arc(x, y, index % 5 === 0 ? 1.7 : 0.7, 0, Math.PI * 2);
    context.fill();
  }

  const vignette = context.createRadialGradient(width / 2, height / 2, width * 0.2, width / 2, height / 2, width * 0.8);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(40,20,60,0.16)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}

export function ScratchSurface({
  onPoints,
  onReveal,
  onProgress,
  testId = "scratch-canvas",
  resetKey = 0,
}: {
  onPoints?: (points: StrokePoint[]) => void;
  onReveal?: () => void;
  onProgress?: (ratio: number) => void;
  testId?: string;
  resetKey?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef(createScratchGrid());
  const batchRef = useRef<StrokePoint[]>([]);
  const drawing = useRef(false);
  const revealed = useRef(false);
  const lastPoint = useRef<StrokePoint | null>(null);
  const progressFrame = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    gridRef.current = createScratchGrid();
    revealed.current = false;
    lastPoint.current = null;
    let frame = 0;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * density));
      canvas.height = Math.max(1, Math.floor(rect.height * density));
      const context = canvas.getContext("2d");
      if (!context) return;
      paintFoil(context, canvas.width, canvas.height);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [resetKey]);

  useEffect(() => {
    return () => document.documentElement.classList.remove("is-scratching");
  }, []);

  function report(ratio: number) {
    if (!onProgress || progressFrame.current) return;
    progressFrame.current = requestAnimationFrame(() => {
      progressFrame.current = 0;
      onProgress(ratio);
    });
  }

  function erase(point: StrokePoint) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const x = point.x * canvas.width;
    const y = point.y * canvas.height;
    const radius = canvas.width * 0.08;
    context.globalCompositeOperation = "destination-out";
    const brush = context.createRadialGradient(x, y, radius * 0.2, x, y, radius);
    brush.addColorStop(0, "rgba(0,0,0,1)");
    brush.addColorStop(0.72, "rgba(0,0,0,0.92)");
    brush.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = brush;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = "source-over";
    applyBrush(gridRef.current, point.x, point.y, 0.08);
    const ratio = clearedRatio(gridRef.current);
    report(ratio);
    if (!revealed.current && ratio >= 0.58) {
      revealed.current = true;
      onReveal?.();
    }
  }

  function strokeTo(point: StrokePoint) {
    const previous = lastPoint.current;
    if (!previous) {
      erase(point);
      lastPoint.current = point;
      return;
    }
    const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
    const steps = Math.max(1, Math.ceil(distance / 0.02));
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      erase({
        t: previous.t + (point.t - previous.t) * t,
        x: previous.x + (point.x - previous.x) * t,
        y: previous.y + (point.y - previous.y) * t,
      });
    }
    lastPoint.current = point;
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
      style={{ touchAction: "none" }}
      onPointerDown={(event) => {
        drawing.current = true;
        document.documentElement.classList.add("is-scratching");
        event.currentTarget.setPointerCapture(event.pointerId);
        const point = at(event);
        batchRef.current.push(point);
        strokeTo(point);
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        const point = at(event);
        batchRef.current.push(point);
        strokeTo(point);
      }}
      onPointerUp={() => {
        drawing.current = false;
        lastPoint.current = null;
        document.documentElement.classList.remove("is-scratching");
        const batch = batchRef.current.splice(0);
        if (batch.length > 0) onPoints?.(batch);
      }}
      onPointerCancel={() => {
        drawing.current = false;
        lastPoint.current = null;
        document.documentElement.classList.remove("is-scratching");
      }}
    />
  );
}
