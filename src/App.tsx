import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { HomePage } from "./pages/HomePage";
import { JoinPage } from "./pages/JoinPage";
import { OrganizePage } from "./pages/OrganizePage";
import { PartyPage } from "./pages/PartyPage";
import { RepertoirePage } from "./pages/RepertoirePage";

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/repertoire" element={<RepertoirePage />} />
          <Route path="/organize" element={<OrganizePage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/party/:code" element={<PartyPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
