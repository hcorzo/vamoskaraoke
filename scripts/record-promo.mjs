import { chromium } from "@playwright/test";
import { mkdir, readdir, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "promo");
const baseURL = process.env.PROMO_BASE_URL ?? "http://localhost:5173";

const copy = {
  es: {
    join: "Unirme a un karaoke",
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
    share: "Compartir por WhatsApp",
    mark: /Marcar actual/,
    yourTurn: "¡Te toca cantar!",
    dismiss: "Entendido",
    code: "Código de 6 dígitos",
    enter: "Entrar",
    home: "Inicio",
    done: "Listo",
    youtube: "Buscar en YouTube",
  },
  en: {
    join: "Join a karaoke",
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
    share: "Share on WhatsApp",
    mark: /Mark current/,
    yourTurn: "It's your turn to sing!",
    dismiss: "Got it",
    code: "6-digit code",
    enter: "Join",
    home: "Home",
    done: "Done",
    youtube: "Search YouTube",
  },
};

async function pause(page, ms = 900) {
  await page.waitForTimeout(ms);
}

async function recordLocale(locale) {
  const text = copy[locale];
  const hostDir = path.join(outDir, `raw-${locale}`, "host");
  const guestDir = path.join(outDir, `raw-${locale}`, "guest");
  await mkdir(hostDir, { recursive: true });
  await mkdir(guestDir, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: locale === "es" ? "es-MX" : "en-US",
    recordVideo: { dir: hostDir, size: { width: 390, height: 844 } },
  });
  await context.addInitScript((value) => {
    localStorage.setItem("vamoskaraoke.locale", value);
  }, locale);

  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await pause(page, 1400);

  await page.getByRole("link", { name: text.repertoire }).click();
  await pause(page);
  await page.getByLabel(text.title).fill("Bésame Mucho");
  await pause(page, 400);
  await page.getByLabel(text.artist).fill("Consuelo Velázquez");
  await pause(page, 400);
  await page.getByRole("button", { name: text.add, exact: true }).click();
  await page.getByText("Bésame Mucho").waitFor();
  await pause(page, 1100);

  await page.getByRole("link", { name: text.home }).click();
  await pause(page, 700);
  await page.getByRole("link", { name: text.organize }).click();
  await pause(page);
  await page.getByLabel(text.name).fill("Ana");
  await pause(page, 400);
  await page.getByRole("button", { name: text.create }).click();
  await page.getByRole("heading", { name: "Vamos Karaoke" }).waitFor();
  await page.getByRole("button", { name: text.copyCode }).waitFor();
  await pause(page, 1200);

  const codeText = await page.locator("main p").first().innerText();
  const code = codeText.match(/\d{6}/)?.[0];
  if (!code) {
    throw new Error("party code missing");
  }

  await page.getByRole("button", { name: text.addSong }).click();
  await pause(page, 700);
  await page.getByRole("button", { name: new RegExp(text.addToQueue) }).first().click();
  await page.getByRole("button", { name: text.confirmAdd }).click();
  await pause(page, 1100);

  await page.getByLabel(text.title).fill("Cielito Lindo");
  await pause(page, 350);
  await page.getByRole("button", { name: text.addQueueAndRepertoire }).click();
  await pause(page, 1000);

  const guestContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: locale === "es" ? "es-MX" : "en-US",
    recordVideo: { dir: guestDir, size: { width: 390, height: 844 } },
  });
  await guestContext.addInitScript((value) => {
    localStorage.setItem("vamoskaraoke.locale", value);
  }, locale);
  const guest = await guestContext.newPage();
  await guest.goto(`${baseURL}/join`, { waitUntil: "networkidle" });
  await pause(guest, 800);
  await guest.getByLabel(text.name).fill("Luis");
  await pause(guest, 300);
  await guest.getByLabel(text.code).fill(code);
  await pause(guest, 400);
  await guest.getByRole("button", { name: text.enter }).click();
  await guest.getByText("Bésame Mucho", { exact: true }).waitFor();
  await guest.getByRole("button", { name: text.addSong }).waitFor();
  await pause(guest, 1400);
  await guestContext.close();

  await page.getByRole("button", { name: text.mark }).first().click();
  await page.getByRole("dialog", { name: text.yourTurn }).waitFor();
  await pause(page, 1800);
  await page.getByRole("button", { name: text.dismiss }).click();
  await pause(page, 700);
  await page.getByRole("link", { name: text.youtube }).scrollIntoViewIfNeeded();
  await pause(page, 1400);

  await context.close();
  await browser.close();

  async function takeClip(dir, destName) {
    const files = (await readdir(dir)).filter((file) => file.endsWith(".webm"));
    if (files.length !== 1) {
      throw new Error(`expected one clip in ${dir}, found ${files.length}`);
    }
    const dest = path.join(outDir, destName);
    await rename(path.join(dir, files[0]), dest);
    return dest;
  }

  return [
    await takeClip(hostDir, `${locale}-part-1.webm`),
    await takeClip(guestDir, `${locale}-part-2.webm`),
  ];
}

await mkdir(outDir, { recursive: true });
for (const locale of ["es", "en"]) {
  const parts = await recordLocale(locale);
  console.log(`${locale}: ${parts.join(", ")}`);
}
