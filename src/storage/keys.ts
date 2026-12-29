export const LOCALE_KEY = "vamoskaraoke.locale";
export const DISPLAY_NAME_KEY = "vamoskaraoke.displayName";
export const REPERTOIRE_KEY = "vamoskaraoke.repertoire";
export const ACTIVE_PARTY_KEY = "vamoskaraoke.activeParty";
export const PARTY_HISTORY_KEY = "vamoskaraoke.partyHistory";

export function guestKey(partyId: string): string {
  return `vamoskaraoke.guest.${partyId}`;
}

export function organizerKey(partyId: string): string {
  return `vamoskaraoke.organizer.${partyId}`;
}
