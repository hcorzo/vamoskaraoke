# Vamos Karaoke

Phone-friendly karaoke party website. Spanish is the default language. Guests keep a repertoire on this device, join with a 6-digit code, and see the live queue.

## Local setup

```
npm install
copy .env.example to .env and fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm test
npx playwright install chromium
npm run test:e2e
npm run dev
npm run build
npx wrangler pages project create vamoskaraoke --production-branch main
npx wrangler pages deploy dist --project-name=vamoskaraoke
```

On Windows PowerShell, copy the example env file with:

```
Copy-Item .env.example .env
```

Then edit `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Vite reads those values at build time. Live create, join, and queue features need them in `.env` before `npm run build` when you upload `dist` directly.

## Cloudflare Pages

The Pages project must be named `vamoskaraoke`. Never deploy this app to `chessreader-web`.

If Wrangler is not logged in, run `npx wrangler login` first.

Deploy from this folder:

```
npx wrangler whoami
npx wrangler pages project create vamoskaraoke --production-branch main
npm run build
npx wrangler pages deploy dist --project-name=vamoskaraoke
```

If you use Git integration instead of direct upload, set Pages environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for production builds. For direct upload, Vite already baked the local `.env` values into `dist` at build time.

The live sites are `https://vamoskaraoke.com` and `https://letsdokaraoke.com`, with `www` on both domains. Spanish is the default on `vamoskaraoke.com`. English is the default on `letsdokaraoke.com`.

After the first MVP migration, also run `supabase/migrations/20261228_vamoskaraoke_caps.sql` in the Supabase SQL editor. That file adds name and song length caps, party and queue limits, rate limits, a honeypot check, and party lookup by code. Then run `supabase/migrations/20261228_vamoskaraoke_caps_hash_fix.sql` so organizer secrets still hash correctly. Then run `supabase/migrations/20261228_vamoskaraoke_caps_join_fix.sql` if guest join reports an ambiguous `party_id`. Then run `supabase/migrations/20261228_vamoskaraoke_party_night.sql` for organizer names, close-party, timestamps, and the closed-party view. Then run `supabase/migrations/20261229_vamoskaraoke_locale.sql` so create and join store the site language. Then run `supabase/migrations/20261229_vamoskaraoke_usage.sql` for country, region, device, timezone, arrival, and anonymous device id. Usage queries are in `docs/usage-queries.sql`. Then enable Email auth in Supabase with confirm email, set the Site URL to `https://vamoskaraoke.com`, and add redirect URLs for `https://vamoskaraoke.com/**`, `https://www.vamoskaraoke.com/**`, `http://localhost:5173/**`, and `http://127.0.0.1:4173/**`. Then run `supabase/migrations/20261229_vamoskaraoke_organizer_auth.sql` so only a confirmed organizer can create a karaoke. Join and repertoire stay open. Then run `supabase/migrations/20261230_vamoskaraoke_english_security.sql` so the public site cannot list parties, and code lookup plus join are rate-limited by device and hashed network id. Also add redirect URLs for `https://letsdokaraoke.com/**` and `https://www.letsdokaraoke.com/**`.

Cloudflare Pages Functions in `functions/api` add country and region. Set Pages environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` on the `vamoskaraoke` project so those functions can call Supabase. Direct upload still uses `npx wrangler pages deploy dist --project-name=vamoskaraoke` from this folder so Wrangler can include `functions`.

## Custom domain

`vamoskaraoke.com`, `www.vamoskaraoke.com`, `letsdokaraoke.com`, and `www.letsdokaraoke.com` are attached to the `vamoskaraoke` Pages project. Confirm HTTPS loads the Spanish home page on `vamoskaraoke.com` and the English home page on `letsdokaraoke.com`.
