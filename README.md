# Vamos Karaoke

Phone-friendly karaoke party website. Spanish is the default language. Guests keep a repertoire on the phone, join with a 6-digit code, and see the live queue.

## Local setup

```
npm install
copy .env.example to .env and fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm test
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

The first party may use the printed `*.pages.dev` URL.

## Custom domain

After Pages is up, attach `vamoskaraoke.com` as a custom domain in the Cloudflare dashboard:

1. Open **Workers & Pages**.
2. Open the `vamoskaraoke` project.
3. Open **Custom domains**.
4. Add `vamoskaraoke.com`.

The domain is already registered on Cloudflare, so the CNAME/apex record can be created from that screen. Confirm HTTPS loads the Spanish home page.

`www` can be added later as DNS.
