import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../components/ConfirmDialog";
import type { RepertoireSong } from "../domain/types";
import { formatPartyTime } from "../domain/time";
import {
  MAX_ARTIST_LENGTH,
  MAX_SONG_TITLE_LENGTH,
  requireSongTitle,
  trimArtist,
} from "../domain/validation";
import {
  addRepertoireSong,
  filterRepertoire,
  loadRepertoire,
  removeRepertoireSong,
} from "../storage/repertoire";

function readStoredRepertoire(): { songs: RepertoireSong[]; unreadable: boolean } {
  try {
    return { songs: loadRepertoire(), unreadable: false };
  } catch {
    return { songs: [], unreadable: true };
  }
}

export function RepertoirePage() {
  const { t, i18n } = useTranslation();
  const initial = readStoredRepertoire();
  const [songs, setSongs] = useState<RepertoireSong[]>(initial.songs);
  const [storageUnreadable, setStorageUnreadable] = useState(initial.unreadable);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [filter, setFilter] = useState("");
  const [pendingRemove, setPendingRemove] = useState<RepertoireSong | null>(null);
  const [error, setError] = useState<string | null>(
    initial.unreadable ? t("repertoire.loadFailed") : null,
  );
  const visibleSongs = useMemo(() => filterRepertoire(songs, filter), [songs, filter]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = requireSongTitle(title);
    if (!trimmedTitle) {
      setError(title.trim() ? t("errors.tooLong") : t("repertoire.needTitle"));
      return;
    }
    const trimmedArtist = trimArtist(artist);
    if (trimmedArtist === null) {
      setError(t("errors.tooLong"));
      return;
    }

    if (storageUnreadable) {
      setError(t("repertoire.loadFailed"));
      return;
    }

    try {
      const next = addRepertoireSong(trimmedTitle, trimmedArtist);
      setSongs(next);
      setTitle("");
      setArtist("");
      setError(null);
    } catch (err) {
      try {
        loadRepertoire();
        const message = err instanceof Error ? err.message : "";
        setError(
          message.includes("repertoire full")
            ? t("errors.repertoireFull")
            : t("repertoire.saveFailed"),
        );
      } catch {
        setStorageUnreadable(true);
        setError(t("repertoire.loadFailed"));
      }
    }
  }

  function confirmRemove() {
    if (!pendingRemove) {
      return;
    }
    try {
      setSongs(removeRepertoireSong(pendingRemove.id));
      setPendingRemove(null);
      setError(null);
    } catch {
      setError(t("repertoire.saveFailed"));
    }
  }

  return (
    <main>
      {pendingRemove ? (
        <ConfirmDialog
          title={t("repertoire.remove")}
          body={t("repertoire.removeConfirm")}
          confirmLabel={t("repertoire.remove")}
          cancelLabel={t("party.cancel")}
          onConfirm={confirmRemove}
          onCancel={() => setPendingRemove(null)}
        />
      ) : null}
      <h1>{t("repertoire.title")}</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="repertoire-title">{t("repertoire.songTitle")}</label>
        <input
          id="repertoire-title"
          value={title}
          maxLength={MAX_SONG_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label htmlFor="repertoire-artist">{t("repertoire.artist")}</label>
        <input
          id="repertoire-artist"
          value={artist}
          maxLength={MAX_ARTIST_LENGTH}
          onChange={(event) => setArtist(event.target.value)}
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("repertoire.add")}</button>
      </form>
      {storageUnreadable ? null : songs.length === 0 ? (
        <p>{t("repertoire.empty")}</p>
      ) : (
        <>
          <label htmlFor="repertoire-filter">{t("repertoire.filter")}</label>
          <input
            id="repertoire-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          {visibleSongs.length === 0 ? (
            <p>{t("repertoire.noMatches")}</p>
          ) : (
            <ul>
              {visibleSongs.map((song) => {
                const saved = formatPartyTime(song.savedAt, i18n.language);
                return (
                  <li key={song.id}>
                    <span>{song.title}</span>
                    {song.artist ? <span>{song.artist}</span> : null}
                    {saved ? (
                      <span className="meta">{t("repertoire.savedAt", { time: saved })}</span>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`${t("repertoire.remove")} ${song.title}`}
                      onClick={() => setPendingRemove(song)}
                    >
                      {t("repertoire.remove")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
