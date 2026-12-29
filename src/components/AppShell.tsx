import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DocumentLocale } from "./DocumentLocale";
import { LanguageSwitch } from "./LanguageSwitch";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const showHomeLink = location.pathname !== "/";

  return (
    <div className="app-shell">
      <DocumentLocale />
      <header className="app-header">
        <LanguageSwitch />
        {showHomeLink ? (
          <Link className="home-link" to="/">
            {t("nav.home")}
          </Link>
        ) : null}
      </header>
      {children}
      <footer className="app-footer">
        <p>{t("footer.copyright")}</p>
        <a href="mailto:hcorzo@vamoskaraoke.com">{t("footer.email")}</a>
      </footer>
    </div>
  );
}
