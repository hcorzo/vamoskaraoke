import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ClosedPartyList } from "../components/ClosedPartyList";
import { HoneypotField } from "../components/HoneypotField";
import {
  MAX_DISPLAY_NAME_LENGTH,
  requireDisplayName,
} from "../domain/validation";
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

export function OrganizePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checkingParty, setCheckingParty] = useState(true);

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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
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

  if (checkingParty) {
    return <main />;
  }

  return (
    <main>
      <h1>{t("organize.title")}</h1>
      <form onSubmit={onSubmit}>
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
      <ClosedPartyList
        title={t("organize.pastParties")}
        parties={listClosedOrganizedParties()}
      />
    </main>
  );
}
