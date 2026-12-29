import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { RepertoireSong } from "../domain/types";
import { requireTrimmed } from "../domain/validation";
import { addRepertoireSong, loadRepertoire } from "../storage/repertoire";

function readStoredRepertoire(): { songs: RepertoireSong[]; unreadable: boolean } {
  try {
    return { songs: loadRepertoire(), unreadable: false };
  } catch {
    return { songs: [], unreadable: true };
  }
}

export function RepertoirePage() {
  const { t } = useTranslation();
  const initial = readStoredRepertoire();
  const [songs, setSongs] = useState<RepertoireSong[]>(initial.songs);
  const [storageUnreadable, setStorageUnreadable] = useState(initial.unreadable);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [error, setError] = useState<string | null>(
    initial.unreadable ? t("repertoire.loadFailed") : null,
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = requireTrimmed(title);
    if (!trimmedTitle) {
      setError(t("repertoire.needTitle"));
      return;
    }

    if (storageUnreadable) {
      setError(t("repertoire.loadFailed"));
      return;
    }

    try {
      const next = addRepertoireSong(trimmedTitle, artist);
      setSongs(next);
      setTitle("");
      setArtist("");
      setError(null);
    } catch {
      try {
        loadRepertoire();
        setError(t("repertoire.saveFailed"));
      } catch {
        setStorageUnreadable(true);
        setError(t("repertoire.loadFailed"));
      }
    }
  }

  return (
    <main>
      <h1>{t("repertoire.title")}</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="repertoire-title">{t("repertoire.songTitle")}</label>
        <input
          id="repertoire-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label htmlFor="repertoire-artist">{t("repertoire.artist")}</label>
        <input
          id="repertoire-artist"
          value={artist}
          onChange={(event) => setArtist(event.target.value)}
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("repertoire.add")}</button>
      </form>
      {storageUnreadable ? null : songs.length === 0 ? (
        <p>{t("repertoire.empty")}</p>
      ) : (
        <ul>
          {songs.map((song) => (
            <li key={song.id}>
              <span>{song.title}</span>
              {song.artist ? <span>{song.artist}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
