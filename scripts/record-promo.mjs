import { chromium } from "@playwright/test";
import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "promo");
const baseURL = process.env.PROMO_BASE_URL ?? "http://localhost:5173";

const copy = {
  es: {
    repertoire: "Mi repertorio",
    organize: "Organizar karaoke",
    title: "Título",
    artist: "Artista (opcional)",
    add: "Agregar",
    name: "Tu nombre",
    create: "Crear karaoke",
    addSong: "Agregar canción",
    addToQueue: "Agregar a la cola",
    confirmAdd: "Sí, agregar",
    addQueueAndRepertoire: "Agregar a la cola y a mi repertorio",
    copyCode: "Copiar código",
    mark: /Marcar actual/,
    moveUp: /Subir/,
    copied: "Código copiado.",
    yourTurn: "¡Te toca cantar!",
    nowSinging: "Cantando ahora",
    dismiss: "Entendido",
    code: "Código de 6 dígitos",
    enter: "Entrar",
    youtube: "Buscar en YouTube",
    email: "Correo",
    password: "Contraseña",
    haveAccount: "Ya tengo cuenta",
    signIn: "Entrar",
    close: "Cerrar karaoke",
    closeYes: "Sí, cerrar",
    closed: "Esta fiesta ya cerró.",
    songOne: "Bésame Mucho",
    artistOne: "Consuelo Velázquez",
    songTwo: "Cielito Lindo",
    guestSong: "La Bamba",
  },
  en: {
    repertoire: "My repertoire",
    organize: "Organize karaoke",
    title: "Title",
    artist: "Artist (optional)",
    add: "Add",
    name: "Your name",
    create: "Create karaoke",
    addSong: "Add a song",
    addToQueue: "Add to queue",
    confirmAdd: "Yes, add it",
    addQueueAndRepertoire: "Add to queue and my repertoire",
    copyCode: "Copy code",
    mark: /Mark current/,
    moveUp: /^Up/,
    copied: "Code copied.",
    yourTurn: "It's your turn to sing!",
    nowSinging: "Now singing",
    dismiss: "Got it",
    code: "6-digit code",
    enter: "Join",
    youtube: "Search YouTube",
    email: "Email",
    password: "Password",
    haveAccount: "I already have an account",
    signIn: "Sign in",
    close: "Close karaoke",
    closeYes: "Yes, close it",
    closed: "This party has already closed.",
    songOne: "Sweet Caroline",
    artistOne: "Neil Diamond",
    songTwo: "Don't Stop Believin'",
    guestSong: "Livin' on a Prayer",
  },
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function organizerCredentials() {
  const email = process.env.PLAYWRIGHT_ORGANIZER_EMAIL;
  const password = process.env.PLAYWRIGHT_ORGANIZER_PASSWORD;
  if (!email || !password) {
    throw new Error("Set PLAYWRIGHT_ORGANIZER_EMAIL and PLAYWRIGHT_ORGANIZER_PASSWORD");
  }
  return { email, password };
}

async function pause(page, ms = 2400) {
  await page.waitForTimeout(ms);
}

async function typeSlowly(locator, value) {
  await locator.click();
  await locator.fill("");
  await locator.pressSequentially(value, { delay: 145 });
}

async function takeClip(dir, destName) {
  const files = (await readdir(dir)).filter((file) => file.endsWith(".webm"));
  if (files.length !== 1) {
    throw new Error(`expected one clip in ${dir}, found ${files.length}`);
  }
  const dest = path.join(outDir, destName);
  await rename(path.join(dir, files[0]), dest);
  return dest;
}

async function openContext(browser, locale, videoDir, storagePath) {
  const options = {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: locale === "es" ? "es-MX" : "en-US",
    permissions: ["clipboard-read", "clipboard-write"],
  };
  if (videoDir) {
    options.recordVideo = { dir: videoDir, size: { width: 390, height: 844 } };
  }
  if (storagePath) {
    options.storageState = storagePath;
  }
  const context = await browser.newContext(options);
  if (!storagePath) {
    await context.addInitScript((value) => {
      localStorage.setItem("vamoskaraoke.locale", value);
    }, locale);
  }
  return context;
}

async function recordChapter(browser, locale, chapter, storagePath, run) {
  const videoDir = path.join(outDir, `raw-${locale}`, chapter);
  await mkdir(videoDir, { recursive: true });
  const context = await openContext(browser, locale, videoDir, storagePath);
  const page = await context.newPage();
  const result = await run(page, context);
  await context.close();
  await takeClip(videoDir, `${locale}-${chapter}.webm`);
  return result;
}

async function withPage(browser, locale, storagePath, run) {
  const context = await openContext(browser, locale, null, storagePath);
  const page = await context.newPage();
  try {
    return await run(page, context);
  } finally {
    await context.close();
  }
}

async function signInOrganizer(page, text) {
  const { email, password } = organizerCredentials();
  if (await page.getByLabel(text.email).count()) {
    await page.getByRole("button", { name: text.haveAccount }).click();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.email), email);
    await pause(page, 1200);
    await typeSlowly(page.getByLabel(text.password), password);
    await pause(page, 1400);
    await page.getByRole("button", { name: text.signIn }).click();
  }
  await page.getByLabel(text.name).waitFor();
}

async function prepareGuestParty(browser, locale, text, storagePath) {
  return withPage(browser, locale, null, async (page, context) => {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      localStorage.removeItem("vamoskaraoke.activeParty");
    });
    await page.goto(`${baseURL}/organize`, { waitUntil: "networkidle" });
    await signInOrganizer(page, text);
    await page.getByLabel(text.name).fill("Ana");
    await page.getByRole("button", { name: text.create }).click();
    await page.locator("h1[data-party-code]").waitFor();
    const partyCode = await page.locator("h1[data-party-code]").getAttribute("data-party-code");
    if (!partyCode) {
      throw new Error("party code missing");
    }
    await page.getByRole("button", { name: text.addSong }).click();
    await page.getByLabel(text.title).fill(text.songOne);
    await page.getByLabel(text.artist).fill(text.artistOne);
    await page.getByRole("button", { name: text.addToQueue, exact: true }).click();
    await page.getByText(text.songOne).first().waitFor();
    await context.storageState({ path: storagePath });
    await writeFile(path.join(outDir, `${locale}-guest-code.txt`), partyCode);
    return partyCode;
  });
}

async function markGuestSongCurrent(browser, locale, text, storagePath, code) {
  await withPage(browser, locale, storagePath, async (page) => {
    await page.goto(`${baseURL}/party/${code}`, { waitUntil: "networkidle" });
    const mark = page.getByRole("button", {
      name: new RegExp(`${text.mark.source} ${escapeRegExp(text.guestSong)}`),
    });
    await mark.waitFor();
    await mark.click();
    await page.getByText(text.nowSinging).waitFor();
  });
}

async function recordLocale(locale) {
  const text = copy[locale];
  const rawDir = path.join(outDir, `raw-${locale}`);
  const guestStorage = path.join(outDir, `${locale}-guest-state.json`);
  const organizerStorage = path.join(outDir, `${locale}-state.json`);
  const setupStorage = path.join(outDir, `${locale}-setup-state.json`);
  await rm(rawDir, { recursive: true, force: true });
  await mkdir(rawDir, { recursive: true });

  const browser = await chromium.launch();
  const guestCode = await prepareGuestParty(browser, locale, text, setupStorage);

  await recordChapter(browser, locale, "repertoire", null, async (page) => {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await pause(page, 3200);
    await page.getByRole("link", { name: text.repertoire }).click();
    await pause(page, 2400);
    await typeSlowly(page.getByLabel(text.title), text.songOne);
    await pause(page, 1400);
    await typeSlowly(page.getByLabel(text.artist), text.artistOne);
    await pause(page, 1400);
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await page.getByText(text.songOne).waitFor();
    await pause(page, 3400);
  });

  await recordChapter(browser, locale, "guest", null, async (page, context) => {
    await page.goto(`${baseURL}/join`, { waitUntil: "networkidle" });
    await pause(page, 2800);
    await typeSlowly(page.getByLabel(text.name), "Luis");
    await pause(page, 1400);
    await typeSlowly(page.getByLabel(text.code), guestCode);
    await pause(page, 1800);
    await page.getByRole("button", { name: text.enter }).click();
    await page.getByText(text.songOne, { exact: true }).waitFor();
    await page.getByRole("button", { name: text.addSong }).waitFor();
    await pause(page, 3400);
    await page.getByRole("button", { name: text.addSong }).click();
    await pause(page, 1800);
    await page.getByLabel(text.title).scrollIntoViewIfNeeded();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.title), text.guestSong);
    await pause(page, 1400);
    await page.getByRole("button", { name: text.addToQueue, exact: true }).click();
    await page.getByText(text.guestSong).first().waitFor();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await pause(page, 3400);
    await context.storageState({ path: guestStorage });
  });

  await markGuestSongCurrent(browser, locale, text, setupStorage, guestCode);

  await recordChapter(browser, locale, "turn", guestStorage, async (page) => {
    await page.goto(`${baseURL}/party/${guestCode}`, { waitUntil: "networkidle" });
    await page.getByRole("dialog", { name: text.yourTurn }).waitFor();
    await pause(page, 4800);
    await page.getByRole("button", { name: text.dismiss }).click();
    await page.getByText(text.nowSinging).waitFor();
    await pause(page, 3600);
  });

  const organizerCode = await recordChapter(browser, locale, "organize", null, async (page, context) => {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      localStorage.removeItem("vamoskaraoke.activeParty");
    });
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await pause(page, 2800);
    await page.getByRole("link", { name: text.organize }).click();
    await pause(page, 2400);
    await signInOrganizer(page, text);
    await pause(page, 1800);
    await typeSlowly(page.getByLabel(text.name), "Ana");
    await pause(page, 1600);
    await page.getByRole("button", { name: text.create }).click();
    await page.locator("h1[data-party-code]").waitFor();
    await page.getByRole("button", { name: text.copyCode }).waitFor();
    await pause(page, 3600);
    await page.getByRole("button", { name: text.copyCode }).click();
    await page.getByText(text.copied).waitFor();
    await pause(page, 2800);

    const partyCode = await page.locator("h1[data-party-code]").getAttribute("data-party-code");
    if (!partyCode) {
      throw new Error("party code missing");
    }
    await context.storageState({ path: organizerStorage });
    await writeFile(path.join(outDir, `${locale}-code.txt`), partyCode);
    return partyCode;
  });

  await recordChapter(browser, locale, "queue", organizerStorage, async (page, context) => {
    await page.goto(`${baseURL}/party/${organizerCode}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: text.addSong }).waitFor();
    await pause(page, 3000);
    await page.getByRole("button", { name: text.addSong }).click();
    await pause(page, 1800);
    await page.getByLabel(text.title).scrollIntoViewIfNeeded();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.title), text.songOne);
    await pause(page, 1200);
    await typeSlowly(page.getByLabel(text.artist), text.artistOne);
    await pause(page, 1400);
    await page.getByRole("button", { name: text.addToQueue, exact: true }).click();
    await page.getByText(text.songOne).first().waitFor();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await pause(page, 2800);
    await page.getByRole("button", { name: text.addSong }).click();
    await pause(page, 1800);
    await page.getByLabel(text.title).scrollIntoViewIfNeeded();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.title), text.songTwo);
    await pause(page, 1400);
    await page.getByRole("button", { name: text.addQueueAndRepertoire }).click();
    await page.getByText(text.songTwo).first().waitFor();
    await pause(page, 2200);
    const moveUp = page.getByRole("button", {
      name: new RegExp(`${text.moveUp.source} ${escapeRegExp(text.songTwo)}`),
    });
    await moveUp.scrollIntoViewIfNeeded();
    await pause(page, 2200);
    await moveUp.click();
    await pause(page, 2800);
    const mark = page.getByRole("button", { name: text.mark }).first();
    await mark.scrollIntoViewIfNeeded();
    await pause(page, 2200);
    await mark.click();
    await page.getByText(text.nowSinging).waitFor();
    await pause(page, 2200);
    if (await page.getByRole("dialog", { name: text.yourTurn }).count()) {
      await pause(page, 2800);
      await page.getByRole("button", { name: text.dismiss }).click();
      await pause(page, 1800);
    }
    await page.getByRole("link", { name: text.youtube }).scrollIntoViewIfNeeded();
    await pause(page, 3200);
    const close = page.getByRole("button", { name: text.close });
    await close.scrollIntoViewIfNeeded();
    await pause(page, 2200);
    await close.click();
    await page.getByRole("button", { name: text.closeYes }).waitFor();
    await pause(page, 2800);
    await page.getByRole("button", { name: text.closeYes }).click();
    await page.getByText(text.closed).waitFor();
    await pause(page, 3600);
    await context.storageState({ path: organizerStorage });
  });

  await browser.close();
  console.log(`${locale}: recorded guest party ${guestCode} and organizer party ${organizerCode}`);
}

await mkdir(outDir, { recursive: true });
const locales = process.env.PROMO_LOCALE ? [process.env.PROMO_LOCALE] : ["es", "en"];
for (const locale of locales) {
  await recordLocale(locale);
}
