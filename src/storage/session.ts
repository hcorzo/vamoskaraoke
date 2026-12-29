import { DISPLAY_NAME_KEY, guestKey, organizerKey } from "./keys";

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
