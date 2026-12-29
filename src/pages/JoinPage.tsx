import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isSixDigitCode, requireTrimmed } from "../domain/validation";
import { joinParty } from "../lib/partyApi";
import { saveDisplayName, saveGuestId } from "../storage/session";

export function JoinPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = requireTrimmed(name);
    if (!trimmedName) {
      setError(t("join.needName"));
      return;
    }

    const trimmedCode = requireTrimmed(code);
    if (!trimmedCode || !isSixDigitCode(trimmedCode)) {
      setError(t("join.needCode"));
      return;
    }

    try {
      const result = await joinParty(trimmedCode, trimmedName);
      saveDisplayName(trimmedName);
      saveGuestId(result.partyId, result.guestId);
      navigate(`/party/${result.code}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("party not found")) {
        setError(t("join.notFound"));
        return;
      }
      setError(message || t("join.notFound"));
    }
  }

  return (
    <main>
      <h1>{t("join.title")}</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="join-name">{t("join.name")}</label>
        <input
          id="join-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor="join-code">{t("join.code")}</label>
        <input
          id="join-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("join.submit")}</button>
      </form>
    </main>
  );
}
