export function youtubeSearchUrl(title: string, artist: string): string {
  const query = artist.trim()
    ? `karaoke ${title.trim()} ${artist.trim()}`
    : `karaoke ${title.trim()}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
