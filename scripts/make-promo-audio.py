"""Build original promo music and voiceover for the karaoke videos."""

from __future__ import annotations

import asyncio
import json
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PROMO = ROOT / "promo"
FFMPEG = ROOT / "node_modules" / "ffmpeg-static" / "ffmpeg.exe"
SR = 44100

VOICES = {
    "es": "es-MX-DaliaNeural",
    "en": "en-US-JennyNeural",
}
LINES = {
    "es": {
        "open": "Vamos Karaoke sirve para organizar el karaoke de una fiesta. Los invitados no necesitan crear una cuenta.",
        "guest": "Primero, como invitado.",
        "repertoire": "Guarda tus canciones en Mi repertorio. Se quedan en este teléfono.",
        "join": "Únete con tu nombre y el código de seis dígitos. Luego agrega tu canción a la cola.",
        "turn": "Cuando te toca cantar, el teléfono te avisa.",
        "organizer": "Después, como organizador.",
        "organize": "Entra con tu correo, crea el karaoke y comparte el código, o envíalo por WhatsApp.",
        "queue": "Agrega canciones, ordénalas y marca quién canta. Puedes buscar la canción en YouTube. Al final, cierra el karaoke.",
        "end": "Entra a vamoskaraoke.com. Todos pueden cantar.",
    },
    "en": {
        "open": "Let's Do Karaoke is for running karaoke at a party. Guests do not need to create an account.",
        "guest": "First, as a guest.",
        "repertoire": "Save your songs in My repertoire. They stay on this phone.",
        "join": "Join with your name and the six-digit code. Then add your song to the queue.",
        "turn": "When it is your turn, the phone lets you know.",
        "organizer": "Later, as an organizer.",
        "organize": "Sign in with your email, create the karaoke, and share the code, or send it on WhatsApp.",
        "queue": "Add songs, put them in order, and mark who sings. You can search for the song on YouTube. At the end, close the karaoke.",
        "end": "Go to letsdokaraoke.com. Everyone gets to sing.",
    },
}


def ffmpeg_duration(path: Path) -> float:
    result = subprocess.run(
        [str(FFMPEG), "-i", str(path), "-hide_banner"],
        capture_output=True,
        text=True,
        check=False,
    )
    for line in result.stderr.splitlines():
        if "Duration:" in line:
            stamp = line.split("Duration:")[1].split(",")[0].strip()
            hours, minutes, seconds = stamp.split(":")
            return int(hours) * 3600 + int(minutes) * 60 + float(seconds)
    raise RuntimeError(f"Could not read duration for {path}")


def write_wav(path: Path, samples: np.ndarray) -> None:
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as handle:
        frames = handle.readframes(handle.getnframes())
        audio = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
        if handle.getnchannels() == 2:
            audio = audio.reshape(-1, 2).mean(axis=1)
        if handle.getframerate() != SR:
            raise RuntimeError(f"Unexpected sample rate in {path}")
        return audio


def env_exp(n: int, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.exp(-t * decay)


def place(mix: np.ndarray, start: float, clip: np.ndarray) -> None:
    begin = int(start * SR)
    end = min(len(mix), begin + len(clip))
    if begin >= len(mix) or end <= begin:
        return
    mix[begin:end] += clip[: end - begin]


def kick() -> np.ndarray:
    n = int(SR * 0.30)
    t = np.arange(n) / SR
    freq = 138 * np.exp(-t * 16) + 40
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * env_exp(n, 9.5)
    click = np.sin(2 * np.pi * 1700 * t) * env_exp(n, 70) * 0.12
    return (body + click) * 0.95


def hat(open_hat: bool = False) -> np.ndarray:
    n = int(SR * (0.11 if open_hat else 0.05))
    noise = np.diff(np.random.randn(n), prepend=0.0)
    return noise * env_exp(n, 16 if open_hat else 58) * (0.16 if open_hat else 0.10)


def clap() -> np.ndarray:
    n = int(SR * 0.16)
    noise = np.diff(np.random.randn(n), prepend=0.0)
    return noise * env_exp(n, 24) * 0.20


def bass(freq: float, dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * freq * t) + 0.28 * np.sin(4 * np.pi * freq * t)
    attack = np.minimum(1.0, t / 0.012)
    return sig * attack * np.exp(-t * 2.8) * 0.24


def stab(freqs: list[float], dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for freq in freqs:
        sig += 0.55 * np.sin(2 * np.pi * freq * t)
        sig += 0.18 * np.sin(4 * np.pi * freq * t)
    attack = np.minimum(1.0, t / 0.01)
    return sig * attack * np.exp(-t * 3.6) * 0.07


def lead(freq: float, dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    vibrato = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t)
    sig = np.sin(2 * np.pi * freq * vibrato * t)
    sig += 0.22 * np.sin(4 * np.pi * freq * t)
    attack = np.minimum(1.0, t / 0.02)
    return sig * attack * np.exp(-t * 2.4) * 0.09


def make_music(duration: float) -> np.ndarray:
    rng = np.random.default_rng(29)
    np.random.seed(29)
    n = int(SR * duration)
    mix = np.zeros(n)
    bpm = 118
    beat = 60.0 / bpm
    chords = [
        [349.23, 440.00, 523.25],  # F
        [261.63, 329.63, 392.00],  # C
        [293.66, 349.23, 440.00],  # Dm
        [233.08, 293.66, 349.23],  # Bb
    ]
    bass_notes = [87.31, 65.41, 73.42, 58.27]
    hook = [523.25, 587.33, 698.46, 587.33, 523.25, 440.00, 523.25, 698.46]

    t = 0.0
    step = 0
    while t < duration:
        bar = (step // 4) % 4
        beat_in_bar = step % 4
        place(mix, t, kick() if beat_in_bar in (0, 2) else hat(True))
        if beat_in_bar in (1, 3):
            place(mix, t, clap())
        place(mix, t, hat(False))
        place(mix, t + beat / 2, hat(beat_in_bar == 3))
        if beat_in_bar == 0:
            place(mix, t, bass(bass_notes[bar], beat * 1.8))
            place(mix, t, stab(chords[bar], beat * 1.6))
        if beat_in_bar == 2:
            place(mix, t, stab(chords[bar], beat * 1.2))
        if step % 2 == 0:
            place(mix, t, lead(hook[(step // 2) % len(hook)], beat * 0.9))
        t += beat
        step += 1

    # Soft stereo-width shimmer using filtered noise, kept quiet.
    shimmer = rng.normal(0, 0.015, n) * np.linspace(0.2, 1.0, n)
    mix += shimmer

    fade_in = int(0.35 * SR)
    fade_out = int(1.15 * SR)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)
    peak = np.max(np.abs(mix)) or 1.0
    return mix / peak * 0.72


async def synth_line(text: str, voice: str, dest: Path, rate: str = "+2%") -> None:
    communicate = edge_tts.Communicate(text, voice, rate=rate)
    await communicate.save(str(dest))


def mp3_to_wav(src: Path, dest: Path) -> None:
    subprocess.run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(src),
            "-ac",
            "1",
            "-ar",
            str(SR),
            str(dest),
        ],
        check=True,
        capture_output=True,
    )


def duck(music: np.ndarray, windows: list[tuple[float, float]]) -> np.ndarray:
    gain = np.full(len(music), 0.34)
    fade = int(0.08 * SR)
    for start, end in windows:
        a = max(0, int(start * SR))
        b = min(len(music), int(end * SR))
        gain[a:b] = 0.13
        if a - fade >= 0:
            gain[a - fade : a] = np.linspace(0.34, 0.13, fade)
        if b + fade <= len(music):
            gain[b : b + fade] = np.linspace(0.13, 0.34, fade)
    return music * gain


async def build_locale(locale: str) -> dict[str, float]:
    work = PROMO / f"audio-{locale}"
    work.mkdir(parents=True, exist_ok=True)
    durations: dict[str, float] = {}
    for name, text in LINES[locale].items():
        mp3 = work / f"{name}.mp3"
        wav = work / f"{name}.wav"
        await synth_line(text, VOICES[locale], mp3, rate="-6%")
        mp3_to_wav(mp3, wav)
        durations[name] = ffmpeg_duration(wav)
    (work / "durations.json").write_text(json.dumps(durations, indent=2), encoding="utf-8")
    return durations


def mix_locale(locale: str) -> Path:
    parts = {
        "open": PROMO / f"{locale}-open.mp4",
        "guestCard": PROMO / f"{locale}-step1.mp4",
        "repertoire": PROMO / f"{locale}-repertoire.mp4",
        "guest": PROMO / f"{locale}-guest.mp4",
        "turn": PROMO / f"{locale}-turn.mp4",
        "organizerCard": PROMO / f"{locale}-step2.mp4",
        "organize": PROMO / f"{locale}-organize.mp4",
        "queue": PROMO / f"{locale}-queue.mp4",
        "end": PROMO / f"{locale}-end.mp4",
    }
    times = {name: ffmpeg_duration(path) for name, path in parts.items()}
    total = sum(times.values())
    starts = {
        "open": 0.18,
        "guest": times["open"] + 0.2,
        "repertoire": times["open"] + times["guestCard"] + 0.2,
        "join": times["open"] + times["guestCard"] + times["repertoire"] + 0.2,
        "turn": times["open"] + times["guestCard"] + times["repertoire"] + times["guest"] + 0.2,
        "organizer": (
            times["open"]
            + times["guestCard"]
            + times["repertoire"]
            + times["guest"]
            + times["turn"]
            + 0.2
        ),
        "organize": (
            times["open"]
            + times["guestCard"]
            + times["repertoire"]
            + times["guest"]
            + times["turn"]
            + times["organizerCard"]
            + 0.2
        ),
        "queue": (
            times["open"]
            + times["guestCard"]
            + times["repertoire"]
            + times["guest"]
            + times["turn"]
            + times["organizerCard"]
            + times["organize"]
            + 0.2
        ),
        "end": total - times["end"] + 0.15,
    }

    music = make_music(total + 0.05)[: int(total * SR)]
    windows = []
    voice = np.zeros(len(music))
    work = PROMO / f"audio-{locale}"
    for name in ("open", "guest", "repertoire", "join", "turn", "organizer", "organize", "queue", "end"):
        clip = read_wav(work / f"{name}.wav")
        start = starts[name]
        place(voice, start, clip * 0.95)
        windows.append((start, start + len(clip) / SR + 0.08))

    mixed = duck(music, windows) + voice
    peak = np.max(np.abs(mixed)) or 1.0
    mixed = mixed / peak * 0.89
    wav_path = work / "mix.wav"
    write_wav(wav_path, mixed)
    m4a_path = PROMO / f"{locale}-promo-audio.m4a"
    subprocess.run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(wav_path),
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            str(m4a_path),
        ],
        check=True,
        capture_output=True,
    )
    return m4a_path


async def main() -> None:
    PROMO.mkdir(parents=True, exist_ok=True)
    for locale in ("es", "en"):
        durations = await build_locale(locale)
        print(f"{locale} voice durations: {durations}")
        # Mix only after the assembled picture clips exist.
        needed = [
            PROMO / f"{locale}-{part}.mp4"
            for part in (
                "open",
                "step1",
                "repertoire",
                "guest",
                "turn",
                "step2",
                "organize",
                "queue",
                "end",
            )
        ]
        if all(path.exists() for path in needed):
            audio = mix_locale(locale)
            print(f"wrote {audio.name}")


if __name__ == "__main__":
    asyncio.run(main())
