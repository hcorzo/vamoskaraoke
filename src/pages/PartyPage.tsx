import { useCallback, useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AddSongForm } from "../components/AddSongForm";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { OrganizerControls } from "../components/OrganizerControls";
import { QueueList } from "../components/QueueList";
import { YourTurnDialog } from "../components/YourTurnDialog";
import type { PartyDetails, QueueItem } from "../domain/types";
import { currentSong, guestIsCurrent, placeInLine } from "../domain/queue";
import { partyJoinUrl, whatsappShareUrl } from "../domain/share";
import { formatPartyTime } from "../domain/time";
import { mapPartyError } from "../lib/partyErrors";
import {
  closeParty,
  fetchPartyByCode,
  fetchQueue,
  subscribeParty,
  subscribeQueue,
} from "../lib/partyApi";
import { addRepertoireSong } from "../storage/repertoire";
import {
  markActivePartyClosed,
  readDisplayName,
  readGuestId,
  readOrganizerSecret,
  rememberParty,
  saveActiveParty,
} from "../storage/session";

export function PartyPage() {
  const { t, i18n } = useTranslation();
  const { code } = useParams<{ code: string }>();
  const [party, setParty] = useState<PartyDetails | null>(null);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [redirectJoin, setRedirectJoin] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [queueReady, setQueueReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updateFailed, setUpdateFailed] = useState(false);
  const [dismissedTurnId, setDismissedTurnId] = useState<string | null>(null);
  const [showAddSong, setShowAddSong] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedSongId, setSavedSongId] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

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

  const refreshParty = useCallback(async (partyCode: string) => {
    const nextParty = await fetchPartyByCode(partyCode);
    setParty(nextParty);
    saveActiveParty({
      partyId: nextParty.id,
      code: nextParty.code,
      closed: nextParty.isClosed,
    });
    rememberParty({
      partyId: nextParty.id,
      code: nextParty.code,
      role: readOrganizerSecret(nextParty.id) ? "organizer" : "guest",
      closed: nextParty.isClosed,
      organizerName: nextParty.organizerName,
    });
    if (nextParty.isClosed) {
      markActivePartyClosed(nextParty.id);
    }
    return nextParty;
  }, []);

  useEffect(() => {
    if (!code) {
      setLoadError(t("join.notFound"));
      return;
    }

    const partyCode = code;
    let cancelled = false;
    let unsubscribeQueue: (() => void) | undefined;
    let unsubscribeParty: (() => void) | undefined;

    async function load() {
      try {
        const nextParty = await fetchPartyByCode(partyCode);
        if (cancelled) {
          return;
        }

        const nextGuestId = readGuestId(nextParty.id);
        const organizerSecret = readOrganizerSecret(nextParty.id);
        if (!nextGuestId && !organizerSecret) {
          if (nextParty.isClosed) {
            setLoadError(t("party.needMembership"));
            return;
          }
          setRedirectJoin(true);
          return;
        }

        setParty(nextParty);
        setGuestId(nextGuestId);
        saveActiveParty({
          partyId: nextParty.id,
          code: nextParty.code,
          closed: nextParty.isClosed,
        });
        rememberParty({
          partyId: nextParty.id,
          code: nextParty.code,
          role: organizerSecret ? "organizer" : "guest",
          closed: nextParty.isClosed,
          organizerName: nextParty.organizerName,
        });
        await refreshQueue(nextParty.id, false);
        if (cancelled) {
          return;
        }

        unsubscribeQueue = subscribeQueue(nextParty.id, () => {
          void refreshQueue(nextParty.id, true);
        });
        unsubscribeParty = subscribeParty(nextParty.id, () => {
          void refreshParty(partyCode);
        });
      } catch (err) {
        if (cancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : "";
        const mapped = mapPartyError(message);
        if (mapped === "notFound") {
          setLoadError(t("join.notFound"));
          return;
        }
        setLoadError(mapped === "generic" ? t("join.notFound") : t(`errors.${mapped}`));
      }
    }

    void load();

    return () => {
      cancelled = true;
      unsubscribeQueue?.();
      unsubscribeParty?.();
    };
  }, [code, refreshParty, refreshQueue, t]);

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
  const closedTime = formatPartyTime(party.closedAt, i18n.language);
  const joinUrl = partyJoinUrl(party.code);
  const shareMessage = t("party.shareMessage", { code: party.code, url: joinUrl });

  const showYourTurn =
    Boolean(
      !party.isClosed &&
        guestId &&
        current &&
        current.guestId === guestId &&
        dismissedTurnId !== current.id,
    );

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(party!.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function saveHistorySong(item: QueueItem) {
    try {
      addRepertoireSong(item.title, item.artist);
      setSavedSongId(item.id);
    } catch {
      setUpdateFailed(true);
    }
  }

  async function onCloseParty() {
    if (!organizerSecret || !party) {
      return;
    }
    try {
      await closeParty({ partyId: party.id, organizerSecret });
      setConfirmClose(false);
      await refreshParty(party.code);
    } catch {
      setUpdateFailed(true);
    }
  }

  return (
    <main>
      {showYourTurn && current ? (
        <YourTurnDialog
          song={current}
          onDismiss={() => setDismissedTurnId(current.id)}
        />
      ) : null}
      {confirmClose ? (
        <ConfirmDialog
          title={t("organizer.close")}
          body={t("organizer.closeConfirm")}
          confirmLabel={t("organizer.closeYes")}
          cancelLabel={t("party.cancel")}
          onConfirm={() => {
            void onCloseParty();
          }}
          onCancel={() => setConfirmClose(false)}
        />
      ) : null}
      <h1>{t("appName")}</h1>
      <p>
        {t("party.code")}: {party.code}
      </p>
      {party.organizerName ? (
        <p>{t("party.hostedBy", { name: party.organizerName })}</p>
      ) : null}
      {party.isClosed ? (
        <>
          <p>{t("party.closed")}</p>
          {closedTime ? <p className="meta">{t("party.closedAt", { time: closedTime })}</p> : null}
        </>
      ) : (
        <div className="share-row">
          <button type="button" onClick={() => void copyCode()}>
            {t("party.copyCode")}
          </button>
          <a href={whatsappShareUrl(shareMessage)} target="_blank" rel="noreferrer">
            {t("party.shareWhatsApp")}
          </a>
        </div>
      )}
      {copied ? <p className="meta">{t("party.copied")}</p> : null}
      {current && !party.isClosed ? (
        <p>
          {t("party.nowSinging")}: {current.title}
        </p>
      ) : null}
      {singingNow && !party.isClosed ? <p>{t("party.yourTurn")}</p> : null}
      {!singingNow && place !== null && !party.isClosed ? (
        <p>{t("party.placeInLine", { place })}</p>
      ) : null}
      {updateFailed ? <p role="alert">{t("party.updateFailed")}</p> : null}
      <h2>{party.isClosed ? t("party.history") : t("party.queue")}</h2>
      <QueueList items={queue} showHistory={party.isClosed} />
      {party.isClosed
        ? queue.map((item) => (
            <button
              key={`save-${item.id}`}
              type="button"
              onClick={() => saveHistorySong(item)}
            >
              {savedSongId === item.id
                ? t("party.savedToRepertoire")
                : `${t("party.saveToRepertoire")}: ${item.title}`}
            </button>
          ))
        : null}
      {organizerSecret && !party.isClosed ? (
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
          onClose={() => setConfirmClose(true)}
        />
      ) : null}
      {guestId && !party.isClosed ? (
        showAddSong ? (
          <AddSongForm
            partyId={party.id}
            guestId={guestId}
            displayName={displayName}
            organizerName={party.organizerName}
            onAdded={() => {
              void refreshQueue(party.id, true);
            }}
            onAddFailed={() => {
              setUpdateFailed(true);
            }}
          />
        ) : (
          <button type="button" onClick={() => setShowAddSong(true)}>
            {t("party.addSong")}
          </button>
        )
      ) : null}
    </main>
  );
}
