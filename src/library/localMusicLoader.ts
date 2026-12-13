import type { TrackItem } from "../types/player";

const AUDIO_EXTENSIONS = [
  ".mp3",
  ".flac",
  ".wav",
  ".ogg",
  ".m4a",
  ".aac",
  ".opus",
  ".webm"
];

export function isSupportedAudioFile(file: File): boolean {
  if (file.type.startsWith("audio/")) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function parseArtistAndTitle(fileName: string): {
  artist: string;
  title: string;
} {
  const withoutExt = fileName.replace(/\.[^/.]+$/, "").replace(/_/g, " ").trim();
  const separatorMatch = withoutExt.match(/^(.+?)\s+-\s+(.+)$/);
  if (separatorMatch) {
    return {
      artist: separatorMatch[1].trim() || "Unbekannter Interpret",
      title: separatorMatch[2].trim() || "Unbekannter Titel"
    };
  }
  return {
    artist: "Unbekannter Interpret",
    title: withoutExt || "Unbekannter Titel"
  };
}

function readAudioDurationSec(url: string): Promise<number> {
  return new Promise((resolve) => {
    if (typeof Audio === "undefined") {
      resolve(0);
      return;
    }
    const audio = new Audio();
    audio.preload = "metadata";
    const cleanup = () => {
      audio.removeAttribute("src");
      audio.load();
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.max(0, Math.round(audio.duration)) : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

export async function loadTracksFromFileList(
  fileList: FileList | File[]
): Promise<TrackItem[]> {
  const files = Array.from(fileList).filter(isSupportedAudioFile);
  const tracks: TrackItem[] = [];

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const objectUrl = typeof URL !== "undefined" ? URL.createObjectURL(file) : file.name;
    const { artist, title } = parseArtistAndTitle(file.name);
    const relativePath = (file as File & { webkitRelativePath?: string })
      .webkitRelativePath;
    const parts = relativePath ? relativePath.split("/") : [];
    const folderName = parts.length > 1 ? parts[parts.length - 2] : "Lokale Dateien";
    const album = folderName !== "Lokale Dateien" ? folderName : "Lokales Album";
    const durationSec = await readAudioDurationSec(objectUrl);

    tracks.push({
      id: `${file.name}-${file.size}-${file.lastModified}-${i}`,
      title,
      artist,
      album,
      durationSec,
      uri: objectUrl,
      folderName
    });
  }

  return tracks;
}

export function revokeTrackObjectUrls(tracks: TrackItem[]): void {
  if (typeof URL === "undefined") return;
  for (const track of tracks) {
    if (track.uri.startsWith("blob:")) {
      URL.revokeObjectURL(track.uri);
    }
  }
}
