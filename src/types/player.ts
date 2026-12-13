export type AppRoute = "home" | "library" | "search" | "settings";

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  uri: string;
  artworkUri?: string;
}

export interface PlaybackState {
  currentTrack: TrackItem | null;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  isNativeConnected: boolean;
}

export interface NativeBridgePlugin {
  ping(): Promise<{ ok: boolean; platform: string }>;
  play(): Promise<void>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seekTo(positionSec: number): Promise<void>;
}
