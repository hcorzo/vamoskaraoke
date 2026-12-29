export const MAX_DISPLAY_NAME_LENGTH = 40;
export const MAX_SONG_TITLE_LENGTH = 80;
export const MAX_ARTIST_LENGTH = 80;
export const MAX_REPERTOIRE_SONGS = 100;

export function requireTrimmed(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function requireDisplayName(value: string): string | null {
  const trimmed = requireTrimmed(value);
  if (!trimmed || trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    return null;
  }
  return trimmed;
}

export function requireSongTitle(value: string): string | null {
  const trimmed = requireTrimmed(value);
  if (!trimmed || trimmed.length > MAX_SONG_TITLE_LENGTH) {
    return null;
  }
  return trimmed;
}

export function trimArtist(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length > MAX_ARTIST_LENGTH) {
    return null;
  }
  return trimmed;
}

export function isSixDigitCode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}
