# Vamos Karaoke — copy, smoke tests, and Fiesta UI

**Date:** 2026-12-28  
**Status:** Approved to implement, commit, push, and deploy  
**Depends on:** `docs/superpowers/specs/2026-12-28-vamoskaraoke-mvp-design.md`

## Goal

Make the live karaoke site easier to trust and nicer to use: fix the copy issues found on the current screens, add a Playwright smoke suite that screenshots every page, and restyle the app in the Fiesta look.

## Decisions

- Work order: copy fixes, then Playwright screenshots, then Fiesta UI, then screenshot review.
- Keep the brand heading **Vamos Karaoke** in both languages.
- Add a translated home subtitle: Spanish `Canta con tus amigos`, English `Sing with your friends`.
- Empty repertoire copy uses **device**, not phone:
  - Spanish: `Todavía no hay canciones guardadas en este dispositivo.`
  - English: `There are no songs saved on this device yet.`
- Language switch appears on every page, not only home.
- Inner pages get a **Inicio** / **Home** link back to `/`.
- Visual direction: **Fiesta**. Bright party gradient, white and translucent rounded buttons, readable type, 44px tap targets.
- Smoke tests use Playwright, not Cypress.
- Screenshots: every page in Spanish and English, phone and desktop, including empty repertoire, join error, guest queue, organizer queue, and the your-turn popup.
- Playwright talks to the real local Vite app and the existing Supabase project. No ChessReader systems.
- Deploy remains Cloudflare Pages project `vamoskaraoke`.

## Out of scope

- Accounts, ads, voting, native apps, YouTube embed
- Connecting Pages to GitHub
- Changing Supabase schema

## Success

- EN on home changes the subtitle and actions; the brand stays Vamos Karaoke.
- Empty repertoire never says teléfono/phone.
- `npm test` and `npm run test:e2e` pass.
- Screenshot review finds no leftover copy, overflow, or missing language switch.
- `vamoskaraoke.com` serves the new build after Pages deploy.
