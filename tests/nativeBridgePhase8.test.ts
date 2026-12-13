import { describe, expect, it } from "vitest";
import { verifyAndSyncNativeBridge } from "../src/services/nativeAudioSync";
import { createDefaultEqualizerState } from "../src/equalizer/equalizerPresets";
import { createDefaultSlowedReverbState } from "../src/effects/slowedReverbEngine";
import {
  createDefaultAudioLabState,
  resolveEffectiveAudioConfig
} from "../src/audio/audioLabEngine";
import type { PlaybackState } from "../src/types/player";

describe("Phase 8 – Native Bridge Sync & Abschluss", () => {
  it("liefert einen sauberen Fallback-Status, wenn keine Native Bridge aktiv ist", async () => {
    const idlePlayback: PlaybackState = {
      currentTrack: null,
      queue: [],
      queueIndex: -1,
      isPlaying: false,
      positionSec: 0,
      durationSec: 0,
      isNativeConnected: false
    };

    const effective = resolveEffectiveAudioConfig(
      createDefaultEqualizerState(),
      createDefaultSlowedReverbState(),
      createDefaultAudioLabState(),
      null,
      {}
    );

    const summary = await verifyAndSyncNativeBridge(idlePlayback, effective);
    expect(summary.reachable).toBe(false);
    expect(summary.syncedPlaybackRate).toBe(1);
    expect(summary.syncedGain).toBeGreaterThan(0);
  });
});
