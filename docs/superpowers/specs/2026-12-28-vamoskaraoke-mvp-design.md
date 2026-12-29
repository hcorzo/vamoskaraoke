# Vamos Karaoke — MVP Design Spec

**Product:** Vamos Karaoke  
**Domain:** [vamoskaraoke.com](https://vamoskaraoke.com)  
**Repo:** `vamoskaraoke`  
**Date:** 2026-12-28  
**Status:** Draft for user review

---

## 1. Problem and goal

At a house karaoke party, guests struggle to remember songs, the DJ collects titles by shouting across the room, and nobody can see whose turn it is. The DJ still searches YouTube and plays the video on a projector.

**Goal of the two-day MVP:** a phone-friendly website where guests keep a personal song list, join a party with a 6-digit code, and see a live queue. The organizer runs that queue from a laptop, searches YouTube, and advances singers.

**Primary language:** Spanish. The same screens support English through i18n. Song titles stay in the language the singer typed.

---

## 2. Scope

### In scope

- Home with three actions: organize a party, edit repertoire, join a party
- Create a party and show a 6-digit code
- Join with a display name and that code (no account, no password)
- Personal repertoire stored in the browser (`localStorage`)
- Add a repertoire song to the queue, or type a new song and optionally save it to the repertoire
- New songs go to the **end** of the queue
- Guests see the live queue, the current song, and their place in line
- Organizer can move a song up or down
- Organizer can mark the current song
- Organizer **Buscar en YouTube** opens a new tab with `karaoke` + title + artist
- Organizer **Listo** removes the current song; the next song becomes current
- i18n-ready UI: one set of pages, `es` default, `en` strings in the same structure
- Hosting on Cloudflare Pages; live party data in Supabase
- Separate from ChessReader: domain, Pages project, backend, and secrets

### Out of scope

- Ads
- Likes, stars, or voting
- Drag-and-drop
- Accounts, passwords, or repertoire sync across devices
- Native iOS or Android apps
- YouTube embed or automatic playback
- Buying `karaokenext.com` (optional later English redirect)
- ChessReader AWS, Cognito, API, or `thechessreader.com`

---

## 3. Architecture

Three pieces:

1. **Website** — React app on Cloudflare Pages. Guests use phones. The organizer can use the DJ laptop.
2. **Supabase** — parties, 6-digit codes, guests, and the live queue. Queue changes push to every open client.
3. **Browser storage** — repertoire and the organizer secret stay on the device that created or saved them.

```
Phone / laptop browser
  ├─ React UI (Cloudflare Pages)
  ├─ localStorage: repertoire, display name, organizer secret
  └─ Supabase: join party, read/write queue, realtime updates
```

No ChessReader infrastructure is shared.

---

## 4. Screens and flow

### Home

Three actions:

1. **Organizar karaoke**
2. **Mi repertorio**
3. **Unirme a un karaoke**

A language switch (ES / EN) is on this page. Default is Spanish.

### Repertoire

- Add title, and artist if known
- List stays on that phone after the tab closes
- Clearing site data, a private window, or a different phone starts empty

### Create party

- Organizer enters a display name
- App creates a party, stores the organizer secret in that browser, and shows the 6-digit code
- Organizer sees the queue with controls

### Join party

- Guest enters display name and 6-digit code
- Wrong code: error, no join
- Guest sees the live queue and **Agregar a la cola**

### Add to queue

- From repertoire: one tap adds that song to the end
- On the fly: type title (and artist), add to the end, then ask whether to save it to the repertoire
- A guest, including the organizer, may add more than one song
- Guests cannot reorder

### Organizer queue

- Same live list guests see
- **Buscar en YouTube** on the current song, new tab
- Move a song up or down (someone may need a break)
- Mark which song is current. Only one song is current. If another song was current, it goes back to `waiting` in its place in the order.
- **Listo**: current song leaves the queue; the next waiting song becomes current
- If the queue is empty after **Listo**, there is no current song

The organizer is the browser that created the party. Guests cannot use organizer controls.

---

## 5. i18n

- One React page tree, not separate ES and EN apps
- UI strings live in translation files (`es`, `en`)
- Default locale: `es`
- Song titles and artist names are user content and are not translated
- English copy may land in the same two days; if time is tight, the English file can follow immediately after Spanish screens work, with no page rewrite

---

## 6. Data

### Party

- `id`
- `code` — 6 digits, unique among all parties in the MVP
- `createdAt`
- `currentQueueItemId` — nullable

### Guest

- `id`
- `partyId`
- `displayName`
- `joinedAt`

### Queue item

- `id`
- `partyId`
- `guestId`
- `displayName` — copied at add time so the list still reads if needed
- `title`
- `artist` — optional
- `position` — order in the waiting queue
- `status` — `waiting`, `current`, or `done`

**Listo** sets the current item to `done` and hides it from the queue. The next `waiting` item by `position` becomes `current`.

### Organizer secret

- Created with the party
- Stored in the creating browser
- Required for reorder, mark current, and **Listo**
- The YouTube button is shown only on the organizer view
- Guests never receive this secret

### Repertoire (device only)

- `id`
- `title`
- `artist` — optional

Not stored in Supabase unless the guest adds that song to a party queue. The queue then stores title, artist, and display name.

---

## 7. YouTube search

Organizer button only. Build:

`https://www.youtube.com/results?search_query=` + URL-encoded `karaoke {title} {artist}`

If artist is empty, use `karaoke {title}`. Open in a new tab. No YouTube API.

---

## 8. Errors

The app reports failure. It does not fail silently.

| Case | Behavior |
|------|----------|
| Wrong or unknown 6-digit code | Show that the party was not found. Do not join. |
| Empty display name or empty song title | Keep the form open and ask for the missing field. |
| Queue write or refresh fails | Keep the last good list on screen and say it could not update. |
| Guest tries an organizer action | Reject. Controls are not shown on the guest view. |
| Missing artist on YouTube search | Search `karaoke` + title only. |

---

## 9. Safety

- Party model: anyone with the 6-digit code can join and add songs
- Only the organizer secret can change order or advance the queue
- 6-digit codes are unguessable enough for a house party; this is not a public lobby with anonymous strangers as the threat model
- No ChessReader accounts, keys, or AWS
- Repertoire stays on the device unless that song is added to a party

---

## 10. Testing before a real party

- Create a party; join from a second phone
- Add a song from repertoire and a song typed on the fly; confirm the save-to-repertoire prompt
- Confirm new songs land at the end
- Move a song up and down; confirm guests see the new order
- Mark current; **Listo**; confirm the next song becomes current and places in line update
- Confirm YouTube opens a new tab with the karaoke search
- Close the tab and confirm repertoire is still there
- Confirm a guest phone cannot reorder or tap **Listo**
- Switch UI language if English strings are present; Spanish remains the default

---

## 11. Domain and hosting notes

- Primary domain: `vamoskaraoke.com`
- First party may use the Pages `*.pages.dev` URL if DNS is not ready
- Same Cloudflare account as ChessReader is fine; new Pages project required
- Zoho: no new account. ChessReader is on Zoho Mail Lite, which can host more than one domain. Email is optional for the MVP
- `karaokenext.com` can be bought later and redirected

---

## 12. Two-day build order

1. Repo, Spanish home page, i18n shell
2. Repertoire in `localStorage`
3. Supabase party create / join
4. Live queue: add, display, place in line
5. Organizer controls: current, up/down, Listo, YouTube search
6. Deploy to Cloudflare Pages
7. Party rehearsal on two phones plus the laptop
