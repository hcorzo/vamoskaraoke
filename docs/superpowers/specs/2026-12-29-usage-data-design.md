# Vamos Karaoke — usage data

**Date:** 2026-12-29  
**Status:** Approved to implement

## Goal

Collect useful party and guest facts for later product decisions, including location, without storing raw IP addresses.

## Stored on create and join

- Country and region from Cloudflare
- Language `es` or `en`
- Device `phone`, `tablet`, or `desktop`
- Timezone
- Arrival `create`, `share_link`, or `typed_code`
- Anonymous device id already used for rate limits

## Capture path

- Browser sends language, device, timezone, arrival, and device id
- Cloudflare Pages Function adds country and region from the request
- If the function is unavailable, create and join still work through the existing Supabase RPCs
- New SQL must be run in the Supabase editor
- Pages project `vamoskaraoke` needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the functions

## Out of scope

- Raw IP storage
- GPS
- Public dashboard
