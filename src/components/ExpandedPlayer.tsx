import type { PlaybackState, TrackItem } from "../types/player";

interface ExpandedPlayerProps {
  isOpen: boolean;
  playback: PlaybackState;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (positionSec: number) => void;
  onSelectQueueIndex: (index: number) => void;
  onRemoveQueueIndex: (index: number) => void;
  onMoveQueueIndex: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function ExpandedPlayer({
  isOpen,
  playback,
  onClose,
  onTogglePlay,
  onPrevious,
  onNext,
  onSeek,
  onSelectQueueIndex,
  onRemoveQueueIndex,
  onMoveQueueIndex,
  onClearQueue
}: ExpandedPlayerProps) {
  if (!isOpen) return null;

  const track: TrackItem | null = playback.currentTrack;
  const maxDuration = Math.max(1, playback.durationSec || track?.durationSec || 0);

  return (
    <div
      className="expanded-player-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Erweiterter Player"
    >
      <div className="expanded-player">
        <div className="expanded-header">
          <span className="expanded-label">Wiedergabe</span>
          <button
            type="button"
            className="action-btn"
            onClick={onClose}
          >
            Schließen
          </button>
        </div>

        <div className="expanded-artwork" aria-hidden="true">
          <span>{track ? track.title.slice(0, 2).toUpperCase() : "LA"}</span>
        </div>

        <div className="expanded-meta">
          <div className="expanded-title">
            {track?.title ?? "Kein Titel ausgewählt"}
          </div>
          <div className="expanded-artist">
            {track?.artist ?? "Wähle einen Song aus der Bibliothek"}
          </div>
        </div>

        <div className="seek-block">
          <input
            type="range"
            className="seek-slider"
            min={0}
            max={maxDuration}
            value={Math.min(maxDuration, Math.floor(playback.positionSec))}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Wiedergabeposition"
          />
          <div className="seek-times">
            <span>{formatTime(playback.positionSec)}</span>
            <span>{formatTime(playback.durationSec || track?.durationSec || 0)}</span>
          </div>
        </div>

        <div className="expanded-controls">
          <button
            type="button"
            className="ctrl-btn"
            onClick={onPrevious}
            aria-label="Vorheriger Titel"
          >
            ⏮
          </button>
          <button
            type="button"
            className="ctrl-btn ctrl-primary"
            onClick={onTogglePlay}
            aria-label={playback.isPlaying ? "Pause" : "Abspielen"}
          >
            {playback.isPlaying ? "❚❚" : "▶"}
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={onNext}
            aria-label="Nächster Titel"
          >
            ⏭
          </button>
        </div>

        <div className="queue-section">
          <div className="queue-header">
            <h3>Queue ({playback.queue.length})</h3>
            {playback.queue.length > 0 && (
              <button
                type="button"
                className="mini-chip-btn"
                onClick={onClearQueue}
              >
                Leeren
              </button>
            )}
          </div>

          {playback.queue.length === 0 ? (
            <p className="muted">Die Warteschlange ist leer.</p>
          ) : (
            <ul className="queue-list">
              {playback.queue.map((item, idx) => {
                const active = idx === playback.queueIndex;
                return (
                  <li
                    key={`${item.id}-${idx}`}
                    className={`queue-row ${active ? "is-current" : ""}`}
                  >
                    <button
                      type="button"
                      className="queue-item-btn"
                      onClick={() => onSelectQueueIndex(idx)}
                    >
                      <span className="queue-title">{item.title}</span>
                      <span className="queue-artist">{item.artist}</span>
                    </button>
                    <div className="queue-row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={idx === 0}
                        onClick={() => onMoveQueueIndex(idx, idx - 1)}
                        aria-label="Nach oben"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={idx === playback.queue.length - 1}
                        onClick={() => onMoveQueueIndex(idx, idx + 1)}
                        aria-label="Nach unten"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onRemoveQueueIndex(idx)}
                        aria-label="Aus Queue entfernen"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
