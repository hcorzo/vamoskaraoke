# Vamos Karaoke — organizer email confirmation

**Date:** 2026-12-29  
**Status:** Approved to implement

## Goal

Keep repertoire and joining a karaoke open. Require a confirmed email only to organize a karaoke.

## Open without an account

- Mi repertorio
- Unirme a un karaoke with display name and 6-digit code
- Viewing a party after joining or organizing on that phone

## Organize flow

- Organizar karaoke still returns to an open party already on that phone
- A new organizer creates an account with email and password, then confirms the email
- A returning organizer signs in with email and password
- After confirmation, the organizer enters a display name and creates the party
- Closed organized parties stay listed on Organizar karaoke for that phone

## Enforcement

- Supabase Auth email/password with confirm email
- `create_party` requires `auth.uid()` and a confirmed email
- Join, queue, and repertoire stay available without login
- Organizer queue actions still use the party secret on that phone

## Out of scope

- Email on join or repertoire
- Magic links
- Donate button
- Paid organizer plans
