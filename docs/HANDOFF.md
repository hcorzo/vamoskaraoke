# Vamos Karaoke — conversation handoff

Use this as the starting brief for a new agent in `D:\workspace\vamoskaraoke`.

**Date:** 2026-12-28  
**Repo:** `D:\workspace\vamoskaraoke` (cloned from `https://github.com/hcorzo/vamoskaraoke.git`, empty except docs)  
**Design spec:** `docs/superpowers/specs/2026-12-28-vamoskaraoke-mvp-design.md`  
**This chat started in the ChessReader workspace.** Do not mix this product with ChessReader.

The user was asked to review the design spec before implementation. Confirm spec approval, then write an implementation plan before coding.

---

## Origin

The idea came from a Christmas Eve party where the user was the DJ. They collected song requests, searched YouTube for karaoke versions, and played videos on a projector. Guests struggled to remember songs. The user wants an app so guests can keep a repertoire, submit songs to a party queue, and see whose turn it is.

First parties are expected to be mostly **Spanish-speaking**. English still matters because karaoke nights mix languages.

---

## Product decisions (locked)

| Topic | Decision |
|--------|----------|
| Name / primary domain | **vamoskaraoke.com** (buy this, not `www.vamoskaraoke.com`) |
| Later English domain | `karaokenext.com` only if money is available; not now |
| Form factor | Phone-friendly **website**, no install. Organizer can use a laptop. |
| Home actions | Organize party / edit repertoire / join party |
| Join | Display name + 6-digit code. No account, no password. |
| Repertoire | `localStorage` on that phone/browser. Not cookies, not sessionStorage. |
| Add songs | **Agregar a la cola** (tap). No drag-and-drop in MVP. |
| Queue order | New songs go to the **end**. Organizer can move up/down. |
| Current song | Organizer marks current. Guests see place in line. |
| Finish song | Organizer taps **Listo**: current song leaves; next becomes current. |
| YouTube | Organizer button opens a **new tab** search: `karaoke` + title + artist. In MVP. |
| Language | **Spanish first**. i18n from day one: one page set, `es` + `en` files. Not two apps. |
| Ads | Later. Do not delay MVP. |
| Likes / stars | Later. |
| Native apps, accounts | Later. |

Rejected / avoided names: `karaoking.com` (existing brands), `karaokeando.com` (taken; live Spanish karaoke site).

---

## Architecture (locked)

**Approach 1:** Cloudflare Pages + Supabase.

1. React website on **Cloudflare Pages** (new project, not `chessreader-web`).
2. **Supabase** for parties, codes, guests, live queue.
3. Browser `localStorage` for repertoire and organizer secret.

Reuse ChessReader **know-how** (Cloudflare domain, Pages, Wrangler, React web). Do **not** share ChessReader infra: no `thechessreader.com`, no `chessreader-prod` AWS, no Cognito, no ChessReader API/secrets.

Same Cloudflare account is fine. Same Zoho org is fine later: ChessReader is on **Zoho Mail Lite**, which can host multiple domains. **No new Zoho account.** Email is optional for MVP.

`www` is DNS, not a second registration. After Pages is up, both `vamoskaraoke.com` and `www.vamoskaraoke.com` can point at the site.

A `*.pages.dev` URL is enough for the first party if DNS is not ready.

---

## MVP screens

**Home (Spanish default):** Organizar karaoke · Mi repertorio · Unirme a un karaoke · ES/EN switch.

**Repertoire:** add title + optional artist; persists after closing the tab.

**Create party:** organizer name → 6-digit code; store organizer secret in that browser.

**Join:** name + code; wrong code errors and does not join.

**Guest queue:** live list, current song, place in line, add from repertoire or on the fly (ask to save new song to repertoire). Guests cannot reorder.

**Organizer queue:** YouTube search, move up/down, mark current, **Listo**. Only one current song. If another is marked current, the previous current returns to waiting.

Anyone with the code can join and add songs. Only the organizer secret can reorder or advance.

---

## Out of scope for the two-day MVP

Ads, voting, drag-and-drop, accounts, cross-device repertoire, native apps, YouTube embed/autoplay, `karaokenext.com`, ChessReader systems.

---

## Two-day feasibility

Yes for this cut. No for the original full list (ads, voting, drag, native, accounts).

Build order from the spec:

1. Repo, Spanish home, i18n shell  
2. Repertoire in `localStorage`  
3. Supabase create/join  
4. Live queue  
5. Organizer controls + YouTube  
6. Deploy Cloudflare Pages  
7. Rehearse on two phones + laptop  

---

## Current status

- Domain chosen: `vamoskaraoke.com`. User was on Cloudflare Register Domain; purchase may or may not be complete.
- Empty GitHub repo cloned to `D:\workspace\vamoskaraoke`.
- Design spec written; **not committed**; implementation **not started**.
- User asked to review the spec before an implementation plan.

## Instructions for the next agent

1. Read `docs/superpowers/specs/2026-12-28-vamoskaraoke-mvp-design.md`.
2. Confirm the user approves the spec (or apply requested edits).
3. Do not start coding until the spec is approved.
4. Then write an implementation plan and build in `D:\workspace\vamoskaraoke` only.
5. Keep ChessReader untouched.
6. Commit only if the user asks.
