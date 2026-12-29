import { test, expect, type Browser, type Page } from "@playwright/test";

const locales = ["es", "en"] as const;

const copy = {
  es: {
    tagline: "Canta con tus amigos",
    organize: "Organizar karaoke",
    repertoire: "Mi repertorio",
    join: "Unirme a un karaoke",
    empty: "Todavía no hay canciones guardadas en este dispositivo.",
    title: "Título",
    artist: "Artista (opcional)",
    add: "Agregar",
    name: "Tu nombre",
    create: "Crear karaoke",
    needName: "Escribe tu nombre.",
    addSong: "Agregar canción",
    addToQueue: "Agregar a la cola",
    confirmAdd: "Sí, agregar",
    copyCode: "Copiar código",
    place: "Tu lugar en la fila: 1",
    yourTurn: "¡Te toca cantar!",
    dismiss: "Entendido",
    code: "Código de 6 dígitos",
    enter: "Entrar",
    notFound: "No encontramos esa fiesta. Revisa el código.",
    home: "Inicio",
    done: "Listo",
  },
  en: {
    tagline: "Sing with your friends",
    organize: "Organize karaoke",
    repertoire: "My repertoire",
    join: "Join a karaoke",
    empty: "There are no songs saved on this device yet.",
    title: "Title",
    artist: "Artist (optional)",
    add: "Add",
    name: "Your name",
    create: "Create karaoke",
    needName: "Enter your name.",
    addSong: "Add a song",
    addToQueue: "Add to queue",
    confirmAdd: "Yes, add it",
    copyCode: "Copy code",
    place: "Your place in line: 1",
    yourTurn: "It's your turn to sing!",
    dismiss: "Got it",
    code: "6-digit code",
    enter: "Join",
    notFound: "We could not find that party. Check the code.",
    home: "Home",
    done: "Done",
  },
} as const;

async function useLocale(page: Page, locale: "es" | "en") {
  await page.addInitScript((value) => {
    localStorage.setItem("vamoskaraoke.locale", value);
  }, locale);
}

async function shot(page: Page, project: string, locale: string, name: string) {
  await page.screenshot({
    path: `e2e/screenshots/${project}/${locale}-${name}.png`,
    fullPage: true,
  });
}

for (const locale of locales) {
  test(`smoke ${locale}`, async ({ page, browser }, testInfo) => {
    const text = copy[locale];
    const project = testInfo.project.name;
    await useLocale(page, locale);

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Vamos Karaoke" })).toBeVisible();
    await expect(page.getByText(text.tagline)).toBeVisible();
    await shot(page, project, locale, "home");

    await page.getByRole("link", { name: text.repertoire }).click();
    await expect(page.getByText(text.empty)).toBeVisible();
    await expect(page.getByRole("link", { name: text.home })).toBeVisible();
    await shot(page, project, locale, "repertoire-empty");

    await page.getByLabel(text.title).fill("Bésame Mucho");
    await page.getByLabel(text.artist).fill("Consuelo Velázquez");
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await expect(page.getByText("Bésame Mucho")).toBeVisible();
    await shot(page, project, locale, "repertoire-song");

    await page.getByRole("link", { name: text.home }).click();
    await page.getByRole("link", { name: text.organize }).click();
    await page.getByRole("button", { name: text.create }).click();
    await expect(page.getByRole("alert")).toHaveText(text.needName);
    await shot(page, project, locale, "organize-error");

    await page.getByLabel(text.name).fill("Ana");
    await page.getByRole("button", { name: text.create }).click();
    await expect(page.getByRole("heading", { name: "Vamos Karaoke" })).toBeVisible();
    await expect(page.getByRole("button", { name: text.copyCode })).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
    await shot(page, project, locale, "party-empty");

    const codeText = await page.locator("main p").first().innerText();
    const code = codeText.match(/\d{6}/)?.[0];
    expect(code).toBeTruthy();

    await page.getByRole("button", { name: text.addSong }).click();
    await page.getByRole("button", { name: text.addToQueue }).first().click();
    await page.getByRole("button", { name: text.confirmAdd }).click();
    await expect(page.getByText(text.place)).toBeVisible();
    await shot(page, project, locale, "party-waiting");

    await page.getByRole("button", { name: new RegExp(text.done === "Listo" ? "Marcar actual" : "Mark current") }).click();
    await expect(page.getByRole("dialog", { name: text.yourTurn })).toBeVisible();
    await shot(page, project, locale, "your-turn");
    await page.getByRole("button", { name: text.dismiss }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await shotGuest(browser, project, locale, code!, text, page.viewportSize());
    await shotBadJoin(page, project, locale, text);
  });
}

async function shotGuest(
  browser: Browser,
  project: string,
  locale: "es" | "en",
  code: string,
  text: (typeof copy)["es"],
  viewport: { width: number; height: number } | null,
) {
  const context = await browser.newContext({
    viewport: viewport ?? { width: 390, height: 844 },
    isMobile: project === "phone",
    hasTouch: project === "phone",
  });
  const page = await context.newPage();
  await useLocale(page, locale);
  await page.goto("/join");
  await page.getByLabel(text.name).fill("Luis");
  await page.getByLabel(text.code).fill(code);
  await page.getByRole("button", { name: text.enter }).click();
  await expect(page.getByText("Bésame Mucho", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
  await expect(page.getByRole("button", { name: text.done })).toHaveCount(0);
  await shot(page, project, locale, "party-guest");
  await context.close();
}

async function shotBadJoin(
  page: Page,
  project: string,
  locale: string,
  text: (typeof copy)["es"],
) {
  await page.goto("/join");
  await page.getByLabel(text.name).fill("Marta");
  await page.getByLabel(text.code).fill("000000");
  await page.getByRole("button", { name: text.enter }).click();
  await expect(page.getByRole("alert")).toHaveText(text.notFound);
  await shot(page, project, locale, "join-error");
}
