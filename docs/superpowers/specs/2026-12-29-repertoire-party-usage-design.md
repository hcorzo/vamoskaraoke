# Vamos Karaoke — repertoire tools, karaoke screen, and usage data

**Date:** 2026-12-29  
**Status:** Approved to implement, commit with commit-tree, and push  
**Depends on:** party-night UI, closed-party history, Fiesta styling

## Goal

Make the repertoire and karaoke screens easier to use on a phone, and start collecting simple usage facts so later product decisions are based on real parties.

## Karaoke screen

- One song appears once. Organizer actions sit on that song card.
- Party code is the heading. Host name stays as a small line under it.
- Copy code and WhatsApp sit side by side.
- Current song is one highlighted card. Organizer sees YouTube and Listo there.
- Waiting songs are numbered. Organizer sees compact Move up, Move down, and Mark current.
- Close karaoke stays at the bottom as a quieter control.
- Add song stays behind one button. If the repertoire is empty, skip the empty-device sentence and show the title/artist form.
- Closed-party save-to-repertoire sits on each song card.

## Repertoire page

- Show the total song count.
- Export CSV (`title,artist`) and import CSV, appending new songs at the bottom.
- Import skips blank titles and duplicates, and stops at 100 songs with a count of leftovers.
- Empty repertoire asks for confirmation.
- Move up and down change the saved order. First and last songs cannot move further.
- Filter has a clear button. While filtering, show matched count against the total, for example `12 de 40 canciones`.
- Number songs by their place in the full list.
- Remove stays available with confirmation, as a compact control.

## Usage data

- Store `es` or `en` when a party is created or a guest joins.
- Do not store IP addresses, precise location, or device fingerprints.
- Provide SQL queries for parties, guests, songs, and recent activity.
- No public dashboard in this pass.
- Frontend falls back to the current create/join RPCs if the locale migration is not applied yet.

## Out of scope

- Deploy, unless asked later
- Custom admin dashboard
- IP or geo tracking
- Guest accounts

## Success

- Phone karaoke screen shows each queued song once, with compact organizer actions.
- Repertoire can be emptied, reordered, imported, exported, filtered, and counted.
- `npm test` and `npm run test:e2e` pass, with screenshots of the new screens.
- Changes are committed with commit-tree and pushed. Live SQL for locale is documented for the SQL editor.
