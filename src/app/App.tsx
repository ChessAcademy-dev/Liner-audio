import { useEffect, useMemo, useRef, useState } from "react";
import { AppNavigator } from "../navigation/AppNavigator";
import { MiniPlayer } from "../components/MiniPlayer";
import { ExpandedPlayer } from "../components/ExpandedPlayer";
import { LibraryView } from "../components/LibraryView";
import {
  ArtistsAlbumsView,
  FavoritesView,
  PlaylistsView,
  TransferView
} from "../components/CollectionViews";
import { AudioStudioView } from "../components/AudioStudioView";
import { LyricsKaraokeView } from "../components/LyricsKaraokeView";
import { SettingsSleepTimerView } from "../components/SettingsSleepTimerView";
import {
  loadTracksFromFileList,
  revokeTrackObjectUrls
} from "../library/localMusicLoader";
import {
  filterTracksByQuery,
  groupTracksByAlbum,
  groupTracksByArtist
} from "../library/librarySelectors";
import {
  exportLibraryData,
  importLibraryData
} from "../library/libraryTransfer";
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  removeTrackFromPlaylist,
  renamePlaylist,
  toggleFavoriteId
} from "../playlists/playlistManager";
import {
  appendToQueue,
  clearQueue,
  moveInQueue,
  playNextInQueue,
  removeFromQueue
} from "../player/queueManager";
import { createDefaultEqualizerState } from "../equalizer/equalizerPresets";
import { createDefaultSlowedReverbState } from "../effects/slowedReverbEngine";
import {
  createDefaultAudioLabState,
  resolveEffectiveAudioConfig
} from "../audio/audioLabEngine";
import { applyThemeToDocument } from "../theme/themeManager";
import {
  createIdleSleepTimerState,
  startEndOfTrackSleepTimer,
  startSleepTimerMinutes,
  tickSleepTimer
} from "../timer/sleepTimerEngine";
import { verifyAndSyncNativeBridge } from "../services/nativeAudioSync";
import { nativeBridge } from "../services/nativeBridge";
import type {
  AppRoute,
  AppSettingsState,
  AudioLabState,
  EqualizerState,
  ImportReport,
  LyricEntry,
  PlaybackState,
  PerTrackTuning,
  PlaylistItem,
  SleepTimerState,
  SlowedReverbState,
  SortKey,
  TrackItem,
  TransferFormat,
  VisualizerMode
} from "../types/player";

const STORAGE_KEY = "liner_audio_phase8_state_v1";

function createDefaultSettings(): AppSettingsState {
  return {
    themeMode: "dark",
    accentColor: "pure-white",
    compactMode: false,
    highContrast: false,
    autoResumeOnBridge: true,
    sleepFadeOutEnabled: true
  };
}

interface PersistedAppState {
  favoriteIds: string[];
  playlists: PlaylistItem[];
  equalizer: EqualizerState;
  slowedReverb: SlowedReverbState;
  audioLab: AudioLabState;
  perTrackTunings: Record<string, PerTrackTuning>;
  lyricsByTrackId: Record<string, LyricEntry>;
  visualizerMode: VisualizerMode;
  settings: AppSettingsState;
}

function loadPersistedState(): PersistedAppState {
  const fallback: PersistedAppState = {
    favoriteIds: [],
    playlists: [],
    equalizer: createDefaultEqualizerState(),
    slowedReverb: createDefaultSlowedReverbState(),
    audioLab: createDefaultAudioLabState(),
    perTrackTunings: {},
    lyricsByTrackId: {},
    visualizerMode: "bars",
    settings: createDefaultSettings()
  };
  if (typeof localStorage === "undefined") {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      equalizer: parsed.equalizer ?? fallback.equalizer,
      slowedReverb: parsed.slowedReverb ?? fallback.slowedReverb,
      audioLab: parsed.audioLab ?? fallback.audioLab,
      perTrackTunings:
        parsed.perTrackTunings && typeof parsed.perTrackTunings === "object"
          ? parsed.perTrackTunings
          : {},
      lyricsByTrackId:
        parsed.lyricsByTrackId && typeof parsed.lyricsByTrackId === "object"
          ? parsed.lyricsByTrackId
          : {},
      visualizerMode: parsed.visualizerMode ?? fallback.visualizerMode,
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) }
    };
  } catch {
    return fallback;
  }
}

export function App() {
  const initialPersisted = useMemo(() => loadPersistedState(), []);

  const [route, setRoute] = useState<AppRoute>("home");
  const [bridgeStatus, setBridgeStatus] = useState<string>("Prüfe Bridge...");
  const [bridgeNote, setBridgeNote] = useState<string>("");
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    initialPersisted.favoriteIds
  );
  const [playlists, setPlaylists] = useState<PlaylistItem[]>(
    initialPersisted.playlists
  );
  const [activePlaylistTargetId, setActivePlaylistTargetId] = useState<string>(
    initialPersisted.playlists[0]?.id ?? ""
  );
  const [equalizer, setEqualizer] = useState<EqualizerState>(
    initialPersisted.equalizer
  );
  const [slowedReverb, setSlowedReverb] = useState<SlowedReverbState>(
    initialPersisted.slowedReverb
  );
  const [audioLab, setAudioLab] = useState<AudioLabState>(
    initialPersisted.audioLab
  );
  const [perTrackTunings, setPerTrackTunings] = useState<
    Record<string, PerTrackTuning>
  >(initialPersisted.perTrackTunings);
  const [lyricsByTrackId, setLyricsByTrackId] = useState<
    Record<string, LyricEntry>
  >(initialPersisted.lyricsByTrackId);
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>(
    initialPersisted.visualizerMode
  );
  const [settings, setSettings] = useState<AppSettingsState>(
    initialPersisted.settings
  );
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>(
    createIdleSleepTimerState()
  );
  const [sleepFadeMultiplier, setSleepFadeMultiplier] = useState<number>(1);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("title");
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [isExpandedOpen, setIsExpandedOpen] = useState<boolean>(false);
  const [lastExportText, setLastExportText] = useState<string>("");
  const [lastReport, setLastReport] = useState<ImportReport | null>(null);

  const [playback, setPlayback] = useState<PlaybackState>({
    currentTrack: null,
    queue: [],
    queueIndex: -1,
    isPlaying: false,
    positionSec: 0,
    durationSec: 0,
    isNativeConnected: false
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const effectiveAudio = useMemo(
    () =>
      resolveEffectiveAudioConfig(
        equalizer,
        slowedReverb,
        audioLab,
        playback.currentTrack?.id ?? null,
        perTrackTunings
      ),
    [
      equalizer,
      slowedReverb,
      audioLab,
      playback.currentTrack?.id,
      perTrackTunings
    ]
  );

  useEffect(() => {
    applyThemeToDocument(
      settings.themeMode,
      settings.accentColor,
      settings.compactMode,
      settings.highContrast
    );
  }, [
    settings.themeMode,
    settings.accentColor,
    settings.compactMode,
    settings.highContrast
  ]);

  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    try {
      const payload: PersistedAppState = {
        favoriteIds,
        playlists,
        equalizer,
        slowedReverb,
        audioLab,
        perTrackTunings,
        lyricsByTrackId,
        visualizerMode,
        settings
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Speicherlimit ignorieren
    }
  }, [
    favoriteIds,
    playlists,
    equalizer,
    slowedReverb,
    audioLab,
    perTrackTunings,
    lyricsByTrackId,
    visualizerMode,
    settings
  ]);

  useEffect(() => {
    if (!sleepTimer.active) {
      setSleepFadeMultiplier(1);
      return;
    }

    const intervalId = window.setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev.active) return prev;
        const step = tickSleepTimer(prev, 1);
        setSleepFadeMultiplier(step.fadeMultiplier);
        if (step.expired) {
          audioRef.current?.pause();
          void nativeBridge.pause();
          setPlayback((p) => ({ ...p, isPlaying: false }));
          setSleepFadeMultiplier(1);
        }
        return step.nextState;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [sleepTimer.active]);

  useEffect(() => {
    if (!activePlaylistTargetId && playlists.length > 0) {
      setActivePlaylistTargetId(playlists[0].id);
    }
  }, [activePlaylistTargetId, playlists]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setPlayback((prev) => ({
        ...prev,
        positionSec: Math.floor(audio.currentTime || 0),
        durationSec: Number.isFinite(audio.duration)
          ? Math.floor(audio.duration)
          : prev.durationSec
      }));
    };

    const onEnded = () => {
      setPlayback((prev) => {
        if (prev.queueIndex + 1 < prev.queue.length) {
          const nextIdx = prev.queueIndex + 1;
          const nextTrack = prev.queue[nextIdx];
          audio.src = nextTrack.uri;
          void audio.play().catch(() => {});
          return {
            ...prev,
            queueIndex: nextIdx,
            currentTrack: nextTrack,
            isPlaying: true,
            positionSec: 0,
            durationSec: nextTrack.durationSec
          };
        }
        return {
          ...prev,
          isPlaying: false,
          positionSec: 0
        };
      });
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
      audio.removeAttribute("src");
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = effectiveAudio.effectivePlaybackRate;
    const finalGain = effectiveAudio.effectiveGain * sleepFadeMultiplier;
    audio.volume = Math.max(0, Math.min(1, finalGain));
  }, [
    effectiveAudio.effectivePlaybackRate,
    effectiveAudio.effectiveGain,
    sleepFadeMultiplier
  ]);

  useEffect(() => {
    if (!settings.autoResumeOnBridge) {
      setBridgeStatus("Bridge-Check pausiert");
      return;
    }
    let active = true;
    nativeBridge.ping().then((res) => {
      if (!active) return;
      setBridgeStatus(res.ok ? `Bereit (${res.platform})` : "Fallback aktiv");
      setPlayback((prev) => ({ ...prev, isNativeConnected: res.ok }));
    });
    return () => {
      active = false;
    };
  }, [settings.autoResumeOnBridge]);

  useEffect(() => {
    return () => {
      revokeTrackObjectUrls(tracks);
    };
  }, [tracks]);

  const handleSyncBridge = async () => {
    setBridgeStatus("Synchronisiere...");
    const summary = await verifyAndSyncNativeBridge(playback, effectiveAudio);
    setBridgeStatus(
      summary.reachable ? `Bereit (${summary.platform})` : "Fallback aktiv"
    );
    setBridgeNote(
      summary.lastError ??
        `Rate ${summary.syncedPlaybackRate.toFixed(2)}x · Gain ${summary.syncedGain.toFixed(2)}x synchronisiert.`
    );
    setPlayback((prev) => ({ ...prev, isNativeConnected: summary.reachable }));
  };

  const startTrackAtIndex = async (
    targetQueue: TrackItem[],
    targetIndex: number
  ) => {
    if (targetIndex < 0 || targetIndex >= targetQueue.length) return;
    const target = targetQueue[targetIndex];
    const resolved = resolveEffectiveAudioConfig(
      equalizer,
      slowedReverb,
      audioLab,
      target.id,
      perTrackTunings
    );

    await nativeBridge.loadTrack(target.uri);
    await nativeBridge.play();

    if (audioRef.current) {
      audioRef.current.src = target.uri;
      audioRef.current.playbackRate = resolved.effectivePlaybackRate;
      audioRef.current.volume = Math.max(
        0,
        Math.min(1, resolved.effectiveGain * sleepFadeMultiplier)
      );
      try {
        await audioRef.current.play();
      } catch {
        // Fallback falls Browser-Autoplay blockiert
      }
    }

    setPlayback((prev) => ({
      ...prev,
      queue: targetQueue,
      queueIndex: targetIndex,
      currentTrack: target,
      isPlaying: true,
      positionSec: 0,
      durationSec: target.durationSec
    }));
  };

  const handlePlayTrack = async (track: TrackItem) => {
    const baseQueue = tracks.length > 0 ? tracks : [track];
    const idx = baseQueue.findIndex((t) => t.id === track.id);
    const resolvedIndex = idx >= 0 ? idx : 0;
    const resolvedQueue = idx >= 0 ? baseQueue : [track, ...baseQueue];
    await startTrackAtIndex(resolvedQueue, resolvedIndex);
  };

  const handlePlayTrackList = async (list: TrackItem[]) => {
    if (list.length === 0) return;
    await startTrackAtIndex(list, 0);
  };

  const handleFilesSelected = async (files: FileList) => {
    setIsLoadingLibrary(true);
    try {
      const loaded = await loadTracksFromFileList(files);
      setTracks((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const uniqueNew = loaded.filter((item) => !existingIds.has(item.id));
        return [...prev, ...uniqueNew];
      });
      setRoute("library");
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  const handleTogglePlay = async () => {
    if (!playback.currentTrack && tracks.length > 0) {
      await handlePlayTrack(tracks[0]);
      return;
    }

    if (playback.isPlaying) {
      await nativeBridge.pause();
      audioRef.current?.pause();
      setPlayback((prev) => ({ ...prev, isPlaying: false }));
    } else {
      await nativeBridge.play();
      if (audioRef.current) {
        try {
          await audioRef.current.play();
        } catch {
          // Ignoriert
        }
      }
      setPlayback((prev) => ({ ...prev, isPlaying: true }));
    }
  };

  const handleNext = async () => {
    await nativeBridge.next();
    if (playback.queueIndex + 1 < playback.queue.length) {
      await startTrackAtIndex(playback.queue, playback.queueIndex + 1);
    }
  };

  const handlePrevious = async () => {
    await nativeBridge.previous();
    if (playback.queueIndex - 1 >= 0) {
      await startTrackAtIndex(playback.queue, playback.queueIndex - 1);
    }
  };

  const handleSeek = async (sec: number) => {
    await nativeBridge.seekTo(sec);
    if (audioRef.current) {
      audioRef.current.currentTime = sec;
    }
    setPlayback((prev) => ({ ...prev, positionSec: sec }));
  };

  const handleAddToQueue = (track: TrackItem) => {
    setPlayback((prev) => {
      const next = appendToQueue(prev.queue, prev.queueIndex, track);
      return { ...prev, ...next };
    });
  };

  const handlePlayNext = (track: TrackItem) => {
    setPlayback((prev) => {
      const next = playNextInQueue(prev.queue, prev.queueIndex, track);
      return { ...prev, ...next };
    });
  };

  const handleRemoveQueueIndex = (index: number) => {
    setPlayback((prev) => {
      const next = removeFromQueue(prev.queue, prev.queueIndex, index);
      return {
        ...prev,
        ...next,
        isPlaying: next.currentTrack ? prev.isPlaying : false
      };
    });
  };

  const handleMoveQueueIndex = (fromIndex: number, toIndex: number) => {
    setPlayback((prev) => {
      const next = moveInQueue(prev.queue, prev.queueIndex, fromIndex, toIndex);
      return { ...prev, ...next };
    });
  };

  const handleClearQueue = () => {
    audioRef.current?.pause();
    setPlayback((prev) => ({
      ...prev,
      ...clearQueue(),
      isPlaying: false,
      positionSec: 0,
      durationSec: 0
    }));
  };

  const handleExport = (format: TransferFormat) => {
    const exported = exportLibraryData(format, tracks, playlists, favoriteIds);
    setLastExportText(exported);
  };

  const handleImportContent = (format: TransferFormat, content: string) => {
    const result = importLibraryData(
      format,
      content,
      tracks,
      playlists,
      favoriteIds
    );
    setTracks(result.tracks);
    setPlaylists(result.playlists);
    setFavoriteIds(result.favoriteIds);
    setLastReport(result.report);
  };

  const handleSaveTrackTuning = (trackId: string, tuning: PerTrackTuning) => {
    setPerTrackTunings((prev) => ({
      ...prev,
      [trackId]: tuning
    }));
  };

  const handleResetTrackTuning = (trackId: string) => {
    setPerTrackTunings((prev) => {
      const copy = { ...prev };
      delete copy[trackId];
      return copy;
    });
  };

  const handleSaveLyrics = (trackId: string, entry: LyricEntry) => {
    setLyricsByTrackId((prev) => ({
      ...prev,
      [trackId]: entry
    }));
  };

  const handleClearLyrics = (trackId: string) => {
    setLyricsByTrackId((prev) => {
      const copy = { ...prev };
      delete copy[trackId];
      return copy;
    });
  };

  const handleStartTimerMinutes = (minutes: number) => {
    setSleepTimer(
      startSleepTimerMinutes(minutes, {
        endOfTrackOnly: false,
        fadeOutEnabled: settings.sleepFadeOutEnabled
      })
    );
  };

  const handleStartEndOfTrackTimer = () => {
    const remaining = Math.max(
      1,
      (playback.durationSec || playback.currentTrack?.durationSec || 60) -
        playback.positionSec
    );
    setSleepTimer(
      startEndOfTrackSleepTimer(remaining, settings.sleepFadeOutEnabled)
    );
  };

  const handleCancelTimer = () => {
    setSleepTimer(createIdleSleepTimerState());
    setSleepFadeMultiplier(1);
  };

  const handleResetAppData = () => {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
    setFavoriteIds([]);
    setPlaylists([]);
    setEqualizer(createDefaultEqualizerState());
    setSlowedReverb(createDefaultSlowedReverbState());
    setAudioLab(createDefaultAudioLabState());
    setPerTrackTunings({});
    setLyricsByTrackId({});
    setVisualizerMode("bars");
    setSettings(createDefaultSettings());
    setSleepTimer(createIdleSleepTimerState());
    setSleepFadeMultiplier(1);
    setBridgeNote("");
  };

  const searchedTracks = useMemo(
    () => filterTracksByQuery(tracks, searchQuery),
    [tracks, searchQuery]
  );
  const artists = useMemo(() => groupTracksByArtist(tracks), [tracks]);
  const albums = useMemo(() => groupTracksByAlbum(tracks), [tracks]);

  const currentTrackRemainingSec = Math.max(
    0,
    (playback.durationSec || playback.currentTrack?.durationSec || 0) -
      playback.positionSec
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Liner Audio</h1>
        <span className="status-pill">{bridgeStatus}</span>
      </header>

      <div className="sub-tabs" role="navigation" aria-label="Bereiche">
        <button
          type="button"
          className={`sub-tab-btn ${route === "lyrics" ? "is-active" : ""}`}
          onClick={() => setRoute("lyrics")}
        >
          Lyrics & Viz
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "audio" ? "is-active" : ""}`}
          onClick={() => setRoute("audio")}
        >
          Audio Studio
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "favorites" ? "is-active" : ""}`}
          onClick={() => setRoute("favorites")}
        >
          Favoriten ({favoriteIds.length})
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "playlists" ? "is-active" : ""}`}
          onClick={() => setRoute("playlists")}
        >
          Playlists ({playlists.length})
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "artists" ? "is-active" : ""}`}
          onClick={() => setRoute("artists")}
        >
          Künstler ({artists.length})
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "albums" ? "is-active" : ""}`}
          onClick={() => setRoute("albums")}
        >
          Alben ({albums.length})
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${route === "transfer" ? "is-active" : ""}`}
          onClick={() => setRoute("transfer")}
        >
          Import/Export
        </button>
      </div>

      <main className="app-main">
        {route === "home" && (
          <section className="panel">
            <h2>Liner Audio – Komplett & Einsatzbereit</h2>
            <p className="muted">
              Lokale Bibliothek, Queue, Playlists, Audio Studio, LRC/Karaoke,
              Visualizer, Sleep-Timer, Themes & Bridge-Sync sind verbunden.
            </p>
            {bridgeNote && <p className="muted">{bridgeNote}</p>}
            <div className="home-actions">
              <button
                type="button"
                className="action-btn"
                onClick={() => void handleSyncBridge()}
              >
                Bridge & Audio Sync prüfen
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => setRoute("library")}
              >
                Zur Bibliothek ({tracks.length})
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => setRoute("audio")}
              >
                Audio Studio
              </button>
            </div>
          </section>
        )}

        {route === "settings" && (
          <SettingsSleepTimerView
            settings={settings}
            sleepTimer={sleepTimer}
            currentTrackRemainingSec={currentTrackRemainingSec}
            tracksCount={tracks.length}
            playlistsCount={playlists.length}
            onChangeSettings={setSettings}
            onStartTimerMinutes={handleStartTimerMinutes}
            onStartEndOfTrackTimer={handleStartEndOfTrackTimer}
            onCancelTimer={handleCancelTimer}
            onResetAppData={handleResetAppData}
          />
        )}

        {route === "lyrics" && (
          <LyricsKaraokeView
            currentTrack={playback.currentTrack}
            positionSec={playback.positionSec}
            durationSec={playback.durationSec}
            isPlaying={playback.isPlaying}
            savedEntry={
              playback.currentTrack
                ? lyricsByTrackId[playback.currentTrack.id]
                : undefined
            }
            visualizerMode={visualizerMode}
            onChangeVisualizerMode={setVisualizerMode}
            onSaveLyrics={handleSaveLyrics}
            onClearLyrics={handleClearLyrics}
          />
        )}

        {route === "audio" && (
          <AudioStudioView
            currentTrack={playback.currentTrack}
            equalizer={equalizer}
            slowedReverb={slowedReverb}
            audioLab={audioLab}
            perTrackTunings={perTrackTunings}
            onChangeEqualizer={setEqualizer}
            onChangeSlowedReverb={setSlowedReverb}
            onChangeAudioLab={setAudioLab}
            onSaveTrackTuning={handleSaveTrackTuning}
            onResetTrackTuning={handleResetTrackTuning}
          />
        )}

        {(route === "library" || route === "search") && (
          <>
            {playlists.length > 0 && (
              <div className="panel playlist-target-bar">
                <span className="track-sub">Ziel-Playlist für „+ Playlist“:</span>
                <select
                  className="sort-select"
                  value={activePlaylistTargetId}
                  onChange={(e) => setActivePlaylistTargetId(e.target.value)}
                >
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <LibraryView
              tracks={searchedTracks}
              searchQuery={searchQuery}
              sortKey={sortKey}
              isLoading={isLoadingLibrary}
              onSearchChange={setSearchQuery}
              onSortChange={setSortKey}
              onFilesSelected={handleFilesSelected}
              onPlayTrack={handlePlayTrack}
              onAddToQueue={handleAddToQueue}
              onPlayNext={handlePlayNext}
            />

            {tracks.length > 0 && (
              <div className="panel quick-tags-panel">
                <h3>Favoriten & Playlists</h3>
                <ul className="track-list">
                  {searchedTracks.map((t) => {
                    const isFav = favoriteIds.includes(t.id);
                    return (
                      <li key={t.id} className="track-row">
                        <div className="track-main">
                          <span className="track-title">{t.title}</span>
                          <span className="track-sub">{t.artist}</span>
                        </div>
                        <div className="track-controls">
                          <button
                            type="button"
                            className="mini-chip-btn"
                            onClick={() =>
                              setFavoriteIds((prev) => toggleFavoriteId(prev, t.id))
                            }
                          >
                            {isFav ? "♥ Fav" : "♡ Fav"}
                          </button>
                          {activePlaylistTargetId && (
                            <button
                              type="button"
                              className="mini-chip-btn"
                              onClick={() =>
                                setPlaylists((prev) =>
                                  addTrackToPlaylist(
                                    prev,
                                    activePlaylistTargetId,
                                    t.id
                                  )
                                )
                              }
                            >
                              + Playlist
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}

        {route === "favorites" && (
          <FavoritesView
            tracks={tracks}
            favoriteIds={favoriteIds}
            onPlayTrack={handlePlayTrack}
            onToggleFavorite={(trackId) =>
              setFavoriteIds((prev) => toggleFavoriteId(prev, trackId))
            }
          />
        )}

        {route === "playlists" && (
          <PlaylistsView
            tracks={tracks}
            playlists={playlists}
            onCreatePlaylist={(name) =>
              setPlaylists((prev) => createPlaylist(prev, name))
            }
            onRenamePlaylist={(id, name) =>
              setPlaylists((prev) => renamePlaylist(prev, id, name))
            }
            onDeletePlaylist={(id) =>
              setPlaylists((prev) => deletePlaylist(prev, id))
            }
            onRemoveTrack={(plId, trackId) =>
              setPlaylists((prev) => removeTrackFromPlaylist(prev, plId, trackId))
            }
            onPlayPlaylist={(list) => void handlePlayTrackList(list)}
          />
        )}

        {(route === "artists" || route === "albums") && (
          <ArtistsAlbumsView
            mode={route}
            artists={artists}
            albums={albums}
            onPlayTrackList={(list) => void handlePlayTrackList(list)}
          />
        )}

        {route === "transfer" && (
          <TransferView
            lastExportText={lastExportText}
            lastReport={lastReport}
            onExport={handleExport}
            onImportContent={handleImportContent}
          />
        )}
      </main>

      <div
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!target.closest("button")) {
            setIsExpandedOpen(true);
          }
        }}
      >
        <MiniPlayer
          playback={playback}
          onTogglePlay={handleTogglePlay}
          onNext={handleNext}
        />
      </div>

      <ExpandedPlayer
        isOpen={isExpandedOpen}
        playback={playback}
        onClose={() => setIsExpandedOpen(false)}
        onTogglePlay={handleTogglePlay}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onSeek={handleSeek}
        onSelectQueueIndex={(idx) => void startTrackAtIndex(playback.queue, idx)}
        onRemoveQueueIndex={handleRemoveQueueIndex}
        onMoveQueueIndex={handleMoveQueueIndex}
        onClearQueue={handleClearQueue}
      />

      <AppNavigator activeRoute={route} onSelectRoute={setRoute} />
    </div>
  );
}
