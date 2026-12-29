import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";
import i18n from "../i18n";
import { OrganizePage } from "./OrganizePage";

vi.mock("../lib/partyApi", () => ({
  createParty: vi.fn(),
  fetchPartyByCode: vi.fn(),
}));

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

  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <OrganizePage />
      </MemoryRouter>
    </I18nextProvider>,
  );

  expect(await screen.findByRole("link", { name: "Ver karaoke 111111" })).toHaveAttribute(
    "href",
    "/party/111111",
  );
  expect(screen.queryByRole("link", { name: "Ver karaoke 222222" })).not.toBeInTheDocument();
});
