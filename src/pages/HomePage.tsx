import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { readActiveParty } from "../storage/session";

export function HomePage() {
  const { t } = useTranslation();
  const activeParty = readActiveParty();
  const openParty = activeParty && !activeParty.closed ? activeParty : null;

  return (
    <main className="home-page">
      <h1>{t("appName")}</h1>
      <p className="tagline">{t("home.tagline")}</p>
      <nav>
        {openParty ? (
          <Link to={`/party/${openParty.code}`}>{t("home.returnParty")}</Link>
        ) : null}
        <Link to="/join">{t("home.join")}</Link>
        <Link to="/repertoire">{t("home.repertoire")}</Link>
        {openParty ? null : <Link to="/organize">{t("home.organize")}</Link>}
      </nav>
    </main>
  );
}
