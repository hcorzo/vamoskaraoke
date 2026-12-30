# Let's Do Karaoke — English site

**Date:** 2026-12-29  
**Status:** Approved

## Goal

Add an English website at `letsdokaraoke.com` for the same karaoke product. Keep one app, one party database, and 6-digit codes. Make organizer emails follow the site language. Tighten party lookup so people cannot list or easily guess parties.

## Domains and brand

- `vamoskaraoke.com` is the Spanish site
- `letsdokaraoke.com` is the English site
- Both domains serve the same Cloudflare Pages project `vamoskaraoke`
- The language selector stays on both sites
- First visit to `vamoskaraoke.com` defaults to Spanish
- First visit to `letsdokaraoke.com` defaults to English
- A later language choice on that domain is stored on that phone
- The visible name follows the language:
  - Spanish: **Vamos Karaoke**
  - English: **Let's Do Karaoke**
- Footer contact follows the language:
  - Spanish: `hcorzo@vamoskaraoke.com`
  - English: `hcorzo@letsdokaraoke.com`
- Share links, WhatsApp messages, and confirmation redirects stay on the domain in use
- Repertoire stays on the phone and is stored separately for each domain

## Shared infrastructure

Both sites share:

- Git repo and Pages project `vamoskaraoke`
- Pages Functions for create, join, and party lookup
- Supabase database, Auth, and Realtime
- Zoho SMTP
- 6-digit party codes, so a guest can join the same party from either domain

Each site has its own PayPal donate button:

- English: current button `EDJUT4EGNUYJW`, because that donation page is already in English
- Spanish: `https://www.paypal.com/donate/?hosted_button_id=MQNYEN6LY3KPQ`

## Organizer emails

Signup, confirmation resend, and password reset send language-specific emails:

- Spanish when the action starts on `vamoskaraoke.com`
- English when the action starts on `letsdokaraoke.com`

The app stores the site language on the organizer account and passes the current site as the confirmation or reset return address. Supabase Auth templates choose Spanish or English from that language. Redirect URLs must include both domains.

`hcorzo@letsdokaraoke.com` needs a mailbox or alias after the domain is purchased. Until that exists, the English footer can wait for the new address.

## Party security

Keep 6-digit codes.

- The public site can no longer read the `parties` table as a list
- Party lookup happens only by code, through a limited function
- Code lookup and join are rate-limited by device id and by network address
- Raw IP addresses are not stored
- Existing caps stay: name and song lengths, 40 guests, 80 queue songs, 12 active songs per guest, honeypot, 36-hour close
- Organizer actions stay behind the party secret stored on the organizer phone
- Live queue updates must keep working after the party list is closed

## Setup the user still needs to do

1. Buy `letsdokaraoke.com` — done
2. Attach `letsdokaraoke.com` and `www.letsdokaraoke.com` to Pages project `vamoskaraoke`
3. Add those HTTPS addresses to Supabase Auth redirect URLs
4. Create `hcorzo@letsdokaraoke.com` as a mailbox or alias
5. Create the Spanish PayPal donate button and send the link — done: `MQNYEN6LY3KPQ`
6. Run the new SQL in the Supabase editor
7. Update the Auth email templates

## Out of scope

- 8-digit party codes
- A separate copy of the app or a second Supabase project
- English-only or Spanish-only sites with no language selector
- Raw IP storage
- A public usage dashboard
