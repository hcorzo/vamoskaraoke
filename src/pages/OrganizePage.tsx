import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { requireTrimmed } from "../domain/validation";
import { createParty } from "../lib/partyApi";
import {
  saveDisplayName,
  saveGuestId,
  saveOrganizerSecret,
} from "../storage/session";

export function OrganizePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = requireTrimmed(name);
    if (!trimmedName) {
      setError(t("organize.needName"));
      return;
    }

    try {
      const result = await createParty(trimmedName);
      saveDisplayName(trimmedName);
      saveGuestId(result.partyId, result.guestId);
      saveOrganizerSecret(result.partyId, result.organizerSecret);
      navigate(`/party/${result.code}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(message || "Error");
    }
  }

  return (
    <main>
      <h1>{t("organize.title")}</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="organize-name">{t("organize.name")}</label>
        <input
          id="organize-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("organize.create")}</button>
      </form>
    </main>
  );
}
