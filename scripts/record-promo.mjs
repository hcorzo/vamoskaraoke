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
    dismiss: "Entendido",
    code: "Código de 6 dígitos",
    enter: "Entrar",
    youtube: "Buscar en YouTube",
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
    moveUp: /Move up/,
    copied: "Code copied.",
    yourTurn: "It's your turn to sing!",
    dismiss: "Got it",
    code: "6-digit code",
    enter: "Join",
    youtube: "Search YouTube",
  },
};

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
    recordVideo: { dir: videoDir, size: { width: 390, height: 844 } },
  };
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

async function recordLocale(locale) {
  const text = copy[locale];
  const rawDir = path.join(outDir, `raw-${locale}`);
  const storagePath = path.join(outDir, `${locale}-state.json`);
  await rm(rawDir, { recursive: true, force: true });
  await mkdir(rawDir, { recursive: true });

  const browser = await chromium.launch();

  await recordChapter(browser, locale, "repertoire", null, async (page, context) => {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await pause(page, 3200);
    await page.getByRole("link", { name: text.repertoire }).click();
    await pause(page, 2400);
    await typeSlowly(page.getByLabel(text.title), "Bésame Mucho");
    await pause(page, 1400);
    await typeSlowly(page.getByLabel(text.artist), "Consuelo Velázquez");
    await pause(page, 1400);
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await page.getByText("Bésame Mucho").waitFor();
    await pause(page, 3400);
    await context.storageState({ path: storagePath });
  });

  const code = await recordChapter(browser, locale, "organize", storagePath, async (page, context) => {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await pause(page, 2800);
    await page.getByRole("link", { name: text.organize }).click();
    await pause(page, 2400);
    await typeSlowly(page.getByLabel(text.name), "Ana");
    await pause(page, 1600);
    await page.getByRole("button", { name: text.create }).click();
    await page.getByRole("heading", { name: "Vamos Karaoke" }).waitFor();
    await page.getByRole("button", { name: text.copyCode }).waitFor();
    await pause(page, 3600);
    await page.getByRole("button", { name: text.copyCode }).click();
    await page.getByText(text.copied).waitFor();
    await pause(page, 2800);

    const codeText = await page.locator("main p").first().innerText();
    const partyCode = codeText.match(/\d{6}/)?.[0];
    if (!partyCode) {
      throw new Error("party code missing");
    }
    await context.storageState({ path: storagePath });
    await writeFile(path.join(outDir, `${locale}-code.txt`), partyCode);
    return partyCode;
  });

  await recordChapter(browser, locale, "queue", storagePath, async (page, context) => {
    await page.goto(`${baseURL}/party/${code}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: text.addSong }).waitFor();
    await pause(page, 3000);
    await page.getByRole("button", { name: text.addSong }).click();
    await pause(page, 2400);
    await page.getByRole("button", { name: new RegExp(text.addToQueue) }).first().click();
    await page.getByRole("button", { name: text.confirmAdd }).waitFor();
    await pause(page, 2800);
    await page.getByRole("button", { name: text.confirmAdd }).click();
    await page.getByText("Bésame Mucho").first().waitFor();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await pause(page, 3200);
    await page.getByLabel(text.title).scrollIntoViewIfNeeded();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.title), "Cielito Lindo");
    await pause(page, 1400);
    await page.getByRole("button", { name: text.addQueueAndRepertoire }).click();
    await page.getByText("Cielito Lindo").first().waitFor();
    await pause(page, 2200);
    const moveUp = page.getByRole("button", { name: new RegExp(`${text.moveUp.source} Cielito Lindo`) });
    await moveUp.scrollIntoViewIfNeeded();
    await pause(page, 2200);
    await moveUp.click();
    await pause(page, 3200);
    await context.storageState({ path: storagePath });
  });

  await recordChapter(browser, locale, "guest", null, async (page) => {
    await page.goto(`${baseURL}/join`, { waitUntil: "networkidle" });
    await pause(page, 2800);
    await typeSlowly(page.getByLabel(text.name), "Luis");
    await pause(page, 1400);
    await typeSlowly(page.getByLabel(text.code), code);
    await pause(page, 1800);
    await page.getByRole("button", { name: text.enter }).click();
    await page.getByText("Bésame Mucho", { exact: true }).waitFor();
    await page.getByRole("button", { name: text.addSong }).waitFor();
    await pause(page, 3400);
    await page.getByRole("button", { name: text.addSong }).click();
    await pause(page, 1800);
    await page.getByLabel(text.title).scrollIntoViewIfNeeded();
    await pause(page, 1600);
    await typeSlowly(page.getByLabel(text.title), "La Bamba");
    await pause(page, 1400);
    await page.getByRole("button", { name: text.addToQueue, exact: true }).click();
    await page.getByText("La Bamba").first().waitFor();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await pause(page, 3400);
  });

  await recordChapter(browser, locale, "turn", storagePath, async (page) => {
    await page.goto(`${baseURL}/party/${code}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: text.mark }).first().waitFor();
    await pause(page, 2800);
    const mark = page.getByRole("button", { name: text.mark }).first();
    await mark.scrollIntoViewIfNeeded();
    await pause(page, 2600);
    await mark.click();
    await page.getByRole("dialog", { name: text.yourTurn }).waitFor();
    await pause(page, 4800);
    await page.getByRole("button", { name: text.dismiss }).click();
    await pause(page, 2200);
    await page.getByRole("link", { name: text.youtube }).scrollIntoViewIfNeeded();
    await pause(page, 3400);
  });

  await browser.close();
  console.log(`${locale}: recorded tutorial chapters for party ${code}`);
}

await mkdir(outDir, { recursive: true });
for (const locale of ["es", "en"]) {
  await recordLocale(locale);
}
