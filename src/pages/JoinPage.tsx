import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ClosedPartyList } from "../components/ClosedPartyList";
import { HoneypotField } from "../components/HoneypotField";
import {
  MAX_DISPLAY_NAME_LENGTH,
  isSixDigitCode,
  requireDisplayName,
  requireTrimmed,
} from "../domain/validation";
import { joinSource } from "../domain/visit";
import { joinParty } from "../lib/partyApi";
import { mapPartyError } from "../lib/partyErrors";
import {
  listClosedGuestParties,
  rememberParty,
  saveActiveParty,
  saveDisplayName,
  saveGuestId,
} from "../storage/session";

export function JoinPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState("");
  const [code, setCode] = useState(searchParams.get("code") ?? "");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = requireDisplayName(name);
    if (!trimmedName) {
      setError(name.trim() ? t("errors.tooLong") : t("join.needName"));
      return;
    }

    const trimmedCode = requireTrimmed(code);
    if (!trimmedCode || !isSixDigitCode(trimmedCode)) {
      setError(t("join.needCode"));
      return;
    }
    if (website.trim()) {
      setError(t("errors.botRejected"));
      return;
    }

    try {
      const result = await joinParty(
        trimmedCode,
        trimmedName,
        website,
        joinSource(searchParams.toString() ? `?${searchParams.toString()}` : ""),
      );
      saveDisplayName(trimmedName);
      saveGuestId(result.partyId, result.guestId);
      saveActiveParty({ partyId: result.partyId, code: result.code, closed: false });
      rememberParty({
        partyId: result.partyId,
        code: result.code,
        role: "guest",
        closed: false,
      });
      navigate(`/party/${result.code}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const mapped = mapPartyError(message);
      setError(mapped === "notFound" ? t("join.notFound") : t(`errors.${mapped}`));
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
          maxLength={MAX_DISPLAY_NAME_LENGTH}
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
        <HoneypotField value={website} onChange={setWebsite} />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("join.submit")}</button>
      </form>
      <ClosedPartyList
        title={t("join.pastParties")}
        parties={listClosedGuestParties()}
      />
    </main>
  );
}
