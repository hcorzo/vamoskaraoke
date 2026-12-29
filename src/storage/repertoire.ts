import type { RepertoireSong } from "../domain/types";
import { REPERTOIRE_KEY } from "./keys";

export function loadRepertoire(): RepertoireSong[] {
  const raw = localStorage.getItem(REPERTOIRE_KEY);
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("unreadable repertoire");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("unreadable repertoire");
  }
  return parsed as RepertoireSong[];
}

export function saveRepertoire(songs: RepertoireSong[]): void {
  localStorage.setItem(REPERTOIRE_KEY, JSON.stringify(songs));
}

export function addRepertoireSong(title: string, artist: string): RepertoireSong[] {
  const songs = [
    ...loadRepertoire(),
    { id: crypto.randomUUID(), title: title.trim(), artist: artist.trim() },
  ];
  saveRepertoire(songs);
  return songs;
}
