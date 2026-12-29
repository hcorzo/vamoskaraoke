import { csvEscape, parseCsv } from "../domain/csv";
import type { RepertoireSong } from "../domain/types";
import {
  MAX_ARTIST_LENGTH,
  MAX_REPERTOIRE_SONGS,
  MAX_SONG_TITLE_LENGTH,
  requireSongTitle,
  trimArtist,
} from "../domain/validation";
import { REPERTOIRE_KEY } from "./keys";

export type RepertoireImportResult = {
  songs: RepertoireSong[];
  added: number;
  skippedDuplicate: number;
  skippedInvalid: number;
  skippedFull: number;
};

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

export function clearRepertoire(): RepertoireSong[] {
  saveRepertoire([]);
  return [];
}

export function moveRepertoireSong(
  songId: string,
  direction: "up" | "down",
): RepertoireSong[] {
  const songs = loadRepertoire();
  const index = songs.findIndex((song) => song.id === songId);
  if (index === -1) {
    return songs;
  }
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= songs.length) {
    return songs;
  }
  const next = [...songs];
  const current = next[index]!;
  next[index] = next[swapWith]!;
  next[swapWith] = current;
  saveRepertoire(next);
  return next;
}

export function exportRepertoireCsv(songs: RepertoireSong[]): string {
  const lines = [
    "title,artist",
    ...songs.map((song) => `${csvEscape(song.title)},${csvEscape(song.artist)}`),
  ];
  return `\uFEFF${lines.join("\n")}\n`;
}

function isHeaderRow(title: string, artist: string): boolean {
  const normalizedTitle = title.trim().toLowerCase();
  const normalizedArtist = artist.trim().toLowerCase();
  return (
    (normalizedTitle === "title" || normalizedTitle === "titulo" || normalizedTitle === "título") &&
    (normalizedArtist === "" ||
      normalizedArtist === "artist" ||
      normalizedArtist === "artista")
  );
}

export function importRepertoireCsv(text: string): RepertoireImportResult {
  const current = loadRepertoire();
  const rows = parseCsv(text);
  let added = 0;
  let skippedDuplicate = 0;
  let skippedInvalid = 0;
  let skippedFull = 0;
  const next = [...current];

  rows.forEach((row, index) => {
    const title = (row[0] ?? "").trim();
    const artist = (row[1] ?? "").trim();
    if (index === 0 && isHeaderRow(title, artist)) {
      return;
    }
    const validTitle = requireSongTitle(title);
    const validArtist = trimArtist(artist);
    if (!validTitle || validArtist === null || title.length > MAX_SONG_TITLE_LENGTH) {
      skippedInvalid += 1;
      return;
    }
    if (validArtist.length > MAX_ARTIST_LENGTH) {
      skippedInvalid += 1;
      return;
    }
    const duplicate = next.find(
      (song) =>
        song.title.toLowerCase() === validTitle.toLowerCase() &&
        song.artist.toLowerCase() === validArtist.toLowerCase(),
    );
    if (duplicate) {
      skippedDuplicate += 1;
      return;
    }
    if (next.length >= MAX_REPERTOIRE_SONGS) {
      skippedFull += 1;
      return;
    }
    next.push({
      id: crypto.randomUUID(),
      title: validTitle,
      artist: validArtist,
      savedAt: new Date().toISOString(),
    });
    added += 1;
  });

  saveRepertoire(next);
  return { songs: next, added, skippedDuplicate, skippedInvalid, skippedFull };
}
