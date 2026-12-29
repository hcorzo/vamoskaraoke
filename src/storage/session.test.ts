import { beforeEach, expect, test } from "vitest";
import {
  listClosedGuestParties,
  listClosedOrganizedParties,
  rememberParty,
} from "./session";

beforeEach(() => {
  localStorage.clear();
});

test("closed organized parties are listed separately from guest parties", () => {
  rememberParty({
    partyId: "org-1",
    code: "111111",
    role: "organizer",
    closed: true,
    organizerName: "Ana",
  });
  rememberParty({
    partyId: "guest-1",
    code: "222222",
    role: "guest",
    closed: true,
    organizerName: "Luis",
  });
  rememberParty({
    partyId: "open-1",
    code: "333333",
    role: "organizer",
    closed: false,
    organizerName: "Ana",
  });

  expect(listClosedOrganizedParties().map((party) => party.code)).toEqual(["111111"]);
  expect(listClosedGuestParties().map((party) => party.code)).toEqual(["222222"]);
});
