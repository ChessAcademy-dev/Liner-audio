import { nativeBridge } from "./nativeBridge";
import type {
  EffectiveAudioConfig,
  PlaybackState
} from "../types/player";

export interface BridgeSyncSummary {
  reachable: boolean;
  platform: string;
  syncedPlaybackRate: number;
  syncedGain: number;
  lastError: string | null;
}

export async function verifyAndSyncNativeBridge(
  playback: PlaybackState,
  effectiveAudio: EffectiveAudioConfig
): Promise<BridgeSyncSummary> {
  try {
    const pingRes = await nativeBridge.ping();
    if (!pingRes.ok) {
      return {
        reachable: false,
        platform: pingRes.platform || "web-fallback",
        syncedPlaybackRate: effectiveAudio.effectivePlaybackRate,
        syncedGain: effectiveAudio.effectiveGain,
        lastError: "Native Bridge nicht verbunden – Web-Audio-Fallback aktiv."
      };
    }

    if (playback.currentTrack) {
      await nativeBridge.loadTrack(playback.currentTrack.uri);
      if (playback.positionSec > 0) {
        await nativeBridge.seekTo(playback.positionSec);
      }
      if (playback.isPlaying) {
        await nativeBridge.play();
      }
    }

    return {
      reachable: true,
      platform: pingRes.platform,
      syncedPlaybackRate: effectiveAudio.effectivePlaybackRate,
      syncedGain: effectiveAudio.effectiveGain,
      lastError: null
    };
  } catch (err) {
    return {
      reachable: false,
      platform: "fallback",
      syncedPlaybackRate: effectiveAudio.effectivePlaybackRate,
      syncedGain: effectiveAudio.effectiveGain,
      lastError:
        err instanceof Error ? err.message : "Unbekannter Bridge-Synchronisationsfehler"
    };
  }
}
