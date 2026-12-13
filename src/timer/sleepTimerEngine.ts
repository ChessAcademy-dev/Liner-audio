import type { SleepTimerState } from "../types/player";

export const SLEEP_TIMER_PRESETS_MIN = [10, 15, 30, 45, 60, 90] as const;

export function createIdleSleepTimerState(): SleepTimerState {
  return {
    active: false,
    remainingSec: 0,
    endOfTrackOnly: false,
    fadeOutEnabled: true
  };
}

export function startSleepTimerMinutes(
  minutes: number,
  options?: { endOfTrackOnly?: boolean; fadeOutEnabled?: boolean }
): SleepTimerState {
  const safeMinutes = Math.max(1, Math.min(360, Math.round(minutes)));
  return {
    active: true,
    remainingSec: safeMinutes * 60,
    endOfTrackOnly: Boolean(options?.endOfTrackOnly),
    fadeOutEnabled: options?.fadeOutEnabled ?? true
  };
}

export function startEndOfTrackSleepTimer(
  trackRemainingSec: number,
  fadeOutEnabled = true
): SleepTimerState {
  const safeSec = Math.max(1, Math.floor(trackRemainingSec));
  return {
    active: true,
    remainingSec: safeSec,
    endOfTrackOnly: true,
    fadeOutEnabled
  };
}

export function tickSleepTimer(
  state: SleepTimerState,
  elapsedSec = 1
): { nextState: SleepTimerState; expired: boolean; fadeMultiplier: number } {
  if (!state.active) {
    return { nextState: state, expired: false, fadeMultiplier: 1 };
  }

  const delta = Math.max(0, elapsedSec);
  const nextRemaining = Math.max(0, state.remainingSec - delta);

  let fadeMultiplier = 1;
  if (state.fadeOutEnabled && nextRemaining <= 15 && nextRemaining > 0) {
    fadeMultiplier = Number(Math.max(0.15, nextRemaining / 15).toFixed(2));
  }

  if (nextRemaining <= 0) {
    return {
      nextState: createIdleSleepTimerState(),
      expired: true,
      fadeMultiplier: 0
    };
  }

  return {
    nextState: {
      ...state,
      remainingSec: nextRemaining
    },
    expired: false,
    fadeMultiplier
  };
}

export function formatRemainingTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
