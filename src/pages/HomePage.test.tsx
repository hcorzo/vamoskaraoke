import { render, screen } from "@testing-library/react";
import { beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { AppShell } from "../components/AppShell";
import { HomePage } from "./HomePage";

function renderHome() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <AppShell>
          <HomePage />
        </AppShell>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

test("Spanish home shows the three party actions by default", async () => {
  await i18n.changeLanguage("es");
  renderHome();

  expect(screen.getByRole("heading", { name: "Vamos Karaoke" })).toBeInTheDocument();
  expect(screen.getByText("Canta con tus amigos")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Organizar karaoke" })).toHaveAttribute("href", "/organize");
  expect(screen.getByRole("link", { name: "Mi repertorio" })).toHaveAttribute("href", "/repertoire");
  expect(screen.getByRole("link", { name: "Unirme a un karaoke" })).toHaveAttribute("href", "/join");
  expect(
    [...screen.getByRole("navigation").querySelectorAll("a")].map((link) => link.textContent),
  ).toEqual(["Unirme a un karaoke", "Mi repertorio", "Organizar karaoke"]);
});

test("home offers a return link when this phone already has a party", async () => {
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.activeParty",
    JSON.stringify({ partyId: "party-1", code: "468253", closed: false }),
  );
  renderHome();

  expect(screen.getByRole("link", { name: "Volver a mi karaoke" })).toHaveAttribute(
    "href",
    "/party/468253",
  );
  expect(screen.queryByRole("link", { name: "Organizar karaoke" })).not.toBeInTheDocument();
  expect(
    [...screen.getByRole("navigation").querySelectorAll("a")].map((link) => link.textContent),
  ).toEqual(["Volver a mi karaoke", "Unirme a un karaoke", "Mi repertorio"]);
});

test("home does not show a closed karaoke as a front-page action", async () => {
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.activeParty",
    JSON.stringify({ partyId: "party-1", code: "468253", closed: true }),
  );
  renderHome();

  expect(screen.queryByRole("link", { name: "Ver karaoke cerrado" })).not.toBeInTheDocument();
  expect(
    [...screen.getByRole("navigation").querySelectorAll("a")].map((link) => link.textContent),
  ).toEqual(["Unirme a un karaoke", "Mi repertorio", "Organizar karaoke"]);
});

test("every page shows a PayPal donate link", async () => {
  await i18n.changeLanguage("es");
  renderHome();

  expect(screen.getByRole("link", { name: "Donar" })).toHaveAttribute(
    "href",
    "https://www.paypal.com/donate/?hosted_button_id=MQNYEN6LY3KPQ",
  );
  expect(screen.getByRole("link", { name: "Donar" })).toHaveAttribute("target", "_blank");
});

test("every page shows the copyright and contact email", async () => {
  await i18n.changeLanguage("es");
  renderHome();

  expect(screen.getByText("© 2026 Vamos Karaoke")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "hcorzo@vamoskaraoke.com" })).toHaveAttribute(
    "href",
    "mailto:hcorzo@vamoskaraoke.com",
  );
});

test("language switch changes home actions to English and stores locale", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.removeItem("vamoskaraoke.locale");

  renderHome();

  await user.click(screen.getByRole("button", { name: "EN" }));

  expect(screen.getByRole("heading", { name: "Let's Do Karaoke" })).toBeInTheDocument();
  expect(screen.getByText("Sing with your friends")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Organize karaoke" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Support us" })).toHaveAttribute(
    "href",
    "https://www.paypal.com/donate/?hosted_button_id=EDJUT4EGNUYJW",
  );
  expect(screen.getByText("© 2026 Let's Do Karaoke")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "hcorzo@letsdokaraoke.com" })).toHaveAttribute(
    "href",
    "mailto:hcorzo@letsdokaraoke.com",
  );
  expect(localStorage.getItem("vamoskaraoke.locale")).toBe("en");
});
