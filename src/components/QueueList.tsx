import { useTranslation } from "react-i18next";
import type { QueueItem } from "../domain/types";
import { visibleQueue } from "../domain/queue";
import { formatPartyTime } from "../domain/time";

type QueueListProps = {
  items: QueueItem[];
  showHistory?: boolean;
};

export function QueueList({ items, showHistory = false }: QueueListProps) {
  const { t, i18n } = useTranslation();
  const visible = showHistory
    ? [...items].sort((a, b) => a.position - b.position)
    : visibleQueue(items);

  if (visible.length === 0) {
    return <p>{t("party.emptyQueue")}</p>;
  }

  return (
    <ul>
      {visible.map((item) => {
        const added = formatPartyTime(item.addedAt, i18n.language);
        const sung = formatPartyTime(item.currentAt, i18n.language);
        return (
          <li key={item.id}>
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
          </li>
        );
      })}
    </ul>
  );
}
