import {
  MAX_ARTIST_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_SONG_TITLE_LENGTH,
  requireDisplayName,
  requireSongTitle,
  requireTrimmed,
  trimArtist,
} from "./validation";

test("rejects blank song titles and names", () => {
  expect(requireTrimmed("   ")).toBeNull();
  expect(requireTrimmed(" Ana ")).toBe("Ana");
});

test("rejects display names longer than 40 characters", () => {
  expect(requireDisplayName("a".repeat(MAX_DISPLAY_NAME_LENGTH))).toBe(
    "a".repeat(MAX_DISPLAY_NAME_LENGTH),
  );
  expect(requireDisplayName("a".repeat(MAX_DISPLAY_NAME_LENGTH + 1))).toBeNull();
});

test("rejects song titles longer than 80 characters", () => {
  expect(requireSongTitle("a".repeat(MAX_SONG_TITLE_LENGTH + 1))).toBeNull();
  expect(requireSongTitle(" Bésame Mucho ")).toBe("Bésame Mucho");
});

test("rejects artists longer than 80 characters", () => {
  expect(trimArtist("a".repeat(MAX_ARTIST_LENGTH + 1))).toBeNull();
  expect(trimArtist(" Consuelo ")).toBe("Consuelo");
});
