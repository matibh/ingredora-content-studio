#!/usr/bin/env python3
"""Generate timed dialogue, character stems, laughter, intro and outro for T2E1."""
from __future__ import annotations

import asyncio
import json
import math
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment

AUDIO = Path("public/studio/audio/entre-partidas/blackout-01")
PACKAGE = Path("public/studio/packages/entre-partidas-blackout.v1.json")
INTRO = AUDIO / "chapter-intro.wav"
LAUGH = AUDIO / "risa.mp3"
OUTRO = AUDIO / "risa-y-outro.mp3"
VOICE_TRACK = AUDIO / "voice-track.mp3"
TIMINGS = AUDIO / "word-timings.json"
FPS = 30
INTRO_SECONDS = 3.85
LAUGH_SECONDS = 1.65

CAST = {
    "bruno": {"voice": "es-AR-TomasNeural", "rate": "+7%", "pitch": "+4Hz", "volume": "+7%"},
    "martina": {"voice": "es-AR-ElenaNeural", "rate": "-3%", "pitch": "-2Hz", "volume": "+5%"},
    "tomas": {"voice": "es-UY-MateoNeural", "rate": "+9%", "pitch": "+7Hz", "volume": "+5%"},
    "valentina": {"voice": "es-UY-ValentinaNeural", "rate": "-5%", "pitch": "-1Hz", "volume": "+5%"},
    "ernesto": {"voice": "es-CL-LorenzoNeural", "rate": "-12%", "pitch": "-6Hz", "volume": "+6%"},
    # Casting provisional: distinct female voice for Mora, pending listening approval.
    "mora": {"voice": "es-CL-CatalinaNeural", "rate": "-2%", "pitch": "+0Hz", "volume": "+5%"},
}

SEGMENTS = [
    {"id":"01-bruno-reto","speaker":"bruno","text":"Hoy les gano a todos. Cuando vuelva la luz, quiero que quede registrado.","shot":"bruno","look":"martina","pause":.14},
    {"id":"02-martina-cuatro-veces","speaker":"martina","text":"Eso dijiste las últimas cuatro veces.","shot":"martina","look":"bruno","pause":.18},
    {"id":"03-tomas-supervivencia","speaker":"tomas","text":"Bueno… oficialmente pasamos a modo supervivencia.","shot":"group","look":"valentina","pause":.18},
    {"id":"04-valentina-invitados","speaker":"valentina","text":"Justo hoy que había invitado gente.","shot":"valentina","look":"mora","pause":.15},
    {"id":"05-bruno-sin-conexion","speaker":"bruno","text":"No hay Wi-Fi. No hay datos. No hay nada.","shot":"phone","look":"phone","pause":.16},
    {"id":"06-valentina-plan","speaker":"valentina","text":"Mora, vos que trabajás en Ingredora, ¿tenés un plan de emergencia?","shot":"valentina","look":"mora","pause":.12},
    {"id":"07-mora-plan","speaker":"mora","text":"Sí. Esperar a que vuelva la luz.","shot":"mora","look":"valentina","pause":.20},
    {"id":"08-ernesto-etapa","speaker":"ernesto","text":"Excelente. ¿Y la segunda etapa?","shot":"ernesto","look":"mora","pause":.15},
    {"id":"09-tomas-telefono","speaker":"tomas","text":"Mi teléfono murió haciendo lo que amaba: no hacer nada.","shot":"tomas","look":"phone","pause":.18},
    {"id":"10-mora-juego-casero","speaker":"mora","text":"Podemos hacer lo mismo, pero a nuestra manera. Agarramos un producto, adivinan los ingredientes y después dan vuelta el paquete.","shot":"group","look":"group","pause":.12},
    {"id":"11-martina-reglas","speaker":"martina","text":"Sin puntaje oficial, sin aplicación y sin discusión de reglas.","shot":"martina","look":"mora","pause":.12},
    {"id":"12-valentina-discutir","speaker":"valentina","text":"O sea, vas a discutir igual.","shot":"valentina","look":"martina","pause":.12},
    {"id":"13-martina-probablemente","speaker":"martina","text":"Probablemente.","shot":"martina","look":"valentina","pause":.22},
    {"id":"14-bruno-ingredientes","speaker":"bruno","text":"Harina, azúcar, cacao…","shot":"package","look":"package","pause":.12},
    {"id":"15-martina-paquete","speaker":"martina","text":"No viste ni el paquete.","shot":"martina","look":"bruno","pause":.12},
    {"id":"16-bruno-experiencia","speaker":"bruno","text":"Tengo experiencia.","shot":"bruno","look":"martina","pause":.12},
    {"id":"17-valentina-hambre","speaker":"valentina","text":"Tenés hambre. No es lo mismo.","shot":"valentina","look":"bruno","laugh_after":True,"pause":.18},
    {"id":"18-tomas-luna","speaker":"tomas","text":"Y algo que solo se activa con luna llena.","shot":"tomas","look":"package","pause":.14},
    {"id":"19-ernesto-etiqueta","speaker":"ernesto","text":"Eso no figura en la etiqueta, Tomás.","shot":"ernesto","look":"tomas","pause":.14},
    {"id":"20-ernesto-letra-chica","speaker":"ernesto","text":"¡Qué letra chica! La próxima traigan una lupa o un escribano.","shot":"candle","look":"package","pause":.14},
    {"id":"21-bruno-aciertos","speaker":"bruno","text":"Bueno, ¿cuántos acerté?","shot":"bruno","look":"martina","pause":.12},
    {"id":"22-martina-inventaste","speaker":"martina","text":"Todavía estamos contando cuántos inventaste.","shot":"martina","look":"bruno","laugh_after":True,"pause":.20},
    {"id":"23-mora-sin-wifi","speaker":"mora","text":"Ustedes se pelean hasta sin Wi-Fi.","shot":"mora","look":"group","pause":.12},
    {"id":"24-valentina-talento","speaker":"valentina","text":"Es un talento que tenemos.","shot":"valentina","look":"mora","pause":.12},
    {"id":"25-mora-idea","speaker":"mora","text":"Che… mañana les tengo que contar algo. Creo que se me acaba de ocurrir una idea para Ingredora.","shot":"mora","look":"valentina","pause":.12},
    {"id":"26-bruno-generador","speaker":"bruno","text":"¿Un generador eléctrico?","shot":"bruno","look":"mora","pause":.12},
    {"id":"27-mora-algo-mejor","speaker":"mora","text":"No. Algo mejor.","shot":"mora","look":"bruno","pause":.16},
    {"id":"28-bruno-volvio-luz","speaker":"bruno","text":"¡Volvió la luz! ¡Mi teléfono sigue muerto!","shot":"bruno","look":"phone","pause":.12},
    {"id":"29-martina-remate","speaker":"martina","text":"Por lo menos uno de los dos descansó.","shot":"martina","look":"bruno","laugh_after":True,"pause":.18},
]

def run(cmd: list[str]) -> str:
    completed = subprocess.run(cmd, check=True, text=True, capture_output=True)
    return completed.stdout.strip()

def duration(path: Path) -> float:
    return float(run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "csv=p=0", str(path),
    ]))

async def make_voice(segment: dict, index: int) -> Path:
    voice = CAST[segment["speaker"]]
    destination = AUDIO / ("line-" + str(index).zfill(2) + ".mp3")
    communicate = edge_tts.Communicate(
        segment["text"],
        voice["voice"],
        rate=voice["rate"],
        pitch=voice["pitch"],
        volume=voice["volume"],
    )
    await communicate.save(str(destination))
    if not destination.is_file() or destination.stat().st_size < 1024:
        raise RuntimeError("No se generó audio válido para " + segment["id"])
    return destination

async def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    for required in (INTRO, LAUGH, OUTRO):
        if not required.is_file() or required.stat().st_size < 100:
            raise FileNotFoundError("Falta el recurso de audio requerido: " + str(required))
    if duration(LAUGH) < LAUGH_SECONDS:
        raise RuntimeError("El archivo original risa.mp3 debe durar al menos 1,65 s.")
    if duration(OUTRO) < 1.0:
        raise RuntimeError("El archivo original risa y outro.mp3 no tiene un cierre válido.")

    master = AudioSegment.silent(duration=1000, frame_rate=48000).set_channels(2)
    intro = AudioSegment.from_file(INTRO).set_frame_rate(48000).set_channels(2)[:int(INTRO_SECONDS * 1000)]
    intro = intro.fade_in(120).fade_out(280).apply_gain(-2.5)
    laugh = AudioSegment.from_file(LAUGH).set_frame_rate(48000).set_channels(2)[:int(LAUGH_SECONDS * 1000)]
    laugh = laugh.fade_in(40).fade_out(300).apply_gain(-5.0)
    outro = AudioSegment.from_file(OUTRO).set_frame_rate(48000).set_channels(2).apply_gain(-2.0)

    cues = []
    lines: list[tuple[str, AudioSegment, float]] = []
    stems = {
        speaker: AudioSegment.silent(duration=1000, frame_rate=48000).set_channels(2)
        for speaker in CAST
    }
    cursor_ms = int(INTRO_SECONDS * 1000)
    intro_master = AudioSegment.silent(duration=1000, frame_rate=48000).set_channels(2).overlay(intro, position=0)

    for index, segment in enumerate(SEGMENTS, start=1):
        path = await make_voice(segment, index)
        clip = AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start_ms = cursor_ms
        end_ms = start_ms + len(clip)
        cue = {
            "id": segment["id"],
            "speaker": segment["speaker"],
            "text": segment["text"],
            "shot": segment["shot"],
            "look": segment.get("look"),
            "start": round(start_ms / 1000, 3),
            "end": round(end_ms / 1000, 3),
            "laugh": bool(segment.get("laugh_after")),
        }
        cues.append(cue)
        lines.append((segment["speaker"], clip, start_ms / 1000))
        cursor_ms = end_ms + round(float(segment.get("pause", .15)) * 1000)
        if segment.get("laugh_after"):
            cursor_ms = max(cursor_ms, end_ms + 80 + len(laugh) + 150)

    final_line_end_ms = round(cues[-1]["end"] * 1000)
    outro_start_ms = final_line_end_ms + 80
    end_card_start_ms = final_line_end_ms + 1000
    total_ms = outro_start_ms + len(outro) + 450
    total_ms = math.ceil(total_ms / (1000 / FPS)) * round(1000 / FPS)
    # Allocate full-length tracks before overlaying later dialogue clips.
    stems = {
        speaker: AudioSegment.silent(duration=total_ms, frame_rate=48000).set_channels(2)
        for speaker in CAST
    }

    master = AudioSegment.silent(duration=total_ms, frame_rate=48000).set_channels(2).overlay(intro, position=0)
    for speaker, clip, start_seconds in lines:
        start_ms = round(start_seconds * 1000)
        master = master.overlay(clip, position=start_ms)
        stems[speaker] = stems[speaker].overlay(clip, position=start_ms)
    for cue, segment in zip(cues, SEGMENTS):
        if segment.get("laugh_after"):
            laugh_start = round(cue["end"] * 1000) + 80
            master = master.overlay(laugh, position=laugh_start)
    master = master.overlay(outro, position=outro_start_ms)

    VOICE_TRACK.parent.mkdir(parents=True, exist_ok=True)
    master.export(VOICE_TRACK, format="mp3", bitrate="192k")
    stem_dir = AUDIO / "stems"
    stem_dir.mkdir(exist_ok=True)
    stem_urls = {}
    for speaker, stem in stems.items():
        stem = stem[:total_ms]
        path = stem_dir / (speaker + ".mp3")
        stem.export(path, format="mp3", bitrate="160k")
        if path.stat().st_size < 1024:
            raise RuntimeError("La pista individual quedó vacía: " + speaker)
        stem_urls[speaker] = "studio/audio/entre-partidas/blackout-01/stems/" + speaker + ".mp3"

    timings = {
        "schemaVersion": 1,
        "fps": FPS,
        "durationSeconds": round(total_ms / 1000, 3),
        "endCardStart": round(end_card_start_ms / 1000, 3),
        "dialogue": cues,
    }
    TIMINGS.write_text(json.dumps(timings, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    package = {
        "schemaVersion": 1,
        "engineVersion": "entre-partidas-blackout-1.0.0",
        "id": "ingredora-entre-partidas-t2e01-blackout",
        "title": "Entre Partidas — T2E1: Se cortó todo",
        "createdAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "fps": FPS,
        "width": 720,
        "height": 1280,
        "durationSeconds": round(total_ms / 1000, 3),
        "endCardStart": round(end_card_start_ms / 1000, 3),
        "seasonNumber": 2,
        "chapterNumber": 1,
        "dialogue": cues,
        "voiceoverUrl": "studio/audio/entre-partidas/blackout-01/voice-track.mp3",
        "wordTimingsUrl": "studio/audio/entre-partidas/blackout-01/word-timings.json",
        "voiceStems": stem_urls,
        "voiceCast": CAST,
        "notes": "Juego casero inspirado en Ingredora; no es una partida de la aplicación ni usa puntaje oficial.",
    }
    PACKAGE.parent.mkdir(parents=True, exist_ok=True)
    PACKAGE.write_text(json.dumps(package, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("T2E1_AUDIO_OK cues=" + str(len(cues)))
    print("VOICE_TRACK=" + str(VOICE_TRACK) + " (" + str(round(duration(VOICE_TRACK), 2)) + "s)")
    print("PACKAGE_DURATION=" + str(package["durationSeconds"]) + "s ENDCARD=" + str(package["endCardStart"]) + "s")
    for cue in cues:
        print(cue["speaker"], cue["start"], cue["end"], cue["shot"], cue["text"])

if __name__ == "__main__":
    asyncio.run(main())
