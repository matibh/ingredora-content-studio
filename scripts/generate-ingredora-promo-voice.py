#!/usr/bin/env python3
"""Generate the Ingredora promo narration and phrase-level caption timings.

Uses the free Edge TTS endpoint with es-AR-ElenaNeural when available.
Falls back to local eSpeak NG so the workflow remains keyless and $0.
"""
from __future__ import annotations

import asyncio
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "public" / "studio" / "audio"
VOICE_PATH = AUDIO_DIR / "ingredora-gameplay-voice-es-AR.mp3"
CAPTION_PATH = AUDIO_DIR / "ingredora-gameplay-captions.json"
VIDEO_DURATION = 35.0
RATE = "+8%"
PITCH = "+0Hz"

# Cue positions match the 35 s brand promo: intro, Modo práctica with ranking,
# a visual result, a non-gameplay Desafío diario explainer, then the final CTA.
PHRASES = [
    (0.0, "¿Creés que sabés qué estás comiendo?"),
    (None, "Esto es Ingredora: descubrí los ingredientes de productos reales."),
    (8.1, "En el modo práctica jugás diez productos aleatorios, con treinta segundos por producto."),
    (12.8, "Cada acierto suma puntos y combos, y podés competir en el ranking."),
    (17.0, "El desafío diario es una sorpresa nueva cada día: todos reciben el mismo producto."),
    (22.3, "Empezás con quince segundos; cada ingrediente correcto suma tiempo extra según su tier."),
    (27.6, "Tu puntaje también cuenta para el ranking del desafío diario."),
    (None, "Entrá a Ingredora punto com y jugá."),
]


def duration(path: Path) -> float:
    value = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(value)


async def create_edge_tts(text: str, path: Path) -> None:
    import edge_tts  # installed by the workflow; no API key is required

    communicate = edge_tts.Communicate(
        text,
        voice="es-AR-ElenaNeural",
        rate=RATE,
        pitch=PITCH,
        volume="+0%",
    )
    await communicate.save(str(path))


def create_espeak_tts(text: str, path: Path) -> None:
    executable = shutil.which("espeak-ng") or shutil.which("espeak")
    if not executable:
        raise RuntimeError("No se encontró espeak-ng ni espeak para la voz de respaldo.")
    subprocess.run([
        executable, "-v", "es-la+f3", "-s", "166", "-p", "68", "-a", "170",
        "-w", str(path), text
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def generate_phrase_files(workdir: Path) -> tuple[list[Path], str]:
    files = [workdir / f"phrase-{i + 1}.mp3" for i in range(len(PHRASES))]
    try:
        for (_, text), path in zip(PHRASES, files):
            asyncio.run(create_edge_tts(text, path))
        return files, "es-AR-ElenaNeural (Microsoft Edge TTS)"
    except Exception as error:
        print(f"Edge TTS unavailable; using eSpeak fallback: {error}")
        for path in files:
            path.unlink(missing_ok=True)
        wavs = [workdir / f"phrase-{i + 1}.wav" for i in range(len(PHRASES))]
        for (_, text), path in zip(PHRASES, wavs):
            create_espeak_tts(text, path)
        return wavs, "eSpeak NG es-la+f3 (fallback)"


def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="ingredora-tts-") as temp:
        workdir = Path(temp)
        files, voice_name = generate_phrase_files(workdir)

        # Place the two opening lines sequentially, then align Modo práctica,
        # ranking, Desafío diario, tier-time explanation and CTA to their scenes.
        starts: list[float] = []
        first_start = 0.0
        for index, ((fixed_start, _), path) in enumerate(zip(PHRASES, files)):
            if index == 0:
                start = first_start
            elif index == 1:
                start = starts[0] + duration(files[0]) + 0.16
            elif index in (2, 3, 4, 5, 6):
                start = float(fixed_start)
            else:
                start = max(30.6, starts[6] + duration(files[6]) + 0.16)
            starts.append(start)

        segments = []
        for (fixed_start, text), path, start in zip(PHRASES, files, starts):
            end = start + duration(path)
            if end > VIDEO_DURATION:
                raise RuntimeError(
                    f"Locución demasiado larga para el video: «{text}» termina en {end:.2f}s."
                )
            segments.append({"text": text, "start": round(start, 3), "end": round(end, 3)})

        # Mix each phrase at its actual visual cue; preserve silence between scenes.
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
        for path in files:
            cmd += ["-i", str(path)]
        filters = []
        labels = []
        for index, start in enumerate(starts):
            delay_ms = round(start * 1000)
            filters.append(f"[{index}:a]aresample=48000,adelay={delay_ms}|{delay_ms}[a{index}]")
            labels.append(f"[a{index}]")
        mix = "".join(labels) + f"amix=inputs={len(files)}:duration=longest:normalize=0,apad=whole_dur={VIDEO_DURATION},atrim=duration={VIDEO_DURATION},aresample=48000[out]"
        cmd += [
            "-filter_complex", ";".join(filters + [mix]),
            "-map", "[out]", "-vn", "-ar", "48000", "-ac", "1",
            "-codec:a", "libmp3lame", "-b:a", "64k", str(VOICE_PATH),
        ]
        subprocess.run(cmd, check=True)

        CAPTION_PATH.write_text(
            json.dumps({"voice": voice_name, "segments": segments}, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"Voice: {voice_name}")
        print(f"Audio duration: {duration(VOICE_PATH):.2f}s")
        for item in segments:
            print(f"{item['start']:.2f}–{item['end']:.2f}s  {item['text']}")


if __name__ == "__main__":
    main()
