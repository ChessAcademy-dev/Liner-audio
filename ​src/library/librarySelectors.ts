import type { AlbumGroup, ArtistGroup, TrackItem } from "../types/player";

export function filterTracksByQuery(
  tracks: TrackItem[],
  query: string
): TrackItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return tracks;

  return tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(normalized) ||
      t.artist.toLowerCase().includes(normalized) ||
      t.album.toLowerCase().includes(normalized) ||
      t.folderName.toLowerCase().includes(normalized)
  );
}

export function groupTracksByArtist(tracks: TrackItem[]): ArtistGroup[] {
  const map = new Map<string, TrackItem[]>();
  for (const track of tracks) {
    const key = track.artist.trim() || "Unbekannter Interpret";
    const list = map.get(key) ?? [];
    list.push(track);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .map(([name, artistTracks]) => {
      const albums = Array.from(
        new Set(artistTracks.map((t) => t.album.trim() || "Lokales Album"))
      ).sort((a, b) => a.localeCompare(b, "de", { sensitivity: "base" }));
      return {
        name,
        tracks: artistTracks,
        albums
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de", { sensitivity: "base" }));
}

export function groupTracksByAlbum(tracks: TrackItem[]): AlbumGroup[] {
  const map = new Map<string, TrackItem[]>();
  for (const track of tracks) {
    const albumName = track.album.trim() || "Lokales Album";
    const artistName = track.artist.trim() || "Unbekannter Interpret";
    const key = `${albumName}|||${artistName}`;
    const list = map.get(key) ?? [];
    list.push(track);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .map(([key, albumTracks]) => {
      const [title, artist] = key.split("|||");
      const totalDurationSec = albumTracks.reduce(
        (sum, t) => sum + (Number.isFinite(t.durationSec) ? Math.max(0, t.durationSec) : 0),
        0
      );
      return {
        title,
        artist,
        tracks: albumTracks,
        totalDurationSec
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));
}
