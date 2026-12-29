# Vamos Karaoke MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a phone-friendly karaoke party website where guests keep a local repertoire, join with a 6-digit code, and watch a live queue while the organizer searches YouTube and advances singers.

**Architecture:** Vite + React SPA on a new Cloudflare Pages project. Supabase stores parties, guests, and the live queue; Postgres RPCs enforce organizer-secret checks. Repertoire, display name, guest id, and organizer secret stay in `localStorage`. One React page tree with `es` default and `en` strings.

**Tech Stack:** React 19, TypeScript, Vite, React Router, i18next, `@supabase/supabase-js`, Vitest, Testing Library, Cloudflare Pages, Supabase (Postgres + Realtime + RPC).

## Global Constraints

- Work only in `D:\workspace\vamoskaraoke`. Do not change ChessReader.
- Do not share ChessReader AWS, Cognito, API, Pages project (`chessreader-web`), domain (`thechessreader.com`), or secrets.
- Primary domain: `vamoskaraoke.com` (not `www`; `www` is DNS later). Domain registration is ready. First party may use `*.pages.dev` if DNS is not attached yet.
- Hosting: Cloudflare Pages, new project named `vamoskaraoke`. Same Cloudflare account as ChessReader is allowed.
- Backend: new Supabase project. No ChessReader keys.
- Phone website, no install. Organizer can use a laptop.
- Home actions: Organizar karaoke / Mi repertorio / Unirme a un karaoke.
- Join with display name + 6-digit code. No accounts.
- Repertoire in `localStorage` on that device. Not cookies, not sessionStorage.
- Tap **Agregar a la cola**. No drag-and-drop.
- New songs go to the end. Organizer can move up/down.
- Organizer marks current song; **Listo** advances the queue. Only one current song.
- Organizer YouTube button opens a new tab: `karaoke` + title + artist.
- Spanish first. i18n from day one: one set of pages, `es` + `en` files. Default locale `es`.
- Song titles and artist names are user content and are not translated.
- Ads, likes, native apps, accounts, YouTube embed, voting, cross-device repertoire: later / out of scope.
- Email optional. No new Zoho account.
- The app reports failure. It does not fail silently.
- Commit only if the user asks. Skip every Commit step unless the user explicitly requests a commit.
- Spec: `docs/superpowers/specs/2026-12-28-vamoskaraoke-mvp-design.md`.

## Locked implementation decisions

These fill spec gaps so every task uses the same names and behavior.

- Package manager: npm. Node 22+.
- Routes: `/`, `/repertoire`, `/organize`, `/join`, `/party/:code`.
- Organizer vs guest on `/party/:code`: if `localStorage` has an organizer secret for that party id, show organizer controls. Guests never see those controls.
- `localStorage` keys:
  - `vamoskaraoke.locale` → `"es"` | `"en"`
  - `vamoskaraoke.displayName` → string
  - `vamoskaraoke.repertoire` → JSON `RepertoireSong[]`
  - `vamoskaraoke.guest.<partyId>` → guest uuid
  - `vamoskaraoke.organizer.<partyId>` → organizer secret uuid
- Place in line: 1-based index of the guest's earliest `waiting` song among `waiting` songs ordered by `position`. If the guest owns the `current` song, UI shows they are singing now. If they have no active song, hide place in line.
- First songs stay `waiting` until the organizer marks one current. Empty queue has no current song.
- **Listo** with no current song is a no-op and the button is disabled.
- Moving up/down swaps `position` with the adjacent `waiting` item. Current and done items are not moved by up/down. The current song keeps its `position` when it later returns to `waiting`.
- Mark current: previous `current` item becomes `waiting` and keeps its `position`.
- Organizer secret: `crypto.randomUUID()` generated in the `create_party` RPC, returned once, stored only in the creating browser. Database stores SHA-256 hex of the secret. Guests never receive the secret or the hash.
- Party code: 6 digits, zero-padded, unique. RPC retries on collision.
- Env vars (Vite): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Never commit real values. `.env.example` lists the names only.
- New Pages project: `vamoskaraoke`. Do not deploy to `chessreader-web`.

## File structure

```
docs/superpowers/plans/2026-12-28-vamoskaraoke-mvp.md
docs/superpowers/specs/2026-12-28-vamoskaraoke-mvp-design.md
.env.example
.gitignore
index.html
package.json
tsconfig.json
tsconfig.app.json
tsconfig.node.json
vite.config.ts
vitest.config.ts
public/_redirects
src/main.tsx
src/App.tsx
src/index.css
src/vite-env.d.ts
src/i18n/index.ts
src/i18n/es.json
src/i18n/en.json
src/storage/keys.ts
src/storage/repertoire.ts
src/storage/session.ts
src/domain/types.ts
src/domain/youtube.ts
src/domain/queue.ts
src/domain/validation.ts
src/lib/supabase.ts
src/lib/partyApi.ts
src/pages/HomePage.tsx
src/pages/RepertoirePage.tsx
src/pages/OrganizePage.tsx
src/pages/JoinPage.tsx
src/pages/PartyPage.tsx
src/components/LanguageSwitch.tsx
src/components/QueueList.tsx
src/components/AddSongForm.tsx
src/components/OrganizerControls.tsx
src/test/setup.ts
src/storage/repertoire.test.ts
src/domain/youtube.test.ts
src/domain/queue.test.ts
src/domain/validation.test.ts
src/pages/HomePage.test.tsx
src/pages/RepertoirePage.test.tsx
src/pages/JoinPage.test.tsx
src/pages/PartyPage.test.tsx
supabase/migrations/20261228_vamoskaraoke_mvp.sql
README.md
```

---

### Task 1: Scaffold, i18n shell, Spanish home

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `.gitignore`, `.env.example`, `public/_redirects`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`, `src/i18n/index.ts`, `src/i18n/es.json`, `src/i18n/en.json`, `src/components/LanguageSwitch.tsx`, `src/pages/HomePage.tsx`, `src/test/setup.ts`, `src/pages/HomePage.test.tsx`
- Test: `src/pages/HomePage.test.tsx`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `i18n` default export from `src/i18n/index.ts` with `lng` default `"es"`
  - `HomePage` rendering three links/buttons: organize, repertoire, join
  - `LanguageSwitch` writing `vamoskaraoke.locale`

- [ ] **Step 1: Write the failing home-page test**

Create `src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

Create `src/pages/HomePage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { HomePage } from "./HomePage";

test("Spanish home shows the three party actions by default", async () => {
  await i18n.changeLanguage("es");
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  expect(screen.getByRole("heading", { name: "Vamos Karaoke" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Organizar karaoke" })).toHaveAttribute("href", "/organize");
  expect(screen.getByRole("link", { name: "Mi repertorio" })).toHaveAttribute("href", "/repertoire");
  expect(screen.getByRole("link", { name: "Unirme a un karaoke" })).toHaveAttribute("href", "/join");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/pages/HomePage.test.tsx`

Expected: FAIL because the app and test script do not exist yet.

- [ ] **Step 3: Scaffold the Vite React TypeScript app without deleting `docs/`**

From `D:\workspace\vamoskaraoke`:

```powershell
npm create vite@latest .tmp-vite -- --template react-ts
```

Move generated files into the repo root, keep `docs/`, then delete `.tmp-vite`.

Install runtime and test deps:

```powershell
npm install react-router-dom i18next react-i18next @supabase/supabase-js
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Set `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  }
}
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
```

Create `public/_redirects`:

```
/*    /index.html   200
```

Create `.gitignore`:

```
node_modules
dist
.env
.env.local
.dev.vars
```

Create `.env.example`:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Create `src/i18n/es.json`:

```json
{
  "appName": "Vamos Karaoke",
  "home": {
    "organize": "Organizar karaoke",
    "repertoire": "Mi repertorio",
    "join": "Unirme a un karaoke"
  },
  "language": {
    "es": "ES",
    "en": "EN"
  },
  "repertoire": {
    "title": "Mi repertorio",
    "songTitle": "Título",
    "artist": "Artista (opcional)",
    "add": "Agregar",
    "empty": "Todavía no hay canciones en este teléfono.",
    "needTitle": "Escribe el título de la canción."
  },
  "organize": {
    "title": "Organizar karaoke",
    "name": "Tu nombre",
    "create": "Crear karaoke",
    "needName": "Escribe tu nombre.",
    "codeLabel": "Código de la fiesta"
  },
  "join": {
    "title": "Unirme a un karaoke",
    "name": "Tu nombre",
    "code": "Código de 6 dígitos",
    "submit": "Entrar",
    "needName": "Escribe tu nombre.",
    "needCode": "Escribe el código de 6 dígitos.",
    "notFound": "No encontramos esa fiesta. Revisa el código."
  },
  "party": {
    "code": "Código",
    "queue": "Cola",
    "nowSinging": "Cantando ahora",
    "yourTurn": "Te toca cantar",
    "placeInLine": "Tu lugar en la fila: {{place}}",
    "addToQueue": "Agregar a la cola",
    "addNewSong": "Agregar otra canción",
    "saveToRepertoire": "¿Guardar esta canción en tu repertorio?",
    "saveYes": "Guardar",
    "saveNo": "No guardar",
    "emptyQueue": "La cola está vacía.",
    "updateFailed": "No se pudo actualizar la cola. Se muestra la última lista buena.",
    "waiting": "En espera"
  },
  "organizer": {
    "youtube": "Buscar en YouTube",
    "moveUp": "Subir",
    "moveDown": "Bajar",
    "markCurrent": "Marcar actual",
    "done": "Listo"
  }
}
```

Create `src/i18n/en.json` with the same keys:

```json
{
  "appName": "Vamos Karaoke",
  "home": {
    "organize": "Organize karaoke",
    "repertoire": "My repertoire",
    "join": "Join a karaoke"
  },
  "language": {
    "es": "ES",
    "en": "EN"
  },
  "repertoire": {
    "title": "My repertoire",
    "songTitle": "Title",
    "artist": "Artist (optional)",
    "add": "Add",
    "empty": "There are no songs on this phone yet.",
    "needTitle": "Enter the song title."
  },
  "organize": {
    "title": "Organize karaoke",
    "name": "Your name",
    "create": "Create karaoke",
    "needName": "Enter your name.",
    "codeLabel": "Party code"
  },
  "join": {
    "title": "Join a karaoke",
    "name": "Your name",
    "code": "6-digit code",
    "submit": "Join",
    "needName": "Enter your name.",
    "needCode": "Enter the 6-digit code.",
    "notFound": "We could not find that party. Check the code."
  },
  "party": {
    "code": "Code",
    "queue": "Queue",
    "nowSinging": "Now singing",
    "yourTurn": "It's your turn to sing",
    "placeInLine": "Your place in line: {{place}}",
    "addToQueue": "Add to queue",
    "addNewSong": "Add another song",
    "saveToRepertoire": "Save this song to your repertoire?",
    "saveYes": "Save",
    "saveNo": "Don't save",
    "emptyQueue": "The queue is empty.",
    "updateFailed": "The queue could not update. Showing the last good list.",
    "waiting": "Waiting"
  },
  "organizer": {
    "youtube": "Search YouTube",
    "moveUp": "Move up",
    "moveDown": "Move down",
    "markCurrent": "Mark current",
    "done": "Done"
  }
}
```

Create `src/i18n/index.ts`:

```ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import es from "./es.json";
import en from "./en.json";

const stored = localStorage.getItem("vamoskaraoke.locale");
const lng = stored === "en" ? "en" : "es";

void i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng,
  fallbackLng: "es",
  interpolation: { escapeValue: false },
});

export default i18n;
```

Create `src/components/LanguageSwitch.tsx`:

```tsx
import { useTranslation } from "react-i18next";

export function LanguageSwitch() {
  const { i18n, t } = useTranslation();

  function setLocale(locale: "es" | "en") {
    localStorage.setItem("vamoskaraoke.locale", locale);
    void i18n.changeLanguage(locale);
  }

  return (
    <div>
      <button type="button" onClick={() => setLocale("es")}>
        {t("language.es")}
      </button>
      <button type="button" onClick={() => setLocale("en")}>
        {t("language.en")}
      </button>
    </div>
  );
}
```

Create `src/pages/HomePage.tsx`:

```tsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSwitch } from "../components/LanguageSwitch";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <main>
      <LanguageSwitch />
      <h1>{t("appName")}</h1>
      <nav>
        <Link to="/organize">{t("home.organize")}</Link>
        <Link to="/repertoire">{t("home.repertoire")}</Link>
        <Link to="/join">{t("home.join")}</Link>
      </nav>
    </main>
  );
}
```

Create `src/App.tsx` with placeholder routes that later tasks replace:

```tsx
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { HomePage } from "./pages/HomePage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

Create `src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>
  </StrictMode>,
);
```

Make `src/index.css` phone-friendly: large tap targets (min 44px), readable type, single column, max width 40rem, centered. Spanish copy must wrap cleanly.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/pages/HomePage.test.tsx`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 2: Language switch

**Files:**
- Modify: `src/pages/HomePage.test.tsx`
- Test: `src/pages/HomePage.test.tsx`

**Interfaces:**
- Consumes: `LanguageSwitch`, `i18n`, `HomePage`
- Produces: locale persisted at `vamoskaraoke.locale`

- [ ] **Step 1: Write the failing language-switch test**

Add to `src/pages/HomePage.test.tsx`:

```tsx
import userEvent from "@testing-library/user-event";

test("language switch changes home actions to English and stores locale", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.removeItem("vamoskaraoke.locale");

  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  await user.click(screen.getByRole("button", { name: "EN" }));

  expect(screen.getByRole("link", { name: "Organize karaoke" })).toBeInTheDocument();
  expect(localStorage.getItem("vamoskaraoke.locale")).toBe("en");
});
```

- [ ] **Step 2: Run test to verify it fails or passes**

Run: `npm test -- src/pages/HomePage.test.tsx`

Expected: FAIL if `LanguageSwitch` is missing from home; PASS only after Task 1 home includes it. If it fails, keep `LanguageSwitch` on `HomePage`.

- [ ] **Step 3: Confirm Spanish remains default when locale is unset**

In `src/i18n/index.ts`, missing or invalid stored locale must resolve to `"es"`.

- [ ] **Step 4: Run tests**

Run: `npm test -- src/pages/HomePage.test.tsx`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 3: Repertoire in localStorage

**Files:**
- Create: `src/domain/types.ts`, `src/storage/keys.ts`, `src/storage/repertoire.ts`, `src/storage/repertoire.test.ts`, `src/domain/validation.ts`, `src/domain/validation.test.ts`, `src/pages/RepertoirePage.tsx`, `src/pages/RepertoirePage.test.tsx`
- Modify: `src/App.tsx`
- Test: `src/storage/repertoire.test.ts`, `src/domain/validation.test.ts`, `src/pages/RepertoirePage.test.tsx`

**Interfaces:**
- Consumes: i18n keys under `repertoire.*`
- Produces:
  - `export type RepertoireSong = { id: string; title: string; artist: string }`
  - `loadRepertoire(): RepertoireSong[]`
  - `saveRepertoire(songs: RepertoireSong[]): void`
  - `addRepertoireSong(title: string, artist: string): RepertoireSong[]`
  - `requireTrimmed(value: string): string | null` — returns trimmed text or `null` if empty

- [ ] **Step 1: Write the failing repertoire tests**

`src/domain/types.ts`:

```ts
export type RepertoireSong = {
  id: string;
  title: string;
  artist: string;
};

export type QueueStatus = "waiting" | "current" | "done";

export type QueueItem = {
  id: string;
  partyId: string;
  guestId: string;
  displayName: string;
  title: string;
  artist: string;
  position: number;
  status: QueueStatus;
};

export type PartySession = {
  partyId: string;
  code: string;
  guestId: string;
  displayName: string;
};
```

`src/storage/repertoire.test.ts`:

```ts
import { addRepertoireSong, loadRepertoire } from "./repertoire";

beforeEach(() => {
  localStorage.clear();
});

test("starts empty", () => {
  expect(loadRepertoire()).toEqual([]);
});

test("persists title and optional artist after reload", () => {
  addRepertoireSong("Bésame Mucho", "Consuelo Velázquez");
  addRepertoireSong("Cielito Lindo", "");

  expect(loadRepertoire()).toEqual([
    expect.objectContaining({ title: "Bésame Mucho", artist: "Consuelo Velázquez" }),
    expect.objectContaining({ title: "Cielito Lindo", artist: "" }),
  ]);
});
```

`src/domain/validation.test.ts`:

```ts
import { requireTrimmed } from "./validation";

test("rejects blank song titles and names", () => {
  expect(requireTrimmed("   ")).toBeNull();
  expect(requireTrimmed(" Ana ")).toBe("Ana");
});
```

`src/pages/RepertoirePage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { RepertoirePage } from "./RepertoirePage";

beforeEach(() => localStorage.clear());

test("adds a song and keeps the form open when title is empty", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <RepertoirePage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  await user.click(screen.getByRole("button", { name: "Agregar" }));
  expect(screen.getByText("Escribe el título de la canción.")).toBeInTheDocument();

  await user.type(screen.getByLabelText("Título"), "Bésame Mucho");
  await user.type(screen.getByLabelText("Artista (opcional)"), "Consuelo Velázquez");
  await user.click(screen.getByRole("button", { name: "Agregar" }));

  expect(screen.getByText("Bésame Mucho")).toBeInTheDocument();
  expect(screen.getByText("Consuelo Velázquez")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/storage/repertoire.test.ts src/domain/validation.test.ts src/pages/RepertoirePage.test.tsx`

Expected: FAIL with missing modules.

- [ ] **Step 3: Implement storage, validation, and repertoire page**

`src/storage/keys.ts`:

```ts
export const LOCALE_KEY = "vamoskaraoke.locale";
export const DISPLAY_NAME_KEY = "vamoskaraoke.displayName";
export const REPERTOIRE_KEY = "vamoskaraoke.repertoire";

export function guestKey(partyId: string): string {
  return `vamoskaraoke.guest.${partyId}`;
}

export function organizerKey(partyId: string): string {
  return `vamoskaraoke.organizer.${partyId}`;
}
```

`src/domain/validation.ts`:

```ts
export function requireTrimmed(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function isSixDigitCode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}
```

`src/storage/repertoire.ts`:

```ts
import type { RepertoireSong } from "../domain/types";
import { REPERTOIRE_KEY } from "./keys";

export function loadRepertoire(): RepertoireSong[] {
  const raw = localStorage.getItem(REPERTOIRE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as RepertoireSong[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRepertoire(songs: RepertoireSong[]): void {
  localStorage.setItem(REPERTOIRE_KEY, JSON.stringify(songs));
}

export function addRepertoireSong(title: string, artist: string): RepertoireSong[] {
  const songs = [
    ...loadRepertoire(),
    { id: crypto.randomUUID(), title: title.trim(), artist: artist.trim() },
  ];
  saveRepertoire(songs);
  return songs;
}
```

`src/pages/RepertoirePage.tsx`: form with labels matching `repertoire.songTitle` and `repertoire.artist`, submit `repertoire.add`, empty-title error `repertoire.needTitle`, list of songs. Persist through `addRepertoireSong`. Add route `/repertoire` in `src/App.tsx`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/storage/repertoire.test.ts src/domain/validation.test.ts src/pages/RepertoirePage.test.tsx`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 4: Queue helpers and YouTube URL

**Files:**
- Create: `src/domain/youtube.ts`, `src/domain/youtube.test.ts`, `src/domain/queue.ts`, `src/domain/queue.test.ts`
- Test: `src/domain/youtube.test.ts`, `src/domain/queue.test.ts`

**Interfaces:**
- Consumes: `QueueItem` from `src/domain/types.ts`
- Produces:
  - `youtubeSearchUrl(title: string, artist: string): string`
  - `visibleQueue(items: QueueItem[]): QueueItem[]` — excludes `done`, current first, then waiting by `position`
  - `placeInLine(items: QueueItem[], guestId: string): number | null`
  - `guestIsCurrent(items: QueueItem[], guestId: string): boolean`

- [ ] **Step 1: Write the failing tests**

`src/domain/youtube.test.ts`:

```ts
import { youtubeSearchUrl } from "./youtube";

test("includes karaoke, title, and artist", () => {
  expect(youtubeSearchUrl("Bésame Mucho", "Consuelo Velázquez")).toBe(
    "https://www.youtube.com/results?search_query=" +
      encodeURIComponent("karaoke Bésame Mucho Consuelo Velázquez"),
  );
});

test("omits artist when empty", () => {
  expect(youtubeSearchUrl("Cielito Lindo", "")).toBe(
    "https://www.youtube.com/results?search_query=" + encodeURIComponent("karaoke Cielito Lindo"),
  );
});
```

`src/domain/queue.test.ts`:

```ts
import { guestIsCurrent, placeInLine, visibleQueue } from "./queue";
import type { QueueItem } from "./types";

const items: QueueItem[] = [
  { id: "1", partyId: "p", guestId: "g1", displayName: "Ana", title: "A", artist: "", position: 1, status: "done" },
  { id: "2", partyId: "p", guestId: "g2", displayName: "Luis", title: "B", artist: "", position: 2, status: "current" },
  { id: "3", partyId: "p", guestId: "g1", displayName: "Ana", title: "C", artist: "", position: 3, status: "waiting" },
  { id: "4", partyId: "p", guestId: "g3", displayName: "Mia", title: "D", artist: "", position: 4, status: "waiting" },
];

test("hides done songs and keeps waiting order", () => {
  expect(visibleQueue(items).map((item) => item.id)).toEqual(["2", "3", "4"]);
});

test("place in line counts waiting songs only", () => {
  expect(placeInLine(items, "g1")).toBe(1);
  expect(placeInLine(items, "g3")).toBe(2);
  expect(placeInLine(items, "g2")).toBeNull();
  expect(guestIsCurrent(items, "g2")).toBe(true);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/domain/youtube.test.ts src/domain/queue.test.ts`

Expected: FAIL with missing modules.

- [ ] **Step 3: Implement helpers**

`src/domain/youtube.ts`:

```ts
export function youtubeSearchUrl(title: string, artist: string): string {
  const query = artist.trim()
    ? `karaoke ${title.trim()} ${artist.trim()}`
    : `karaoke ${title.trim()}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
```

`src/domain/queue.ts`:

```ts
import type { QueueItem } from "./types";

export function visibleQueue(items: QueueItem[]): QueueItem[] {
  const current = items.filter((item) => item.status === "current");
  const waiting = items
    .filter((item) => item.status === "waiting")
    .sort((a, b) => a.position - b.position);
  return [...current, ...waiting];
}

export function waitingQueue(items: QueueItem[]): QueueItem[] {
  return items
    .filter((item) => item.status === "waiting")
    .sort((a, b) => a.position - b.position);
}

export function placeInLine(items: QueueItem[], guestId: string): number | null {
  const waiting = waitingQueue(items);
  const index = waiting.findIndex((item) => item.guestId === guestId);
  return index === -1 ? null : index + 1;
}

export function guestIsCurrent(items: QueueItem[], guestId: string): boolean {
  return items.some((item) => item.status === "current" && item.guestId === guestId);
}

export function currentSong(items: QueueItem[]): QueueItem | null {
  return items.find((item) => item.status === "current") ?? null;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/domain/youtube.test.ts src/domain/queue.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 5: Supabase schema and RPCs

**Files:**
- Create: `supabase/migrations/20261228_vamoskaraoke_mvp.sql`, `src/lib/supabase.ts`, `src/lib/partyApi.ts`
- Test: SQL applied in the new Supabase project; client functions covered in later UI tests with mocks

**Interfaces:**
- Consumes: env `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Produces:
  - `createParty(displayName: string): Promise<{ partyId: string; code: string; guestId: string; organizerSecret: string }>`
  - `joinParty(code: string, displayName: string): Promise<{ partyId: string; code: string; guestId: string }>`
  - `fetchQueue(partyId: string): Promise<QueueItem[]>`
  - `addQueueItem(input: { partyId: string; guestId: string; displayName: string; title: string; artist: string }): Promise<void>`
  - `moveQueueItem(input: { partyId: string; itemId: string; direction: "up" | "down"; organizerSecret: string }): Promise<void>`
  - `markCurrent(input: { partyId: string; itemId: string; organizerSecret: string }): Promise<void>`
  - `markDone(input: { partyId: string; organizerSecret: string }): Promise<void>`
  - `subscribeQueue(partyId: string, onChange: () => void): () => void`

- [ ] **Step 1: Write the SQL migration with exact RPC names**

Create `supabase/migrations/20261228_vamoskaraoke_mvp.sql`:

```sql
create extension if not exists pgcrypto;

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  code char(6) not null unique,
  organizer_secret_hash text not null,
  current_queue_item_id uuid null,
  created_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now()
);

create table public.queue_items (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  display_name text not null,
  title text not null,
  artist text not null default '',
  position integer not null,
  status text not null check (status in ('waiting', 'current', 'done'))
);

alter table public.parties enable row level security;
alter table public.guests enable row level security;
alter table public.queue_items enable row level security;

create policy "guests read queue" on public.queue_items
  for select using (true);

create policy "guests read parties public fields" on public.parties
  for select using (true);

revoke all on public.parties from anon, authenticated;
grant select (id, code, current_queue_item_id, created_at) on public.parties to anon, authenticated;
grant select on public.queue_items to anon, authenticated;
grant select on public.guests to anon, authenticated;

create or replace function public.hash_secret(secret text)
returns text
language sql
immutable
as $$
  select encode(digest(secret, 'sha256'), 'hex');
$$;

create or replace function public.require_organizer(p_party_id uuid, p_secret text)
returns void
language plpgsql
security definer
as $$
begin
  if not exists (
    select 1 from public.parties
    where id = p_party_id
      and organizer_secret_hash = public.hash_secret(p_secret)
  ) then
    raise exception 'organizer secret rejected';
  end if;
end;
$$;

create or replace function public.create_party(p_display_name text)
returns table (party_id uuid, code text, guest_id uuid, organizer_secret text)
language plpgsql
security definer
as $$
declare
  v_name text := trim(p_display_name);
  v_code text;
  v_secret text := gen_random_uuid()::text;
  v_party uuid;
  v_guest uuid;
  v_attempt int := 0;
begin
  if v_name is null or v_name = '' then
    raise exception 'display name required';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into public.parties (code, organizer_secret_hash)
      values (v_code, public.hash_secret(v_secret))
      returning id into v_party;
      exit;
    exception when unique_violation then
      if v_attempt > 20 then
        raise exception 'could not allocate party code';
      end if;
    end;
  end loop;

  insert into public.guests (party_id, display_name)
  values (v_party, v_name)
  returning id into v_guest;

  party_id := v_party;
  code := v_code;
  guest_id := v_guest;
  organizer_secret := v_secret;
  return next;
end;
$$;

create or replace function public.join_party(p_code text, p_display_name text)
returns table (party_id uuid, code text, guest_id uuid)
language plpgsql
security definer
as $$
declare
  v_name text := trim(p_display_name);
  v_code text := trim(p_code);
  v_party public.parties%rowtype;
  v_guest uuid;
begin
  if v_name is null or v_name = '' then
    raise exception 'display name required';
  end if;

  select * into v_party from public.parties where parties.code = v_code;
  if not found then
    raise exception 'party not found';
  end if;

  insert into public.guests (party_id, display_name)
  values (v_party.id, v_name)
  returning id into v_guest;

  party_id := v_party.id;
  code := v_party.code;
  guest_id := v_guest;
  return next;
end;
$$;

create or replace function public.add_queue_item(
  p_party_id uuid,
  p_guest_id uuid,
  p_display_name text,
  p_title text,
  p_artist text
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_title text := trim(p_title);
  v_pos int;
  v_id uuid;
begin
  if v_title is null or v_title = '' then
    raise exception 'song title required';
  end if;

  if not exists (
    select 1 from public.guests
    where id = p_guest_id and party_id = p_party_id
  ) then
    raise exception 'guest not in party';
  end if;

  select coalesce(max(position), 0) + 1 into v_pos
  from public.queue_items
  where party_id = p_party_id;

  insert into public.queue_items (
    party_id, guest_id, display_name, title, artist, position, status
  ) values (
    p_party_id, p_guest_id, trim(p_display_name), v_title, coalesce(trim(p_artist), ''), v_pos, 'waiting'
  ) returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.move_queue_item(
  p_party_id uuid,
  p_item_id uuid,
  p_direction text,
  p_secret text
)
returns void
language plpgsql
security definer
as $$
declare
  v_item public.queue_items%rowtype;
  v_swap public.queue_items%rowtype;
begin
  perform public.require_organizer(p_party_id, p_secret);

  select * into v_item from public.queue_items
  where id = p_item_id and party_id = p_party_id and status = 'waiting';
  if not found then
    raise exception 'waiting song not found';
  end if;

  if p_direction = 'up' then
    select * into v_swap from public.queue_items
    where party_id = p_party_id and status = 'waiting' and position < v_item.position
    order by position desc limit 1;
  elsif p_direction = 'down' then
    select * into v_swap from public.queue_items
    where party_id = p_party_id and status = 'waiting' and position > v_item.position
    order by position asc limit 1;
  else
    raise exception 'direction must be up or down';
  end if;

  if not found then
    return;
  end if;

  update public.queue_items set position = v_swap.position where id = v_item.id;
  update public.queue_items set position = v_item.position where id = v_swap.id;
end;
$$;

create or replace function public.mark_current(
  p_party_id uuid,
  p_item_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
as $$
begin
  perform public.require_organizer(p_party_id, p_secret);

  if not exists (
    select 1 from public.queue_items
    where id = p_item_id and party_id = p_party_id and status in ('waiting', 'current')
  ) then
    raise exception 'song not found';
  end if;

  update public.queue_items
    set status = 'waiting'
    where party_id = p_party_id and status = 'current' and id <> p_item_id;

  update public.queue_items
    set status = 'current'
    where id = p_item_id;

  update public.parties
    set current_queue_item_id = p_item_id
    where id = p_party_id;
end;
$$;

create or replace function public.mark_done(
  p_party_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
as $$
declare
  v_next uuid;
begin
  perform public.require_organizer(p_party_id, p_secret);

  update public.queue_items
    set status = 'done'
    where party_id = p_party_id and status = 'current';

  select id into v_next
  from public.queue_items
  where party_id = p_party_id and status = 'waiting'
  order by position asc
  limit 1;

  if v_next is null then
    update public.parties set current_queue_item_id = null where id = p_party_id;
  else
    update public.queue_items set status = 'current' where id = v_next;
    update public.parties set current_queue_item_id = v_next where id = p_party_id;
  end if;
end;
$$;

grant execute on function public.create_party(text) to anon, authenticated;
grant execute on function public.join_party(text, text) to anon, authenticated;
grant execute on function public.add_queue_item(uuid, uuid, text, text, text) to anon, authenticated;
grant execute on function public.move_queue_item(uuid, uuid, text, text) to anon, authenticated;
grant execute on function public.mark_current(uuid, uuid, text) to anon, authenticated;
grant execute on function public.mark_done(uuid, text) to anon, authenticated;

alter publication supabase_realtime add table public.queue_items;
alter publication supabase_realtime add table public.parties;
```

If `alter publication supabase_realtime add table` fails because the table is already present, leave the existing publication membership.

- [ ] **Step 2: Create a new Supabase project named for Vamos Karaoke**

Do not reuse any ChessReader project. In the SQL editor, run the migration. Copy Project URL and anon public key into local `.env` (gitignored):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

If the user has not created the project yet, stop this task and ask for the new project URL and anon key. Do not invent credentials.

- [ ] **Step 3: Implement the browser client**

`src/lib/supabase.ts`:

```ts
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(url ?? "", anon ?? "");
```

`src/lib/partyApi.ts` must call the RPC names above, map snake_case rows to `QueueItem`, throw on error, and subscribe with:

```ts
supabase
  .channel(`party-queue-${partyId}`)
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "queue_items", filter: `party_id=eq.${partyId}` },
    () => onChange(),
  )
  .subscribe();
```

Map queue rows:

```ts
function mapQueueItem(row: {
  id: string;
  party_id: string;
  guest_id: string;
  display_name: string;
  title: string;
  artist: string;
  position: number;
  status: "waiting" | "current" | "done";
}): QueueItem {
  return {
    id: row.id,
    partyId: row.party_id,
    guestId: row.guest_id,
    displayName: row.display_name,
    title: row.title,
    artist: row.artist,
    position: row.position,
    status: row.status,
  };
}
```

- [ ] **Step 4: Smoke-test RPCs in the SQL editor**

```sql
select * from public.create_party('DJ');
```

Expected: one row with 6-digit `code` and a non-empty `organizer_secret`. Then `join_party` with that code succeeds. `join_party('000000', 'Ana')` raises `party not found` unless that code exists.

- [ ] **Step 5: Commit**

Skip unless the user asks. Never commit `.env`.

---

### Task 6: Create party and join party screens

**Files:**
- Create: `src/storage/session.ts`, `src/pages/OrganizePage.tsx`, `src/pages/JoinPage.tsx`, `src/pages/JoinPage.test.tsx`
- Modify: `src/App.tsx`
- Test: `src/pages/JoinPage.test.tsx`

**Interfaces:**
- Consumes: `createParty`, `joinParty`, `requireTrimmed`, `isSixDigitCode`, session keys
- Produces:
  - `saveDisplayName(name: string): void`
  - `saveGuestId(partyId: string, guestId: string): void`
  - `saveOrganizerSecret(partyId: string, secret: string): void`
  - `readOrganizerSecret(partyId: string): string | null`
  - After create/join, navigate to `/party/:code`

- [ ] **Step 1: Write the failing join tests**

`src/pages/JoinPage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";
import i18n from "../i18n";
import { JoinPage } from "./JoinPage";

vi.mock("../lib/partyApi", () => ({
  joinParty: vi.fn(),
}));

import { joinParty } from "../lib/partyApi";

test("empty name keeps the form open", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <JoinPage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  await user.click(screen.getByRole("button", { name: "Entrar" }));
  expect(screen.getByText("Escribe tu nombre.")).toBeInTheDocument();
  expect(joinParty).not.toHaveBeenCalled();
});

test("unknown code shows party not found", async () => {
  const user = userEvent.setup();
  vi.mocked(joinParty).mockRejectedValueOnce(new Error("party not found"));
  await i18n.changeLanguage("es");
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <JoinPage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  await user.type(screen.getByLabelText("Tu nombre"), "Ana");
  await user.type(screen.getByLabelText("Código de 6 dígitos"), "123456");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(await screen.findByText("No encontramos esa fiesta. Revisa el código.")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/pages/JoinPage.test.tsx`

Expected: FAIL with missing `JoinPage`.

- [ ] **Step 3: Implement session helpers and pages**

`src/storage/session.ts` reads/writes the keys in Global Constraints.

`OrganizePage`: name field, reject empty name with `organize.needName`, call `createParty`, store guest id + organizer secret, navigate to `/party/${code}`.

`JoinPage`: name + 6-digit code, reject empty fields, call `joinParty`, on `party not found` show `join.notFound` and do not navigate.

Add routes `/organize` and `/join`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/pages/JoinPage.test.tsx`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 7: Live guest queue

**Files:**
- Create: `src/components/QueueList.tsx`, `src/components/AddSongForm.tsx`, `src/pages/PartyPage.tsx`, `src/pages/PartyPage.test.tsx`
- Modify: `src/App.tsx`
- Test: `src/pages/PartyPage.test.tsx`

**Interfaces:**
- Consumes: `fetchQueue`, `addQueueItem`, `subscribeQueue`, `visibleQueue`, `placeInLine`, `guestIsCurrent`, `loadRepertoire`, `addRepertoireSong`, session helpers
- Produces: guest `/party/:code` view with live list, current song, place in line, **Agregar a la cola**

- [ ] **Step 1: Write the failing party-page tests**

`src/pages/PartyPage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";
import i18n from "../i18n";
import { PartyPage } from "./PartyPage";

vi.mock("../lib/partyApi", () => ({
  fetchPartyByCode: vi.fn(),
  fetchQueue: vi.fn(),
  addQueueItem: vi.fn(),
  subscribeQueue: vi.fn(() => () => undefined),
  moveQueueItem: vi.fn(),
  markCurrent: vi.fn(),
  markDone: vi.fn(),
}));

import { addQueueItem, fetchPartyByCode, fetchQueue } from "../lib/partyApi";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("vamoskaraoke.guest.party-1", "guest-1");
  localStorage.setItem(
    "vamoskaraoke.repertoire",
    JSON.stringify([{ id: "s1", title: "Bésame Mucho", artist: "Consuelo Velázquez" }]),
  );
  vi.mocked(fetchPartyByCode).mockResolvedValue({ id: "party-1", code: "123456" });
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "waiting",
    },
  ]);
});

function renderParty() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/party/123456"]}>
        <Routes>
          <Route path="/party/:code" element={<PartyPage />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

test("guest sees queue and can add a repertoire song to the end", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(addQueueItem).mockResolvedValue(undefined);
  renderParty();

  expect(await screen.findByText("Cielito Lindo")).toBeInTheDocument();
  expect(screen.getByText("Tu lugar en la fila: 1")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Listo" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Agregar a la cola" }));
  expect(addQueueItem).toHaveBeenCalledWith(
    expect.objectContaining({
      partyId: "party-1",
      guestId: "guest-1",
      title: "Bésame Mucho",
      artist: "Consuelo Velázquez",
    }),
  );
});

test("on-the-fly add asks whether to save to repertoire", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(addQueueItem).mockResolvedValue(undefined);
  renderParty();

  await screen.findByText("Cielito Lindo");
  await user.type(screen.getByLabelText("Título"), "La Bamba");
  await user.click(screen.getByRole("button", { name: "Agregar otra canción" }));

  expect(await screen.findByText("¿Guardar esta canción en tu repertorio?")).toBeInTheDocument();
});
```

Also export `fetchPartyByCode(code: string): Promise<{ id: string; code: string }>` from `partyApi.ts` using `select id, code from parties where code = ...`. If missing, throw party not found.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/pages/PartyPage.test.tsx`

Expected: FAIL with missing `PartyPage`.

- [ ] **Step 3: Implement guest queue UI**

`PartyPage` loads party by code, reads guest id from `localStorage`, fetches queue, subscribes to realtime, keeps last good list if refresh fails and shows `party.updateFailed`.

`AddSongForm` lists repertoire with **Agregar a la cola** per song, plus title/artist fields and **Agregar otra canción**. Empty title shows `repertoire.needTitle`. After on-the-fly add, show save prompt.

If this browser has no guest id and no organizer secret for the party, redirect to `/join`.

Guests never see organizer buttons.

Add route `/party/:code`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/pages/PartyPage.test.tsx`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 8: Organizer controls and YouTube

**Files:**
- Create: `src/components/OrganizerControls.tsx`
- Modify: `src/pages/PartyPage.tsx`, `src/pages/PartyPage.test.tsx`
- Test: `src/pages/PartyPage.test.tsx`

**Interfaces:**
- Consumes: `readOrganizerSecret`, `moveQueueItem`, `markCurrent`, `markDone`, `youtubeSearchUrl`, `currentSong`
- Produces: organizer-only **Buscar en YouTube**, **Subir**, **Bajar**, **Marcar actual**, **Listo**

- [ ] **Step 1: Write the failing organizer test**

Add to `src/pages/PartyPage.test.tsx`:

```tsx
test("organizer sees YouTube, reorder, mark current, and Listo", async () => {
  localStorage.setItem("vamoskaraoke.organizer.party-1", "secret-1");
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "current",
    },
    {
      id: "q2",
      partyId: "party-1",
      guestId: "guest-2",
      displayName: "Luis",
      title: "La Bamba",
      artist: "Ritchie Valens",
      position: 2,
      status: "waiting",
    },
  ]);

  await i18n.changeLanguage("es");
  renderParty();

  const youtube = await screen.findByRole("link", { name: "Buscar en YouTube" });
  expect(youtube).toHaveAttribute(
    "href",
    "https://www.youtube.com/results?search_query=" + encodeURIComponent("karaoke Cielito Lindo"),
  );
  expect(youtube).toHaveAttribute("target", "_blank");
  expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Subir" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Marcar actual" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/pages/PartyPage.test.tsx`

Expected: FAIL because organizer controls are absent.

- [ ] **Step 3: Implement organizer controls**

Show `OrganizerControls` only when `readOrganizerSecret(partyId)` is non-null.

- YouTube link uses `youtubeSearchUrl` on the current song, `target="_blank"`, `rel="noreferrer"`. Hide the link when there is no current song.
- Up/down call `moveQueueItem` with the stored secret.
- Mark current calls `markCurrent`.
- Listo calls `markDone` and is disabled when there is no current song.
- If an organizer RPC fails, keep the last good list and show `party.updateFailed`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/pages/PartyPage.test.tsx`

Expected: PASS, including the guest test that **Listo** is hidden.

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 9: Phone CSS, README, Pages deploy files

**Files:**
- Modify: `src/index.css`, `README.md`, `index.html`
- Create: `README.md` if Vite did not leave a useful one

**Interfaces:**
- Consumes: built `dist/`
- Produces: deployable static SPA and local run instructions

- [ ] **Step 1: Confirm production build**

Run: `npm test`

Expected: all tests PASS

Run: `npm run build`

Expected: `dist/index.html` and `dist/_redirects` exist.

- [ ] **Step 2: Write README with exact local and deploy commands**

README must include:

```
npm install
copy .env.example to .env and fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm test
npm run dev
npm run build
npx wrangler pages project create vamoskaraoke --production-branch main
npx wrangler pages deploy dist --project-name=vamoskaraoke
```

State that the Pages project must be `vamoskaraoke`, never `chessreader-web`. First party may use the printed `*.pages.dev` URL. After Pages is up, attach `vamoskaraoke.com` as a custom domain in the Cloudflare dashboard. `www` can be added later as DNS.

- [ ] **Step 3: Deploy only after the user has Wrangler auth and Pages permission**

```powershell
npx wrangler whoami
npx wrangler pages project create vamoskaraoke --production-branch main
npm run build
npx wrangler pages deploy dist --project-name=vamoskaraoke
```

Set Pages environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for production builds if using Git integration. For direct upload, Vite already baked the local `.env` values into `dist` at build time.

If Wrangler is not logged in, stop and ask the user to run `npx wrangler login`. Do not use ChessReader project names.

- [ ] **Step 4: Attach domain when the user wants DNS now**

Dashboard: Workers & Pages → `vamoskaraoke` → Custom domains → `vamoskaraoke.com`. Domain is already registered on Cloudflare, so the CNAME/apex record can be created from that screen. Confirm HTTPS loads the Spanish home page.

- [ ] **Step 5: Commit**

Skip unless the user asks.

---

### Task 10: Party rehearsal checklist

**Files:**
- Modify: none required unless a bug is found

**Interfaces:**
- Consumes: deployed or local app, two browsers
- Produces: pass/fail notes for the spec section 10 checks

- [ ] **Step 1: Run the spec rehearsal**

Use two browser profiles (or phone + laptop):

1. Create a party; join from the second browser with the 6-digit code.
2. Add a song from repertoire and a song typed on the fly; confirm the save-to-repertoire prompt.
3. Confirm new songs land at the end.
4. Move a song up and down; confirm the guest view updates.
5. Mark current; tap **Listo**; confirm the next song becomes current and places in line update.
6. Confirm YouTube opens a new tab with the karaoke search.
7. Close the tab and confirm repertoire is still there.
8. Confirm the guest browser cannot see reorder or **Listo**.
9. Switch UI language to English, then back; Spanish remains the default on a fresh profile.
10. Wrong code shows party not found and does not join.

- [ ] **Step 2: Fix any failed check before calling the MVP ready**

Re-run `npm test` and the failed rehearsal step after each fix.

- [ ] **Step 3: Commit**

Skip unless the user asks.

---

## Spec coverage

| Spec requirement | Task |
|------------------|------|
| Home three actions, ES/EN, Spanish default | 1, 2 |
| Repertoire localStorage | 3 |
| Create party, 6-digit code, organizer secret | 5, 6 |
| Join name + code, wrong code error | 6 |
| Add from repertoire or on the fly, save prompt | 7 |
| New songs at end, live queue, place in line | 4, 5, 7 |
| Organizer up/down, mark current, Listo | 5, 8 |
| YouTube new tab search | 4, 8 |
| Guest cannot organize | 7, 8 |
| Error cases | 3, 6, 7, 8 |
| Cloudflare Pages, separate from ChessReader | 9 |
| Domain vamoskaraoke.com | 9 |
| Rehearsal | 10 |
| Out of scope items | not implemented |

## Out of scope (do not build)

Ads, voting, drag-and-drop, accounts, cross-device repertoire, native apps, YouTube embed, `karaokenext.com`, ChessReader systems.
