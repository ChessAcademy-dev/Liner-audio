import { useRef, useState } from "react";
import type {
  AlbumGroup,
  ArtistGroup,
  ImportReport,
  PlaylistItem,
  TrackItem,
  TransferFormat
} from "../types/player";

interface FavoritesViewProps {
  tracks: TrackItem[];
  favoriteIds: string[];
  onPlayTrack: (track: TrackItem) => void;
  onToggleFavorite: (trackId: string) => void;
}

export function FavoritesView({
  tracks,
  favoriteIds,
  onPlayTrack,
  onToggleFavorite
}: FavoritesViewProps) {
  const favTracks = tracks.filter((t) => favoriteIds.includes(t.id));

  return (
    <section className="panel" aria-label="Favoriten">
      <h2>Favoriten ({favTracks.length})</h2>
      {favTracks.length === 0 ? (
        <p className="muted">
          Noch keine Favoriten markiert. Tippe in der Bibliothek auf „♥“, um
          Songs hinzuzufügen.
        </p>
      ) : (
        <ul className="track-list">
          {favTracks.map((track) => (
            <li key={track.id} className="track-row">
              <button
                type="button"
                className="track-main"
                onClick={() => onPlayTrack(track)}
              >
                <span className="track-title">{track.title}</span>
                <span className="track-sub">{track.artist}</span>
              </button>
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => onToggleFavorite(track.id)}
              >
                ♥ Entfernen
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface PlaylistsViewProps {
  tracks: TrackItem[];
  playlists: PlaylistItem[];
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (playlistId: string, name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrack: (playlistId: string, trackId: string) => void;
  onPlayPlaylist: (playlistTracks: TrackItem[]) => void;
}

export function PlaylistsView({
  tracks,
  playlists,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRemoveTrack,
  onPlayPlaylist
}: PlaylistsViewProps) {
  const [newName, setNewName] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    playlists[0]?.id ?? null
  );
  const [renameText, setRenameText] = useState("");

  const activePlaylist =
    playlists.find((p) => p.id === selectedId) ?? playlists[0] ?? null;

  const resolvedTracks: TrackItem[] = activePlaylist
    ? activePlaylist.trackIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is TrackItem => Boolean(t))
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreatePlaylist(newName);
    setNewName("");
  };

  return (
    <section className="panel" aria-label="Playlists">
      <h2>Playlists ({playlists.length})</h2>

      <form className="library-toolbar" onSubmit={handleCreate}>
        <input
          type="text"
          className="search-input"
          placeholder="Neue Playlist anlegen..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" className="action-btn">
          Erstellen
        </button>
      </form>

      {playlists.length === 0 ? (
        <p className="muted">Noch keine Playlists vorhanden.</p>
      ) : (
        <div className="playlist-layout">
          <ul className="track-list">
            {playlists.map((pl) => (
              <li key={pl.id} className="track-row">
                <button
                  type="button"
                  className="track-main"
                  onClick={() => {
                    setSelectedId(pl.id);
                    setRenameText(pl.name);
                  }}
                >
                  <span className="track-title">{pl.name}</span>
                  <span className="track-sub">
                    {pl.trackIds.length}{" "}
                    {pl.trackIds.length === 1 ? "Titel" : "Titel"}
                  </span>
                </button>
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={() => onDeletePlaylist(pl.id)}
                >
                  Löschen
                </button>
              </li>
            ))}
          </ul>

          {activePlaylist && (
            <div className="playlist-detail">
              <div className="queue-header">
                <h3>{activePlaylist.name}</h3>
                <button
                  type="button"
                  className="action-btn"
                  disabled={resolvedTracks.length === 0}
                  onClick={() => onPlayPlaylist(resolvedTracks)}
                >
                  Abspielen
                </button>
              </div>

              <div className="library-toolbar">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Neuer Name..."
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                />
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={() => {
                    if (renameText.trim()) {
                      onRenamePlaylist(activePlaylist.id, renameText);
                      setRenameText("");
                    }
                  }}
                >
                  Umbenennen
                </button>
              </div>

              {resolvedTracks.length === 0 ? (
                <p className="muted">Diese Playlist enthält noch keine Titel.</p>
              ) : (
                <ul className="track-list">
                  {resolvedTracks.map((t) => (
                    <li key={t.id} className="track-row">
                      <div className="track-main">
                        <span className="track-title">{t.title}</span>
                        <span className="track-sub">{t.artist}</span>
                      </div>
                      <button
                        type="button"
                        className="mini-chip-btn"
                        onClick={() => onRemoveTrack(activePlaylist.id, t.id)}
                      >
                        Entfernen
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

interface ArtistsAlbumsViewProps {
  mode: "artists" | "albums";
  artists: ArtistGroup[];
  albums: AlbumGroup[];
  onPlayTrackList: (list: TrackItem[]) => void;
}

export function ArtistsAlbumsView({
  mode,
  artists,
  albums,
  onPlayTrackList
}: ArtistsAlbumsViewProps) {
  return (
    <section
      className="panel"
      aria-label={mode === "artists" ? "Künstler" : "Alben"}
    >
      <h2>{mode === "artists" ? "Künstler" : "Alben"}</h2>

      {mode === "artists" ? (
        artists.length === 0 ? (
          <p className="muted">Keine Künstler in der lokalen Bibliothek.</p>
        ) : (
          <ul className="track-list">
            {artists.map((artist) => (
              <li key={artist.name} className="track-row">
                <div className="track-main">
                  <span className="track-title">{artist.name}</span>
                  <span className="track-sub">
                    {artist.tracks.length} Titel · {artist.albums.length} Alben
                  </span>
                </div>
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={() => onPlayTrackList(artist.tracks)}
                >
                  Abspielen
                </button>
              </li>
            ))}
          </ul>
        )
      ) : albums.length === 0 ? (
        <p className="muted">Keine Alben in der lokalen Bibliothek.</p>
      ) : (
        <ul className="track-list">
          {albums.map((album) => (
            <li key={`${album.title}-${album.artist}`} className="track-row">
              <div className="track-main">
                <span className="track-title">{album.title}</span>
                <span className="track-sub">
                  {album.artist} · {album.tracks.length} Titel
                </span>
              </div>
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => onPlayTrackList(album.tracks)}
              >
                Album starten
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface TransferViewProps {
  lastExportText: string;
  lastReport: ImportReport | null;
  onExport: (format: TransferFormat) => void;
  onImportContent: (format: TransferFormat, content: string) => void;
}

const FORMATS: TransferFormat[] = ["json", "csv", "m3u", "m3u8", "txt"];

export function TransferView({
  lastExportText,
  lastReport,
  onExport,
  onImportContent
}: TransferViewProps) {
  const [selectedFormat, setSelectedFormat] = useState<TransferFormat>("json");
  const [rawInput, setRawInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="panel" aria-label="Import und Export">
      <h2>Import & Export</h2>
      <p className="muted">
        Unterstützt JSON, CSV, M3U, M3U8 und TXT ohne Cloud oder externe Dienste.
      </p>

      <div className="home-actions">
        {FORMATS.map((fmt) => (
          <button
            key={fmt}
            type="button"
            className="action-btn"
            onClick={() => {
              setSelectedFormat(fmt);
              onExport(fmt);
            }}
          >
            Export {fmt.toUpperCase()}
          </button>
        ))}
      </div>

      {lastExportText && (
        <div className="transfer-box">
          <span className="track-sub">Export-Vorschau:</span>
          <textarea
            className="transfer-textarea"
            readOnly
            rows={5}
            value={lastExportText}
          />
        </div>
      )}

      <div className="transfer-box">
        <div className="queue-header">
          <span className="track-sub">Import-Format wählen:</span>
          <select
            className="sort-select"
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value as TransferFormat)}
          >
            {FORMATS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,.m3u,.m3u8,.txt,text/plain,application/json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            void file.text().then((txt) => {
              setRawInput(txt);
              onImportContent(selectedFormat, txt);
            });
            e.target.value = "";
          }}
        />

        <textarea
          className="transfer-textarea"
          rows={5}
          placeholder="Inhalt einfügen oder Datei laden..."
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
        />

        <div className="home-actions">
          <button
            type="button"
            className="action-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Datei laden
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => onImportContent(selectedFormat, rawInput)}
          >
            Text importieren
          </button>
        </div>
      </div>

      {lastReport && (
        <div className="transfer-report">
          <p className="muted">
            Import ({lastReport.format.toUpperCase()}):{" "}
            {lastReport.importedTracksCount} Titel,{" "}
            {lastReport.importedPlaylistsCount} Playlists übernommen ·{" "}
            {lastReport.skippedDuplicates} Duplikate übersprungen.
          </p>
          {lastReport.missingReferences.length > 0 && (
            <p className="muted">
              Fehlende Referenzen: {lastReport.missingReferences.join(", ")}
            </p>
          )}
          {lastReport.errors.length > 0 && (
            <p className="error-text">
              Hinweise/Fehler: {lastReport.errors.join(" | ")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
