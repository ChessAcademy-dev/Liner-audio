import type { TrackItem } from "../types/player";

export interface QueueUpdateResult {
  queue: TrackItem[];
  queueIndex: number;
  currentTrack: TrackItem | null;
}

export function appendToQueue(
  queue: TrackItem[],
  currentIndex: number,
  track: TrackItem
): QueueUpdateResult {
  const nextQueue = [...queue, track];
  const nextIndex = currentIndex < 0 ? 0 : currentIndex;
  return {
    queue: nextQueue,
    queueIndex: nextIndex,
    currentTrack: nextQueue[nextIndex] ?? null
  };
}

export function playNextInQueue(
  queue: TrackItem[],
  currentIndex: number,
  track: TrackItem
): QueueUpdateResult {
  if (queue.length === 0 || currentIndex < 0) {
    return {
      queue: [track],
      queueIndex: 0,
      currentTrack: track
    };
  }
  const insertAt = Math.min(queue.length, currentIndex + 1);
  const nextQueue = [
    ...queue.slice(0, insertAt),
    track,
    ...queue.slice(insertAt)
  ];
  return {
    queue: nextQueue,
    queueIndex: currentIndex,
    currentTrack: nextQueue[currentIndex] ?? null
  };
}

export function removeFromQueue(
  queue: TrackItem[],
  currentIndex: number,
  removeIndex: number
): QueueUpdateResult {
  if (removeIndex < 0 || removeIndex >= queue.length) {
    return {
      queue,
      queueIndex: currentIndex,
      currentTrack: queue[currentIndex] ?? null
    };
  }

  const nextQueue = queue.filter((_, idx) => idx !== removeIndex);
  if (nextQueue.length === 0) {
    return {
      queue: [],
      queueIndex: -1,
      currentTrack: null
    };
  }

  let nextIndex = currentIndex;
  if (removeIndex < currentIndex) {
    nextIndex = Math.max(0, currentIndex - 1);
  } else if (removeIndex === currentIndex) {
    nextIndex = Math.min(removeIndex, nextQueue.length - 1);
  }

  return {
    queue: nextQueue,
    queueIndex: nextIndex,
    currentTrack: nextQueue[nextIndex] ?? null
  };
}

export function moveInQueue(
  queue: TrackItem[],
  currentIndex: number,
  fromIndex: number,
  toIndex: number
): QueueUpdateResult {
  if (
    fromIndex < 0 ||
    fromIndex >= queue.length ||
    toIndex < 0 ||
    toIndex >= queue.length ||
    fromIndex === toIndex
  ) {
    return {
      queue,
      queueIndex: currentIndex,
      currentTrack: queue[currentIndex] ?? null
    };
  }

  const nextQueue = [...queue];
  const [moved] = nextQueue.splice(fromIndex, 1);
  nextQueue.splice(toIndex, 0, moved);

  let nextIndex = currentIndex;
  if (currentIndex === fromIndex) {
    nextIndex = toIndex;
  } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
    nextIndex = currentIndex - 1;
  } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
    nextIndex = currentIndex + 1;
  }

  return {
    queue: nextQueue,
    queueIndex: nextIndex,
    currentTrack: nextQueue[nextIndex] ?? null
  };
}

export function clearQueue(): QueueUpdateResult {
  return {
    queue: [],
    queueIndex: -1,
    currentTrack: null
  };
}
