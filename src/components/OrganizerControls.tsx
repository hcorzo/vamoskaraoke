import { useTranslation } from "react-i18next";
import type { QueueItem } from "../domain/types";
import { currentSong, waitingQueue } from "../domain/queue";
import { youtubeSearchUrl } from "../domain/youtube";
import { markCurrent, markDone, moveQueueItem } from "../lib/partyApi";

type OrganizerControlsProps = {
  partyId: string;
  organizerSecret: string;
  items: QueueItem[];
  onChanged: () => void;
  onFailed: () => void;
  onClose: () => void;
};

export function OrganizerControls({
  partyId,
  organizerSecret,
  items,
  onChanged,
  onFailed,
  onClose,
}: OrganizerControlsProps) {
  const { t } = useTranslation();
  const current = currentSong(items);
  const waiting = waitingQueue(items);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      onChanged();
    } catch {
      onFailed();
    }
  }

  return (
    <section>
      {current ? (
        <a
          href={youtubeSearchUrl(current.title, current.artist)}
          target="_blank"
          rel="noreferrer"
        >
          {t("organizer.youtube")}
        </a>
      ) : null}
      {current ? (
        <button
          type="button"
          onClick={() => {
            void run(() => markDone({ partyId, organizerSecret }));
          }}
        >
          {t("organizer.done")}
        </button>
      ) : null}
      {waiting.map((item) => (
        <div key={item.id}>
          <p>
            {item.title}
            {item.artist ? ` — ${item.artist}` : ""}
            {` — ${item.displayName}`}
          </p>
          <button
            type="button"
            aria-label={`${t("organizer.moveUp")} ${item.title}`}
            onClick={() => {
              void run(() =>
                moveQueueItem({
                  partyId,
                  itemId: item.id,
                  direction: "up",
                  organizerSecret,
                }),
              );
            }}
          >
            {t("organizer.moveUp")}
          </button>
          <button
            type="button"
            aria-label={`${t("organizer.moveDown")} ${item.title}`}
            onClick={() => {
              void run(() =>
                moveQueueItem({
                  partyId,
                  itemId: item.id,
                  direction: "down",
                  organizerSecret,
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
                  partyId,
                  itemId: item.id,
                  organizerSecret,
                }),
              );
            }}
          >
            {t("organizer.markCurrent")}
          </button>
        </div>
      ))}
      <button type="button" onClick={onClose}>
        {t("organizer.close")}
      </button>
    </section>
  );
}
