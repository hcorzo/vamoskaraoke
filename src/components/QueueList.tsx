import { useTranslation } from "react-i18next";
import type { QueueItem } from "../domain/types";
import { visibleQueue } from "../domain/queue";
import { formatPartyTime } from "../domain/time";
import { youtubeSearchUrl } from "../domain/youtube";
import { markCurrent, markDone, moveQueueItem } from "../lib/partyApi";

type OrganizerQueueActions = {
  partyId: string;
  organizerSecret: string;
  onChanged: () => void;
  onFailed: () => void;
};

type QueueListProps = {
  items: QueueItem[];
  showHistory?: boolean;
  organizer?: OrganizerQueueActions;
  savedSongId?: string | null;
  onSaveSong?: (item: QueueItem) => void;
};

export function QueueList({
  items,
  showHistory = false,
  organizer,
  savedSongId = null,
  onSaveSong,
}: QueueListProps) {
  const { t, i18n } = useTranslation();
  const visible = showHistory
    ? [...items].sort((a, b) => a.position - b.position)
    : visibleQueue(items);
  const waitingCount = visible.filter((item) => item.status === "waiting").length;

  if (visible.length === 0) {
    return <p>{t("party.emptyQueue")}</p>;
  }

  async function run(action: () => Promise<void>) {
    if (!organizer) {
      return;
    }
    try {
      await action();
      organizer.onChanged();
    } catch {
      organizer.onFailed();
    }
  }

  return (
    <ul>
      {visible.map((item) => {
        const added = formatPartyTime(item.addedAt, i18n.language);
        const sung = formatPartyTime(item.currentAt, i18n.language);
        const waitingIndex =
          item.status === "waiting"
            ? visible
                .filter((entry) => entry.status === "waiting")
                .findIndex((entry) => entry.id === item.id) + 1
            : null;
        return (
          <li
            key={item.id}
            className={item.status === "current" ? "song-card current-song" : "song-card"}
          >
            <div className="song-copy">
              {waitingIndex ? <span className="song-number">{waitingIndex}</span> : null}
              <div>
                <span>{item.title}</span>
                {item.artist ? <span>{item.artist}</span> : null}
                <span>{item.displayName}</span>
                <span>
                  {item.status === "current"
                    ? t("party.nowSinging")
                    : item.status === "done"
                      ? t("party.done")
                      : t("party.waiting")}
                </span>
                {added ? <span className="meta">{t("party.addedAt", { time: added })}</span> : null}
                {sung ? <span className="meta">{t("party.currentAt", { time: sung })}</span> : null}
              </div>
            </div>
            {item.status === "current" && organizer ? (
              <div className="song-actions">
                <a
                  href={youtubeSearchUrl(item.title, item.artist)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("organizer.youtube")}
                >
                  {t("organizer.youtubeShort")}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void run(() =>
                      markDone({
                        partyId: organizer.partyId,
                        organizerSecret: organizer.organizerSecret,
                      }),
                    );
                  }}
                >
                  {t("organizer.done")}
                </button>
              </div>
            ) : null}
            {item.status === "waiting" && organizer ? (
              <div className="song-actions">
                <button
                  type="button"
                  aria-label={`${t("organizer.moveUp")} ${item.title}`}
                  disabled={waitingIndex === 1}
                  onClick={() => {
                    void run(() =>
                      moveQueueItem({
                        partyId: organizer.partyId,
                        itemId: item.id,
                        direction: "up",
                        organizerSecret: organizer.organizerSecret,
                      }),
                    );
                  }}
                >
                  {t("organizer.moveUp")}
                </button>
                <button
                  type="button"
                  aria-label={`${t("organizer.moveDown")} ${item.title}`}
                  disabled={waitingIndex === waitingCount}
                  onClick={() => {
                    void run(() =>
                      moveQueueItem({
                        partyId: organizer.partyId,
                        itemId: item.id,
                        direction: "down",
                        organizerSecret: organizer.organizerSecret,
                      }),
                    );
                  }}
                >
                  {t("organizer.moveDown")}
                </button>
                <button
                  type="button"
                  aria-label={`${t("organizer.markCurrent")} ${item.title}`}
                  onClick={() => {
                    void run(() =>
                      markCurrent({
                        partyId: organizer.partyId,
                        itemId: item.id,
                        organizerSecret: organizer.organizerSecret,
                      }),
                    );
                  }}
                >
                  {t("organizer.markNow")}
                </button>
              </div>
            ) : null}
            {showHistory && onSaveSong ? (
              <button type="button" className="quiet" onClick={() => onSaveSong(item)}>
                {savedSongId === item.id
                  ? t("party.savedToRepertoire")
                  : t("party.saveToRepertoire")}
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
