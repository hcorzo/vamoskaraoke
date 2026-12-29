import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { RepertoireSong } from "../domain/types";
import {
  MAX_ARTIST_LENGTH,
  MAX_SONG_TITLE_LENGTH,
  requireSongTitle,
  trimArtist,
} from "../domain/validation";
import { addQueueItem } from "../lib/partyApi";
import { mapPartyError } from "../lib/partyErrors";
import {
  addRepertoireSong,
  filterRepertoire,
  loadRepertoire,
} from "../storage/repertoire";
import { ConfirmDialog } from "./ConfirmDialog";
import { HoneypotField } from "./HoneypotField";

type AddSongFormProps = {
  partyId: string;
  guestId: string;
  displayName: string;
  organizerName: string;
  onAdded: () => void;
  onAddFailed: () => void;
  onCancel: () => void;
};

function readStoredRepertoire(): { songs: RepertoireSong[]; unreadable: boolean } {
  try {
    return { songs: loadRepertoire(), unreadable: false };
  } catch {
    return { songs: [], unreadable: true };
  }
}

function songLabel(title: string, artist: string): string {
  return artist ? `${title} — ${artist}` : title;
}

export function AddSongForm({
  partyId,
  guestId,
  displayName,
  organizerName,
  onAdded,
  onAddFailed,
  onCancel,
}: AddSongFormProps) {
  const { t } = useTranslation();
  const initial = readStoredRepertoire();
  const [songs, setSongs] = useState<RepertoireSong[]>(initial.songs);
  const [storageUnreadable] = useState(initial.unreadable);
  const [filter, setFilter] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(
    initial.unreadable ? t("repertoire.loadFailed") : null,
  );
  const [pendingSong, setPendingSong] = useState<{ title: string; artist: string } | null>(
    null,
  );

  const visibleSongs = useMemo(() => filterRepertoire(songs, filter), [songs, filter]);

  async function enqueue(songTitle: string, songArtist: string): Promise<boolean> {
    if (website.trim()) {
      setError(t("errors.botRejected"));
      return false;
    }

    try {
      await addQueueItem({
        partyId,
        guestId,
        displayName,
        title: songTitle,
        artist: songArtist,
        website,
      });
      onAdded();
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const mapped = mapPartyError(message);
      if (mapped === "generic") {
        onAddFailed();
      } else {
        setError(t(`errors.${mapped}`));
      }
      return false;
    }
  }

  function saveSong(songTitle: string, songArtist: string): boolean {
    if (storageUnreadable) {
      setError(t("repertoire.loadFailed"));
      return false;
    }
    try {
      setSongs(addRepertoireSong(songTitle, songArtist));
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message.includes("repertoire full")
          ? t("errors.repertoireFull")
          : t("repertoire.saveFailed"),
      );
      return false;
    }
  }

  async function confirmPendingSong() {
    if (!pendingSong) {
      return;
    }
    const added = await enqueue(pendingSong.title, pendingSong.artist);
    if (added) {
      setPendingSong(null);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>, saveToRepertoire: boolean) {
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

    const added = await enqueue(trimmedTitle, trimmedArtist);
    if (!added) {
      return;
    }
    if (saveToRepertoire && !saveSong(trimmedTitle, trimmedArtist)) {
      return;
    }

    setTitle("");
    setArtist("");
    setError(null);
  }

  return (
    <section>
      {pendingSong ? (
        <ConfirmDialog
          title={t("party.confirmAddTitle")}
          body={t("party.confirmAddBody", {
            song: songLabel(pendingSong.title, pendingSong.artist),
            name: organizerName || t("appName"),
          })}
          confirmLabel={t("party.confirmAdd")}
          cancelLabel={t("party.cancel")}
          onConfirm={() => {
            void confirmPendingSong();
          }}
          onCancel={() => setPendingSong(null)}
        />
      ) : null}
      {storageUnreadable || songs.length === 0 ? null : (
        <>
          <label htmlFor="party-repertoire-filter">{t("repertoire.filter")}</label>
          <input
            id="party-repertoire-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          {visibleSongs.length === 0 ? (
            <p>{t("repertoire.noMatches")}</p>
          ) : (
            <ul>
              {visibleSongs.map((song) => (
                <li key={song.id} className="song-card">
                  <div className="song-copy">
                    <div>
                      <span>{song.title}</span>
                      {song.artist ? <span>{song.artist}</span> : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`${t("party.addToQueue")} ${song.title}`}
                    onClick={() => setPendingSong({ title: song.title, artist: song.artist })}
                  >
                    {t("party.addToQueue")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <form
        onSubmit={(event) => {
          void onSubmit(event, false);
        }}
      >
        <label htmlFor="party-song-title">{t("repertoire.songTitle")}</label>
        <input
          id="party-song-title"
          value={title}
          maxLength={MAX_SONG_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label htmlFor="party-song-artist">{t("repertoire.artist")}</label>
        <input
          id="party-song-artist"
          value={artist}
          maxLength={MAX_ARTIST_LENGTH}
          onChange={(event) => setArtist(event.target.value)}
        />
        <HoneypotField value={website} onChange={setWebsite} />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit">{t("party.addToQueue")}</button>
        <button
          type="button"
          className="quiet"
          onClick={(event) => {
            const form = event.currentTarget.form;
            if (!form) {
              return;
            }
            void onSubmit(
              { preventDefault() {}, currentTarget: form } as FormEvent<HTMLFormElement>,
              true,
            );
          }}
        >
          {t("party.addToQueueAndRepertoire")}
        </button>
      </form>
      <button type="button" className="quiet" onClick={onCancel}>
        {t("party.cancel")}
      </button>
    </section>
  );
}
