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
SCENE_WINDOWS = {
    "intro": (0.0, 8.1),
    "practice": (8.1, 19.1),
    "daily": (21.8, 30.4),
    "outro": (30.6, 35.0),
}

# Every phrase is scheduled sequentially inside the scene where its visuals appear.
# Durations are measured from the generated audio, never guessed from character counts.
PHRASES = [
    ("intro", "¿Creés que sabés qué estás comiendo?"),
    ("intro", "Esto es Ingredora: descubrí los ingredientes de productos reales."),
    ("practice", "En el modo práctica jugás diez productos aleatorios, con treinta segundos por producto."),
    ("practice", "Cada acierto suma puntos y combos, y podés competir en el ranking."),
    ("daily", "Cada día, el mismo producto sorpresa para todos."),
    ("daily", "Quince segundos; cada acierto suma tiempo según el nivel."),
    ("outro", "Entrá a Ingredora punto com y jugá."),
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

        # Schedule each cue from the measured end of the previous phrase in that scene.
        starts: list[float] = []
        segments = []
        scene_last_end: dict[str, float] = {}
        previous_global_end = 0.0
        for (scene, text), path in zip(PHRASES, files):
            if scene not in SCENE_WINDOWS:
                raise RuntimeError(f"Escena de locución desconocida: {scene}")
            scene_start, scene_end = SCENE_WINDOWS[scene]
            start = max(scene_start, scene_last_end.get(scene, scene_start) + (0.16 if scene in scene_last_end else 0.0))
            end = start + duration(path)
            if start < previous_global_end:
                raise RuntimeError(f"Las frases se superponen antes de «{text}».")
            if end > scene_end:
                raise RuntimeError(
                    f"Locución fuera de su escena «{scene}»: «{text}» termina en {end:.2f}s; "
                    f"la escena termina en {scene_end:.2f}s."
                )
            starts.append(start)
            segments.append({"text": text, "start": round(start, 3), "end": round(end, 3)})
            scene_last_end[scene] = end
            previous_global_end = end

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
