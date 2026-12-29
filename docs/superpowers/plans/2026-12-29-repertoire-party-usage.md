# Repertoire, karaoke screen, and usage data Implementation Plan

> **For agentic workers:** Implement task-by-task with tests first.

**Goal:** Declutter the karaoke screen, add repertoire tools, and capture locale plus SQL usage queries.

**Architecture:** Keep repertoire in localStorage. Merge organizer controls into the queue list. Add locale columns through a new Supabase migration with frontend RPC fallback.

**Tech Stack:** Vite, React, TypeScript, Vitest, Playwright, Supabase.

---

### Task 1: Repertoire storage

**Files:** `src/storage/repertoire.ts`, `src/storage/repertoire.test.ts`, `src/domain/csv.ts`

- Clear, move, CSV export/import, append with duplicate and cap handling.

### Task 2: Repertoire page

**Files:** `src/pages/RepertoirePage.tsx`, `src/pages/RepertoirePage.test.tsx`, `src/i18n/*.json`, `src/index.css`

- Count, toolbar, compact rows, filter clear, numbering.

### Task 3: Karaoke screen

**Files:** `src/pages/PartyPage.tsx`, `src/components/QueueList.tsx`, `src/components/OrganizerControls.tsx`, `src/components/AddSongForm.tsx`, `src/pages/PartyPage.test.tsx`

- One queue list, compact share row, quieter close, no empty-repertoire sentence on the party form.

### Task 4: Usage data

**Files:** `supabase/migrations/20261229_vamoskaraoke_locale.sql`, `src/lib/partyApi.ts`, `docs/usage-queries.sql`, `README.md`

- Save locale on create/join. Document SQL editor queries.

### Task 5: Smoke suite and ship

**Files:** `e2e/smoke.spec.ts`

- Screenshot repertoire tools, add-song panel, organizer queue, guest queue, ES+EN, phone+desktop.
- Run unit and e2e tests, fix UI issues, commit-tree, push.
