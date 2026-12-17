#!/usr/bin/env python3
"""Generate the Guaymallén promo narration and timed captions at zero cost."""
from __future__ import annotations
import asyncio, json, shutil, subprocess, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "public/studio/audio"
VOICE_PATH = AUDIO / "guaymallen-product-promo-voice-es-AR.mp3"
CAPTION_PATH = AUDIO / "guaymallen-product-promo-captions.json"
VOICE = "es-AR-ElenaNeural"
DURATION = 22.0
WINDOWS = {"intro": (0.0, 7.0), "gameplay": (7.0, 10.5), "practice": (10.5, 16.4), "daily": (16.4, 22.0)}
PHRASES = [
    ("intro", "Lo conocés de toda la vida: un alfajor Guaymallén."),
    ("intro", "Pero, ¿sabés qué ingredientes tiene?"),
    ("gameplay", "Descubrilos jugando en Ingredora."),
    ("practice", "Entrená en el Modo Práctica y preparate para los Desafíos Diarios."),
    ("daily", "Cada día, un producto sorpresa para todos."),
    ("daily", "Entrá a Ingredora punto com."),
]

def duration(path: Path) -> float:
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(path)], text=True).strip())

async def edge_voice(text: str, path: Path) -> None:
    import edge_tts
    await edge_tts.Communicate(text, voice=VOICE, rate="+8%", pitch="+0Hz", volume="+0%").save(str(path))

def fallback_voice(text: str, path: Path) -> None:
    exe = shutil.which("espeak-ng") or shutil.which("espeak")
    if not exe: raise RuntimeError("No se encontró eSpeak NG.")
    subprocess.run([exe,"-v","es-la+f3","-s","166","-p","68","-a","170","-w",str(path),text],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)

def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="guaymallen-voice-") as temp:
        work = Path(temp)
        mp3s = [work / f"phrase-{i+1}.mp3" for i in range(len(PHRASES))]
        try:
            for (_, phrase), target in zip(PHRASES, mp3s): asyncio.run(edge_voice(phrase, target))
            voice_name = VOICE + " (Microsoft Edge TTS)"
            clips = mp3s
        except Exception as exc:
            print("Edge TTS no disponible; usando eSpeak NG:", exc)
            wavs = [work / f"phrase-{i+1}.wav" for i in range(len(PHRASES))]
            for (_, phrase), target in zip(PHRASES, wavs): fallback_voice(phrase, target)
            clips = wavs
            voice_name = "eSpeak NG es-la+f3 (fallback)"

        starts, segments, last_end = [], [], {}
        previous_end = 0.0
        for (scene, phrase), clip in zip(PHRASES, clips):
            scene_start, scene_end = WINDOWS[scene]
            start = max(scene_start, last_end.get(scene, scene_start) + (0.14 if scene in last_end else 0))
            end = start + duration(clip)
            if start < previous_end: raise RuntimeError("Se superponen frases de locución.")
            if end > scene_end: raise RuntimeError(f"Locución excede la escena {scene}: {phrase} ({end:.2f}s > {scene_end:.2f}s).")
            starts.append(start); last_end[scene] = end; previous_end = end
            segments.append({"text": phrase, "start": round(start,3), "end": round(end,3)})

        cmd = ["ffmpeg","-y","-hide_banner","-loglevel","error"]
        for clip in clips: cmd += ["-i",str(clip)]
        filters, labels = [], []
        for i, start in enumerate(starts):
            delay = round(start * 1000)
            filters.append(f"[{i}:a]aresample=48000,adelay={delay}|{delay}[a{i}]"); labels.append(f"[a{i}]")
        mix = "".join(labels) + f"amix=inputs={len(clips)}:duration=longest:normalize=0,apad=whole_dur={DURATION},atrim=duration={DURATION},aresample=48000[out]"
        cmd += ["-filter_complex",";".join(filters+[mix]),"-map","[out]","-vn","-ar","48000","-ac","1","-codec:a","libmp3lame","-b:a","128k",str(VOICE_PATH)]
        subprocess.run(cmd,check=True)
        CAPTION_PATH.write_text(json.dumps({"voice":voice_name,"segments":segments},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        if abs(duration(VOICE_PATH)-DURATION) > .15: raise RuntimeError("Duración de voz distinta de 22 segundos.")
        for item in segments: print(f"{item['start']:.2f}–{item['end']:.2f}s {item['text']}")
        print("Voz:", voice_name)

if __name__ == "__main__": main()
