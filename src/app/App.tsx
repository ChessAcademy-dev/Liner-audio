import { useEffect, useRef, useState } from "react";
import { AppNavigator } from "../navigation/AppNavigator";
import { MiniPlayer } from "../components/MiniPlayer";
import { ExpandedPlayer } from "../components/ExpandedPlayer";
import { LibraryView } from "../components/LibraryView";
import {
  loadTracksFromFileList,
  revokeTrackObjectUrls
} from "../library/localMusicLoader";
import {
  appendToQueue,
  clearQueue,
  moveInQueue,
  playNextInQueue,
  removeFromQueue
} from "../player/queueManager";
import { nativeBridge } from "../services/nativeBridge";
import type {
  AppRoute,
  PlaybackState,
  SortKey,
  TrackItem
} from "../types/player";

export function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [bridgeStatus, setBridgeStatus] = useState<string>("Prüfe Bridge...");
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("title");
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [isExpandedOpen, setIsExpandedOpen] = useState<boolean>(false);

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
    let active = true;
    nativeBridge.ping().then((res) => {
      if (!active) return;
      setBridgeStatus(res.ok ? `Bereit (${res.platform})` : "Fallback aktiv");
      setPlayback((prev) => ({ ...prev, isNativeConnected: res.ok }));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      revokeTrackObjectUrls(tracks);
    };
  }, [tracks]);

  const startTrackAtIndex = async (
    targetQueue: TrackItem[],
    targetIndex: number
  ) => {
    if (targetIndex < 0 || targetIndex >= targetQueue.length) return;
    const target = targetQueue[targetIndex];
    await nativeBridge.loadTrack(target.uri);
    await nativeBridge.play();

    if (audioRef.current) {
      audioRef.current.src = target.uri;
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

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Liner Audio</h1>
        <span className="status-pill">{bridgeStatus}</span>
      </header>

      <main className="app-main">
        {route === "home" && (
          <section className="panel">
            <h2>Phase 2 – Musikplayer</h2>
            <p className="muted">
              Lokale Musikbibliothek, erweiterter Player und Queue sind aktiv.
              Wechsle in die Bibliothek, um lokale Songs oder Ordner zu laden.
            </p>
            <div className="home-actions">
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
                onClick={() => setIsExpandedOpen(true)}
              >
                Player & Queue öffnen ({playback.queue.length})
              </button>
            </div>
          </section>
        )}

        {route === "library" && (
          <LibraryView
            tracks={tracks}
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
        )}

        {route === "search" && (
          <LibraryView
            tracks={tracks}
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
        )}

        {route === "settings" && (
          <section className="panel">
            <h2>Einstellungen</h2>
            <p className="muted">
              Offline-first, lokale Dateien ohne Cloud oder Tracking. Geladene
              Titel aktuell: {tracks.length}.
            </p>
          </section>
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
