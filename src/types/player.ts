export type AppRoute =
  | "home"
  | "library"
  | "search"
  | "favorites"
  | "playlists"
  | "artists"
  | "albums"
  | "transfer"
  | "audio"
  | "lyrics"
  | "settings";

export type SortKey = "title" | "artist" | "duration";

export type TransferFormat = "json" | "csv" | "m3u" | "m3u8" | "txt";

export type VisualizerMode = "bars" | "wave" | "pulse" | "spectrum";

export type ThemeModeId = "dark" | "amoled" | "light";

export type AccentColorId =
  | "pure-white"
  | "cobalt"
  | "emerald"
  | "amber"
  | "rose";

export interface AppSettingsState {
  themeMode: ThemeModeId;
  accentColor: AccentColorId;
  compactMode: boolean;
  highContrast: boolean;
  autoResumeOnBridge: boolean;
  sleepFadeOutEnabled: boolean;
}

export interface SleepTimerState {
  active: boolean;
  remainingSec: number;
  endOfTrackOnly: boolean;
  fadeOutEnabled: boolean;
}

export interface LyricEntry {
  trackId: string;
  rawLyrics: string;
  translationText?: string;
  offsetSec: number;
  updatedAt: number;
}

export type EqualizerPresetId =
  | "hi-fi"
  | "clarity"
  | "warmth"
  | "smooth"
  | "night"
  | "bass-boost"
  | "custom";

export interface EqualizerState {
  enabled: boolean;
  preset: EqualizerPresetId;
  bandsDb: number[];
}

export type SlowedReverbPresetId =
  | "light-slowed"
  | "deep-slowed"
  | "soft-reverb"
  | "dreamy"
  | "ambient"
  | "custom";

export interface SlowedReverbState {
  enabled: boolean;
  preset: SlowedReverbPresetId;
  playbackRate: number;
  pitchSemitones: number;
  roomSize: number;
  reverbStrength: number;
  decaySec: number;
  wetDryMix: number;
  antiClipGain: number;
}

export type AudioLabPresetId =
  | "balanced"
  | "wide"
  | "deep-bass"
  | "soft"
  | "night"
  | "custom";

export interface AudioLabState {
  preset: AudioLabPresetId;
  stereoWidthEnabled: boolean;
  stereoWidth: number;
  balanceEnabled: boolean;
  balance: number;
  bassEnhancementEnabled: boolean;
  bassEnhancement: number;
  compressionEnabled: boolean;
  compressionThresholdDb: number;
  compressionRatio: number;
  limiterEnabled: boolean;
  limiterCeilingDb: number;
  loudnessNormEnabled: boolean;
  targetLoudnessDb: number;
}

export interface PerTrackTuning {
  trackId: string;
  equalizer?: EqualizerState;
  slowedReverb?: SlowedReverbState;
  audioLab?: AudioLabState;
  volumeTrimDb: number;
  updatedAt: number;
}

export interface EffectiveAudioConfig {
  trackId: string | null;
  hasPerTrackOverride: boolean;
  equalizer: EqualizerState;
  slowedReverb: SlowedReverbState;
  audioLab: AudioLabState;
  volumeTrimDb: number;
  effectivePlaybackRate: number;
  effectiveGain: number;
}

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
