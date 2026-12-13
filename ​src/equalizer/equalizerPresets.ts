import type { EqualizerPresetId, EqualizerState } from "../types/player";

export const EQ_BAND_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;

export const EQUALIZER_PRESETS: Record<
  Exclude<EqualizerPresetId, "custom">,
  number[]
> = {
  "hi-fi": [1, 0.5, 0, 0.5, 1.5],
  clarity: [-1, 0, 2, 3.5, 2.5],
  warmth: [3, 2, 0.5, -0.5, -1],
  smooth: [1, 1, -0.5, -1, -1.5],
  night: [2, 1, -1, -1.5, -2.5],
  "bass-boost": [6, 4, 1, -0.5, 0]
};

export function createDefaultEqualizerState(): EqualizerState {
  return {
    enabled: false,
    preset: "hi-fi",
    bandsDb: [...EQUALIZER_PRESETS["hi-fi"]]
  };
}

export function applyEqualizerPreset(
  state: EqualizerState,
  preset: EqualizerPresetId
): EqualizerState {
  if (preset === "custom") {
    return {
      ...state,
      preset: "custom",
      bandsDb: [...state.bandsDb]
    };
  }
  return {
    ...state,
    preset,
    bandsDb: [...EQUALIZER_PRESETS[preset]]
  };
}

export function setEqualizerBandGain(
  state: EqualizerState,
  bandIndex: number,
  gainDb: number
): EqualizerState {
  if (bandIndex < 0 || bandIndex >= state.bandsDb.length) {
    return state;
  }
  const clamped = Math.max(-12, Math.min(12, Number(gainDb.toFixed(1))));
  const nextBands = [...state.bandsDb];
  nextBands[bandIndex] = clamped;
  return {
    ...state,
    preset: "custom",
    bandsDb: nextBands
  };
}
