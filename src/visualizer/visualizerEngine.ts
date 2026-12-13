import type { VisualizerMode } from "../types/player";

export interface VisualizerBar {
  index: number;
  amplitude: number; // 0..1
}

export function generateVisualizerBars(
  barCount: number,
  timeSec: number,
  isPlaying: boolean,
  mode: VisualizerMode,
  energyBoost = 0
): VisualizerBar[] {
  const safeCount = Math.max(8, Math.min(128, Math.floor(barCount)));
  const clampedBoost = Math.max(0, Math.min(0.6, energyBoost));

  const bars: VisualizerBar[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    const norm = safeCount > 1 ? i / (safeCount - 1) : 0;

    if (!isPlaying) {
      const idleWave = 0.08 + 0.04 * Math.sin(norm * Math.PI * 2);
      bars.push({
        index: i,
        amplitude: Number(idleWave.toFixed(3))
      });
      continue;
    }

    let raw = 0.2;
    if (mode === "bars") {
      const waveA = Math.sin(timeSec * 5.2 + i * 0.45) * 0.35 + 0.45;
      const waveB = Math.cos(timeSec * 2.7 - i * 0.25) * 0.2;
      raw = waveA + waveB;
    } else if (mode === "wave") {
      const centerDist = Math.abs(norm - 0.5) * 2;
      const envelope = 1 - centerDist * 0.55;
      raw = (Math.sin(timeSec * 4.4 + norm * Math.PI * 4) * 0.4 + 0.5) * envelope;
    } else if (mode === "pulse") {
      const beat = Math.abs(Math.sin(timeSec * 3.14159));
      const ring = Math.cos(norm * Math.PI * 3 - timeSec * 3);
      raw = 0.22 + beat * 0.52 + ring * 0.14;
    } else {
      // spectrum
      const lowBias = 1 - norm * 0.45;
      const jitter = Math.sin(timeSec * 7.5 + i * 0.9) * 0.28 + 0.48;
      raw = jitter * lowBias + 0.12;
    }

    const withBoost = Math.max(0.06, Math.min(1, raw + clampedBoost * 0.35));
    bars.push({
      index: i,
      amplitude: Number(withBoost.toFixed(3))
    });
  }

  return bars;
}
