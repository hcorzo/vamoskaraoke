import { useTranslation } from "react-i18next";
import type { QueueItem } from "../domain/types";
import { visibleQueue } from "../domain/queue";

type QueueListProps = {
  items: QueueItem[];
};

export function QueueList({ items }: QueueListProps) {
  const { t } = useTranslation();
  const visible = visibleQueue(items);

  if (visible.length === 0) {
    return <p>{t("party.emptyQueue")}</p>;
  }

  return (
    <ul>
      {visible.map((item) => (
        <li key={item.id}>
          <span>{item.title}</span>
          {item.artist ? <span>{item.artist}</span> : null}
          <span>{item.displayName}</span>
          <span>
            {item.status === "current" ? t("party.nowSinging") : t("party.waiting")}
          </span>
        </li>
      ))}
    </ul>
  );
}
