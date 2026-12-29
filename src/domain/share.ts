export function partyJoinUrl(code: string, origin = window.location.origin): string {
  return `${origin}/join?code=${encodeURIComponent(code)}`;
}

export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
