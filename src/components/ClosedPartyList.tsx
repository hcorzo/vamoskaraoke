import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { RememberedParty } from "../domain/types";

type ClosedPartyListProps = {
  title: string;
  parties: RememberedParty[];
};

export function ClosedPartyList({ title, parties }: ClosedPartyListProps) {
  const { t } = useTranslation();
  if (parties.length === 0) {
    return null;
  }

  return (
    <section className="past-parties">
      <h2>{title}</h2>
      <ul>
        {parties.map((party) => (
          <li key={party.partyId}>
            <Link to={`/party/${party.code}`}>
              {t("party.viewClosedCode", { code: party.code })}
            </Link>
            {party.organizerName ? (
              <p className="meta">{t("party.hostedBy", { name: party.organizerName })}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
