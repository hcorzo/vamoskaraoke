import {
  addRepertoireSong,
  filterRepertoire,
  loadRepertoire,
  removeRepertoireSong,
} from "./repertoire";

beforeEach(() => {
  localStorage.clear();
});

test("starts empty", () => {
  expect(loadRepertoire()).toEqual([]);
});

test("persists title and optional artist after reload", () => {
  addRepertoireSong("Bésame Mucho", "Consuelo Velázquez");
  addRepertoireSong("Cielito Lindo", "");

  expect(loadRepertoire()).toEqual([
    expect.objectContaining({ title: "Bésame Mucho", artist: "Consuelo Velázquez" }),
    expect.objectContaining({ title: "Cielito Lindo", artist: "" }),
  ]);
});

test("does not treat unreadable JSON as an empty repertoire", () => {
  localStorage.setItem("vamoskaraoke.repertoire", "{bad");

  expect(() => loadRepertoire()).toThrow();
  expect(localStorage.getItem("vamoskaraoke.repertoire")).toBe("{bad");
});

test("does not treat a non-array stored value as an empty repertoire", () => {
  localStorage.setItem("vamoskaraoke.repertoire", JSON.stringify({ title: "Bésame Mucho" }));

  expect(() => loadRepertoire()).toThrow();
  expect(localStorage.getItem("vamoskaraoke.repertoire")).toBe(
    JSON.stringify({ title: "Bésame Mucho" }),
  );
});

test("rejects a repertoire larger than 100 songs", () => {
  for (let index = 0; index < 100; index += 1) {
    addRepertoireSong(`Song ${index}`, "");
  }

  expect(() => addRepertoireSong("One more", "")).toThrow(/repertoire full/);
  expect(loadRepertoire()).toHaveLength(100);
});

test("stores a saved timestamp and can remove or filter songs", () => {
  addRepertoireSong("Bésame Mucho", "Consuelo Velázquez");
  addRepertoireSong("Cielito Lindo", "");
  const songs = loadRepertoire();

  expect(songs[0]?.savedAt).toBeTruthy();
  expect(filterRepertoire(songs, "cielito")).toEqual([
    expect.objectContaining({ title: "Cielito Lindo" }),
  ]);
  expect(removeRepertoireSong(songs[0]!.id)).toEqual([
    expect.objectContaining({ title: "Cielito Lindo" }),
  ]);
});

test("does not overwrite unreadable storage when adding a song", () => {
  localStorage.setItem("vamoskaraoke.repertoire", "{bad");

  expect(() => addRepertoireSong("Bésame Mucho", "Consuelo Velázquez")).toThrow();
  expect(localStorage.getItem("vamoskaraoke.repertoire")).toBe("{bad");
});
