import type { ActiveParty, PartyRole, RememberedParty } from "../domain/types";
import {
  ACTIVE_PARTY_KEY,
  DISPLAY_NAME_KEY,
  PARTY_HISTORY_KEY,
  guestKey,
  organizerKey,
} from "./keys";

export function saveDisplayName(name: string): void {
  localStorage.setItem(DISPLAY_NAME_KEY, name);
}

export function readDisplayName(): string | null {
  return localStorage.getItem(DISPLAY_NAME_KEY);
}

export function saveGuestId(partyId: string, guestId: string): void {
  localStorage.setItem(guestKey(partyId), guestId);
}

export function readGuestId(partyId: string): string | null {
  return localStorage.getItem(guestKey(partyId));
}

export function saveOrganizerSecret(partyId: string, secret: string): void {
  localStorage.setItem(organizerKey(partyId), secret);
}

export function readOrganizerSecret(partyId: string): string | null {
  return localStorage.getItem(organizerKey(partyId));
}

export function saveActiveParty(party: ActiveParty): void {
  localStorage.setItem(ACTIVE_PARTY_KEY, JSON.stringify(party));
}

export function readActiveParty(): ActiveParty | null {
  const raw = localStorage.getItem(ACTIVE_PARTY_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ActiveParty>;
    if (!parsed.partyId || !parsed.code) {
      return null;
    }
    return {
      partyId: parsed.partyId,
      code: String(parsed.code),
      closed: Boolean(parsed.closed),
    };
  } catch {
    return null;
  }
}

export function markActivePartyClosed(partyId: string): void {
  const current = readActiveParty();
  if (current?.partyId === partyId) {
    saveActiveParty({ ...current, closed: true });
  }
  const remembered = readPartyHistory().find((party) => party.partyId === partyId);
  if (remembered) {
    rememberParty({ ...remembered, closed: true });
  }
}

function isRememberedParty(value: unknown): value is RememberedParty {
  if (!value || typeof value !== "object") {
    return false;
  }
  const party = value as Partial<RememberedParty>;
  return Boolean(
    party.partyId &&
      party.code &&
      (party.role === "organizer" || party.role === "guest"),
  );
}

function writePartyHistory(parties: RememberedParty[]): void {
  localStorage.setItem(PARTY_HISTORY_KEY, JSON.stringify(parties));
}

export function readPartyHistory(): RememberedParty[] {
  const raw = localStorage.getItem(PARTY_HISTORY_KEY);
  let parties: RememberedParty[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        parties = parsed.filter(isRememberedParty).map((party) => ({
          partyId: party.partyId,
          code: String(party.code),
          role: party.role,
          closed: Boolean(party.closed),
          organizerName: party.organizerName ?? null,
          updatedAt: party.updatedAt ?? new Date(0).toISOString(),
        }));
      }
    } catch {
      parties = [];
    }
  }

  const active = readActiveParty();
  if (active && !parties.some((party) => party.partyId === active.partyId)) {
    const role: PartyRole | null = readOrganizerSecret(active.partyId)
      ? "organizer"
      : readGuestId(active.partyId)
        ? "guest"
        : null;
    if (role) {
      parties = [
        {
          partyId: active.partyId,
          code: active.code,
          role,
          closed: active.closed,
          organizerName: null,
          updatedAt: new Date().toISOString(),
        },
        ...parties,
      ];
      writePartyHistory(parties);
    }
  }

  return parties;
}

export function rememberParty(
  party: Omit<RememberedParty, "updatedAt" | "organizerName"> & {
    organizerName?: string | null;
    updatedAt?: string;
  },
): void {
  const next: RememberedParty = {
    partyId: party.partyId,
    code: party.code,
    role: party.role,
    closed: party.closed,
    organizerName: party.organizerName ?? null,
    updatedAt: party.updatedAt ?? new Date().toISOString(),
  };
  const history = readPartyHistory().filter((item) => item.partyId !== next.partyId);
  writePartyHistory([next, ...history]);
}

export function listClosedOrganizedParties(): RememberedParty[] {
  return readPartyHistory()
    .filter((party) => party.role === "organizer" && party.closed)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function listClosedGuestParties(): RememberedParty[] {
  return readPartyHistory()
    .filter((party) => party.role === "guest" && party.closed)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
