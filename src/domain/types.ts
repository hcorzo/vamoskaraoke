export type RepertoireSong = {
  id: string;
  title: string;
  artist: string;
  savedAt?: string;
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
  addedAt?: string;
  currentAt?: string | null;
};

export type PartyDetails = {
  id: string;
  code: string;
  organizerName: string;
  closedAt: string | null;
  createdAt: string | null;
  isClosed: boolean;
};

export type PartySession = {
  partyId: string;
  code: string;
  guestId: string;
  displayName: string;
};

export type ActiveParty = {
  partyId: string;
  code: string;
  closed: boolean;
};

export type PartyRole = "organizer" | "guest";

export type RememberedParty = {
  partyId: string;
  code: string;
  role: PartyRole;
  closed: boolean;
  organizerName: string | null;
  updatedAt: string;
};
