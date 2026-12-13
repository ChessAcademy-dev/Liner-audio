export type AppRoute = "home" | "library" | "search" | "settings";

export type SortKey = "title" | "artist" | "duration";

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  uri: string;
  folderName: string;
  artworkUri?: string;
}

export interface PlaybackState {
  currentTrack: TrackItem | null;
  queue: TrackItem[];
  queueIndex: number;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  isNativeConnected: boolean;
}

export interface NativeBridgePlugin {
  ping(): Promise<{ ok: boolean; platform: string }>;
  loadTrack(uri: string): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seekTo(positionSec: number): Promise<void>;
}
