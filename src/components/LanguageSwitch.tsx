import { useTranslation } from "react-i18next";

export function LanguageSwitch() {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.startsWith("en") ? "en" : "es";

  function setLocale(next: "es" | "en") {
    localStorage.setItem("vamoskaraoke.locale", next);
    void i18n.changeLanguage(next);
  }

  return (
    <div className="language-switch" role="group" aria-label={t("language.label")}>
      <button
        type="button"
        aria-pressed={locale === "es"}
        onClick={() => setLocale("es")}
      >
        {t("language.es")}
      </button>
      <button
        type="button"
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        {t("language.en")}
      </button>
    </div>
  );
}
