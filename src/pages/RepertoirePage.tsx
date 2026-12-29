import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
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
  clearRepertoire,
  exportRepertoireCsv,
  filterRepertoire,
  importRepertoireCsv,
  loadRepertoire,
  moveRepertoireSong,
  removeRepertoireSong,
} from "../storage/repertoire";

function readStoredRepertoire(): { songs: RepertoireSong[]; unreadable: boolean } {
  try {
    return { songs: loadRepertoire(), unreadable: false };
  } catch {
    return { songs: [], unreadable: true };
  }
}

function downloadCsv(csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "vamoskaraoke-repertorio.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function RepertoirePage() {
  const { t, i18n } = useTranslation();
  const initial = readStoredRepertoire();
  const fileInput = useRef<HTMLInputElement>(null);
  const [songs, setSongs] = useState<RepertoireSong[]>(initial.songs);
  const [storageUnreadable, setStorageUnreadable] = useState(initial.unreadable);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [filter, setFilter] = useState("");
  const [pendingRemove, setPendingRemove] = useState<RepertoireSong | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    initial.unreadable ? t("repertoire.loadFailed") : null,
  );
  const visibleSongs = useMemo(() => filterRepertoire(songs, filter), [songs, filter]);
  const filtering = filter.trim().length > 0;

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
      setNotice(null);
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

  function confirmClear() {
    try {
      setSongs(clearRepertoire());
      setConfirmEmpty(false);
      setFilter("");
      setError(null);
      setNotice(null);
    } catch {
      setError(t("repertoire.saveFailed"));
    }
  }

  function moveSong(songId: string, direction: "up" | "down") {
    try {
      setSongs(moveRepertoireSong(songId, direction));
      setError(null);
    } catch {
      setError(t("repertoire.saveFailed"));
    }
  }

  function onImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = importRepertoireCsv(String(reader.result ?? ""));
        const skipped = result.skippedDuplicate + result.skippedInvalid + result.skippedFull;
        setSongs(result.songs);
        setError(null);
        setNotice(
          skipped > 0
            ? t("repertoire.importPartial", { added: result.added, skipped })
            : t("repertoire.importDone", { added: result.added }),
        );
      } catch {
        setError(t("repertoire.importFailed"));
      }
    };
    reader.onerror = () => setError(t("repertoire.importFailed"));
    reader.readAsText(file);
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
      {confirmEmpty ? (
        <ConfirmDialog
          title={t("repertoire.emptyAll")}
          body={t("repertoire.emptyConfirm")}
          confirmLabel={t("repertoire.emptyYes")}
          cancelLabel={t("party.cancel")}
          onConfirm={confirmClear}
          onCancel={() => setConfirmEmpty(false)}
        />
      ) : null}
      <h1>{t("repertoire.title")}</h1>
      {storageUnreadable ? null : (
        <p className="meta">
          {filtering
            ? t("repertoire.filterCount", { visible: visibleSongs.length, total: songs.length })
            : t("repertoire.songCount", { count: songs.length })}
        </p>
      )}
      {storageUnreadable ? null : (
        <div className="toolbar">
          <button
            type="button"
            onClick={() => downloadCsv(exportRepertoireCsv(songs))}
            disabled={songs.length === 0}
          >
            {t("repertoire.exportCsv")}
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}>
            {t("repertoire.importCsv")}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => setConfirmEmpty(true)}
            disabled={songs.length === 0}
          >
            {t("repertoire.emptyAll")}
          </button>
          <input
            ref={fileInput}
            className="file-input"
            type="file"
            accept=".csv,text/csv"
            onChange={onImport}
          />
        </div>
      )}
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
        {notice ? <p className="meta">{notice}</p> : null}
        <button type="submit">{t("repertoire.add")}</button>
      </form>
      {storageUnreadable ? null : songs.length === 0 ? (
        <p>{t("repertoire.empty")}</p>
      ) : (
        <>
          <div className="filter-row">
            <label htmlFor="repertoire-filter">{t("repertoire.filter")}</label>
            <input
              id="repertoire-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
            {filtering ? (
              <button type="button" className="quiet" onClick={() => setFilter("")}>
                {t("repertoire.clearFilter")}
              </button>
            ) : null}
          </div>
          {visibleSongs.length === 0 ? (
            <p>{t("repertoire.noMatches")}</p>
          ) : (
            <ul>
              {visibleSongs.map((song) => {
                const saved = formatPartyTime(song.savedAt, i18n.language);
                const position = songs.findIndex((item) => item.id === song.id) + 1;
                return (
                  <li key={song.id} className="song-card">
                    <div className="song-copy">
                      <span className="song-number">{position}</span>
                      <div>
                        <span>{song.title}</span>
                        {song.artist ? <span>{song.artist}</span> : null}
                        {saved ? (
                          <span className="meta">{t("repertoire.savedAt", { time: saved })}</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="song-actions">
                      <button
                        type="button"
                        aria-label={`${t("repertoire.moveUp")} ${song.title}`}
                        disabled={position === 1}
                        onClick={() => moveSong(song.id, "up")}
                      >
                        {t("repertoire.moveUp")}
                      </button>
                      <button
                        type="button"
                        aria-label={`${t("repertoire.moveDown")} ${song.title}`}
                        disabled={position === songs.length}
                        onClick={() => moveSong(song.id, "down")}
                      >
                        {t("repertoire.moveDown")}
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        aria-label={`${t("repertoire.remove")} ${song.title}`}
                        onClick={() => setPendingRemove(song)}
                      >
                        {t("repertoire.remove")}
                      </button>
                    </div>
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
