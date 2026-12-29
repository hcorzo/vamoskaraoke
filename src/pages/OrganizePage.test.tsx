import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { beforeEach, vi } from "vitest";
import i18n from "../i18n";
import { OrganizePage } from "./OrganizePage";

vi.mock("../lib/partyApi", () => ({
  createParty: vi.fn(),
  fetchPartyByCode: vi.fn(),
}));

vi.mock("../lib/organizerAuth", () => ({
  getOrganizerSession: vi.fn(),
  subscribeOrganizerSession: vi.fn(() => () => undefined),
  signInOrganizer: vi.fn(),
  signUpOrganizer: vi.fn(),
  signOutOrganizer: vi.fn(),
  resendOrganizerConfirmation: vi.fn(),
  requestOrganizerPasswordReset: vi.fn(),
}));

import { createParty } from "../lib/partyApi";
import {
  getOrganizerSession,
  resendOrganizerConfirmation,
  signInOrganizer,
  signUpOrganizer,
} from "../lib/organizerAuth";

function renderOrganize() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <OrganizePage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  vi.mocked(getOrganizerSession).mockResolvedValue(null);
});

test("organize lists closed parties this phone organized", async () => {
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.partyHistory",
    JSON.stringify([
      {
        partyId: "org-1",
        code: "111111",
        role: "organizer",
        closed: true,
        organizerName: "Ana",
        updatedAt: "2026-12-29T00:00:00.000Z",
      },
      {
        partyId: "guest-1",
        code: "222222",
        role: "guest",
        closed: true,
        organizerName: "Luis",
        updatedAt: "2026-12-29T00:00:00.000Z",
      },
    ]),
  );

  renderOrganize();

  expect(await screen.findByRole("link", { name: "Ver karaoke 111111" })).toHaveAttribute(
    "href",
    "/party/111111",
  );
  expect(screen.queryByRole("link", { name: "Ver karaoke 222222" })).not.toBeInTheDocument();
});

test("organize asks for email before creating a karaoke", async () => {
  await i18n.changeLanguage("es");
  renderOrganize();

  expect(await screen.findByLabelText("Correo")).toBeInTheDocument();
  expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Crear karaoke" })).not.toBeInTheDocument();
});

test("confirmed organizer can open the create karaoke form", async () => {
  await i18n.changeLanguage("es");
  vi.mocked(getOrganizerSession).mockResolvedValue({
    email: "ana@example.com",
    confirmed: true,
  });
  renderOrganize();

  expect(await screen.findByRole("button", { name: "Crear karaoke" })).toBeInTheDocument();
  expect(screen.getByText("ana@example.com")).toBeInTheDocument();
  expect(createParty).not.toHaveBeenCalled();
});

test("unconfirmed organizer sees the confirmation message", async () => {
  await i18n.changeLanguage("es");
  vi.mocked(getOrganizerSession).mockResolvedValue({
    email: "ana@example.com",
    confirmed: false,
  });
  renderOrganize();

  expect(
    await screen.findByText("Revisa tu correo para confirmar la cuenta."),
  ).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Crear karaoke" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
});

test("resend confirmation tells the organizer the email was sent", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(getOrganizerSession).mockResolvedValue({
    email: "ana@example.com",
    confirmed: false,
  });
  vi.mocked(resendOrganizerConfirmation).mockResolvedValue(undefined);
  renderOrganize();

  await user.click(await screen.findByRole("button", { name: "Reenviar correo" }));

  expect(resendOrganizerConfirmation).toHaveBeenCalledWith("ana@example.com");
  expect(
    await screen.findByText("Te enviamos otro correo. Revisa también la carpeta de spam."),
  ).toBeInTheDocument();
});

test("creating an account asks the organizer to confirm email", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(signUpOrganizer).mockResolvedValue("confirm_email");
  renderOrganize();

  await user.type(await screen.findByLabelText("Correo"), "ana@example.com");
  await user.type(screen.getByLabelText("Contraseña"), "secret123");
  await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

  expect(signUpOrganizer).toHaveBeenCalledWith("ana@example.com", "secret123");
  expect(await screen.findByText("Revisa tu correo para confirmar la cuenta.")).toBeInTheDocument();
});

test("signing in with a confirmed account shows the create form", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(signInOrganizer).mockImplementation(async () => {
    vi.mocked(getOrganizerSession).mockResolvedValue({
      email: "ana@example.com",
      confirmed: true,
    });
  });
  renderOrganize();

  await user.click(await screen.findByRole("button", { name: "Ya tengo cuenta" }));
  await user.type(screen.getByLabelText("Correo"), "ana@example.com");
  await user.type(screen.getByLabelText("Contraseña"), "secret123");
  await user.click(screen.getByRole("button", { name: "Entrar" }));

  expect(signInOrganizer).toHaveBeenCalledWith("ana@example.com", "secret123");
  expect(await screen.findByRole("button", { name: "Crear karaoke" })).toBeInTheDocument();
});
