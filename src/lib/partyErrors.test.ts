import { mapPartyError } from "./partyErrors";

test("maps known party and cap errors", () => {
  expect(mapPartyError("party not found")).toBe("notFound");
  expect(mapPartyError("party closed")).toBe("closed");
  expect(mapPartyError("party full")).toBe("partyFull");
  expect(mapPartyError("queue full")).toBe("queueFull");
  expect(mapPartyError("guest song limit")).toBe("guestSongLimit");
  expect(mapPartyError("rate limited")).toBe("rateLimited");
  expect(mapPartyError("display name too long")).toBe("tooLong");
  expect(mapPartyError("bot rejected")).toBe("botRejected");
  expect(mapPartyError("organizer login required")).toBe("loginRequired");
  expect(mapPartyError("email not confirmed")).toBe("emailNotConfirmed");
  expect(mapPartyError("email rate limit exceeded")).toBe("rateLimited");
});
