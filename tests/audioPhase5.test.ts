import { describe, expect, it } from "vitest";
import {
  applyEqualizerPreset,
  createDefaultEqualizerState,
  setEqualizerBandGain
} from "../src/equalizer/equalizerPresets";
import {
  applySlowedReverbPreset,
  createDefaultSlowedReverbState,
  updateSlowedReverbParam
} from "../src/effects/slowedReverbEngine";
import {
  applyAudioLabPreset,
  createDefaultAudioLabState,
  resolveEffectiveAudioConfig
} from "../src/audio/audioLabEngine";

describe("Phase 5 – Equalizer, Slowed + Reverb, Audio Lab & Per-Track Tuning", () => {
  it("wechselt Equalizer-Presets und setzt Custom-Gain", () => {
    const base = createDefaultEqualizerState();
    const boosted = applyEqualizerPreset(base, "bass-boost");
    expect(boosted.preset).toBe("bass-boost");
    expect(boosted.bandsDb[0]).toBe(6);

    const custom = setEqualizerBandGain(boosted, 0, 15);
    expect(custom.preset).toBe("custom");
    expect(custom.bandsDb[0]).toBe(12);
  });

  it("steuert Slowed + Reverb und verhindert Clipping durch Anti-Clip-Gain", () => {
    const base = createDefaultSlowedReverbState();
    const dreamy = applySlowedReverbPreset(base, "dreamy");
    expect(dreamy.preset).toBe("dreamy");
    expect(dreamy.playbackRate).toBeLessThan(1);

    const custom = updateSlowedReverbParam(dreamy, {
      wetDryMix: 1,
      reverbStrength: 1
    });
    expect(custom.preset).toBe("custom");
    expect(custom.antiClipGain).toBeLessThan(1);
  });

  it("wendet Audio Lab und Per-Track Tuning korrekt an und setzt zurück", () => {
    const eq = createDefaultEqualizerState();
    const sr = createDefaultSlowedReverbState();
    const lab = applyAudioLabPreset("wide", createDefaultAudioLabState());
    expect(lab.stereoWidthEnabled).toBe(true);

    const tunings = {
      song1: {
        trackId: "song1",
        equalizer: { ...eq, enabled: true, preset: "clarity" as const, bandsDb: [-1, 0, 2, 3, 2] },
        slowedReverb: { ...sr, enabled: true, playbackRate: 0.85, antiClipGain: 0.9 },
        audioLab: lab,
        volumeTrimDb: -2,
        updatedAt: 100
      }
    };

    const tunedConfig = resolveEffectiveAudioConfig(eq, sr, lab, "song1", tunings);
    expect(tunedConfig.hasPerTrackOverride).toBe(true);
    expect(tunedConfig.effectivePlaybackRate).toBe(0.85);
    expect(tunedConfig.equalizer.preset).toBe("clarity");

    const fallbackConfig = resolveEffectiveAudioConfig(eq, sr, lab, "song1", {});
    expect(fallbackConfig.hasPerTrackOverride).toBe(false);
    expect(fallbackConfig.effectivePlaybackRate).toBe(1.0);
  });
});
