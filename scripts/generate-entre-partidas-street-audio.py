#!/usr/bin/env python3
"""Generate the free voice, dialogue mix, character stems and timing package for T2E7."""
from __future__ import annotations
import asyncio, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR=Path("public/studio/audio/entre-partidas/street-07")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-street.v1.json")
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
    "vecina":{"voice":"es-AR-ElenaNeural","rate":"-12%","pitch":"-8Hz","volume":"+5%"},
}

# id, speaker, line, scene, camera shot, eyeline, pause, laugh after
RAW=[
("01-mora-salida","mora","Bueno, equipo. Hoy cambiamos el estudio por la calle.","street","mora","group",.14,False),
("02-bruno-fama","bruno","Me encanta. ¿La gente ya sabe que salimos?","street","bruno","mora",.12,False),
("03-valentina-semaforo","valentina","Sí. Lo anunció el semáforo. Está en rojo hace rato.","street","valentina","bruno",.18,True),
("04-tomas-edificios","tomas","Miren esos edificios. Parece que la ciudad no termina nunca.","street","tomas","mora",.12,False),
("05-ernesto-caminar","ernesto","Y nosotros seguimos caminando. Espero que la fama tenga estacionamiento.","street","ernesto","bruno",.16,True),
("06-martina-organiza","martina","Primero llegamos a la plaza. Después armamos todo y recién ahí grabamos.","street","martina","mora",.12,False),
("07-mora-desafio","mora","Vamos a invitar a la gente a descubrir los ingredientes de un producto. Mismo producto y mismas reglas para todos.","street","mora","group",.16,False),
("08-bruno-demostracion","bruno","Perfecto. Yo hago una demostración para que vean cómo se gana.","street","bruno","valentina",.12,False),
("09-valentina-festeja","valentina","Todavía no empezamos y ya está festejando.","street","valentina","bruno",.18,True),
("10-ernesto-estacionamiento","ernesto","Mientras no nos pida autógrafos.","street","ernesto","tomas",.18,True),
("11-mora-llegada","mora","Llegamos. La plaza está ideal. Pongamos la mesa cerca del camino.","plaza","plaza-wide","group",.14,False),
("12-martina-mesa","martina","La cámara de frente, los papeles acá y dejamos libre la entrada.","plaza","martina","mora",.12,False),
("13-tomas-camara","tomas","Estoy listo. Esta vez la cámara apunta a la gente, no al techo.","plaza","tomas","mora",.18,True),
("14-bruno-convoca","bruno","¡Buenas! ¿Quién se anima a descubrir los ingredientes?","plaza","bruno","group",.55,False),
("15-ernesto-ahuyenta","ernesto","Con esa voz, yo también seguiría de largo.","plaza","ernesto","bruno",.18,True),
("16-valentina-invita","valentina","Hola, ¿querés probar? Es un desafío cortito y jugamos todos con el mismo producto.","plaza","valentina","vecina",.12,False),
("17-vecina-pregunta","vecina","¿Y qué hay que hacer?","plaza","vecina","mora",.12,False),
("18-mora-explica","mora","Anotás los ingredientes que creés que tiene. Después damos vuelta el paquete y comparamos.","plaza","mora","vecina",.14,False),
("19-vecina-acepta","vecina","Ah, eso sí. Déjenme los anteojos bien puestos y empezamos.","plaza","vecina","bruno",.12,False),
("20-bruno-seguro","bruno","Yo voy con todo. Esto lo tengo ganado.","plaza","bruno","vecina",.12,False),
("21-martina-consigna","martina","Leé bien la consigna antes de arrancar.","plaza","martina","bruno",.12,False),
("22-bruno-termina","bruno","¡Listo! Terminé.","plaza","bruno","mora",.45,False),
("23-vecina-termina","vecina","Yo también.","plaza","vecina","mora",.12,False),
("24-mora-revisa","mora","Vamos a revisar la etiqueta... y ya tenemos resultado.","plaza","table","group",.30,False),
("25-bruno-desempate","bruno","Esperá. ¿No hay desempate?","plaza","bruno","mora",.14,False),
("26-mora-ganadora","mora","La ganadora es... ¡ella!","plaza","winner","vecina",.28,True),
("27-vecina-lee","vecina","¿Viste, querido? Primero hay que leer.","plaza","vecina","bruno",.14,False),
("28-bruno-excusa","bruno","Yo estaba evaluando el nivel de dificultad.","plaza","bruno","valentina",.12,True),
("29-valentina-respuesta","valentina","Y la dificultad te evaluó a vos.","plaza","valentina","bruno",.18,True),
("30-ernesto-experiencia","ernesto","Una victoria de la experiencia.","plaza","ernesto","vecina",.14,False),
("31-mora-entrega-gorra","mora","Felicitaciones. Esta gorra de Ingredora es para vos.","plaza","winner","vecina",.14,False),
("32-vecina-gracias","vecina","¡Gracias! Me voy con premio y con tarea para la próxima.","plaza","vecina","mora",.18,True),
("35-tomas-se-junta-gente","tomas","Che, se está juntando más gente.","plaza","crowd","group",.12,False),
("36-valentina-publico","valentina","Bueno, ahora sí tenemos público.","plaza","valentina","mora",.12,False),
("37-bruno-convocatoria","bruno","Yo sabía que mi convocatoria iba a funcionar.","plaza","bruno","valentina",.12,False),
("38-ernesto-corrige","ernesto","La convocatoria la hizo Valentina.","plaza","ernesto","bruno",.22,True),
("39-mora-mensaje","mora","Me acaba de llegar un mensaje de la oficina. Quieren que vayamos mañana todos juntos.","plaza","mora","group",.14,False),
("40-martina-pregunta","martina","¿A la oficina? ¿Qué pasó?","plaza","martina","mora",.12,False),
("41-mora-responde","mora","Dicen que quieren mostrarnos algo importante.","plaza","mora","group",.12,False),
("42-bruno-grande","bruno","¿Algo grande?","plaza","bruno","mora",.12,False),
("43-valentina-gorra","valentina","Que no sea otra gorra.","plaza","valentina","bruno",.18,True),
("44-ernesto-cafe","ernesto","Mientras haya café, que nos muestren lo que quieran.","plaza","ernesto","group",.20,True),
("45-vecina-hermana","vecina","¿Y la próxima vez puedo traer a mi hermana?","plaza","vecina","mora",.12,False),
("46-mora-cierre","mora","Claro. Esto recién empieza.","plaza","mora","group",.15,False),
("47-bruno-protagonista","bruno","Entonces mañana también soy protagonista.","plaza","bruno","valentina",.12,False),
("48-valentina-remate","valentina","Mañana vemos si primero leés el mensaje.","plaza","valentina","bruno",.26,True),
]

def run(cmd):
    return subprocess.run(cmd,check=True,text=True,capture_output=True).stdout.strip()

def duration_ms(path:Path)->int:
    return round(float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))*1000)

async def ensure_voice(item):
    ident,speaker,text,*_=item
    path=AUDIO_DIR/("line-"+ident+".mp3")
    if path.is_file() and path.stat().st_size>=1024:return path
    voice=CAST[speaker]
    await edge_tts.Communicate(text,voice["voice"],rate=voice["rate"],pitch=voice["pitch"],volume=voice["volume"]).save(str(path))
    if not path.is_file() or path.stat().st_size<1024:raise RuntimeError("Falló Edge TTS: "+ident)
    return path

async def main():
    AUDIO_DIR.mkdir(parents=True,exist_ok=True)
    intro_path=AUDIO_DIR/"chapter-intro.wav";laugh_path=AUDIO_DIR/"risa.mp3";outro_path=AUDIO_DIR/"risa-y-outro.mp3"
    for required in (intro_path,laugh_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(laugh_path)<LAUGH_SECONDS*1000 or duration_ms(outro_path)<1000:raise RuntimeError("Risa/outro original no válido.")
    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2)[:round(LAUGH_SECONDS*1000)].fade_in(35).fade_out(240).apply_gain(-5)
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    cues=[];clips=[];cursor=START_MS
    for item in RAW:
        ident,speaker,line,scene,shot,look,pause,laugh_after=item
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cues.append({"id":ident,"speaker":speaker,"text":line,"scene":scene,"shot":shot,"look":look,"start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)})
        clips.append((speaker,clip,start))
        cursor=end+(80+len(laugh)+120 if laugh_after else 0)+round(pause*1000)
    last=round(cues[-1]["end"]*1000);outro_start=last+420;end_card=last+900
    total=math.ceil((outro_start+len(outro)+600)/(1000/FPS))*(1000/FPS);total=round(total)
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start in clips:master=master.overlay(clip,position=start);stems[speaker]=stems[speaker].overlay(clip,position=start)
    for cue in cues:
        if cue["laugh"]:master=master.overlay(laugh,position=round(cue["end"]*1000)+80)
    master=master.overlay(outro,position=outro_start)
    voice_track=AUDIO_DIR/"voice-track.mp3";master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True);stem_urls={}
    for speaker,stem in stems.items():
        path=stem_dir/(speaker+".mp3");stem.export(path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/street-07/stems/"+speaker+".mp3"
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-street-1.0.0",
      "id":"ingredora-entre-partidas-t2e07-sale-a-la-calle",
      "title":"Entre Partidas — T2E7: Ingredora sale a la calle",
      "chapterNumber":7,"chapterTitle":"Ingredora sale a la calle",
      "outputFileName":"ingredora-entre-partidas-t2e07-sale-a-la-calle.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card/1000,3),"seasonNumber":2,"dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/street-07/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/street-07/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "set":"Bright daytime city avenue with tall varied buildings, visible traffic, sidewalks and a busy urban plaza with trees, benches, paths, a fountain and a gradually growing crowd",
        "story":"Mora takes the six creators outside for a street challenge. Everyone receives the same generic product and rules; the activity is a one-off filmed street challenge, not a new Ingredora app mode. A local participant beats Bruno, then the office invites the group to visit the next day.",
        "visual":"Saturated sunny colors, cinematic depth, distinct city and plaza stages, readable blocky cast, hard cuts between speakers and safe subtitle area",
        "render":"Native MP4; vertical 9:16; 720x1280 at 30fps; no WebM intermediate",
        "budget":"USD 0; free Edge TTS and open-source tooling"
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({"schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],"endCardStart":package["endCardStart"],"dialogue":cues},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T2E7_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))
if __name__=="__main__":asyncio.run(main())
