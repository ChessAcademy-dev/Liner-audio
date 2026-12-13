import { describe, expect, it } from "vitest";
import {
  createIdleSleepTimerState,
  formatRemainingTimer,
  startSleepTimerMinutes,
  tickSleepTimer
} from "../src/timer/sleepTimerEngine";
import { ACCENT_PALETTES } from "../src/theme/themeManager";

describe("Phase 7 – Sleep-Timer & Theme-Paletten", () => {
  it("zählt Sleep-Timer herunter, blendet am Ende ab und stoppt bei 0", () => {
    const idle = createIdleSleepTimerState();
    expect(idle.active).toBe(false);

    const timer = startSleepTimerMinutes(1, { fadeOutEnabled: true });
    expect(timer.active).toBe(true);
    expect(timer.remainingSec).toBe(60);

    const mid = tickSleepTimer(timer, 50);
    expect(mid.expired).toBe(false);
    expect(mid.nextState.remainingSec).toBe(10);
    expect(mid.fadeMultiplier).toBeLessThan(1);

    const done = tickSleepTimer(mid.nextState, 10);
    expect(done.expired).toBe(true);
    expect(done.nextState.active).toBe(false);
    expect(formatRemainingTimer(125)).toBe("02:05");
  });

  it("stellt gültige Akzentfarben bereit", () => {
    expect(ACCENT_PALETTES.length).toBeGreaterThanOrEqual(5);
    expect(ACCENT_PALETTES.some((p) => p.id === "cobalt")).toBe(true);
  });
});
