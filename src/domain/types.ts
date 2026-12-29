export type RepertoireSong = {
  id: string;
  title: string;
  artist: string;
};

export type QueueStatus = "waiting" | "current" | "done";

export type QueueItem = {
  id: string;
  partyId: string;
  guestId: string;
  displayName: string;
  title: string;
  artist: string;
  position: number;
  status: QueueStatus;
};

export type PartySession = {
  partyId: string;
  code: string;
  guestId: string;
  displayName: string;
};
