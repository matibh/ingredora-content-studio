#!/usr/bin/env python3
"""Generate free Edge-TTS dialogue, separate character stems and package for T2E4."""
from __future__ import annotations
import asyncio, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR = Path("public/studio/audio/entre-partidas/event-04")
PACKAGE_PATH = Path("public/studio/packages/entre-partidas-event.v1.json")
FPS = 30
START_MS = 4450
INTRO_SECONDS = 3.35
LAUGH_SECONDS = 1.30

CAST = {
    "bruno": {"voice":"es-AR-TomasNeural","rate":"+7%","pitch":"+4Hz","volume":"+7%"},
    "martina": {"voice":"es-AR-ElenaNeural","rate":"-3%","pitch":"-2Hz","volume":"+5%"},
    "tomas": {"voice":"es-UY-MateoNeural","rate":"+9%","pitch":"+7Hz","volume":"+5%"},
    "valentina": {"voice":"es-UY-ValentinaNeural","rate":"-5%","pitch":"-1Hz","volume":"+5%"},
    "ernesto": {"voice":"es-CL-LorenzoNeural","rate":"-12%","pitch":"-6Hz","volume":"+6%"},
    "mora": {"voice":"es-CL-CatalinaNeural","rate":"-2%","pitch":"+0Hz","volume":"+5%"},
}

# id, speaker, text, shot, look, pause-before-next-line, laugh-after
RAW = [
("01-mora-repaso","mora","Bien, equipo. En dos minutos salimos en vivo. Acompañamos al público, explicamos el desafío y dejamos que jueguen.","mora","group",.16,False),
("02-bruno-nombre","bruno","Perfecto. ¿En qué momento digo mi nombre?","bruno","mora",.14,False),
("03-martina-cuando","martina","Cuando alguien te lo pregunte.","martina","bruno",.16,False),
("04-tomas-saludo","tomas","Yo preparé un saludo internacional.","tomas","group",.14,False),
("05-valentina-a-quien","valentina","¿A quién vas a saludar?","valentina","tomas",.12,False),
("06-tomas-todos","tomas","A todos. No sé de dónde vienen.","tomas","group",.18,True),
("07-ernesto-comida","ernesto","¿La comida está incluida para los creadores?","ernesto","mora",.14,False),
("08-mora-puertas","mora","Ernesto, todavía no abrimos las puertas.","mora","ernesto",.12,False),
("09-ernesto-tiempo","ernesto","Por eso pregunto con tiempo.","ernesto","mora",.18,True),
("10-mora-bienvenidos","mora","¡Bienvenidos al evento en vivo de Ingredora!","group","group",.18,False),
("11-bruno-persona","bruno","Y ahora, la persona que estaban esperando...","bruno","group",.14,False),
("12-martina-persona","martina","No hay una persona que estén esperando.","martina","bruno",.12,False),
("13-valentina-cinco","valentina","Pero hay cinco que están intentando trabajar.","valentina","bruno",.18,True),
("14-mora-reglas","mora","Hoy vamos a descubrir ingredientes. Tienen quince segundos para escribir los que reconozcan. ¿Preparados?","mora","group",.14,False),
("15-bruno-preparado","bruno","¡Yo estoy preparado desde anoche!","bruno","mora",.12,False),
("16-tomas-desayuno","tomas","Yo desde el desayuno.","tomas","bruno",.12,False),
("17-valentina-nota","valentina","Se nota.","valentina","tomas",.18,True),
("18-mora-participante","mora","Tenemos a nuestra primera participante. ¿Lista?","mora","group",.12,False),
("19-mora-ya","mora","Quince segundos. ¡Ya!","mora","group",.10,False),
("20-bruno-ayuda","bruno","Si quiere, puedo ayudarla desde acá.","bruno","group",.10,False),
("21-martina-soplar","martina","Eso no es ayudar. Es soplar.","martina","bruno",.10,True),
("22-valentina-publico","valentina","¡Vamos, que el público también puede jugar!","valentina","group",.10,False),
("23-tomas-entusiasmo","tomas","¡Vamos, vamos, que esto se juega con entusiasmo!","tomas","group",.10,False),
("24-ernesto-asi","ernesto","¿Así se dice?","ernesto","tomas",.10,False),
("25-mora-energia","mora","¡Así no, pero me gusta la energía!","mora","group",.10,True),
("26-mora-tiempo","mora","¡Tiempo!","mora","group",.14,False),
("27-bruno-respuesta","bruno","Yo tenía la respuesta.","bruno","group",.12,False),
("28-martina-no-participaba","martina","No estabas participando.","martina","bruno",.12,False),
("29-bruno-clara","bruno","Por eso la tenía tan clara.","bruno","martina",.18,True),
("30-ernesto-descanso","ernesto","Disculpen, ¿el descanso también es en vivo?","ernesto","mora",.12,False),
("31-valentina-competencia","valentina","Vos no viniste por la competencia.","valentina","ernesto",.12,False),
("32-ernesto-equipo","ernesto","Vine por el equipo. Y por lo que está atrás del equipo.","ernesto","group",.18,True),
("33-mora-foto","mora","¡Equipo, al centro para la foto!","mora","group",.14,False),
("34-bruno-ganadores","bruno","¿La foto oficial de los ganadores?","bruno","mora",.12,False),
("35-martina-equipo","martina","La foto oficial del equipo.","martina","bruno",.12,False),
("36-tomas-trofeo","tomas","Bueno, en la próxima salimos con trofeo.","tomas","group",.14,False),
("37-mora-orgullo","mora","La verdad, salió mejor de lo que esperaba.","mora","group",.14,False),
("38-bruno-gente","bruno","¿Viste? La gente vino por mí.","bruno","group",.12,False),
("39-valentina-ingredora","valentina","La gente vino por Ingredora.","valentina","bruno",.12,False),
("40-bruno-se-quedo","bruno","Bueno, pero se quedó por mí.","bruno","group",.20,True),
]

def run(cmd):
    return subprocess.run(cmd,check=True,text=True,capture_output=True).stdout.strip()

def duration_ms(path: Path) -> int:
    seconds=float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))
    return round(seconds*1000)

async def ensure_voice(item,index):
    ident,speaker,text,*_=item
    path=AUDIO_DIR/("line-"+str(index).zfill(2)+".mp3")
    if path.is_file() and path.stat().st_size>=1024:
        return path
    voice=CAST[speaker]
    await edge_tts.Communicate(text,voice["voice"],rate=voice["rate"],
        pitch=voice["pitch"],volume=voice["volume"]).save(str(path))
    if not path.is_file() or path.stat().st_size<1024:
        raise RuntimeError("Falló Edge TTS: "+ident)
    return path

async def main():
    AUDIO_DIR.mkdir(parents=True,exist_ok=True)
    intro_path=AUDIO_DIR/"chapter-intro.wav"
    laugh_path=AUDIO_DIR/"risa.mp3"
    outro_path=AUDIO_DIR/"risa-y-outro.mp3"
    for required in (intro_path,laugh_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:
            raise FileNotFoundError("Falta el recurso original: "+str(required))
    if duration_ms(laugh_path)<LAUGH_SECONDS*1000 or duration_ms(outro_path)<1000:
        raise RuntimeError("La duración de la risa/outro original no es válida.")

    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)
    intro=intro[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2)
    laugh=laugh[:round(LAUGH_SECONDS*1000)].fade_in(35).fade_out(240).apply_gain(-5)
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)

    cues=[]; clips=[]; cursor=START_MS
    countdown_start_ms=None
    for index,item in enumerate(RAW,1):
        ident,speaker,text,shot,look,pause,laugh_after=item
        if ident=="26-mora-tiempo" and countdown_start_ms is not None:
            # Hold the timer for its full 15 seconds, without overlapping dialogue.
            cursor=max(cursor,countdown_start_ms+15000)
        path=await ensure_voice(item,index)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor; end=start+len(clip)
        cue={"id":ident,"speaker":speaker,"text":text,"shot":shot,"look":look,
             "start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)}
        cues.append(cue); clips.append((speaker,clip,start))
        if ident=="19-mora-ya":
            countdown_start_ms=end
        cursor=end+(80+len(laugh)+120 if laugh_after else 0)+round(pause*1000)

    last=round(cues[-1]["end"]*1000)
    outro_start=last+350
    end_card=last+900
    frame_ms=1000/FPS
    total=math.ceil((outro_start+len(outro)+450)/frame_ms)*round(frame_ms)
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start in clips:
        master=master.overlay(clip,position=start)
        stems[speaker]=stems[speaker].overlay(clip,position=start)
    for cue in cues:
        if cue["laugh"]:
            master=master.overlay(laugh,position=round(cue["end"]*1000)+80)
    master=master.overlay(outro,position=outro_start)

    voice_track=AUDIO_DIR/"voice-track.mp3"
    master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems"; stem_dir.mkdir(exist_ok=True)
    stem_urls={}
    for speaker,stem in stems.items():
        path=stem_dir/(speaker+".mp3")
        stem.export(path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/event-04/stems/"+speaker+".mp3"

    countdown_start=round(countdown_start_ms/1000,3) if countdown_start_ms is not None else None
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-event-1.0.0",
      "id":"ingredora-entre-partidas-t2e04-el-evento",
      "title":"Entre Partidas — T2E4: El evento","chapterNumber":4,
      "chapterTitle":"El evento","outputFileName":"ingredora-entre-partidas-t2e04-el-evento.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,
      "durationSeconds":round(total/1000,3),"endCardStart":round(end_card/1000,3),
      "seasonNumber":2,"dialogue":cues,
      "countdownStart":countdown_start,"countdownDurationSeconds":15,
      "voiceoverUrl":"studio/audio/entre-partidas/event-04/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/event-04/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "set":"New low-poly event hall and stage, separate from the approved apartment",
        "wardrobe":"Five creators keep their green Ingredora caps and existing outfits; Mora keeps her violet dress",
        "render":"Native MP4; 720x1280 at 30fps; no WebM intermediate",
        "gameplay":"One genuine 15-second ingredient-discovery round; no fabricated result, score, ingredient or winner",
        "budget":"USD 0; free Edge TTS and open-source tooling"
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({
      "schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"countdownStart":countdown_start,
      "dialogue":cues
    },ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T2E4_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":
    asyncio.run(main())
