import type { ActiveParty } from "../domain/types";
import { ACTIVE_PARTY_KEY, DISPLAY_NAME_KEY, guestKey, organizerKey } from "./keys";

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
}
