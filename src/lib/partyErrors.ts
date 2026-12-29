export function mapPartyError(message: string): string {
  const value = message.toLowerCase();
  if (value.includes("party not found")) return "notFound";
  if (value.includes("party closed")) return "closed";
  if (value.includes("party full")) return "partyFull";
  if (value.includes("queue full")) return "queueFull";
  if (value.includes("guest song limit")) return "guestSongLimit";
  if (value.includes("rate limited")) return "rateLimited";
  if (value.includes("too long")) return "tooLong";
  if (value.includes("bot rejected")) return "botRejected";
  if (value.includes("client key required")) return "rateLimited";
  return "generic";
}
