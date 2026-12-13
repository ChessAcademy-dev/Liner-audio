import type {
  SlowedReverbPresetId,
  SlowedReverbState
} from "../types/player";

export const SLOWED_REVERB_PRESETS: Record<
  Exclude<SlowedReverbPresetId, "custom">,
  Omit<SlowedReverbState, "enabled" | "preset">
> = {
  "light-slowed": {
    playbackRate: 0.9,
    pitchSemitones: 0,
    roomSize: 0.25,
    reverbStrength: 0.2,
    decaySec: 1.4,
    wetDryMix: 0.15,
    antiClipGain: 0.95
  },
  "deep-slowed": {
    playbackRate: 0.78,
    pitchSemitones: -2,
    roomSize: 0.4,
    reverbStrength: 0.35,
    decaySec: 2.1,
    wetDryMix: 0.25,
    antiClipGain: 0.88
  },
  "soft-reverb": {
    playbackRate: 1.0,
    pitchSemitones: 0,
    roomSize: 0.45,
    reverbStrength: 0.4,
    decaySec: 2.4,
    wetDryMix: 0.3,
    antiClipGain: 0.9
  },
  dreamy: {
    playbackRate: 0.86,
    pitchSemitones: -1,
    roomSize: 0.65,
    reverbStrength: 0.6,
    decaySec: 3.4,
    wetDryMix: 0.42,
    antiClipGain: 0.84
  },
  ambient: {
    playbackRate: 0.82,
    pitchSemitones: -1.5,
    roomSize: 0.85,
    reverbStrength: 0.75,
    decaySec: 4.6,
    wetDryMix: 0.55,
    antiClipGain: 0.78
  }
};

export function createDefaultSlowedReverbState(): SlowedReverbState {
  return {
    enabled: false,
    preset: "light-slowed",
    ...SLOWED_REVERB_PRESETS["light-slowed"]
  };
}

export function applySlowedReverbPreset(
  state: SlowedReverbState,
  preset: SlowedReverbPresetId
): SlowedReverbState {
  if (preset === "custom") {
    return {
      ...state,
      preset: "custom"
    };
  }
  return {
    ...state,
    preset,
    ...SLOWED_REVERB_PRESETS[preset]
  };
}

export function updateSlowedReverbParam(
  state: SlowedReverbState,
  patch: Partial<Omit<SlowedReverbState, "enabled" | "preset">>
): SlowedReverbState {
  const nextRate =
    patch.playbackRate !== undefined
      ? Math.max(0.5, Math.min(1.25, patch.playbackRate))
      : state.playbackRate;
  const nextPitch =
    patch.pitchSemitones !== undefined
      ? Math.max(-12, Math.min(12, patch.pitchSemitones))
      : state.pitchSemitones;
  const nextRoom =
    patch.roomSize !== undefined
      ? Math.max(0, Math.min(1, patch.roomSize))
      : state.roomSize;
  const nextStrength =
    patch.reverbStrength !== undefined
      ? Math.max(0, Math.min(1, patch.reverbStrength))
      : state.reverbStrength;
  const nextDecay =
    patch.decaySec !== undefined
      ? Math.max(0.4, Math.min(8.0, patch.decaySec))
      : state.decaySec;
  const nextWetDry =
    patch.wetDryMix !== undefined
      ? Math.max(0, Math.min(1, patch.wetDryMix))
      : state.wetDryMix;

  const estimatedBoost = nextWetDry * nextStrength * 0.35;
  const safeAntiClipGain = Math.max(
    0.5,
    Math.min(1.0, Number((1 - estimatedBoost).toFixed(2)))
  );

  return {
    ...state,
    preset: "custom",
    playbackRate: nextRate,
    pitchSemitones: nextPitch,
    roomSize: nextRoom,
    reverbStrength: nextStrength,
    decaySec: nextDecay,
    wetDryMix: nextWetDry,
    antiClipGain:
      patch.antiClipGain !== undefined
        ? Math.max(0.4, Math.min(1.0, patch.antiClipGain))
        : safeAntiClipGain
  };
}
