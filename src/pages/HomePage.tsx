import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSwitch } from "../components/LanguageSwitch";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <main>
      <LanguageSwitch />
      <h1>{t("appName")}</h1>
      <nav>
        <Link to="/organize">{t("home.organize")}</Link>
        <Link to="/repertoire">{t("home.repertoire")}</Link>
        <Link to="/join">{t("home.join")}</Link>
      </nav>
    </main>
  );
}
