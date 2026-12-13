import type { PlaybackState } from "../types/player";

interface MiniPlayerProps {
  playback: PlaybackState;
  onTogglePlay: () => void;
  onNext: () => void;
}

export function MiniPlayer({
  playback,
  onTogglePlay,
  onNext
}: MiniPlayerProps) {
  const title = playback.currentTrack?.title ?? "Kein Titel ausgewählt";
  const artist =
    playback.currentTrack?.artist ?? "Lokale Musikbibliothek bereit";
  const progressPct =
    playback.durationSec > 0
      ? Math.min(100, Math.max(0, (playback.positionSec / playback.durationSec) * 100))
      : 0;

  return (
    <section className="mini-player" aria-label="Mini-Player">
      <div className="mini-progress-track">
        <div
          className="mini-progress-fill"
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <div className="mini-player-inner">
        <div className="mini-cover" aria-hidden="true" />
        <div className="mini-meta">
          <div className="mini-title">{title}</div>
          <div className="mini-artist">{artist}</div>
        </div>
        <div className="mini-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onTogglePlay}
            aria-label={playback.isPlaying ? "Pause" : "Abspielen"}
          >
            {playback.isPlaying ? "❚❚" : "▶"}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onNext}
            aria-label="Nächster Titel"
          >
            ⏭
          </button>
        </div>
      </div>
    </section>
  );
}
