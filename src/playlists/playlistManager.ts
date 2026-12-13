import type { PlaylistItem } from "../types/player";

export function toggleFavoriteId(
  favoriteIds: string[],
  trackId: string
): string[] {
  if (favoriteIds.includes(trackId)) {
    return favoriteIds.filter((id) => id !== trackId);
  }
  return [...favoriteIds, trackId];
}

export function createPlaylist(
  playlists: PlaylistItem[],
  name: string,
  initialTrackIds: string[] = []
): PlaylistItem[] {
  const cleanName = name.trim();
  if (!cleanName) return playlists;

  const newPlaylist: PlaylistItem = {
    id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    trackIds: Array.from(new Set(initialTrackIds)),
    createdAt: Date.now()
  };

  return [...playlists, newPlaylist];
}

export function renamePlaylist(
  playlists: PlaylistItem[],
  playlistId: string,
  newName: string
): PlaylistItem[] {
  const cleanName = newName.trim();
  if (!cleanName) return playlists;

  return playlists.map((pl) =>
    pl.id === playlistId ? { ...pl, name: cleanName } : pl
  );
}

export function deletePlaylist(
  playlists: PlaylistItem[],
  playlistId: string
): PlaylistItem[] {
  return playlists.filter((pl) => pl.id !== playlistId);
}

export function addTrackToPlaylist(
  playlists: PlaylistItem[],
  playlistId: string,
  trackId: string
): PlaylistItem[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (pl.trackIds.includes(trackId)) return pl;
    return { ...pl, trackIds: [...pl.trackIds, trackId] };
  });
}

export function removeTrackFromPlaylist(
  playlists: PlaylistItem[],
  playlistId: string,
  trackId: string
): PlaylistItem[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    return { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) };
  });
}
