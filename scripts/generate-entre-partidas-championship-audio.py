#!/usr/bin/env python3
"""Generate the free dialogue, stems and timing package for T2E8."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR=Path("public/studio/audio/entre-partidas/championship-08")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-championship.v1.json")
FPS=30
START_MS=4450
INTRO_SECONDS=3.35
LAUGH_SECONDS=1.25

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+7%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"-3%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+9%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"-5%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"-12%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"-2%","pitch":"+0Hz","volume":"+5%"},
    "creator":{"voice":"es-MX-JorgeNeural","rate":"-4%","pitch":"-1Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh after
RAW=[
("01-mora-llegada","mora","Bueno, llegamos. Esta es la oficina de Ingredora.","exterior","exterior-group","group",.16,False),
("02-bruno-desafios","bruno","¿Acá es donde se inventan los desafíos?","exterior","speaker","mora",.12,False),
("03-mora-entreotras","mora","Entre otras cosas.","exterior","speaker","bruno",.12,False),
("04-tomas-premios","tomas","¿Y dónde se guardan los premios?","exterior","speaker","mora",.14,False),
("05-valentina-ganar","valentina","Todavía no sabemos si vamos a ganar algo.","exterior","speaker","tomas",.12,True),
("06-tomas-pregunta","tomas","Por eso pregunto.","exterior","speaker","valentina",.25,True),

("07-mora-presenta","mora","Les quiero presentar al creador de Ingredora.","lobby","lobby-wide","group",2.8,False),
("08-creator-saludo","creator","¡Al fin los conozco en persona! Vi el video de la plaza.","lobby","speaker","mora",.12,False),
("09-bruno-parte","bruno","¿Viste mi parte?","lobby","speaker","creator",.12,False),
("10-creator-vecina","creator","Vi todo. También cuando te ganó la vecina.","lobby","speaker","bruno",.18,True),
("11-valentina-buenisima","valentina","Esa parte quedó buenísima.","lobby","speaker","bruno",.24,True),

("12-creator-invita","creator","Los invité porque estamos preparando el Ingredora Creators Championship, una competencia entre equipos de creadores de contenido de Ingredora.","boardroom","speaker","group",.16,False),
("13-martina-campeonato","martina","¿Un campeonato?","boardroom","speaker","creator",.12,False),
("14-creator-exacto","creator","Sí. Van a participar distintos equipos de creadores de Ingredora, cada uno con su propio nombre.","boardroom","speaker","martina",.16,False),
("15-creator-titulo","creator","Ingredora Creators Championship.","boardroom","championship-screen","group",.28,False),
("16-bruno-nombre","bruno","Ese nombre me gusta.","boardroom","speaker","creator",.12,False),
("17-tomas-equipos","tomas","¿Y cómo se arman los equipos?","boardroom","speaker","creator",.12,False),
("18-creator-forma-equipos","creator","Los equipos los forman los propios creadores. Me gustaría que ustedes cinco participaran juntos.","boardroom","speaker","group",.14,False),
("19-martina-juntos","martina","¿Los cinco juntos?","boardroom","speaker","creator",.12,False),
("20-creator-elijan-nombre","creator","Sí. Pero tienen que inventar el nombre de su equipo. ¿Cómo se van a llamar?","boardroom","speaker","group",.12,False),
("21-bruno-invencibles","bruno","¡Los Invencibles!","boardroom","speaker","group",.12,False),
("22-valentina-no-invencibles","valentina","No, por favor.","boardroom","speaker","bruno",.16,True),
("23-tomas-nombre-grupo","tomas","Tiene que ser algo que nos represente a los cinco.","boardroom","speaker","group",.12,False),
("24-martina-nombre-equipo","martina","¿Y si usamos el nombre del canal? Entre Partidas.","boardroom","speaker","tomas",.14,False),
("25-bruno-entre-partidas","bruno","Entre Partidas... me gusta.","boardroom","speaker","martina",.12,False),
("26-valentina-queda-nombre","valentina","Ese sí. Listo, ya tenemos nombre.","boardroom","speaker","bruno",.14,False),
("27-ernesto-catering","ernesto","¿Y eso incluye catering?","boardroom","speaker","creator",.24,True),
("28-creator-queda-inscripto","creator","Perfecto. Entonces quedan anotados como Entre Partidas.","boardroom","speaker","group",.16,False),
("29-bruno-obvio","bruno","¡Obvio! Vamos a ganar.","boardroom","speaker","creator",.12,False),
("30-martina-reglamento","martina","Primero queremos leer el reglamento completo.","boardroom","speaker","bruno",.12,False),
("31-valentina-capitan","valentina","Y elegir al capitán entre todos.","boardroom","speaker","bruno",.12,False),
("32-bruno-complicar","bruno","Bueno, tampoco hace falta complicarlo.","boardroom","speaker","valentina",.12,True),
("33-tomas-tabla","tomas","Yo puedo hacer una tabla con las fortalezas de cada uno.","boardroom","speaker","group",.12,False),
("34-creator-info","creator","Les vamos a pasar toda la información. La próxima vez que nos veamos van a conocer a los otros equipos.","boardroom","speaker","group",.14,False),
("35-mora-grande","mora","Bueno, parece que se viene algo grande.","boardroom","speaker","creator",.14,False),
("36-bruno-trofeo","bruno","Vayan preparando el trofeo.","boardroom","speaker","valentina",.12,False),
("37-valentina-no-trofeo","valentina","¡Ni siquiera sabemos si hay trofeo!","boardroom","championship-screen","bruno",.30,True),
]

def run(cmd):
    return subprocess.run(cmd,check=True,text=True,capture_output=True).stdout.strip()

def duration_ms(path:Path)->int:
    return round(float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))*1000)

async def ensure_voice(item):
    ident,speaker,line,*_=item
    digest=hashlib.sha1(line.encode("utf-8")).hexdigest()[:10]
    path=AUDIO_DIR/("line-"+ident+"-"+digest+".mp3")
    if path.is_file() and path.stat().st_size>=1024:return path
    voice=CAST[speaker]
    await edge_tts.Communicate(line,voice["voice"],rate=voice["rate"],pitch=voice["pitch"],volume=voice["volume"]).save(str(path))
    if not path.is_file() or path.stat().st_size<1024:raise RuntimeError("Falló Edge TTS: "+ident)
    return path

async def main():
    AUDIO_DIR.mkdir(parents=True,exist_ok=True)
    intro_path=AUDIO_DIR/"chapter-intro.wav"
    laugh_path=AUDIO_DIR/"risa.mp3"
    outro_path=AUDIO_DIR/"risa-y-outro.mp3"
    for required in (intro_path,laugh_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:
            raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(laugh_path)<LAUGH_SECONDS*1000 or duration_ms(outro_path)<1000:
        raise RuntimeError("Risa/outro original no válido.")
    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2)[:round(LAUGH_SECONDS*1000)].fade_in(35).fade_out(240).apply_gain(-5)
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    cues=[];clips=[];cursor=START_MS
    for item in RAW:
        ident,speaker,line,zone,shot,look,pause,laugh_after=item
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cues.append({"id":ident,"speaker":speaker,"text":line,"zone":zone,"shot":shot,"look":look,
                     "start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)})
        clips.append((speaker,clip,start))
        cursor=end+(80+len(laugh)+110 if laugh_after else 0)+round(pause*1000)
    last=round(cues[-1]["end"]*1000)
    outro_start=last+420
    end_card=last+900
    reveal_at=round(next(c["start"] for c in cues if c["id"]=="15-creator-titulo"),3)
    total=math.ceil((outro_start+len(outro)+650)/(1000/FPS))*(1000/FPS)
    total=round(total)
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
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True)
    stem_urls={}
    for speaker,stem in stems.items():
        path=stem_dir/(speaker+".mp3")
        stem.export(path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/championship-08/stems/"+speaker+".mp3"
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-championship-1.0.0",
      "id":"ingredora-entre-partidas-t2e08-creator-championship",
      "title":"Entre Partidas — T2E8: Ingredora Creators Championship",
      "chapterNumber":8,"chapterTitle":"Ingredora Creators Championship",
      "outputFileName":"ingredora-entre-partidas-t2e08-creator-championship.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card/1000,3),"revealAt":reveal_at,"seasonNumber":2,
      "dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/championship-08/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/championship-08/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "office":"New, sunlit Ingredora office exterior, reception and glass-walled presentation room; separate from the shared brutalist loft.",
        "cameo":"Special 3D low-poly male cameo with black hair beneath a green INGREDORA cap, blocky beard with painted sideburns, joined hips and legs, and blue button-up shirt; walks into the lobby before greeting the group.",
        "championship":"Large, readable LED reveal: INGREDORA CREATORS / CHAMPIONSHIP. Competing teams are groups of Ingredora content creators; each team invents its own name. The five choose Entre Partidas themselves.",
        "format":"Vertical 9:16 native MP4, 720x1280, 30fps.",
        "budget":"USD 0; free Edge TTS and open-source tooling."
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(
        json.dumps({"schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
                    "endCardStart":package["endCardStart"],"revealAt":reveal_at,"dialogue":cues},ensure_ascii=False,indent=2)+"\n",
        encoding="utf-8")
    print("T2E8_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":
    asyncio.run(main())
