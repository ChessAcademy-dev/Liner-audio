import { useMemo, useState } from "react";
import {
  computeLineProgress,
  findActiveLyricIndex,
  parseLyricsContent
} from "../lyrics/lrcParser";
import { VisualizerCanvas } from "./VisualizerCanvas";
import type {
  LyricEntry,
  TrackItem,
  VisualizerMode
} from "../types/player";

interface LyricsKaraokeViewProps {
  currentTrack: TrackItem | null;
  positionSec: number;
  durationSec: number;
  isPlaying: boolean;
  savedEntry?: LyricEntry;
  visualizerMode: VisualizerMode;
  onChangeVisualizerMode: (mode: VisualizerMode) => void;
  onSaveLyrics: (trackId: string, entry: LyricEntry) => void;
  onClearLyrics: (trackId: string) => void;
}

const VISUALIZER_MODES: Array<{ id: VisualizerMode; label: string }> = [
  { id: "bars", label: "Bars" },
  { id: "wave", label: "Wave" },
  { id: "pulse", label: "Pulse" },
  { id: "spectrum", label: "Spectrum" }
];

export function LyricsKaraokeView({
  currentTrack,
  positionSec,
  durationSec,
  isPlaying,
  savedEntry,
  visualizerMode,
  onChangeVisualizerMode,
  onSaveLyrics,
  onClearLyrics
}: LyricsKaraokeViewProps) {
  const [rawInput, setRawInput] = useState<string>(savedEntry?.rawLyrics ?? "");
  const [translationInput, setTranslationInput] = useState<string>(
    savedEntry?.translationText ?? ""
  );
  const [offsetSec, setOffsetSec] = useState<number>(savedEntry?.offsetSec ?? 0);
  const [karaokeEnabled, setKaraokeEnabled] = useState<boolean>(true);
  const [showTranslation, setShowTranslation] = useState<boolean>(true);
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);

  const activeRaw = savedEntry?.rawLyrics ?? rawInput;
  const activeTranslation = savedEntry?.translationText ?? translationInput;
  const activeOffset = savedEntry?.offsetSec ?? offsetSec;

  const parsed = useMemo(
    () => parseLyricsContent(activeRaw, activeTranslation),
    [activeRaw, activeTranslation]
  );

  const activeIndex = useMemo(
    () => findActiveLyricIndex(parsed.lines, positionSec, activeOffset),
    [parsed.lines, positionSec, activeOffset]
  );

  const lineProgress = useMemo(
    () =>
      computeLineProgress(
        parsed.lines,
        activeIndex,
        positionSec,
        durationSec,
        activeOffset
      ),
    [parsed.lines, activeIndex, positionSec, durationSec, activeOffset]
  );

  const handleSave = () => {
    if (!currentTrack) return;
    onSaveLyrics(currentTrack.id, {
      trackId: currentTrack.id,
      rawLyrics: rawInput,
      translationText: translationInput,
      offsetSec,
      updatedAt: Date.now()
    });
    setIsEditorOpen(false);
  };

  return (
    <section className="panel" aria-label="Lyrics, Karaoke & Visualizer">
      <div className="library-header">
        <div>
          <h2>Lyrics, Karaoke & Visualizer</h2>
          <p className="muted">
            {currentTrack
              ? `${currentTrack.title} – ${currentTrack.artist}`
              : "Kein aktiver Song gewählt"}
          </p>
        </div>
        <div className="library-actions">
          <button
            type="button"
            className="mini-chip-btn"
            onClick={() => setKaraokeEnabled((prev) => !prev)}
          >
            Karaoke: {karaokeEnabled ? "An" : "Aus"}
          </button>
          <button
            type="button"
            className="mini-chip-btn"
            onClick={() => setShowTranslation((prev) => !prev)}
          >
            Übersetzung: {showTranslation ? "An" : "Aus"}
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => {
              setRawInput(savedEntry?.rawLyrics ?? "");
              setTranslationInput(savedEntry?.translationText ?? "");
              setOffsetSec(savedEntry?.offsetSec ?? 0);
              setIsEditorOpen((prev) => !prev);
            }}
          >
            {isEditorOpen ? "Editor schließen" : "Lyrics bearbeiten"}
          </button>
        </div>
      </div>

      <div className="visualizer-box">
        <div className="queue-header">
          <span className="track-sub">Visualizer:</span>
          <div className="track-controls">
            {VISUALIZER_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`mini-chip-btn ${visualizerMode === m.id ? "is-selected" : ""}`}
                onClick={() => onChangeVisualizerMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <VisualizerCanvas
          mode={visualizerMode}
          isPlaying={isPlaying}
          positionSec={positionSec}
          energyBoost={karaokeEnabled && activeIndex >= 0 ? 0.2 : 0}
        />
      </div>

      {parsed.isSynced && (
        <div className="offset-bar">
          <span className="track-sub">
            LRC-Offset: {activeOffset > 0 ? `+${activeOffset.toFixed(1)}` : activeOffset.toFixed(1)} s
          </span>
          <div className="track-controls">
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => {
                const next = Number((activeOffset - 0.5).toFixed(1));
                setOffsetSec(next);
                if (currentTrack && savedEntry) {
                  onSaveLyrics(currentTrack.id, {
                    ...savedEntry,
                    offsetSec: next,
                    updatedAt: Date.now()
                  });
                }
              }}
            >
              -0.5s
            </button>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => {
                const next = Number((activeOffset + 0.5).toFixed(1));
                setOffsetSec(next);
                if (currentTrack && savedEntry) {
                  onSaveLyrics(currentTrack.id, {
                    ...savedEntry,
                    offsetSec: next,
                    updatedAt: Date.now()
                  });
                }
              }}
            >
              +0.5s
            </button>
          </div>
        </div>
      )}

      {isEditorOpen && (
        <div className="transfer-box">
          <span className="track-sub">
            LRC- oder Text-Lyrics (z. B. [00:12.50] Zeile):
          </span>
          <textarea
            className="transfer-textarea"
            rows={5}
            placeholder="[00:05.00] Erste Zeile&#10;[00:10.50] Zweite Zeile"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
          />

          <span className="track-sub">
            Übersetzung (optional, zeilenweise):
          </span>
          <textarea
            className="transfer-textarea"
            rows={3}
            placeholder="Übersetzung Zeile 1&#10;Übersetzung Zeile 2"
            value={translationInput}
            onChange={(e) => setTranslationInput(e.target.value)}
          />

          <div className="home-actions">
            <button
              type="button"
              className="action-btn"
              disabled={!currentTrack}
              onClick={handleSave}
            >
              Lyrics speichern
            </button>
            {currentTrack && savedEntry && (
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => {
                  setRawInput("");
                  setTranslationInput("");
                  setOffsetSec(0);
                  onClearLyrics(currentTrack.id);
                  setIsEditorOpen(false);
                }}
              >
                Löschen
              </button>
            )}
          </div>
        </div>
      )}

      {parsed.lines.length === 0 ? (
        <p className="muted">
          Keine Lyrics hinterlegt. Öffne „Lyrics bearbeiten“, um LRC- oder
          Text-Zeilen einzufügen.
        </p>
      ) : (
        <div className="lyrics-lines" role="list" aria-label="Songtext">
          {parsed.lines.map((line, idx) => {
            const isCurrent = idx === activeIndex;
            const highlightPct =
              isCurrent && karaokeEnabled
                ? Math.round(lineProgress * 100)
                : isCurrent
                  ? 100
                  : 0;

            return (
              <div
                key={`${line.timeSec}-${idx}`}
                role="listitem"
                className={`lyric-line ${isCurrent ? "is-active-line" : ""}`}
              >
                <div className="lyric-row-top">
                  {parsed.isSynced && (
                    <span className="lyric-ts">
                      {line.timeSec.toFixed(1)}s
                    </span>
                  )}
                  <span className="lyric-text">{line.text}</span>
                </div>

                {karaokeEnabled && isCurrent && (
                  <div className="karaoke-bar">
                    <div
                      className="karaoke-bar-fill"
                      style={{ width: `${highlightPct}%` }}
                    />
                  </div>
                )}

                {showTranslation && line.translation && (
                  <div className="lyric-translation">{line.translation}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
