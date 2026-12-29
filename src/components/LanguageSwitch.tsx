import { useTranslation } from "react-i18next";

export function LanguageSwitch() {
  const { i18n, t } = useTranslation();

  function setLocale(locale: "es" | "en") {
    localStorage.setItem("vamoskaraoke.locale", locale);
    void i18n.changeLanguage(locale);
  }

  return (
    <div>
      <button type="button" onClick={() => setLocale("es")}>
        {t("language.es")}
      </button>
      <button type="button" onClick={() => setLocale("en")}>
        {t("language.en")}
      </button>
    </div>
  );
}
