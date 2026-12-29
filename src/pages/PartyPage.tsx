import { useCallback, useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AddSongForm } from "../components/AddSongForm";
import { OrganizerControls } from "../components/OrganizerControls";
import { QueueList } from "../components/QueueList";
import { YourTurnDialog } from "../components/YourTurnDialog";
import type { QueueItem } from "../domain/types";
import { currentSong, guestIsCurrent, placeInLine } from "../domain/queue";
import {
  fetchPartyByCode,
  fetchQueue,
  subscribeQueue,
} from "../lib/partyApi";
import {
  readDisplayName,
  readGuestId,
  readOrganizerSecret,
} from "../storage/session";

export function PartyPage() {
  const { t } = useTranslation();
  const { code } = useParams<{ code: string }>();
  const [party, setParty] = useState<{ id: string; code: string } | null>(null);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [redirectJoin, setRedirectJoin] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [queueReady, setQueueReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updateFailed, setUpdateFailed] = useState(false);
  const [dismissedTurnId, setDismissedTurnId] = useState<string | null>(null);

  const refreshQueue = useCallback(async (partyId: string, keepLastGood: boolean) => {
    try {
      const items = await fetchQueue(partyId);
      setQueue(items);
      setQueueReady(true);
      setUpdateFailed(false);
      setLoadError(null);
    } catch {
      if (keepLastGood) {
        setUpdateFailed(true);
        return;
      }
      setLoadError(t("party.updateFailed"));
    }
  }, [t]);

  useEffect(() => {
    if (!code) {
      setLoadError(t("join.notFound"));
      return;
    }

    const partyCode = code;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    async function load() {
      try {
        const nextParty = await fetchPartyByCode(partyCode);
        if (cancelled) {
          return;
        }

        const nextGuestId = readGuestId(nextParty.id);
        const organizerSecret = readOrganizerSecret(nextParty.id);
        if (!nextGuestId && !organizerSecret) {
          setRedirectJoin(true);
          return;
        }

        setParty(nextParty);
        setGuestId(nextGuestId);
        await refreshQueue(nextParty.id, false);
        if (cancelled) {
          return;
        }

        unsubscribe = subscribeQueue(nextParty.id, () => {
          void refreshQueue(nextParty.id, true);
        });
      } catch (err) {
        if (cancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : "";
        if (message.includes("party not found")) {
          setLoadError(t("join.notFound"));
          return;
        }
        setLoadError(message || t("join.notFound"));
      }
    }

    void load();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [code, refreshQueue, t]);

  if (redirectJoin) {
    return <Navigate to="/join" replace />;
  }

  if (loadError && !queueReady) {
    return (
      <main>
        <p role="alert">{loadError}</p>
      </main>
    );
  }

  if (!party || !queueReady) {
    return <main />;
  }

  const singingNow = guestId ? guestIsCurrent(queue, guestId) : false;
  const place = guestId ? placeInLine(queue, guestId) : null;
  const current = currentSong(queue);
  const organizerSecret = readOrganizerSecret(party.id);
  const displayName =
    readDisplayName() ??
    queue.find((item) => item.guestId === guestId)?.displayName ??
    "";

  const showYourTurn =
    Boolean(guestId && current && current.guestId === guestId && dismissedTurnId !== current.id);

  return (
    <main>
      {showYourTurn && current ? (
        <YourTurnDialog
          song={current}
          onDismiss={() => setDismissedTurnId(current.id)}
        />
      ) : null}
      <h1>{t("appName")}</h1>
      <p>
        {t("party.code")}: {party.code}
      </p>
      {current ? (
        <p>
          {t("party.nowSinging")}: {current.title}
        </p>
      ) : null}
      {singingNow ? <p>{t("party.yourTurn")}</p> : null}
      {!singingNow && place !== null ? (
        <p>{t("party.placeInLine", { place })}</p>
      ) : null}
      {updateFailed ? <p role="alert">{t("party.updateFailed")}</p> : null}
      <h2>{t("party.queue")}</h2>
      <QueueList items={queue} />
      {organizerSecret ? (
        <OrganizerControls
          partyId={party.id}
          organizerSecret={organizerSecret}
          items={queue}
          onChanged={() => {
            void refreshQueue(party.id, true);
          }}
          onFailed={() => {
            setUpdateFailed(true);
          }}
        />
      ) : null}
      {guestId ? (
        <AddSongForm
          partyId={party.id}
          guestId={guestId}
          displayName={displayName}
          onAdded={() => {
            void refreshQueue(party.id, true);
          }}
          onAddFailed={() => {
            setUpdateFailed(true);
          }}
        />
      ) : null}
    </main>
  );
}
