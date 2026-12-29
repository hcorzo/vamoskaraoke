import { guestIsCurrent, placeInLine, visibleQueue } from "./queue";
import type { QueueItem } from "./types";

const items: QueueItem[] = [
  { id: "1", partyId: "p", guestId: "g1", displayName: "Ana", title: "A", artist: "", position: 1, status: "done" },
  { id: "2", partyId: "p", guestId: "g2", displayName: "Luis", title: "B", artist: "", position: 2, status: "current" },
  { id: "3", partyId: "p", guestId: "g1", displayName: "Ana", title: "C", artist: "", position: 3, status: "waiting" },
  { id: "4", partyId: "p", guestId: "g3", displayName: "Mia", title: "D", artist: "", position: 4, status: "waiting" },
];

test("hides done songs and keeps waiting order", () => {
  expect(visibleQueue(items).map((item) => item.id)).toEqual(["2", "3", "4"]);
});

test("place in line counts waiting songs only", () => {
  expect(placeInLine(items, "g1")).toBe(1);
  expect(placeInLine(items, "g3")).toBe(2);
  expect(placeInLine(items, "g2")).toBeNull();
  expect(guestIsCurrent(items, "g2")).toBe(true);
});
