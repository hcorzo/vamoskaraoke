import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { defaultLocaleForHost } from "../domain/site";
import { LOCALE_KEY } from "../storage/keys";
import es from "./es.json";
import en from "./en.json";

const stored = localStorage.getItem(LOCALE_KEY);
const lng =
  stored === "en" || stored === "es"
    ? stored
    : defaultLocaleForHost(window.location.hostname);

void i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng,
  fallbackLng: "es",
  interpolation: { escapeValue: false },
});

export default i18n;
