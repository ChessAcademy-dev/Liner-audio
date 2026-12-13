import { describe, expect, it } from "vitest";
import {
  filterTracksByQuery,
  groupTracksByAlbum,
  groupTracksByArtist
} from "../src/library/librarySelectors";
import {
  exportLibraryData,
  importLibraryData
} from "../src/library/libraryTransfer";
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  removeTrackFromPlaylist,
  renamePlaylist,
  toggleFavoriteId
} from "../src/playlists/playlistManager";
import type { TrackItem } from "../src/types/player";

const sampleTracks: TrackItem[] = [
  {
    id: "t1",
    title: "Nightfall",
    artist: "Klangwerk",
    album: "Horizon",
    durationSec: 210,
    uri: "file:///music/nightfall.mp3",
    folderName: "Horizon"
  },
  {
    id: "t2",
    title: "Dawn",
    artist: "Klangwerk",
    album: "Horizon",
    durationSec: 195,
    uri: "file:///music/dawn.mp3",
    folderName: "Horizon"
  },
  {
    id: "t3",
    title: "Glass Rain",
    artist: "Nordlicht",
    album: "Echoes",
    durationSec: 240,
    uri: "file:///music/glass_rain.flac",
    folderName: "Echoes"
  }
];

describe("Phase 4 – Favoriten, Playlists & Gruppierung", () => {
  it("schaltet Favoriten um und verwaltet Playlists", () => {
    const fav1 = toggleFavoriteId([], "t1");
    expect(fav1).toEqual(["t1"]);
    expect(toggleFavoriteId(fav1, "t1")).toEqual([]);

    const pl1 = createPlaylist([], "Abendmix", ["t1"]);
    expect(pl1).toHaveLength(1);
    const plId = pl1[0].id;

    const pl2 = addTrackToPlaylist(pl1, plId, "t2");
    expect(pl2[0].trackIds).toEqual(["t1", "t2"]);

    const pl3 = renamePlaylist(pl2, plId, "Später Mix");
    expect(pl3[0].name).toBe("Später Mix");

    const pl4 = removeTrackFromPlaylist(pl3, plId, "t1");
    expect(pl4[0].trackIds).toEqual(["t2"]);

    expect(deletePlaylist(pl4, plId)).toEqual([]);
  });

  it("gruppiert nach Künstler und Alben und filtert Suchanfragen", () => {
    const artists = groupTracksByArtist(sampleTracks);
    expect(artists.map((a) => a.name)).toEqual(["Klangwerk", "Nordlicht"]);

    const albums = groupTracksByAlbum(sampleTracks);
    expect(albums).toHaveLength(2);
    expect(albums[0].totalDurationSec).toBe(405);

    expect(filterTracksByQuery(sampleTracks, "glass")).toHaveLength(1);
  });

  it("exportiert und importiert JSON, CSV, M3U, M3U8 und TXT mit Duplikat-Erkennung", () => {
    for (const fmt of ["json", "csv", "m3u", "m3u8", "txt"] as const) {
      const exported = exportLibraryData(fmt, sampleTracks, [], ["t1"]);
      expect(exported.length).toBeGreaterThan(0);

      const imported = importLibraryData(fmt, exported, [], [], []);
      expect(imported.tracks.length).toBeGreaterThanOrEqual(3);

      const duplicateRun = importLibraryData(
        fmt,
        exported,
        imported.tracks,
        imported.playlists,
        imported.favoriteIds
      );
      expect(duplicateRun.report.skippedDuplicates).toBeGreaterThanOrEqual(3);
    }
  });
});
