import { test, expect, type Browser, type Page } from "@playwright/test";

const locales = ["es", "en"] as const;

const copy = {
  es: {
    tagline: "Canta con tus amigos",
    donate: "Donar",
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
    email: "Correo",
    password: "Contraseña",
    signUp: "Crear cuenta",
    signIn: "Entrar",
    haveAccount: "Ya tengo cuenta",
    needEmail: "Escribe un correo válido.",
    addSong: "Agregar canción",
    addToQueue: "Agregar a la cola",
    confirmAdd: "Sí, agregar",
    copyCode: "Copiar código",
    share: "WhatsApp",
    place: "Tu lugar en la fila: 1",
    yourTurn: "¡Te toca cantar!",
    dismiss: "Entendido",
    code: "Código de 6 dígitos",
    enter: "Entrar",
    notFound: "No encontramos esa fiesta. Revisa el código.",
    home: "Inicio",
    done: "Listo",
    filter: "Buscar en tu repertorio",
    clearFilter: "Limpiar búsqueda",
    songCount: "2 canciones",
    filterCount: "1 de 2 canciones",
    exportCsv: "Exportar CSV",
    importCsv: "Importar CSV",
    emptyAll: "Vaciar repertorio",
    moveUp: "Subir",
    markCurrent: "Marcar actual",
    close: "Cerrar karaoke",
    youtube: "Buscar en YouTube",
  },
  en: {
    tagline: "Sing with your friends",
    donate: "Support us",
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
    email: "Email",
    password: "Password",
    signUp: "Create account",
    signIn: "Sign in",
    haveAccount: "I already have an account",
    needEmail: "Enter a valid email.",
    addSong: "Add a song",
    addToQueue: "Add to queue",
    confirmAdd: "Yes, add it",
    copyCode: "Copy code",
    share: "WhatsApp",
    place: "Your place in line: 1",
    yourTurn: "It's your turn to sing!",
    dismiss: "Got it",
    code: "6-digit code",
    enter: "Join",
    notFound: "We could not find that party. Check the code.",
    home: "Home",
    done: "Done",
    filter: "Search your repertoire",
    clearFilter: "Clear search",
    songCount: "2 songs",
    filterCount: "1 of 2 songs",
    exportCsv: "Export CSV",
    importCsv: "Import CSV",
    emptyAll: "Empty repertoire",
    moveUp: "Up",
    markCurrent: "Mark current",
    close: "Close karaoke",
    youtube: "Search YouTube",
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
    await expect(page.getByRole("link", { name: text.donate })).toHaveAttribute(
      "href",
      "https://www.paypal.com/donate/?hosted_button_id=EDJUT4EGNUYJW",
    );
    await shot(page, project, locale, "home");

    await page.getByRole("link", { name: text.repertoire }).click();
    await expect(page.getByText(text.empty)).toBeVisible();
    await expect(page.getByRole("link", { name: text.home })).toBeVisible();
    await expect(page.getByRole("button", { name: text.importCsv })).toBeVisible();
    await shot(page, project, locale, "repertoire-empty");

    await page.getByLabel(text.title).fill("Bésame Mucho");
    await page.getByLabel(text.artist).fill("Consuelo Velázquez");
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await page.getByLabel(text.title).fill("Cielito Lindo");
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await expect(page.getByText("Bésame Mucho")).toBeVisible();
    await expect(page.getByText(text.songCount)).toBeVisible();
    await expect(page.getByRole("button", { name: text.exportCsv })).toBeVisible();
    await expect(page.getByRole("button", { name: text.emptyAll })).toBeVisible();
    await shot(page, project, locale, "repertoire-songs");

    await page.getByLabel(text.filter).fill("Cielito");
    await expect(page.getByText(text.filterCount)).toBeVisible();
    await expect(page.getByRole("button", { name: text.clearFilter })).toBeVisible();
    await shot(page, project, locale, "repertoire-filter");
    await page.getByRole("button", { name: text.clearFilter }).click();
    await page.getByRole("button", { name: `${text.moveUp} Cielito Lindo` }).click();
    await expect(page.getByRole("listitem").first()).toContainText("Cielito Lindo");
    await shot(page, project, locale, "repertoire-reordered");

    await page.getByRole("link", { name: text.home }).click();
    await page.getByRole("link", { name: text.join }).click();
    await expect(page.getByRole("heading", { name: text.join })).toBeVisible();
    await shot(page, project, locale, "join");

    await page.getByRole("link", { name: text.home }).click();
    await page.getByRole("link", { name: text.organize }).click();
    await expect(page.getByLabel(text.email)).toBeVisible();
    await expect(page.getByRole("button", { name: text.signUp })).toBeVisible();
    await shot(page, project, locale, "organize-auth");
    await page.getByRole("button", { name: text.signUp }).click();
    await expect(page.getByRole("alert")).toHaveText(text.needEmail);
    await shot(page, project, locale, "organize-auth-error");

    const organizerEmail = process.env.PLAYWRIGHT_ORGANIZER_EMAIL;
    const organizerPassword = process.env.PLAYWRIGHT_ORGANIZER_PASSWORD;
    if (!organizerEmail || !organizerPassword) {
      await shotBadJoin(page, project, locale, text);
      return;
    }

    await page.getByRole("button", { name: text.haveAccount }).click();
    await page.getByLabel(text.email).fill(organizerEmail!);
    await page.getByLabel(text.password).fill(organizerPassword!);
    await page.getByRole("button", { name: text.signIn }).click();
    await expect(page.getByRole("button", { name: text.create })).toBeVisible();
    await shot(page, project, locale, "organize");
    await page.getByRole("button", { name: text.create }).click();
    await expect(page.getByRole("alert")).toHaveText(text.needName);
    await shot(page, project, locale, "organize-error");

    await page.getByLabel(text.name).fill("Ana");
    await page.getByRole("button", { name: text.create }).click();
    const codeHeading = page.locator("h1[data-party-code]");
    await expect(codeHeading).toBeVisible();
    await expect(page.getByRole("button", { name: text.copyCode })).toBeVisible();
    await expect(page.getByRole("link", { name: locale === "es" ? "Compartir por WhatsApp" : "Share on WhatsApp" })).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
    await expect(page.getByRole("button", { name: text.close })).toBeVisible();
    await shot(page, project, locale, "party-empty");

    const code = await codeHeading.getAttribute("data-party-code");
    expect(code).toMatch(/^\d{6}$/);

    await page.getByRole("button", { name: text.addSong }).click();
    await expect(page.getByText(text.empty)).toHaveCount(0);
    await shot(page, project, locale, "party-add-song");
    await page.getByRole("button", { name: text.addToQueue }).first().click();
    await page.getByRole("button", { name: text.confirmAdd }).click();
    await expect(page.getByText(text.place)).toBeVisible();
    await expect(page.getByText("Cielito Lindo")).toHaveCount(1);
    await expect(page.getByRole("button", { name: `${text.markCurrent} Cielito Lindo` })).toBeVisible();
    await shot(page, project, locale, "party-waiting");

    await page.getByRole("button", { name: `${text.markCurrent} Cielito Lindo` }).click();
    await expect(page.getByRole("dialog", { name: text.yourTurn })).toBeVisible();
    await shot(page, project, locale, "your-turn");
    await page.getByRole("button", { name: text.dismiss }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: text.youtube })).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
    await expect(page.getByRole("button", { name: text.done })).toBeVisible();
    await shot(page, project, locale, "party-now-singing");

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
  await expect(page.getByText("Cielito Lindo", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
  await expect(page.getByRole("button", { name: text.done })).toHaveCount(0);
  await expect(page.getByRole("button", { name: text.close })).toHaveCount(0);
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
