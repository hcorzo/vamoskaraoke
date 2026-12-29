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

test("filled honeypot does not join", async () => {
  const user = userEvent.setup();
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
  const website = document.getElementById("website");
  expect(website).toBeInstanceOf(HTMLInputElement);
  await user.type(website as HTMLInputElement, "https://spam.example");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(screen.getByText("No se pudo completar la acción.")).toBeInTheDocument();
  expect(joinParty).not.toHaveBeenCalled();
});

test("join lists closed parties this phone attended as a guest", async () => {
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.partyHistory",
    JSON.stringify([
      {
        partyId: "guest-1",
        code: "222222",
        role: "guest",
        closed: true,
        organizerName: "Luis",
        updatedAt: "2026-12-29T00:00:00.000Z",
      },
      {
        partyId: "org-1",
        code: "111111",
        role: "organizer",
        closed: true,
        organizerName: "Ana",
        updatedAt: "2026-12-29T00:00:00.000Z",
      },
    ]),
  );

  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <JoinPage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  expect(screen.getByRole("link", { name: "Ver karaoke 222222" })).toHaveAttribute(
    "href",
    "/party/222222",
  );
  expect(screen.queryByRole("link", { name: "Ver karaoke 111111" })).not.toBeInTheDocument();
});

test("shared join links are recorded as share_link", async () => {
  const user = userEvent.setup();
  vi.mocked(joinParty).mockResolvedValueOnce({
    partyId: "party-1",
    code: "123456",
    guestId: "guest-1",
  });
  await i18n.changeLanguage("es");
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/join?code=123456"]}>
        <JoinPage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  await user.type(screen.getByLabelText("Tu nombre"), "Luis");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(joinParty).toHaveBeenCalledWith("123456", "Luis", "", "share_link");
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
