import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export function DocumentLocale() {
  const { i18n, t } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = i18n.language.startsWith("en") ? "en" : "es";
    document.title = t("appName");
  }, [i18n.language, t]);

  return null;
}
