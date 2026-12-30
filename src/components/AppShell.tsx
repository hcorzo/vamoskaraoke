import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { donateUrlForLocale } from "../domain/site";
import { DocumentLocale } from "./DocumentLocale";
import { LanguageSwitch } from "./LanguageSwitch";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const showHomeLink = location.pathname !== "/";
  const locale = i18n.language.startsWith("en") ? "en" : "es";

  return (
    <div className="app-shell">
      <DocumentLocale />
      <header className="app-header">
        <LanguageSwitch />
        <div className="header-actions">
          <a
            className="donate-link"
            href={donateUrlForLocale(locale)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("nav.donate")}
          </a>
          {showHomeLink ? (
            <Link className="home-link" to="/">
              {t("nav.home")}
            </Link>
          ) : null}
        </div>
      </header>
      {children}
      <footer className="app-footer">
        <p>{t("footer.copyright")}</p>
        <a href={`mailto:${t("footer.email")}`}>{t("footer.email")}</a>
      </footer>
    </div>
  );
}
