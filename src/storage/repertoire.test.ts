import { addRepertoireSong, loadRepertoire } from "./repertoire";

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

test("does not overwrite unreadable storage when adding a song", () => {
  localStorage.setItem("vamoskaraoke.repertoire", "{bad");

  expect(() => addRepertoireSong("Bésame Mucho", "Consuelo Velázquez")).toThrow();
  expect(localStorage.getItem("vamoskaraoke.repertoire")).toBe("{bad");
});
