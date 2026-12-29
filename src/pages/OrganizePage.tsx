import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ClosedPartyList } from "../components/ClosedPartyList";
import { HoneypotField } from "../components/HoneypotField";
import {
  MAX_DISPLAY_NAME_LENGTH,
  requireDisplayName,
} from "../domain/validation";
import {
  getOrganizerSession,
  requestOrganizerPasswordReset,
  resendOrganizerConfirmation,
  signInOrganizer,
  signOutOrganizer,
  signUpOrganizer,
  subscribeOrganizerSession,
  updateOrganizerPassword,
  type OrganizerSession,
} from "../lib/organizerAuth";
import { createParty, fetchPartyByCode } from "../lib/partyApi";
import { mapPartyError } from "../lib/partyErrors";
import {
  listClosedOrganizedParties,
  readActiveParty,
  rememberParty,
  saveActiveParty,
  saveDisplayName,
  saveGuestId,
  saveOrganizerSecret,
} from "../storage/session";

const MIN_PASSWORD_LENGTH = 8;

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function OrganizePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signup" | "signin" | "reset">("signup");
  const [session, setSession] = useState<OrganizerSession | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkingParty, setCheckingParty] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [recoveringPassword, setRecoveringPassword] = useState(false);

  useEffect(() => {
    const active = readActiveParty();
    if (!active || active.closed) {
      setCheckingParty(false);
      return;
    }

    let cancelled = false;
    void fetchPartyByCode(active.code)
      .then((party) => {
        if (cancelled) {
          return;
        }
        saveActiveParty({ partyId: party.id, code: party.code, closed: party.isClosed });
        if (!party.isClosed) {
          navigate(`/party/${party.code}`, { replace: true });
          return;
        }
        setCheckingParty(false);
      })
      .catch(() => {
        if (!cancelled) {
          setCheckingParty(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    let cancelled = false;
    void getOrganizerSession()
      .then((next) => {
        if (!cancelled) {
          setSession(next);
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCheckingAuth(false);
        }
      });

    const unsubscribe = subscribeOrganizerSession((next, event) => {
      setSession(next);
      setCheckingAuth(false);
      if (event === "PASSWORD_RECOVERY") {
        setRecoveringPassword(true);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  async function onCreateParty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = requireDisplayName(name);
    if (!trimmedName) {
      setError(name.trim() ? t("errors.tooLong") : t("organize.needName"));
      return;
    }
    if (website.trim()) {
      setError(t("errors.botRejected"));
      return;
    }

    try {
      const result = await createParty(trimmedName, website);
      saveDisplayName(trimmedName);
      saveGuestId(result.partyId, result.guestId);
      saveOrganizerSecret(result.partyId, result.organizerSecret);
      saveActiveParty({ partyId: result.partyId, code: result.code, closed: false });
      rememberParty({
        partyId: result.partyId,
        code: result.code,
        role: "organizer",
        closed: false,
        organizerName: trimmedName,
      });
      navigate(`/party/${result.code}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(t(`errors.${mapPartyError(message)}`));
    }
  }

  async function onAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!isEmail(trimmedEmail)) {
      setError(t("organize.needEmail"));
      return;
    }

    try {
      if (authMode === "reset") {
        await requestOrganizerPasswordReset(trimmedEmail);
        setNotice(t("organize.resetSent"));
        return;
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(t("organize.needPassword"));
        return;
      }
      if (authMode === "signup") {
        const result = await signUpOrganizer(trimmedEmail, password);
        if (result === "confirm_email") {
          setPendingEmail(trimmedEmail);
          setNotice(t("organize.checkEmail"));
          return;
        }
      } else {
        await signInOrganizer(trimmedEmail, password);
      }
      setSession(await getOrganizerSession());
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(t(`errors.${mapPartyError(message)}`));
    }
  }

  async function onResend() {
    const target = pendingEmail || session?.email;
    if (!target) {
      return;
    }
    try {
      await resendOrganizerConfirmation(target);
      setNotice(t("organize.checkEmail"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(t(`errors.${mapPartyError(message)}`));
    }
  }

  async function onSavePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t("organize.needPassword"));
      return;
    }
    try {
      await updateOrganizerPassword(password);
      setRecoveringPassword(false);
      setPassword("");
      setSession(await getOrganizerSession());
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(t(`errors.${mapPartyError(message)}`));
    }
  }

  async function onSignOut() {
    try {
      await signOutOrganizer();
      setSession(null);
      setPendingEmail(null);
      setRecoveringPassword(false);
      setPassword("");
      setNotice(null);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(t(`errors.${mapPartyError(message)}`));
    }
  }

  if (checkingParty || checkingAuth) {
    return <main />;
  }

  const waitingForConfirm = Boolean(pendingEmail) || Boolean(session && !session.confirmed);
  const confirmEmail = pendingEmail || session?.email || "";

  return (
    <main>
      <h1>{t("organize.title")}</h1>
      {recoveringPassword ? (
        <form onSubmit={onSavePassword}>
          <label htmlFor="organize-new-password">{t("organize.newPassword")}</label>
          <input
            id="organize-new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error ? <p role="alert">{error}</p> : null}
          <button type="submit">{t("organize.savePassword")}</button>
        </form>
      ) : waitingForConfirm ? (
        <section>
          <p>{t("organize.checkEmail")}</p>
          {confirmEmail ? <p className="meta">{confirmEmail}</p> : null}
          {error ? <p role="alert">{error}</p> : null}
          {notice && notice !== t("organize.checkEmail") ? <p>{notice}</p> : null}
          <button type="button" onClick={() => void onResend()}>
            {t("organize.resend")}
          </button>
          <button type="button" className="quiet" onClick={() => void onSignOut()}>
            {t("organize.signOut")}
          </button>
        </section>
      ) : session?.confirmed ? (
        <>
          <p className="meta">{session.email}</p>
          <form onSubmit={onCreateParty}>
            <label htmlFor="organize-name">{t("organize.name")}</label>
            <input
              id="organize-name"
              value={name}
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              onChange={(event) => setName(event.target.value)}
            />
            <HoneypotField value={website} onChange={setWebsite} />
            {error ? <p role="alert">{error}</p> : null}
            <button type="submit">{t("organize.create")}</button>
          </form>
          <button type="button" className="quiet" onClick={() => void onSignOut()}>
            {t("organize.signOut")}
          </button>
        </>
      ) : (
        <form onSubmit={onAuthSubmit}>
          <p>{authMode === "signup" ? t("organize.needAccount") : t("organize.haveAccount")}</p>
          <label htmlFor="organize-email">{t("organize.email")}</label>
          <input
            id="organize-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {authMode !== "reset" ? (
            <>
              <label htmlFor="organize-password">{t("organize.password")}</label>
              <input
                id="organize-password"
                type="password"
                autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </>
          ) : null}
          {error ? <p role="alert">{error}</p> : null}
          {notice ? <p>{notice}</p> : null}
          <button type="submit">
            {authMode === "signup"
              ? t("organize.signUp")
              : authMode === "reset"
                ? t("organize.sendReset")
                : t("organize.signIn")}
          </button>
          {authMode === "signup" ? (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setAuthMode("signin");
                setError(null);
                setNotice(null);
              }}
            >
              {t("organize.haveAccountAction")}
            </button>
          ) : (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setAuthMode("signup");
                setError(null);
                setNotice(null);
              }}
            >
              {t("organize.needAccountAction")}
            </button>
          )}
          {authMode === "signin" ? (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setAuthMode("reset");
                setError(null);
                setNotice(null);
              }}
            >
              {t("organize.forgotPassword")}
            </button>
          ) : null}
        </form>
      )}
      <ClosedPartyList
        title={t("organize.pastParties")}
        parties={listClosedOrganizedParties()}
      />
    </main>
  );
}
