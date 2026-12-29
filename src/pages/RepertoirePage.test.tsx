import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { RepertoirePage } from "./RepertoirePage";

beforeEach(() => localStorage.clear());

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <RepertoirePage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

test("empty repertoire uses device wording", async () => {
  await i18n.changeLanguage("es");
  renderPage();

  expect(
    screen.getByText("Todavía no hay canciones guardadas en este dispositivo."),
  ).toBeInTheDocument();
  expect(screen.queryByText("Todavía no hay canciones en este teléfono.")).not.toBeInTheDocument();
});

test("adds a song and keeps the form open when title is empty", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  renderPage();

  await user.click(screen.getByRole("button", { name: "Agregar" }));
  expect(screen.getByText("Escribe el título de la canción.")).toBeInTheDocument();

  await user.type(screen.getByLabelText("Título"), "Bésame Mucho");
  await user.type(screen.getByLabelText("Artista (opcional)"), "Consuelo Velázquez");
  await user.click(screen.getByRole("button", { name: "Agregar" }));

  expect(screen.getByText("Bésame Mucho")).toBeInTheDocument();
  expect(screen.getByText("Consuelo Velázquez")).toBeInTheDocument();
});

test("shows counts, clears the filter, and moves a song", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.repertoire",
    JSON.stringify([
      { id: "s1", title: "Bésame Mucho", artist: "Consuelo Velázquez" },
      { id: "s2", title: "Cielito Lindo", artist: "" },
    ]),
  );
  renderPage();

  expect(screen.getByText("2 canciones")).toBeInTheDocument();
  await user.type(screen.getByLabelText("Buscar en tu repertorio"), "Cielito");
  expect(screen.getByText("1 de 2 canciones")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
  expect(screen.getByLabelText("Buscar en tu repertorio")).toHaveValue("");
  expect(screen.getByText("Bésame Mucho")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Subir Cielito Lindo" }));
  const items = screen.getAllByRole("listitem");
  expect(items[0]).toHaveTextContent("Cielito Lindo");
  expect(items[1]).toHaveTextContent("Bésame Mucho");
});

test("empties the repertoire after confirmation", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.repertoire",
    JSON.stringify([{ id: "s1", title: "Bésame Mucho", artist: "Consuelo Velázquez" }]),
  );
  renderPage();

  await user.click(screen.getByRole("button", { name: "Vaciar repertorio" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sí, vaciar" }));
  expect(screen.getByText("Todavía no hay canciones guardadas en este dispositivo.")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("vamoskaraoke.repertoire") ?? "[]")).toEqual([]);
});

test("filters and removes a repertoire song after confirmation", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.setItem(
    "vamoskaraoke.repertoire",
    JSON.stringify([
      { id: "s1", title: "Bésame Mucho", artist: "Consuelo Velázquez" },
      { id: "s2", title: "Cielito Lindo", artist: "" },
    ]),
  );
  renderPage();

  await user.type(screen.getByLabelText("Buscar en tu repertorio"), "Cielito");
  expect(screen.getByText("Cielito Lindo")).toBeInTheDocument();
  expect(screen.queryByText("Bésame Mucho")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Quitar Cielito Lindo" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar" }));
  expect(screen.queryByText("Cielito Lindo")).not.toBeInTheDocument();
});

test("shows a translated error and does not overwrite unreadable repertoire storage", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  localStorage.setItem("vamoskaraoke.repertoire", "{bad");
  renderPage();

  expect(screen.getByRole("alert")).toHaveTextContent("No se pudo leer el repertorio guardado.");
  expect(
    screen.queryByText("Todavía no hay canciones guardadas en este dispositivo."),
  ).not.toBeInTheDocument();

  await user.type(screen.getByLabelText("Título"), "Bésame Mucho");
  await user.type(screen.getByLabelText("Artista (opcional)"), "Consuelo Velázquez");
  await user.click(screen.getByRole("button", { name: "Agregar" }));

  expect(screen.getByRole("alert")).toHaveTextContent("No se pudo leer el repertorio guardado.");
  expect(localStorage.getItem("vamoskaraoke.repertoire")).toBe("{bad");
  expect(screen.getByLabelText("Título")).toHaveValue("Bésame Mucho");
  expect(screen.getByLabelText("Artista (opcional)")).toHaveValue("Consuelo Velázquez");
});

test("keeps the form and shows a translated error when saving fails", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("es");
  renderPage();

  await user.type(screen.getByLabelText("Título"), "Bésame Mucho");
  await user.type(screen.getByLabelText("Artista (opcional)"), "Consuelo Velázquez");

  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });

  await user.click(screen.getByRole("button", { name: "Agregar" }));

  expect(screen.getByRole("alert")).toHaveTextContent("No se pudo guardar la canción.");
  expect(screen.getByLabelText("Título")).toHaveValue("Bésame Mucho");
  expect(screen.getByLabelText("Artista (opcional)")).toHaveValue("Consuelo Velázquez");
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
