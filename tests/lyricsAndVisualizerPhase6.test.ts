import { describe, expect, it } from "vitest";
import {
  computeLineProgress,
  findActiveLyricIndex,
  parseLyricsContent
} from "../src/lyrics/lrcParser";
import { generateVisualizerBars } from "../src/visualizer/visualizerEngine";

describe("Phase 6 – LRC-Parsing, Karaoke-Fortschritt & Visualizer", () => {
  it("parst LRC-Zeitstempel, findet aktive Zeile und berechnet Fortschritt", () => {
    const lrc = [
      "[00:10.00] Erste Zeile",
      "[00:20.00] Zweite Zeile",
      "[00:30.00] Dritte Zeile"
    ].join("\n");

    const parsed = parseLyricsContent(lrc, "First line\nSecond line\nThird line");
    expect(parsed.isSynced).toBe(true);
    expect(parsed.lines).toHaveLength(3);
    expect(parsed.lines[0].translation).toBe("First line");

    expect(findActiveLyricIndex(parsed.lines, 9)).toBe(-1);
    expect(findActiveLyricIndex(parsed.lines, 15)).toBe(0);
    expect(findActiveLyricIndex(parsed.lines, 20)).toBe(1);

    const progress = computeLineProgress(parsed.lines, 1, 25, 60, 0);
    expect(progress).toBeCloseTo(0.5, 1);
  });

  it("erzeugt Visualizer-Balken für verschiedene Modi", () => {
    const bars = generateVisualizerBars(24, 2.5, true, "bars", 0.2);
    expect(bars).toHaveLength(24);
    for (const b of bars) {
      expect(b.amplitude).toBeGreaterThanOrEqual(0);
      expect(b.amplitude).toBeLessThanOrEqual(1);
    }

    const paused = generateVisualizerBars(16, 2.5, false, "wave", 0);
    expect(paused[0].amplitude).toBeLessThan(0.2);
  });
});
