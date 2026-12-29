# Vamos Karaoke polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix copy, add Playwright screenshot smoke tests, restyle the site in Fiesta, then deploy.

**Architecture:** Keep the existing React pages and Supabase client. Add an app shell for language and home navigation. Playwright drives Vite and writes screenshots for review. CSS carries the Fiesta look.

**Tech Stack:** React 19, Vite, i18next, Vitest, Playwright, Cloudflare Pages, Supabase

## Global Constraints

- Brand heading stays `Vamos Karaoke` in `es` and `en`
- Home subtitle: `Canta con tus amigos` / `Sing with your friends`
- Empty repertoire: `Todavía no hay canciones guardadas en este dispositivo.` / `There are no songs saved on this device yet.`
- Language switch on every page
- Phone-friendly, 44px tap targets
- Pages project name `vamoskaraoke` only
- Do not commit `.env`

---

### Task 1: Copy and language shell

**Files:**
- Modify: `src/i18n/es.json`, `src/i18n/en.json`, `src/pages/HomePage.tsx`, `src/pages/HomePage.test.tsx`, `src/pages/RepertoirePage.test.tsx`, `src/App.tsx`
- Create: `src/components/AppShell.tsx`, `src/components/DocumentLocale.tsx`

- [ ] Failing tests for translated subtitle, device empty copy, and language switch on home
- [ ] Implement strings, shell, document lang/title
- [ ] `npm test` passes

### Task 2: Fiesta UI

**Files:**
- Modify: `src/index.css`, page/components as needed for class names

- [ ] Restyle home, forms, queue, organizer controls, dialog
- [ ] Keep layout usable at 390px and 1280px

### Task 3: Playwright smoke suite

**Files:**
- Create: `playwright.config.ts`, `e2e/smoke.spec.ts`
- Modify: `package.json`, `.gitignore`, `README.md`

- [ ] Capture ES/EN phone/desktop screenshots for every screen
- [ ] `npm run test:e2e` passes

### Task 4: Review, ship

- [ ] Read screenshots, fix issues
- [ ] `npm test`, `npm run build`, `npm run test:e2e`
- [ ] commit-tree, push, `npm run build` + Pages deploy
