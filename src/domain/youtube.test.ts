import { youtubeSearchUrl } from "./youtube";

test("includes karaoke, title, and artist", () => {
  expect(youtubeSearchUrl("Bésame Mucho", "Consuelo Velázquez")).toBe(
    "https://www.youtube.com/results?search_query=" +
      encodeURIComponent("karaoke Bésame Mucho Consuelo Velázquez"),
  );
});

test("omits artist when empty", () => {
  expect(youtubeSearchUrl("Cielito Lindo", "")).toBe(
    "https://www.youtube.com/results?search_query=" + encodeURIComponent("karaoke Cielito Lindo"),
  );
});
