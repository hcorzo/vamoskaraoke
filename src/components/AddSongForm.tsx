import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { RepertoireSong } from "../domain/types";
import { requireTrimmed } from "../domain/validation";
import { addQueueItem } from "../lib/partyApi";
import { addRepertoireSong, loadRepertoire } from "../storage/repertoire";

type AddSongFormProps = {
  partyId: string;
  guestId: string;
  displayName: string;
  onAdded: () => void;
  onAddFailed: () => void;
};

function readStoredRepertoire(): { songs: RepertoireSong[]; unreadable: boolean } {
  try {
    return { songs: loadRepertoire(), unreadable: false };
  } catch {
    return { songs: [], unreadable: true };
  }
}

export function AddSongForm({
  partyId,
  guestId,
  displayName,
  onAdded,
  onAddFailed,
}: AddSongFormProps) {
  const { t } = useTranslation();
  const initial = readStoredRepertoire();
  const [songs, setSongs] = useState<RepertoireSong[]>(initial.songs);
  const [storageUnreadable, setStorageUnreadable] = useState(initial.unreadable);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [error, setError] = useState<string | null>(
    initial.unreadable ? t("repertoire.loadFailed") : null,
  );
  const [pendingSave, setPendingSave] = useState<{
    title: string;
    artist: string;
  } | null>(null);

  async function enqueue(songTitle: string, songArtist: string): Promise<boolean> {
    try {
      await addQueueItem({
        partyId,
        guestId,
        displayName,
        title: songTitle,
        artist: songArtist,
      });
      onAdded();
      return true;
    } catch {
      onAddFailed();
      return false;
    }
  }

  async function onAddRepertoireSong(song: RepertoireSong) {
    setError(null);
    await enqueue(song.title, song.artist);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = requireTrimmed(title);
    if (!trimmedTitle) {
      setError(t("repertoire.needTitle"));
      return;
    }

    const trimmedArtist = artist.trim();
    const added = await enqueue(trimmedTitle, trimmedArtist);
    if (!added) {
      return;
    }

    setTitle("");
    setArtist("");
    setError(null);
    setPendingSave({ title: trimmedTitle, artist: trimmedArtist });
  }

  function onSaveYes() {
    if (!pendingSave) {
      return;
    }
    if (storageUnreadable) {
      setError(t("repertoire.loadFailed"));
      return;
    }
    try {
      const next = addRepertoireSong(pendingSave.title, pendingSave.artist);
      setSongs(next);
      setPendingSave(null);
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

  function onSaveNo() {
    setPendingSave(null);
  }

  return (
    <section>
      {storageUnreadable ? null : songs.length === 0 ? (
        <p>{t("repertoire.empty")}</p>
      ) : (
        <ul>
          {songs.map((song) => (
            <li key={song.id}>
              <span>{song.title}</span>
              {song.artist ? <span>{song.artist}</span> : null}
              <button type="button" onClick={() => void onAddRepertoireSong(song)}>
                {t("party.addToQueue")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(event) => void onSubmit(event)}>
        <label htmlFor="party-song-title">{t("repertoire.songTitle")}</label>
        <input
          id="party-song-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label htmlFor="party-song-artist">{t("repertoire.artist")}</label>
        <input
          id="party-song-artist"
          value={artist}
          onChange={(event) => setArtist(event.target.value)}
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("party.addNewSong")}</button>
      </form>
      {pendingSave ? (
        <div>
          <p>{t("party.saveToRepertoire")}</p>
          <button type="button" onClick={onSaveYes}>
            {t("party.saveYes")}
          </button>
          <button type="button" onClick={onSaveNo}>
            {t("party.saveNo")}
          </button>
        </div>
      ) : null}
    </section>
  );
}
