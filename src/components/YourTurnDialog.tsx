import { useTranslation } from "react-i18next";
import type { QueueItem } from "../domain/types";

type YourTurnDialogProps = {
  song: QueueItem;
  onDismiss: () => void;
};

export function YourTurnDialog({ song, onDismiss }: YourTurnDialogProps) {
  const { t } = useTranslation();
  const songLabel = song.artist ? `${song.title} — ${song.artist}` : song.title;

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="your-turn-title"
      >
        <h2 id="your-turn-title">{t("party.yourTurnTitle")}</h2>
        <p>{t("party.yourTurnBody", { song: songLabel })}</p>
        <button type="button" onClick={onDismiss}>
          {t("party.yourTurnDismiss")}
        </button>
      </div>
    </div>
  );
}
