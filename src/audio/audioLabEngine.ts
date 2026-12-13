import type {
  AudioLabPresetId,
  AudioLabState,
  EffectiveAudioConfig,
  EqualizerState,
  PerTrackTuning,
  SlowedReverbState
} from "../types/player";

export const AUDIO_LAB_PRESETS: Record<
  Exclude<AudioLabPresetId, "custom">,
  Omit<AudioLabState, "preset">
> = {
  balanced: {
    stereoWidthEnabled: false,
    stereoWidth: 1.0,
    balanceEnabled: false,
    balance: 0,
    bassEnhancementEnabled: false,
    bassEnhancement: 0,
    compressionEnabled: true,
    compressionThresholdDb: -16,
    compressionRatio: 3,
    limiterEnabled: true,
    limiterCeilingDb: -0.5,
    loudnessNormEnabled: true,
    targetLoudnessDb: -14
  },
  wide: {
    stereoWidthEnabled: true,
    stereoWidth: 1.35,
    balanceEnabled: false,
    balance: 0,
    bassEnhancementEnabled: false,
    bassEnhancement: 0.15,
    compressionEnabled: true,
    compressionThresholdDb: -18,
    compressionRatio: 2.5,
    limiterEnabled: true,
    limiterCeilingDb: -0.5,
    loudnessNormEnabled: true,
    targetLoudnessDb: -14
  },
  "deep-bass": {
    stereoWidthEnabled: false,
    stereoWidth: 1.0,
    balanceEnabled: false,
    balance: 0,
    bassEnhancementEnabled: true,
    bassEnhancement: 0.65,
    compressionEnabled: true,
    compressionThresholdDb: -14,
    compressionRatio: 4,
    limiterEnabled: true,
    limiterCeilingDb: -1.0,
    loudnessNormEnabled: true,
    targetLoudnessDb: -14
  },
  soft: {
    stereoWidthEnabled: true,
    stereoWidth: 1.1,
    balanceEnabled: false,
    balance: 0,
    bassEnhancementEnabled: false,
    bassEnhancement: 0,
    compressionEnabled: true,
    compressionThresholdDb: -20,
    compressionRatio: 2,
    limiterEnabled: true,
    limiterCeilingDb: -1.0,
    loudnessNormEnabled: true,
    targetLoudnessDb: -16
  },
  night: {
    stereoWidthEnabled: false,
    stereoWidth: 0.9,
    balanceEnabled: false,
    balance: 0,
    bassEnhancementEnabled: false,
    bassEnhancement: 0.1,
    compressionEnabled: true,
    compressionThresholdDb: -22,
    compressionRatio: 5,
    limiterEnabled: true,
    limiterCeilingDb: -1.5,
    loudnessNormEnabled: true,
    targetLoudnessDb: -16
  }
};

export function createDefaultAudioLabState(): AudioLabState {
  return {
    preset: "balanced",
    ...AUDIO_LAB_PRESETS.balanced
  };
}

export function applyAudioLabPreset(
  preset: AudioLabPresetId,
  current: AudioLabState
): AudioLabState {
  if (preset === "custom") {
    return { ...current, preset: "custom" };
  }
  return {
    preset,
    ...AUDIO_LAB_PRESETS[preset]
  };
}

export function resolveEffectiveAudioConfig(
  globalEq: EqualizerState,
  globalSlowedReverb: SlowedReverbState,
  globalAudioLab: AudioLabState,
  trackId: string | null,
  perTrackMap: Record<string, PerTrackTuning>
): EffectiveAudioConfig {
  const tuning = trackId ? perTrackMap[trackId] : undefined;

  const equalizer: EqualizerState = tuning?.equalizer
    ? {
        ...tuning.equalizer,
        bandsDb: [...tuning.equalizer.bandsDb]
      }
    : {
        ...globalEq,
        bandsDb: [...globalEq.bandsDb]
      };

  const slowedReverb: SlowedReverbState = tuning?.slowedReverb
    ? { ...tuning.slowedReverb }
    : { ...globalSlowedReverb };

  const audioLab: AudioLabState = tuning?.audioLab
    ? { ...tuning.audioLab }
    : { ...globalAudioLab };

  const volumeTrimDb =
    tuning && typeof tuning.volumeTrimDb === "number"
      ? Math.max(-12, Math.min(12, tuning.volumeTrimDb))
      : 0;

  const trimLinear = Math.pow(10, volumeTrimDb / 20);
  const slowedGain = slowedReverb.enabled ? slowedReverb.antiClipGain : 1.0;
  const effectivePlaybackRate = slowedReverb.enabled
    ? slowedReverb.playbackRate
    : 1.0;
  const effectiveGain = Number(
    Math.max(0.05, Math.min(1.5, trimLinear * slowedGain)).toFixed(3)
  );

  return {
    trackId,
    hasPerTrackOverride: Boolean(tuning),
    equalizer,
    slowedReverb,
    audioLab,
    volumeTrimDb,
    effectivePlaybackRate,
    effectiveGain
  };
}
