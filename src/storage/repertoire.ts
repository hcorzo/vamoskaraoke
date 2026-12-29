import type { RepertoireSong } from "../domain/types";
import { MAX_REPERTOIRE_SONGS } from "../domain/validation";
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
  const current = loadRepertoire();
  const trimmedTitle = title.trim();
  const trimmedArtist = artist.trim();
  const duplicate = current.find(
    (song) =>
      song.title.toLowerCase() === trimmedTitle.toLowerCase() &&
      song.artist.toLowerCase() === trimmedArtist.toLowerCase(),
  );
  if (duplicate) {
    return current;
  }
  if (current.length >= MAX_REPERTOIRE_SONGS) {
    throw new Error("repertoire full");
  }
  const songs = [
    ...current,
    {
      id: crypto.randomUUID(),
      title: trimmedTitle,
      artist: trimmedArtist,
      savedAt: new Date().toISOString(),
    },
  ];
  saveRepertoire(songs);
  return songs;
}

export function removeRepertoireSong(songId: string): RepertoireSong[] {
  const songs = loadRepertoire().filter((song) => song.id !== songId);
  saveRepertoire(songs);
  return songs;
}

export function filterRepertoire(songs: RepertoireSong[], query: string): RepertoireSong[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return songs;
  }
  return songs.filter(
    (song) =>
      song.title.toLowerCase().includes(needle) || song.artist.toLowerCase().includes(needle),
  );
}
