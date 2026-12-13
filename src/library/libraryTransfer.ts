import type {
  ImportReport,
  PlaylistItem,
  TrackItem,
  TransferFormat
} from "../types/player";

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

export function exportLibraryData(
  format: TransferFormat,
  tracks: TrackItem[],
  playlists: PlaylistItem[],
  favoriteIds: string[]
): string {
  if (format === "json") {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        favoriteIds,
        playlists,
        tracks
      },
      null,
      2
    );
  }

  if (format === "csv") {
    const header = "title,artist,album,durationSec,uri,folderName";
    const rows = tracks.map((t) =>
      [
        escapeCsvCell(t.title),
        escapeCsvCell(t.artist),
        escapeCsvCell(t.album),
        escapeCsvCell(t.durationSec),
        escapeCsvCell(t.uri),
        escapeCsvCell(t.folderName)
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  if (format === "m3u" || format === "m3u8") {
    const lines: string[] = ["#EXTM3U"];
    for (const track of tracks) {
      const dur = Number.isFinite(track.durationSec) ? Math.max(0, Math.round(track.durationSec)) : -1;
      lines.push(`#EXTINF:${dur},${track.artist} - ${track.title}`);
      lines.push(track.uri);
    }
    return lines.join("\n");
  }

  return tracks
    .map((t) => `${t.artist} - ${t.title} (${t.album}) [${t.uri}]`)
    .join("\n");
}

export function importLibraryData(
  format: TransferFormat,
  content: string,
  existingTracks: TrackItem[],
  existingPlaylists: PlaylistItem[],
  existingFavorites: string[]
): {
  tracks: TrackItem[];
  playlists: PlaylistItem[];
  favoriteIds: string[];
  report: ImportReport;
} {
  const errors: string[] = [];
  const missingReferences: string[] = [];
  let skippedDuplicates = 0;
  let importedTracksCount = 0;
  let importedPlaylistsCount = 0;

  const trimmed = content.trim();
  if (!trimmed) {
    return {
      tracks: existingTracks,
      playlists: existingPlaylists,
      favoriteIds: existingFavorites,
      report: {
        format,
        importedTracksCount: 0,
        importedPlaylistsCount: 0,
        skippedDuplicates: 0,
        missingReferences: [],
        errors: ["Die importierte Datei ist leer."]
      }
    };
  }

  const nextTracks = [...existingTracks];
  let nextPlaylists = [...existingPlaylists];
  let nextFavorites = [...existingFavorites];

  const seenKeys = new Set(
    nextTracks.map((t) => `${t.title.toLowerCase()}|||${t.artist.toLowerCase()}|||${t.uri}`)
  );

  const addTrackCandidate = (candidate: Partial<TrackItem>, lineLabel: string) => {
    const title = (candidate.title ?? "").trim();
    const artist = (candidate.artist ?? "").trim() || "Unbekannter Interpret";
    const uri = (candidate.uri ?? "").trim();

    if (!title && !uri) {
      errors.push(`${lineLabel}: Ungültiger Eintrag ohne Titel und Pfad/URI.`);
      return;
    }

    const resolvedTitle = title || uri.split("/").pop() || "Unbekannter Titel";
    const dupKey = `${resolvedTitle.toLowerCase()}|||${artist.toLowerCase()}|||${uri}`;
    if (seenKeys.has(dupKey)) {
      skippedDuplicates += 1;
      return;
    }

    seenKeys.add(dupKey);
    const id =
      candidate.id && !nextTracks.some((t) => t.id === candidate.id)
        ? candidate.id
        : `imp-${Date.now()}-${nextTracks.length}-${Math.random().toString(36).slice(2, 6)}`;

    nextTracks.push({
      id,
      title: resolvedTitle,
      artist,
      album: (candidate.album ?? "").trim() || "Importiertes Album",
      durationSec:
        typeof candidate.durationSec === "number" && Number.isFinite(candidate.durationSec)
          ? Math.max(0, Math.round(candidate.durationSec))
          : 0,
      uri: uri || `local://missing/${encodeURIComponent(resolvedTitle)}`,
      folderName: (candidate.folderName ?? "").trim() || "Import"
    });
    importedTracksCount += 1;

    if (!uri || uri.startsWith("local://missing/")) {
      missingReferences.push(`${artist} – ${resolvedTitle}`);
    }
  };

  if (format === "json") {
    try {
      const parsed = JSON.parse(trimmed) as {
        tracks?: Array<Partial<TrackItem>>;
        playlists?: PlaylistItem[];
        favoriteIds?: string[];
      };

      if (Array.isArray(parsed.tracks)) {
        parsed.tracks.forEach((item, idx) =>
          addTrackCandidate(item, `JSON Track #${idx + 1}`)
        );
      }

      if (Array.isArray(parsed.playlists)) {
        const existingPlIds = new Set(nextPlaylists.map((p) => p.id));
        for (const pl of parsed.playlists) {
          if (!pl || typeof pl.name !== "string" || !pl.name.trim()) {
            errors.push("Playlist ohne gültigen Namen übersprungen.");
            continue;
          }
          if (existingPlIds.has(pl.id)) {
            skippedDuplicates += 1;
            continue;
          }
          const validTrackIds = Array.isArray(pl.trackIds)
            ? pl.trackIds.filter((tid) => nextTracks.some((t) => t.id === tid))
            : [];
          if (Array.isArray(pl.trackIds) && validTrackIds.length < pl.trackIds.length) {
            missingReferences.push(`Playlist "${pl.name}": Einige Titel-IDs fehlen.`);
          }
          nextPlaylists = [
            ...nextPlaylists,
            {
              id: pl.id,
              name: pl.name.trim(),
              trackIds: validTrackIds,
              createdAt: typeof pl.createdAt === "number" ? pl.createdAt : Date.now()
            }
          ];
          existingPlIds.add(pl.id);
          importedPlaylistsCount += 1;
        }
      }

      if (Array.isArray(parsed.favoriteIds)) {
        for (const fid of parsed.favoriteIds) {
          if (typeof fid === "string" && !nextFavorites.includes(fid)) {
            nextFavorites.push(fid);
          }
        }
      }
    } catch {
      errors.push("JSON-Datei konnte nicht geparst werden (Syntaxfehler).");
    }
  } else if (format === "csv") {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    lines.forEach((line, index) => {
      if (index === 0 && line.toLowerCase().startsWith("title,artist")) {
        return;
      }
      const cols = parseCsvLine(line);
      if (cols.length < 2) {
        errors.push(`CSV Zeile ${index + 1}: Zu wenige Spalten.`);
        return;
      }
      addTrackCandidate(
        {
          title: cols[0],
          artist: cols[1],
          album: cols[2] ?? "Importiertes Album",
          durationSec: Number(cols[3] ?? 0),
          uri: cols[4] ?? "",
          folderName: cols[5] ?? "CSV-Import"
        },
        `CSV Zeile ${index + 1}`
      );
    });
  } else if (format === "m3u" || format === "m3u8") {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let pendingTitle = "";
    let pendingArtist = "Unbekannter Interpret";
    let pendingDuration = 0;

    lines.forEach((line, index) => {
      if (line.startsWith("#EXTM3U")) return;
      if (line.startsWith("#EXTINF:")) {
        const rest = line.slice("#EXTINF:".length);
        const commaIdx = rest.indexOf(",");
        const durPart = commaIdx >= 0 ? rest.slice(0, commaIdx) : rest;
        const infoPart = commaIdx >= 0 ? rest.slice(commaIdx + 1).trim() : "";
        pendingDuration = Math.max(0, Math.round(Number(durPart) || 0));
        const dashSplit = infoPart.split(" - ");
        if (dashSplit.length >= 2) {
          pendingArtist = dashSplit[0].trim() || "Unbekannter Interpret";
          pendingTitle = dashSplit.slice(1).join(" - ").trim();
        } else {
          pendingTitle = infoPart;
        }
        return;
      }
      if (line.startsWith("#")) return;

      const fallbackName = line.split("/").pop()?.replace(/\.[^/.]+$/, "") ?? `Titel ${index + 1}`;
      addTrackCandidate(
        {
          title: pendingTitle || fallbackName,
          artist: pendingArtist,
          durationSec: pendingDuration,
          uri: line,
          folderName: format.toUpperCase()
        },
        `${format.toUpperCase()} Zeile ${index + 1}`
      );
      pendingTitle = "";
      pendingArtist = "Unbekannter Interpret";
      pendingDuration = 0;
    });
  } else {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    lines.forEach((line, index) => {
      const dashParts = line.split(" - ");
      if (dashParts.length >= 2) {
        addTrackCandidate(
          {
            artist: dashParts[0].trim(),
            title: dashParts.slice(1).join(" - ").trim(),
            folderName: "TXT-Import"
          },
          `TXT Zeile ${index + 1}`
        );
      } else {
        addTrackCandidate(
          {
            title: line,
            artist: "Unbekannter Interpret",
            folderName: "TXT-Import"
          },
          `TXT Zeile ${index + 1}`
        );
      }
    });
  }

  return {
    tracks: nextTracks,
    playlists: nextPlaylists,
    favoriteIds: nextFavorites,
    report: {
      format,
      importedTracksCount,
      importedPlaylistsCount,
      skippedDuplicates,
      missingReferences,
      errors
    }
  };
}
