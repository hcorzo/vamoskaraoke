import { test, expect, type Browser, type Page } from "@playwright/test";

const locales = ["es", "en"] as const;

const copy = {
  es: {
    brand: "Vamos Karaoke",
    tagline: "Canta con tus amigos",
    copyright: "© 2026 Vamos Karaoke",
    contactEmail: "hcorzo@vamoskaraoke.com",
    donate: "Donar",
    donateUrl: "https://www.paypal.com/donate/?hosted_button_id=MQNYEN6LY3KPQ",
    organize: "Organizar karaoke",
    repertoire: "Mi repertorio",
    join: "Unirme a un karaoke",
    returnParty: "Volver a mi karaoke",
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
    forgotPassword: "Olvidé mi contraseña",
    sendReset: "Enviar enlace",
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
    closeConfirm: "¿Cerrar este karaoke? Nadie podrá agregar más canciones.",
    closeYes: "Sí, cerrar",
    youtube: "Buscar en YouTube",
    signOut: "Cerrar sesión",
    pastOrganized: "Karaokes que organizaste",
    pastJoined: "Karaokes a los que te uniste",
    closed: "Esta fiesta ya cerró.",
    history: "Canciones de la fiesta",
    saveToRepertoire: "Guardar en mi repertorio",
    savedToRepertoire: "Guardada en tu repertorio.",
    viewClosed: "Ver karaoke",
    songOne: "Bésame Mucho",
    artistOne: "Consuelo Velázquez",
    songTwo: "Cielito Lindo",
    artistTwo: "Tradicional",
    guestSong: "La Bamba",
    filterSong: "Cielito",
  },
  en: {
    brand: "Let's Do Karaoke",
    tagline: "Sing with your friends",
    copyright: "© 2026 Let's Do Karaoke",
    contactEmail: "hcorzo@letsdokaraoke.com",
    donate: "Support us",
    donateUrl: "https://www.paypal.com/donate/?hosted_button_id=EDJUT4EGNUYJW",
    organize: "Organize karaoke",
    repertoire: "My repertoire",
    join: "Join a karaoke",
    returnParty: "Return to my karaoke",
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
    forgotPassword: "Forgot password",
    sendReset: "Send link",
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
    closeConfirm: "Close this karaoke? Nobody will be able to add more songs.",
    closeYes: "Yes, close it",
    youtube: "Search YouTube",
    signOut: "Sign out",
    pastOrganized: "Karaoke parties you organized",
    pastJoined: "Karaoke parties you joined",
    closed: "This party has already closed.",
    history: "Party songs",
    saveToRepertoire: "Save to my repertoire",
    savedToRepertoire: "Saved to your repertoire.",
    viewClosed: "View karaoke",
    songOne: "Sweet Caroline",
    artistOne: "Neil Diamond",
    songTwo: "Don't Stop Believin'",
    artistTwo: "Journey",
    guestSong: "Livin' on a Prayer",
    filterSong: "Believin",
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
    await expect(page.getByRole("heading", { name: text.brand })).toBeVisible();
    await expect(page.getByText(text.tagline)).toBeVisible();
    await expect(page.getByRole("link", { name: text.donate })).toHaveAttribute(
      "href",
      text.donateUrl,
    );
    await expect(page.getByRole("link", { name: text.organize })).toBeVisible();
    await expect(page.getByText(text.copyright)).toBeVisible();
    await expect(page.getByRole("link", { name: text.contactEmail })).toHaveAttribute(
      "href",
      `mailto:${text.contactEmail}`,
    );
    await shot(page, project, locale, "home");

    const other = copy[locale === "es" ? "en" : "es"];
    await page.getByRole("button", { name: locale === "es" ? "EN" : "ES" }).click();
    await expect(page.getByRole("heading", { name: other.brand })).toBeVisible();
    await expect(page.getByRole("link", { name: other.donate })).toHaveAttribute(
      "href",
      other.donateUrl,
    );
    await expect(page.getByText(other.copyright)).toBeVisible();
    await expect(page.getByRole("link", { name: other.contactEmail })).toHaveAttribute(
      "href",
      `mailto:${other.contactEmail}`,
    );
    await shot(page, project, locale, "home-language-switch");
    await page.getByRole("button", { name: locale === "es" ? "ES" : "EN" }).click();
    await expect(page.getByRole("heading", { name: text.brand })).toBeVisible();

    await page.evaluate(() => {
      localStorage.setItem(
        "vamoskaraoke.activeParty",
        JSON.stringify({ partyId: "party-smoke", code: "468253", closed: false }),
      );
    });
    await page.goto("/");
    await expect(page.getByRole("link", { name: text.returnParty })).toHaveAttribute(
      "href",
      "/party/468253",
    );
    await expect(page.getByRole("link", { name: text.organize })).toHaveCount(0);
    await shot(page, project, locale, "home-return");
    await page.evaluate(() => {
      localStorage.removeItem("vamoskaraoke.activeParty");
    });
    await page.goto("/");
    await expect(page.getByRole("link", { name: text.organize })).toBeVisible();

    await page.getByRole("link", { name: text.repertoire }).click();
    await expect(page.getByText(text.empty)).toBeVisible();
    await expect(page.getByRole("link", { name: text.home })).toBeVisible();
    await expect(page.getByRole("button", { name: text.importCsv })).toBeVisible();
    await shot(page, project, locale, "repertoire-empty");

    await page.getByLabel(text.title).fill(text.songOne);
    await page.getByLabel(text.artist).fill(text.artistOne);
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await page.getByLabel(text.title).fill(text.songTwo);
    await page.getByLabel(text.artist).fill(text.artistTwo);
    await page.getByRole("button", { name: text.add, exact: true }).click();
    await expect(page.getByText(text.songOne)).toBeVisible();
    await expect(page.getByText(text.songCount)).toBeVisible();
    await expect(page.getByRole("button", { name: text.exportCsv })).toBeVisible();
    await expect(page.getByRole("button", { name: text.emptyAll })).toBeVisible();
    await shot(page, project, locale, "repertoire-songs");

    await page.getByLabel(text.filter).fill(text.filterSong);
    await expect(page.getByText(text.filterCount)).toBeVisible();
    await expect(page.getByRole("button", { name: text.clearFilter })).toBeVisible();
    await shot(page, project, locale, "repertoire-filter");
    await page.getByRole("button", { name: text.clearFilter }).click();
    await page.getByRole("button", { name: `${text.moveUp} ${text.songTwo}` }).click();
    await expect(page.getByRole("listitem").first()).toContainText(text.songTwo);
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

    await page.getByRole("button", { name: text.haveAccount }).click();
    await expect(page.getByRole("button", { name: text.signIn })).toBeVisible();
    await page.getByRole("button", { name: text.forgotPassword }).click();
    await expect(page.getByRole("button", { name: text.sendReset })).toBeVisible();
    await shot(page, project, locale, "organize-reset");

    const organizerEmail = process.env.PLAYWRIGHT_ORGANIZER_EMAIL;
    const organizerPassword = process.env.PLAYWRIGHT_ORGANIZER_PASSWORD;
    if (!organizerEmail || !organizerPassword) {
      await shotBadJoin(page, project, locale, text);
      return;
    }

    await page.goto("/organize");
    await page.getByRole("button", { name: text.haveAccount }).click();
    await page.getByLabel(text.email).fill(organizerEmail);
    await page.getByLabel(text.password).fill(organizerPassword);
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
    const whatsapp = page.getByRole("link", { name: locale === "es" ? "Compartir por WhatsApp" : "Share on WhatsApp" });
    await expect(whatsapp).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
    await expect(page.getByRole("button", { name: text.close })).toBeVisible();
    await shot(page, project, locale, "party-empty");

    const code = await codeHeading.getAttribute("data-party-code");
    expect(code).toMatch(/^\d{6}$/);
    await expect(whatsapp).toHaveAttribute("href", new RegExp(code!));

    await page.getByRole("link", { name: text.home }).click();
    await expect(page.getByRole("link", { name: text.returnParty })).toBeVisible();
    await expect(page.getByRole("link", { name: text.organize })).toHaveCount(0);
    await shot(page, project, locale, "home-open-party");
    await page.getByRole("link", { name: text.returnParty }).click();
    await expect(codeHeading).toBeVisible();

    await page.getByRole("button", { name: text.addSong }).click();
    await expect(page.getByText(text.empty)).toHaveCount(0);
    await shot(page, project, locale, "party-add-song");
    await page.getByRole("button", { name: text.addToQueue }).first().click();
    await page.getByRole("button", { name: text.confirmAdd }).click();
    await expect(page.getByText(text.place)).toBeVisible();
    await expect(page.getByText(text.songTwo)).toHaveCount(1);
    await expect(page.getByRole("button", { name: `${text.markCurrent} ${text.songTwo}` })).toBeVisible();
    await shot(page, project, locale, "party-waiting");

    await page.getByRole("button", { name: `${text.markCurrent} ${text.songTwo}` }).click();
    await expect(page.getByRole("dialog", { name: text.yourTurn })).toBeVisible();
    await shot(page, project, locale, "your-turn");
    await page.getByRole("button", { name: text.dismiss }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: text.youtube })).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toBeVisible();
    await expect(page.getByRole("button", { name: text.done })).toBeVisible();
    await shot(page, project, locale, "party-now-singing");

    const guest = await openGuest(browser, project, locale, code!, text, page.viewportSize());
    await expect(guest.page.getByText(text.songTwo, { exact: true })).toBeVisible();
    await expect(guest.page.getByRole("button", { name: text.addSong })).toBeVisible();
    await expect(guest.page.getByRole("button", { name: text.done })).toHaveCount(0);
    await expect(guest.page.getByRole("button", { name: text.close })).toHaveCount(0);
    await shot(guest.page, project, locale, "party-guest");

    await guest.page.getByRole("button", { name: text.addSong }).click();
    await guest.page.getByLabel(text.title).fill(text.guestSong);
    await guest.page.getByRole("button", { name: text.addToQueue, exact: true }).click();
    await expect(guest.page.getByText(text.guestSong).first()).toBeVisible();
    await shot(guest.page, project, locale, "party-guest-added");

    await page.getByRole("button", { name: text.close }).click();
    await expect(page.getByRole("dialog", { name: text.close })).toBeVisible();
    await expect(page.getByText(text.closeConfirm)).toBeVisible();
    await shot(page, project, locale, "party-close-confirm");
    await page.getByRole("button", { name: text.closeYes }).click();
    await expect(page.getByText(text.closed)).toBeVisible();
    await expect(page.getByRole("heading", { name: text.history })).toBeVisible();
    await expect(page.getByRole("button", { name: text.addSong })).toHaveCount(0);
    await shot(page, project, locale, "party-closed");
    await page.getByRole("button", { name: text.saveToRepertoire }).first().click();
    await expect(page.getByRole("button", { name: text.savedToRepertoire })).toBeVisible();

    await page.getByRole("link", { name: text.home }).click();
    await expect(page.getByRole("link", { name: text.organize })).toBeVisible();
    await expect(page.getByRole("link", { name: text.returnParty })).toHaveCount(0);
    await shot(page, project, locale, "home-after-close");

    await page.getByRole("link", { name: text.organize }).click();
    await expect(page.getByRole("heading", { name: text.pastOrganized })).toBeVisible();
    await expect(page.getByRole("link", { name: `${text.viewClosed} ${code}` })).toBeVisible();
    await expect(page.getByRole("button", { name: text.signOut })).toBeVisible();
    await shot(page, project, locale, "organize-past");

    await guest.page.goto(`/party/${code}`);
    await expect(guest.page.getByText(text.closed)).toBeVisible();
    await expect(guest.page.getByRole("button", { name: text.addSong })).toHaveCount(0);
    await shot(guest.page, project, locale, "party-guest-closed");
    await guest.page.getByRole("link", { name: text.home }).click();
    await guest.page.getByRole("link", { name: text.join }).click();
    await expect(guest.page.getByRole("heading", { name: text.pastJoined })).toBeVisible();
    await expect(guest.page.getByRole("link", { name: `${text.viewClosed} ${code}` })).toBeVisible();
    await shot(guest.page, project, locale, "join-past");
    await guest.context.close();

    await shotBadJoin(page, project, locale, text);
  });
}

async function openGuest(
  browser: Browser,
  project: string,
  locale: "es" | "en",
  code: string,
  text: (typeof copy)["es"] | (typeof copy)["en"],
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
  return { context, page };
}

async function shotBadJoin(
  page: Page,
  project: string,
  locale: string,
  text: (typeof copy)["es"] | (typeof copy)["en"],
) {
  await page.goto("/join");
  await page.getByLabel(text.name).fill("Marta");
  await page.getByLabel(text.code).fill("000000");
  await page.getByRole("button", { name: text.enter }).click();
  await expect(page.getByRole("alert")).toHaveText(text.notFound);
  await shot(page, project, locale, "join-error");
}
