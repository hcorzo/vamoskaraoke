import type { QueueItem } from "./types";

export function visibleQueue(items: QueueItem[]): QueueItem[] {
  const current = items.filter((item) => item.status === "current");
  const waiting = items
    .filter((item) => item.status === "waiting")
    .sort((a, b) => a.position - b.position);
  return [...current, ...waiting];
}

export function waitingQueue(items: QueueItem[]): QueueItem[] {
  return items
    .filter((item) => item.status === "waiting")
    .sort((a, b) => a.position - b.position);
}

export function placeInLine(items: QueueItem[], guestId: string): number | null {
  const waiting = waitingQueue(items);
  const index = waiting.findIndex((item) => item.guestId === guestId);
  return index === -1 ? null : index + 1;
}

export function guestIsCurrent(items: QueueItem[], guestId: string): boolean {
  return items.some((item) => item.status === "current" && item.guestId === guestId);
}

export function currentSong(items: QueueItem[]): QueueItem | null {
  return items.find((item) => item.status === "current") ?? null;
}
