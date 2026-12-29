export function mapPartyError(message: string): string {
  const value = message.toLowerCase();
  if (value.includes("party not found")) return "notFound";
  if (value.includes("party closed")) return "closed";
  if (value.includes("party full")) return "partyFull";
  if (value.includes("queue full")) return "queueFull";
  if (value.includes("guest song limit")) return "guestSongLimit";
  if (value.includes("rate limited") || value.includes("rate limit")) return "rateLimited";
  if (value.includes("too long")) return "tooLong";
  if (value.includes("bot rejected")) return "botRejected";
  if (value.includes("client key required")) return "rateLimited";
  if (value.includes("organizer login required")) return "loginRequired";
  if (value.includes("email not confirmed")) return "emailNotConfirmed";
  if (value.includes("invalid login")) return "invalidLogin";
  if (value.includes("email taken")) return "emailTaken";
  if (value.includes("weak password")) return "weakPassword";
  return "generic";
}
