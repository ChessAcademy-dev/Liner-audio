import { useRef } from "react";
import type { SortKey, TrackItem } from "../types/player";

interface LibraryViewProps {
  tracks: TrackItem[];
  searchQuery: string;
  sortKey: SortKey;
  isLoading: boolean;
  onSearchChange: (value: string) => void;
  onSortChange: (key: SortKey) => void;
  onFilesSelected: (files: FileList) => void;
  onPlayTrack: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onPlayNext: (track: TrackItem) => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "--:--";
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function LibraryView({
  tracks,
  searchQuery,
  sortKey,
  isLoading,
  onSearchChange,
  onSortChange,
  onFilesSelected,
  onPlayTrack,
  onAddToQueue,
  onPlayNext
}: LibraryViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = tracks.filter((t) => {
    if (!normalized) return true;
    return (
      t.title.toLowerCase().includes(normalized) ||
      t.artist.toLowerCase().includes(normalized) ||
      t.album.toLowerCase().includes(normalized) ||
      t.folderName.toLowerCase().includes(normalized)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === "duration") {
      return a.durationSec - b.durationSec;
    }
    return a[sortKey].localeCompare(b[sortKey], "de", { sensitivity: "base" });
  });

  return (
    <section className="panel" aria-label="Musikbibliothek">
      <div className="library-header">
        <div>
          <h2>Musikbibliothek</h2>
          <p className="muted">
            {tracks.length} {tracks.length === 1 ? "Titel" : "Titel"} lokal geladen
          </p>
        </div>
        <div className="library-actions">
          <button
            type="button"
            className="action-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Dateien wählen
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => folderInputRef.current?.click()}
          >
            Ordner wählen
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFilesSelected(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <input
        ref={folderInputRef}
        type="file"
        accept="audio/*"
        multiple
        hidden
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFilesSelected(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <div className="library-toolbar">
        <input
          type="search"
          className="search-input"
          placeholder="Titel, Interpret, Album oder Ordner suchen..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select
          className="sort-select"
          aria-label="Sortierung"
          value={sortKey}
          onChange={(e) => onSortChange(e.target.value as SortKey)}
        >
          <option value="title">Titel (A–Z)</option>
          <option value="artist">Interpret (A–Z)</option>
          <option value="duration">Dauer</option>
        </select>
      </div>

      {isLoading && (
        <p className="muted">Lokale Audiodateien werden eingelesen...</p>
      )}

      {!isLoading && sorted.length === 0 && (
        <p className="muted">
          Noch keine passenden lokalen Titel gefunden. Wähle oben Musikdateien
          oder einen Ordner aus.
        </p>
      )}

      <ul className="track-list">
        {sorted.map((track) => (
          <li key={track.id} className="track-row">
            <button
              type="button"
              className="track-main"
              onClick={() => onPlayTrack(track)}
            >
              <span className="track-title">{track.title}</span>
              <span className="track-sub">
                {track.artist} · {track.folderName}
              </span>
            </button>
            <span className="track-duration">
              {formatDuration(track.durationSec)}
            </span>
            <div className="track-controls">
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => onPlayNext(track)}
                title="Als Nächstes abspielen"
              >
                Als Nächstes
              </button>
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => onAddToQueue(track)}
                title="An Queue anhängen"
              >
                + Queue
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
