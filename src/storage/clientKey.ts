const CLIENT_KEY = "vamoskaraoke.clientKey";

export function readClientKey(): string {
  const existing = localStorage.getItem(CLIENT_KEY);
  if (existing && existing.length >= 8) {
    return existing;
  }

  const next = crypto.randomUUID();
  localStorage.setItem(CLIENT_KEY, next);
  return next;
}
