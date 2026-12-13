export interface LyricLine {
  timeSec: number;
  text: string;
  translation?: string;
}

export interface ParsedLyrics {
  lines: LyricLine[];
  isSynced: boolean;
}

const TIMESTAMP_REGEX = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

export function parseLyricsContent(
  rawText: string,
  translationText?: string
): ParsedLyrics {
  const clean = rawText.replace(/\r\n/g, "\n").trim();
  if (!clean) {
    return { lines: [], isSynced: false };
  }

  const translationLines = translationText
    ? translationText
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  const rawLines = clean.split("\n");
  const timedEntries: Array<{ timeSec: number; text: string }> = [];
  let hasTimestamp = false;

  rawLines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    // LRC Metadaten-Tags wie [ti:...] oder [ar:...] ignorieren
    if (/^\[[a-zA-Z]{2,5}:[^\]]+\]$/.test(trimmed)) {
      return;
    }

    const matches = Array.from(trimmed.matchAll(TIMESTAMP_REGEX));
    if (matches.length > 0) {
      hasTimestamp = true;
      const textOnly = trimmed.replace(TIMESTAMP_REGEX, "").trim();
      for (const m of matches) {
        const mins = Number(m[1] ?? 0);
        const secs = Number(m[2] ?? 0);
        const fracRaw = m[3] ?? "0";
        const fracSec = Number(fracRaw) / Math.pow(10, fracRaw.length);
        const timeSec = Number((mins * 60 + secs + fracSec).toFixed(2));
        timedEntries.push({
          timeSec,
          text: textOnly || "♪"
        });
      }
    } else {
      timedEntries.push({
        timeSec: idx * 4,
        text: trimmed
      });
    }
  });

  if (hasTimestamp) {
    timedEntries.sort((a, b) => a.timeSec - b.timeSec);
  }

  const lines: LyricLine[] = timedEntries.map((entry, i) => ({
    timeSec: entry.timeSec,
    text: entry.text,
    translation: translationLines[i] || undefined
  }));

  return {
    lines,
    isSynced: hasTimestamp
  };
}

export function findActiveLyricIndex(
  lines: LyricLine[],
  positionSec: number,
  offsetSec = 0
): number {
  if (lines.length === 0) return -1;
  const effectiveTime = Math.max(0, positionSec + offsetSec);

  let activeIdx = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (effectiveTime >= lines[i].timeSec) {
      activeIdx = i;
    } else {
      break;
    }
  }
  return activeIdx;
}

export function computeLineProgress(
  lines: LyricLine[],
  activeIndex: number,
  positionSec: number,
  durationSec: number,
  offsetSec = 0
): number {
  if (activeIndex < 0 || activeIndex >= lines.length) return 0;
  const currentTime = Math.max(0, positionSec + offsetSec);
  const startSec = lines[activeIndex].timeSec;
  const nextSec =
    activeIndex + 1 < lines.length
      ? lines[activeIndex + 1].timeSec
      : Math.max(startSec + 4, durationSec || startSec + 6);

  const span = Math.max(0.25, nextSec - startSec);
  return Math.max(0, Math.min(1, (currentTime - startSec) / span));
}
