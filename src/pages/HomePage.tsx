import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <main className="home-page">
      <h1>{t("appName")}</h1>
      <p className="tagline">{t("home.tagline")}</p>
      <nav>
        <Link to="/organize">{t("home.organize")}</Link>
        <Link to="/repertoire">{t("home.repertoire")}</Link>
        <Link to="/join">{t("home.join")}</Link>
      </nav>
    </main>
  );
}
