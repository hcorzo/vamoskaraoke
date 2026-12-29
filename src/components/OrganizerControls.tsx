import { useTranslation } from "react-i18next";

type OrganizerControlsProps = {
  onClose: () => void;
};

export function OrganizerControls({ onClose }: OrganizerControlsProps) {
  const { t } = useTranslation();

  return (
    <button type="button" className="quiet close-party" onClick={onClose}>
      {t("organizer.close")}
    </button>
  );
}
