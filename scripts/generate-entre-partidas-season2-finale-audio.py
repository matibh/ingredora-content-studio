#!/usr/bin/env python3
"""Generate the free dialogue, stems and timing package for the T2S2 finale T2E9."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season2-finale-09")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-season2-finale.v1.json")
FPS=30
START_MS=4200
INTRO_SECONDS=3.25
LAUGH_SECONDS=1.25

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+7%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"-3%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+9%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"-5%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"-12%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"-2%","pitch":"+0Hz","volume":"+5%"},
    "creator":{"voice":"es-MX-JorgeNeural","rate":"-4%","pitch":"-1Hz","volume":"+5%"},
    "rival":{"voice":"es-ES-AlvaroNeural","rate":"-7%","pitch":"-2Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh after
RAW=[
("01-mora-llegada","mora","Bueno, llegamos. Acá se reúnen los equipos del campeonato.","auditorium","auditorium-wide","group",.16,False),
("02-bruno-vecinas","bruno","Esta vez no hay vecinas que me ganen.","auditorium","speaker","mora",.12,False),
("03-valentina-dos","valentina","No te confíes. Capaz hay dos.","auditorium","speaker","bruno",.16,True),
("04-ernesto-catering","ernesto","Yo vine por el catering.","auditorium","speaker","mora",.18,True),
("05-mora-entrar","mora","Vamos. Ya llegaron los demás.","auditorium","speaker","group",.14,False),
("06-rival-reconoce","rival","¿Ustedes son Entre Partidas?","auditorium","auditorium-wide","group",.12,False),
("07-bruno-si","bruno","Sí. ¿Y vos?","auditorium","speaker","rival",.12,False),
("08-rival-damian","rival","Damián. Capitán de Modo Pro.","auditorium","speaker","bruno",.16,False),
("09-rival-plaza","rival","Los reconocí por el video de la plaza.","auditorium","speaker","group",.12,False),
("10-bruno-visitas","bruno","¡Ese video tuvo un montón de visitas!","auditorium","speaker","rival",.12,False),
("11-rival-perdio","rival","Sí. Sobre todo cuando perdiste.","auditorium","speaker","bruno",.18,True),
("12-valentina-apoyo","valentina","Y aun así lo viste entero. Gracias por el apoyo.","auditorium","speaker","rival",.14,True),
("13-rival-estudio","rival","En Modo Pro estudiamos a los competidores.","auditorium","speaker","group",.12,False),
("14-martina-todavia","martina","Todavía no empezó nada.","auditorium","speaker","rival",.12,False),
("15-rival-ya","rival","Para nosotros ya empezó.","auditorium","speaker","martina",.18,False),
("16-tomas-calendario","tomas","¿También tienen un calendario de provocaciones?","auditorium","speaker","rival",.12,True),
("17-rival-organizado","rival","Tenemos todo organizado.","auditorium","speaker","group",.12,False),
("18-ernesto-almuerzo","ernesto","¿También el almuerzo?","auditorium","speaker","rival",.12,False),
("19-rival-no","rival","No.","auditorium","speaker","ernesto",.16,False),
("20-ernesto-no-todo","ernesto","Entonces no tienen todo organizado.","auditorium","speaker","rival",.22,True),
("21-mora-no-enganchen","mora","No se enganchen. Cada equipo tiene su forma.","auditorium","speaker","group",.14,False),
("22-bruno-ganarles","bruno","La nuestra va a ser ganarles.","auditorium","speaker","mora",.12,False),
("23-martina-estrategia","martina","Sería bueno tener una estrategia.","auditorium","speaker","bruno",.12,False),
("24-bruno-plan","bruno","Tenemos una: no dejar que nos ganen.","auditorium","speaker","martina",.16,False),
("25-valentina-plaza","valentina","¿La misma que en la plaza?","auditorium","speaker","bruno",.16,True),
("26-tomas-palabra","tomas","Necesitamos una palabra clave para ayudarnos.","auditorium","speaker","group",.12,False),
("27-martina-cual","martina","¿Cuál?","auditorium","speaker","tomas",.12,False),
("28-tomas-vecina","tomas","¡Vecina!","auditorium","speaker","group",.16,True),
("29-bruno-no","bruno","¡No! Esa no.","auditorium","speaker","tomas",.18,True),
("30-creator-bienvenida","creator","Bienvenidos. El campeonato empieza la próxima temporada.","auditorium","auditorium-wide","group",.14,False),
("31-creator-ronda","creator","Y la primera ronda enfrenta a...","auditorium","speaker","group",.30,False),
("32-creator-cruce","creator","¡Entre Partidas contra Modo Pro!","auditorium","match-screen","group",.28,False),
("33-rival-queriamos","rival","Justo el equipo que queríamos.","auditorium","speaker","creator",.12,False),
("34-bruno-casualidad","bruno","Qué casualidad. Nosotros también.","auditorium","speaker","rival",.14,False),
("35-rival-practicado","rival","Espero que hayan practicado.","auditorium","speaker","bruno",.12,False),
("36-valentina-jugar","valentina","Y nosotros esperamos que sepan jugar.","auditorium","speaker","rival",.18,True),
("37-mora-diferentes","mora","No tienen que ser iguales. Cada uno aporta algo.","auditorium","speaker","group",.14,False),
("38-martina-ayuda","martina","Si uno se equivoca, los demás lo ayudan.","auditorium","speaker","group",.12,False),
("39-valentina-retamos","valentina","Aunque a Bruno primero lo retamos.","auditorium","speaker","bruno",.16,True),
("40-bruno-juntos","bruno","Pero vamos a estar los cinco. Eso importa.","auditorium","speaker","group",.18,False),
("41-rival-cancha","rival","Nos vemos en la cancha.","auditorium","speaker","bruno",.12,False),
("42-bruno-ahi","bruno","Nos vemos ahí.","auditorium","speaker","rival",.18,False),
("43-ernesto-cena","ernesto","¿Y después hay cena?","auditorium","speaker","mora",.24,True),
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
    reveal_at=round(next(c["start"] for c in cues if c["id"]=="32-creator-cruce"),3)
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
        stem_urls[speaker]="studio/audio/entre-partidas/season2-finale-09/stems/"+speaker+".mp3"
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-season2-finale-1.0.0",
      "id":"ingredora-entre-partidas-t2e09-season2-finale",
      "title":"Entre Partidas — T2E9: La gran rivalidad",
      "chapterNumber":9,"chapterTitle":"La gran rivalidad",
      "outputFileName":"ingredora-entre-partidas-t2e09-season2-finale.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card/1000,3),"revealAt":reveal_at,"seasonNumber":2,
      "dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/season2-finale-09/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season2-finale-09/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "venue":"Opening establishing shot reuses the exact six-storey Ingredora office facade from T2E8. From the first spoken line onward, the entire episode takes place inside one huge enclosed low-poly amphitheatre with tiered seating and a giant LED screen.",
        "rivals":"Modo Pro is a five-person content creator team in coordinated navy and cyan outfits. Damián, their confident captain, is the only speaking rival in this episode.",
        "seasonFinale":"The official first-round draw reveals ENTRE PARTIDAS VS MODO PRO. The rivalry remains unresolved until Season 3. End card closes Season 2 and announces Season 3: El Campeonato.",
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
    print("T2E9_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":
    asyncio.run(main())
