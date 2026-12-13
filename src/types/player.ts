export type AppRoute =
  | "home"
  | "library"
  | "search"
  | "favorites"
  | "playlists"
  | "artists"
  | "albums"
  | "transfer"
  | "settings";

export type SortKey = "title" | "artist" | "duration";

export type TransferFormat = "json" | "csv" | "m3u" | "m3u8" | "txt";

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

export interface PlaylistItem {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export interface ArtistGroup {
  name: string;
  tracks: TrackItem[];
  albums: string[];
}

export interface AlbumGroup {
  title: string;
  artist: string;
  tracks: TrackItem[];
  totalDurationSec: number;
}

export interface ImportReport {
  format: TransferFormat;
  importedTracksCount: number;
  importedPlaylistsCount: number;
  skippedDuplicates: number;
  missingReferences: string[];
  errors: string[];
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
