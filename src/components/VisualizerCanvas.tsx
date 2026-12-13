import { useEffect, useRef } from "react";
import { generateVisualizerBars } from "../visualizer/visualizerEngine";
import type { VisualizerMode } from "../types/player";

interface VisualizerCanvasProps {
  mode: VisualizerMode;
  isPlaying: boolean;
  positionSec: number;
  energyBoost?: number;
  barCount?: number;
}

export function VisualizerCanvas({
  mode,
  isPlaying,
  positionSec,
  energyBoost = 0,
  barCount = 32
}: VisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const bars = generateVisualizerBars(
      barCount,
      positionSec,
      isPlaying,
      mode,
      energyBoost
    );

    const styles = getComputedStyle(document.documentElement);
    const accent =
      styles.getPropertyValue("--accent-primary").trim() || "#ffffff";
    const muted =
      styles.getPropertyValue("--text-secondary").trim() || "#9ca3af";

    if (mode === "wave") {
      ctx.beginPath();
      bars.forEach((bar, idx) => {
        const x = (idx / Math.max(1, bars.length - 1)) * width;
        const y = height * 0.5 - (bar.amplitude - 0.5) * (height * 0.75);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      return;
    }

    if (mode === "pulse") {
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const maxRadius = Math.min(width, height) * 0.42;
      const avgAmp =
        bars.reduce((acc, b) => acc + b.amplitude, 0) / Math.max(1, bars.length);

      ctx.beginPath();
      ctx.arc(centerX, centerY, maxRadius * (0.35 + avgAmp * 0.65), 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, centerY, maxRadius * (0.2 + avgAmp * 0.4), 0, Math.PI * 2);
      ctx.strokeStyle = muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    }

    const gap = 3;
    const totalGap = gap * Math.max(0, bars.length - 1);
    const barW = Math.max(2, (width - totalGap) / bars.length);

    bars.forEach((bar, idx) => {
      const h = Math.max(4, bar.amplitude * (height - 8));
      const x = idx * (barW + gap);
      const y = height - h;
      ctx.fillStyle = mode === "spectrum" && idx % 2 === 1 ? muted : accent;
      ctx.fillRect(x, y, barW, h);
    });
  }, [mode, isPlaying, positionSec, energyBoost, barCount]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={84}
      className="visualizer-canvas"
      aria-label={`Visualizer Modus ${mode}`}
    />
  );
}
