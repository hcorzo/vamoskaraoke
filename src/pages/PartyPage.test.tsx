import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";
import i18n from "../i18n";
import { PartyPage } from "./PartyPage";

vi.mock("../lib/partyApi", () => ({
  fetchPartyByCode: vi.fn(),
  fetchQueue: vi.fn(),
  addQueueItem: vi.fn(),
  subscribeQueue: vi.fn(() => () => undefined),
  subscribeParty: vi.fn(() => () => undefined),
  moveQueueItem: vi.fn(),
  markCurrent: vi.fn(),
  markDone: vi.fn(),
  closeParty: vi.fn(),
}));

import { addQueueItem, fetchPartyByCode, fetchQueue } from "../lib/partyApi";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("vamoskaraoke.guest.party-1", "guest-1");
  localStorage.setItem(
    "vamoskaraoke.repertoire",
    JSON.stringify([{ id: "s1", title: "Bésame Mucho", artist: "Consuelo Velázquez" }]),
  );
  vi.mocked(fetchPartyByCode).mockResolvedValue({
    id: "party-1",
    code: "123456",
    organizerName: "Ana",
    closedAt: null,
    createdAt: "2026-12-28T20:00:00.000Z",
    isClosed: false,
  });
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "waiting",
    },
  ]);
});

function renderParty() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/party/123456"]}>
        <Routes>
          <Route path="/party/:code" element={<PartyPage />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

test("guest sees queue and can add a repertoire song to the end", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(addQueueItem).mockResolvedValue(undefined);
  renderParty();

  expect(await screen.findByRole("heading", { name: "123456" })).toBeInTheDocument();
  expect(screen.getByText("Cielito Lindo")).toBeInTheDocument();
  expect(screen.getByText("Tu lugar en la fila: 1")).toBeInTheDocument();
  expect(screen.getAllByText("Cielito Lindo")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Listo" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Agregar canción" }));
  await user.click(screen.getByRole("button", { name: "Agregar a la cola Bésame Mucho" }));
  expect(screen.getByRole("dialog", { name: "¿Agregar esta canción?" })).toHaveTextContent(
    "Organiza Ana",
  );
  await user.click(screen.getByRole("button", { name: "Sí, agregar" }));
  expect(addQueueItem).toHaveBeenCalledWith(
    expect.objectContaining({
      partyId: "party-1",
      guestId: "guest-1",
      title: "Bésame Mucho",
      artist: "Consuelo Velázquez",
    }),
  );
});

test("on-the-fly add can also save the song to the repertoire", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  vi.mocked(addQueueItem).mockResolvedValue(undefined);
  renderParty();

  await screen.findByText("Cielito Lindo");
  await user.click(screen.getByRole("button", { name: "Agregar canción" }));
  await user.type(screen.getByLabelText("Título"), "La Bamba");
  await user.click(screen.getByRole("button", { name: "Agregar a la cola y a mi repertorio" }));

  expect(addQueueItem).toHaveBeenCalledWith(
    expect.objectContaining({ title: "La Bamba" }),
  );
  expect(JSON.parse(localStorage.getItem("vamoskaraoke.repertoire") ?? "[]")).toEqual(
    expect.arrayContaining([expect.objectContaining({ title: "La Bamba" })]),
  );
});

test("organizer sees YouTube, reorder, mark current, and Listo", async () => {
  localStorage.setItem("vamoskaraoke.organizer.party-1", "secret-1");
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "current",
    },
    {
      id: "q2",
      partyId: "party-1",
      guestId: "guest-2",
      displayName: "Luis",
      title: "La Bamba",
      artist: "Ritchie Valens",
      position: 2,
      status: "waiting",
    },
  ]);

  await i18n.changeLanguage("es");
  renderParty();

  const youtube = await screen.findByRole("link", { name: "Buscar en YouTube" });
  expect(youtube).toHaveAttribute(
    "href",
    "https://www.youtube.com/results?search_query=" + encodeURIComponent("karaoke Cielito Lindo"),
  );
  expect(youtube).toHaveAttribute("target", "_blank");
  expect(screen.getByRole("button", { name: "Listo" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Subir La Bamba" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Marcar actual La Bamba" })).toBeInTheDocument();
});

test("guest sees a your-turn popup when their song is current", async () => {
  const user = userEvent.setup();
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "current",
    },
  ]);

  await i18n.changeLanguage("es");
  renderParty();

  const dialog = await screen.findByRole("dialog", { name: "¡Te toca cantar!" });
  expect(dialog).toHaveTextContent("Es tu turno. Sube a cantar: Cielito Lindo");

  await user.click(screen.getByRole("button", { name: "Entendido" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("waiting guest does not see the your-turn popup", async () => {
  await i18n.changeLanguage("es");
  renderParty();

  expect(await screen.findByText("Cielito Lindo")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("organizer waiting-song controls identify each song", async () => {
  localStorage.setItem("vamoskaraoke.organizer.party-1", "secret-1");
  vi.mocked(fetchQueue).mockResolvedValue([
    {
      id: "q1",
      partyId: "party-1",
      guestId: "guest-1",
      displayName: "Ana",
      title: "Cielito Lindo",
      artist: "",
      position: 1,
      status: "current",
    },
    {
      id: "q2",
      partyId: "party-1",
      guestId: "guest-2",
      displayName: "Luis",
      title: "La Bamba",
      artist: "Ritchie Valens",
      position: 2,
      status: "waiting",
    },
    {
      id: "q3",
      partyId: "party-1",
      guestId: "guest-3",
      displayName: "Marta",
      title: "Volver",
      artist: "Carlos Gardel",
      position: 3,
      status: "waiting",
    },
  ]);

  await i18n.changeLanguage("es");
  renderParty();

  const subirLaBamba = await screen.findByRole("button", { name: "Subir La Bamba" });
  const bajarLaBamba = screen.getByRole("button", { name: "Bajar La Bamba" });
  const marcarLaBamba = screen.getByRole("button", { name: "Marcar actual La Bamba" });
  const subirVolver = screen.getByRole("button", { name: "Subir Volver" });
  const bajarVolver = screen.getByRole("button", { name: "Bajar Volver" });
  const marcarVolver = screen.getByRole("button", { name: "Marcar actual Volver" });

  expect(subirLaBamba.closest("li")).toHaveTextContent("La Bamba");
  expect(subirLaBamba.closest("li")).toHaveTextContent("Ritchie Valens");
  expect(subirLaBamba.closest("li")).toHaveTextContent("Luis");
  expect(bajarLaBamba.closest("li")).toHaveTextContent("La Bamba");
  expect(marcarLaBamba.closest("li")).toHaveTextContent("La Bamba");

  expect(subirVolver.closest("li")).toHaveTextContent("Volver");
  expect(subirVolver.closest("li")).toHaveTextContent("Carlos Gardel");
  expect(subirVolver.closest("li")).toHaveTextContent("Marta");
  expect(bajarVolver.closest("li")).toHaveTextContent("Volver");
  expect(marcarVolver.closest("li")).toHaveTextContent("Volver");
});
