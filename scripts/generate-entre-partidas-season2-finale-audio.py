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
    "rival":{"voice":"es-MX-JorgeNeural","rate":"-7%","pitch":"-2Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh after
RAW=[
("01-mora-llegada","mora","Bueno, llegamos. Acá se reúnen los equipos del campeonato.","exterior","exterior-group","group",.16,False),
("02-bruno-vecinas","bruno","Esta vez no hay vecinas que me ganen.","exterior","speaker","mora",.12,False),
("03-valentina-dos","valentina","No te confíes. Capaz hay dos.","exterior","speaker","bruno",.16,True),
("04-ernesto-catering","ernesto","Yo vine por el catering.","exterior","speaker","mora",.18,True),
("05-mora-entrar","mora","Vamos. Ya llegaron los demás.","exterior","speaker","group",.14,False),

("06-rival-reconoce","rival","¿Ustedes son Entre Partidas?","lobby","foyer-wide","group",.12,False),
("07-bruno-si","bruno","Sí. ¿Y vos?","lobby","speaker","rival",.12,False),
("08-rival-damian","rival","Damián. Capitán de Modo Pro.","lobby","speaker","bruno",.16,False),
("09-rival-plaza","rival","Los reconocí por el video de la plaza.","lobby","speaker","group",.12,False),
("10-bruno-visitas","bruno","¡Ese video tuvo un montón de visitas!","lobby","speaker","rival",.12,False),
("11-rival-perdio","rival","Sí. Sobre todo cuando perdiste.","lobby","speaker","bruno",.18,True),
("12-valentina-apoyo","valentina","Y aun así lo viste entero. Gracias por el apoyo.","lobby","speaker","rival",.14,True),
("13-rival-estudio","rival","En Modo Pro estudiamos a los competidores.","lobby","speaker","group",.12,False),
("14-martina-todavia","martina","Todavía no empezó nada.","lobby","speaker","rival",.12,False),
("15-rival-ya","rival","Para nosotros ya empezó.","lobby","speaker","martina",.18,False),
("16-tomas-calendario","tomas","¿También tienen un calendario de provocaciones?","lobby","speaker","rival",.12,True),
("17-rival-organizado","rival","Tenemos todo organizado.","lobby","speaker","group",.12,False),
("18-ernesto-almuerzo","ernesto","¿También el almuerzo?","lobby","speaker","rival",.12,False),
("19-rival-no","rival","No.","lobby","speaker","ernesto",.16,False),
("20-ernesto-no-todo","ernesto","Entonces no tienen todo organizado.","lobby","speaker","rival",.22,True),

("21-mora-no-enganchen","mora","No se enganchen. Cada equipo tiene su forma.","lobby","speaker","group",.14,False),
("22-bruno-ganarles","bruno","La nuestra va a ser ganarles.","lobby","speaker","mora",.12,False),
("23-martina-estrategia","martina","Sería bueno tener una estrategia.","lobby","speaker","bruno",.12,False),
("24-bruno-plan","bruno","Tenemos una: no dejar que nos ganen.","lobby","speaker","martina",.16,False),
("25-valentina-plaza","valentina","¿La misma que en la plaza?","lobby","speaker","bruno",.16,True),
("26-tomas-palabra","tomas","Necesitamos una palabra clave para ayudarnos.","lobby","speaker","group",.12,False),
("27-martina-cual","martina","¿Cuál?","lobby","speaker","tomas",.12,False),
("28-tomas-vecina","tomas","¡Vecina!","lobby","speaker","group",.16,True),
("29-bruno-no","bruno","¡No! Esa no.","lobby","speaker","tomas",.18,True),

("30-creator-bienvenida","creator","Bienvenidos. El campeonato empieza la próxima temporada.","boardroom","boardroom-wide","group",.14,False),
("31-creator-ronda","creator","Y la primera ronda enfrenta a...","boardroom","speaker","group",.30,False),
("32-creator-cruce","creator","¡Entre Partidas contra Modo Pro!","boardroom","match-screen","group",.28,False),
("33-rival-queriamos","rival","Justo el equipo que queríamos.","boardroom","speaker","creator",.12,False),
("34-bruno-casualidad","bruno","Qué casualidad. Nosotros también.","boardroom","speaker","rival",.14,False),
("35-rival-practicado","rival","Espero que hayan practicado.","boardroom","speaker","bruno",.12,False),
("36-valentina-jugar","valentina","Y nosotros esperamos que sepan jugar.","boardroom","speaker","rival",.18,True),
("37-mora-somos-diferentes","mora","No tienen que ser iguales. Cada uno aporta algo.","boardroom","speaker","group",.14,False),
("38-martina-ayuda","martina","Si uno se equivoca, los demás lo ayudan.","boardroom","speaker","group",.12,False),
("39-valentina-retamos","valentina","Aunque a Bruno primero lo retamos.","boardroom","speaker","bruno",.16,True),
("40-bruno-juntos","bruno","Pero vamos a estar los cinco. Eso importa.","boardroom","speaker","group",.18,False),
("41-rival-cancha","rival","Nos vemos en la cancha.","boardroom","speaker","bruno",.12,False),
("42-bruno-ahi","bruno","Nos vemos ahí.","boardroom","speaker","rival",.18,False),
("43-ernesto-cena","ernesto","¿Y después hay cena?","boardroom","speaker","mora",.24,True),
]#!/usr/bin/env python3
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
    "rival":{"voice":"es-MX-JorgeNeural","rate":"-7%","pitch":"-2Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh after
RAW=[
("01-mora-llegada","mora","Bueno, llegamos. Acá se van a reunir los equipos del Ingredora Creators Championship.","exterior","exterior-group","group",.16,False),
("02-bruno-no-vecina","bruno","Esta vez no hay vecinas que me ganen.","exterior","speaker","mora",.12,False),
("03-valentina-dos","valentina","No te confíes. Capaz hay dos.","exterior","speaker","bruno",.16,True),
("04-tomas-vecina-compite","tomas","¿Y si la vecina también compite?","exterior","speaker","group",.12,False),
("05-ernesto-objetivo","ernesto","Yo vine por el catering. Lo demás es sorpresa.","exterior","speaker","mora",.18,True),
("06-mora-entrar","mora","Vamos. Ya llegaron los demás equipos.","exterior","speaker","group",.14,False),

("07-rival-reconoce","rival","¿Ustedes son Entre Partidas?","lobby","foyer-wide","group",.12,False),
("08-bruno-si","bruno","Sí. ¿Y vos?","lobby","speaker","rival",.12,False),
("09-rival-damian","rival","Damián. Capitán de Modo Pro.","lobby","speaker","bruno",.16,False),
("10-rival-plaza","rival","Los reconocí por el video de la plaza.","lobby","speaker","group",.12,False),
("11-bruno-visitas","bruno","¡Ah! Ese video tuvo un montón de visitas.","lobby","speaker","rival",.12,False),
("12-rival-perdio","rival","Sí. Sobre todo cuando perdiste.","lobby","speaker","bruno",.18,True),
("13-valentina-apoyo","valentina","Y aun así lo viste entero. Gracias por el apoyo.","lobby","speaker","rival",.12,True),
("14-rival-estudio","rival","En Modo Pro estudiamos a nuestros competidores.","lobby","speaker","group",.14,False),
("15-martina-todavia","martina","¿Competidores? Todavía no empezó nada.","lobby","speaker","rival",.12,False),
("16-rival-ya-empezo","rival","Para nosotros ya empezó.","lobby","speaker","martina",.18,False),
("17-tomas-calendario","tomas","¿Tienen un calendario de provocaciones también?","lobby","speaker","rival",.12,True),
("18-rival-todo","rival","Tenemos todo organizado.","lobby","speaker","group",.12,False),
("19-ernesto-almuerzo","ernesto","¿También el almuerzo?","lobby","speaker","rival",.12,False),
("20-rival-no","rival","No.","lobby","speaker","ernesto",.16,False),
("21-ernesto-no-todo","ernesto","Entonces no tienen todo organizado.","lobby","speaker","rival",.24,True),

("22-mora-no-enganchen","mora","No se enganchen. Cada equipo tiene su forma de competir.","lobby","speaker","group",.14,False),
("23-bruno-ganarles","bruno","La nuestra va a ser ganarles.","lobby","speaker","mora",.12,False),
("24-martina-estrategia","martina","Sería bueno tener algo más de estrategia.","lobby","speaker","bruno",.12,False),
("25-bruno-estrategia","bruno","Tenemos una estrategia: no dejar que nos ganen.","lobby","speaker","martina",.16,False),
("26-valentina-plaza","valentina","¿La misma que en la plaza?","lobby","speaker","bruno",.16,True),
("27-tomas-palabra","tomas","Podemos usar una palabra clave cuando haya que ayudarnos.","lobby","speaker","group",.12,False),
("28-martina-cual","martina","¿Cuál?","lobby","speaker","tomas",.12,False),
("29-tomas-vecina","tomas","¡Vecina!","lobby","speaker","group",.16,True),
("30-bruno-no","bruno","¡No! Esa no.","lobby","speaker","tomas",.16,True),

("31-creator-bienvenida","creator","Equipos, bienvenidos al cierre de la presentación del Ingredora Creators Championship.","boardroom","boardroom-wide","group",.14,False),
("32-creator-ronda","creator","La primera ronda se disputará al inicio de la próxima temporada. Y el primer cruce será...","boardroom","speaker","group",.18,False),
("33-creator-cruce","creator","Entre Partidas contra Modo Pro.","boardroom","match-screen","group",.28,False),
("34-rival-queriamos","rival","Justo el equipo que queríamos.","boardroom","speaker","creator",.12,False),
("35-bruno-casualidad","bruno","Qué casualidad. A nosotros también.","boardroom","speaker","rival",.14,False),
("36-rival-preparados","rival","Espero que hayan practicado.","boardroom","speaker","bruno",.12,False),
("37-valentina-jugar","valentina","Y nosotros esperamos que además de hablar sepan jugar.","boardroom","speaker","rival",.16,True),
("38-rival-primera-prueba","rival","Nos vemos en la primera prueba.","boardroom","speaker","group",.12,False),
("39-bruno-ahiestaremos","bruno","Ahí vamos a estar.","boardroom","speaker","rival",.18,False),

("40-mora-ya-rival","mora","Bueno, ya tenemos rival. Y el campeonato empieza la próxima temporada.","boardroom","speaker","group",.12,False),
("41-tomas-entrenar","tomas","Podemos empezar a entrenar mañana.","boardroom","speaker","mora",.12,False),
("42-martina-plan","martina","Mañana hacemos un plan. Uno que podamos cumplir.","boardroom","speaker","tomas",.14,False),
("43-bruno-plan","bruno","Yo ya tengo uno.","boardroom","speaker","martina",.12,False),
("44-valentina-no-ganar","valentina","No vale decir ganar.","boardroom","speaker","bruno",.16,True),
("45-bruno-ganarles","bruno","Entonces no tengo plan.","boardroom","speaker","valentina",.18,True),
("46-ernesto-catering","ernesto","Bueno, pero el catering sí está en el plan, ¿no?","boardroom","speaker","creator",.18,True),
("47-creator-pronto","creator","Les vamos a pasar el calendario y las reglas. Nos vemos en la próxima temporada.","boardroom","speaker","group",.16,False),
("48-mora-equipo","mora","No tienen que ser iguales. Lo importante es que se cubran entre ustedes.","boardroom","speaker","group",.14,False),
("49-martina-cubrir","martina","Si uno se equivoca, los demás lo ayudan.","boardroom","speaker","group",.12,False),
("50-valentina-bruno","valentina","Aunque si es Bruno, primero lo vamos a retar.","boardroom","speaker","bruno",.14,True),
("51-bruno-equipo","bruno","Pero vamos a estar los cinco. Eso es lo que importa.","boardroom","speaker","group",.18,False),
("52-damian-desafio","rival","Disfruten la foto. La próxima vez nos vemos en la cancha.","boardroom","speaker","bruno",.18,False),
("53-bruno-respuesta","bruno","Nos vemos ahí, Damián.","boardroom","speaker","rival",.14,False),
("54-ernesto-fin","ernesto","¿Y después de la cancha hay cena?","boardroom","speaker","mora",.24,True),
]]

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
    reveal_at=round(next(c["start"] for c in cues if c["id"]=="33-creator-cruce"),3)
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
        "venue":"Creator Arena, a bright, low-poly tournament venue with separate lobby and indoor stage.",
        "rivalry":"Entre Partidas and Modo Pro become the season-long rivals. Modo Pro has a five-person navy-and-cyan team identity and a confident captain, Damián.",
        "seasonFinale":"Close Season 2 with the official draw: Entre Partidas vs Modo Pro in the first round of Season 3. End card must say FIN DE TEMPORADA 2 / TEMPORADA 3 · EL CAMPEONATO.",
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
