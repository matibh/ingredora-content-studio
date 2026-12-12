#!/usr/bin/env python3
"""Generate free Edge-TTS dialogue, character stems and package for T2E5."""
from __future__ import annotations
import asyncio, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR = Path("public/studio/audio/entre-partidas/move-05")
PACKAGE_PATH = Path("public/studio/packages/entre-partidas-move.v1.json")
FPS=30
START_MS=4450
INTRO_SECONDS=3.35
LAUGH_SECONDS=1.30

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
("01-bruno-llegada","bruno","¡No puede ser! ¡Miren el tamaño de esto!","bruno","tomas",.14,False),
("02-tomas-eco","tomas","¿Podemos hablar más fuerte? Quiero escuchar cómo vuelve mi voz.","tomas","bruno",.12,False),
("03-tomas-hola","tomas","¡HOLA!","tomas","ernesto",.16,False),
("04-ernesto-voces","ernesto","Buenísimo. Ahora tenemos cinco habitaciones y seis voces.","ernesto","tomas",.14,True),
("05-valentina-sexta","valentina","La sexta es la de Tomás, que todavía está volviendo.","valentina","tomas",.18,True),
("06-martina-espacio","martina","Tenemos espacio de sobra. Por una vez no vamos a tener que acomodarnos unos arriba de otros.","martina","bruno",.14,False),
("07-bruno-invitar","bruno","¡Y podemos invitar gente!","bruno","martina",.12,False),
("08-ernesto-muebles","ernesto","Sí, pero primero tenemos que conseguir muebles para nosotros.","ernesto","bruno",.20,False),

("09-tomas-habitacion","tomas","Yo quiero la del fondo. Tiene el mejor eco para pensar.","tomas","valentina",.12,False),
("10-valentina-reboten","valentina","¿Necesitás que tus ideas reboten para que se te ocurran otras?","valentina","tomas",.14,False),
("11-tomas-exacto","tomas","Exactamente.","tomas","valentina",.20,True),
("12-ernesto-cocina","ernesto","Yo quiero la que esté más cerca de la cocina.","ernesto","bruno",.12,False),
("13-bruno-por-que","bruno","¿Por qué?","bruno","ernesto",.10,False),
("14-ernesto-hambre","ernesto","Porque uno no puede estar caminando tanto cada vez que tiene hambre.","ernesto","bruno",.14,False),
("15-martina-diez","martina","Son diez metros.","martina","ernesto",.12,False),
("16-ernesto-manana","ernesto","Hoy son diez. Mañana no sabemos.","ernesto","martina",.22,True),

("17-bruno-arcade","bruno","Y tenemos lugar para el arcade de Ingredora.","bruno","tomas",.12,False),
("18-tomas-arcade","tomas","¡Ahí está! Ahora sí parece nuestra casa.","arcade","bruno",.14,False),
("19-tomas-mueble","tomas","Es como tener un mueble, pero que además te hace perder.","tomas","bruno",.12,False),
("20-valentina-mueble","valentina","Entonces es el mueble perfecto para Bruno.","valentina","bruno",.18,True),
("21-bruno-no-pierdo","bruno","Yo no pierdo.","bruno","valentina",.10,False),
("22-martina-prendido","martina","Ni siquiera lo prendimos.","martina","bruno",.12,False),
("23-bruno-experiencias","bruno","Estoy hablando de experiencias anteriores.","bruno","martina",.22,True),

("24-mora-regalos","mora","Bueno, esto es de parte de Ingredora. Para que puedan armar su propio estudio.","studio","bruno",.16,False),
("25-bruno-nuestro","bruno","¿Todo esto es nuestro?","bruno","mora",.12,False),
("26-mora-sucursal","mora","Sí. Pero por favor, no conviertan toda la casa en una sucursal de Ingredora.","mora","tomas",.16,True),
("27-tomas-cartel","tomas","¿Y el cartel luminoso?","tomas","mora",.12,False),
("28-mora-estudio","mora","Para el estudio.","mora","tomas",.10,False),
("29-tomas-habitacion2","tomas","Ya estaba pensando dónde ponerlo en mi habitación.","tomas","valentina",.14,False),
("30-valentina-franquicia","valentina","¡Todavía no terminamos de mudarnos y ya quiere abrir una franquicia!","valentina","tomas",.20,True),
("31-ernesto-grabar","ernesto","¿Y acá podemos grabar cualquier cosa?","ernesto","mora",.12,False),
("32-mora-libertad","mora","Sí. La idea es que tengan libertad para crear contenido.","mora","ernesto",.14,False),
("33-ernesto-cocina","ernesto","Perfecto. Yo quiero proponer un programa de cocina.","ernesto","valentina",.12,False),
("34-valentina-cocinando","valentina","¿Vos cocinando?","valentina","ernesto",.10,False),
("35-ernesto-probando","ernesto","No. Yo probando.","ernesto","valentina",.22,True),

("sofa-01-bruno-quedo","bruno","Che... quedó buenísimo.","wide","martina",.16,False),
("sofa-02-martina-gusta","martina","Sí. Me gusta mucho cómo quedó todo.","martina","bruno",.16,False),
("sofa-03-tomas-tenemos","tomas","Tenemos casa, estudio, arcade... ¡Tenemos de todo!","tomas","bruno",.18,False),
("sofa-04-valentina-dia","valentina","Y lo mejor es que hoy no discutimos ni una sola vez.","valentina","martina",.18,False),
("sofa-05-ernesto-contento","ernesto","Yo estoy muy contento. Hace mucho que no tenía tantas ganas de quedarme en un lugar.","ernesto","valentina",.24,False),
("sofa-06-bruno-estrenar","bruno","Bueno... ¿estrenamos el arcade?","bruno","tomas",.14,False),

("sofa-07-bruno-primero","bruno","Yo primero, obviamente.","bruno","martina",.10,False),
("sofa-08-martina-porque","martina","¿Por qué vos?","martina","bruno",.10,False),
("sofa-09-bruno-traje","bruno","Porque lo traje.","bruno","tomas",.10,False),
("sofa-10-tomas-enchufe","tomas","Yo lo enchufé.","tomas","bruno",.10,False),
("sofa-11-valentina-encontre","valentina","Yo encontré el enchufe.","valentina","tomas",.10,False),
("sofa-12-martina-dije","martina","Y yo dije dónde ponerlo.","martina","bruno",.10,False),
("sofa-13-ernesto-mire","ernesto","Yo lo miré mientras ustedes trabajaban.","ernesto","bruno",.16,False),
("sofa-14-bruno-alguien","bruno","¡Bueno, pero alguien tiene que jugar!","bruno","martina",.12,False),
("sofa-15-martina-turnos","martina","Por turnos. Una partida cada uno.","martina","bruno",.12,False),
("sofa-16-bruno-inauguro","bruno","Perfecto. Yo inauguro y después hacemos los turnos.","bruno","valentina",.12,False),
("sofa-17-valentina-no","valentina","¡No! ¡Eso no es por turnos!","valentina","bruno",.14,False),
("sofa-18-tomas-competencia","tomas","Podemos hacer una competencia para decidir quién empieza.","tomas","martina",.14,False),
("sofa-19-martina-otra","martina","¡No vamos a organizar otra competencia!","martina","tomas",.16,False),
("sofa-20-ernesto-empece","ernesto","Muchachos, tranquilos. Ya empecé.","ernesto","bruno",.14,False),
("sofa-21-bruno-ernesto","bruno","¡ERNESTO!","bruno","ernesto",.10,False),
("sofa-22-ernesto-inaugurar","ernesto","¿Qué? Había que inaugurarla.","ernesto","bruno",.16,False),
("sofa-23-valentina-duramos","valentina","Duramos un día.","valentina","martina",.24,True),
]

def run(cmd):
    return subprocess.run(cmd,check=True,text=True,capture_output=True).stdout.strip()

def duration_ms(path: Path) -> int:
    return round(float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))*1000)

async def ensure_voice(item):
    ident,speaker,text,*_=item
    path=AUDIO_DIR/("line-"+ident+".mp3")
    if path.is_file() and path.stat().st_size>=1024:
        return path
    voice=CAST[speaker]
    await edge_tts.Communicate(text,voice["voice"],rate=voice["rate"],pitch=voice["pitch"],volume=voice["volume"]).save(str(path))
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
    for item in RAW:
        ident,speaker,text,shot,look,pause,laugh_after=item
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor; end=start+len(clip)
        cues.append({"id":ident,"speaker":speaker,"text":text,"shot":shot,"look":look,
                     "start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)})
        clips.append((speaker,clip,start))
        cursor=end+(80+len(laugh)+120 if laugh_after else 0)+round(pause*1000)
    last=round(cues[-1]["end"]*1000)
    outro_start=last+350; end_card=last+900
    total=math.ceil((outro_start+len(outro)+450)/(1000/FPS))*(1000/FPS)
    total=round(total)
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start in clips:
        master=master.overlay(clip,position=start);stems[speaker]=stems[speaker].overlay(clip,position=start)
    for cue in cues:
        if cue["laugh"]:master=master.overlay(laugh,position=round(cue["end"]*1000)+80)
    master=master.overlay(outro,position=outro_start)
    voice_track=AUDIO_DIR/"voice-track.mp3";master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True);stem_urls={}
    for speaker,stem in stems.items():
        path=stem_dir/(speaker+".mp3");stem.export(path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/move-05/stems/"+speaker+".mp3"
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-move-1.0.0",
      "id":"ingredora-entre-partidas-t2e05-la-mudanza",
      "title":"Entre Partidas — T2E5: La mudanza","chapterNumber":5,"chapterTitle":"La mudanza",
      "outputFileName":"ingredora-entre-partidas-t2e05-la-mudanza.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card/1000,3),"seasonNumber":2,"dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/move-05/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/move-05/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "set":"New oversized brutalist shared apartment loft with tall concrete walls, exposed columns, expansive windows, open living room, Ingredora arcade cabinet and a dedicated recording studio",
        "story":"The five protagonists move in together. Ingredora supplies merchandise and studio decoration/equipment; the previous apartment remains preserved as a separate recurring location",
        "visual":"Saturated warm accents against raw concrete, wide uncluttered spatial composition, high ceilings and abundant negative space",
        "render":"Native MP4; vertical 9:16; 720x1280 at 30fps; no WebM intermediate",
        "budget":"USD 0; free Edge TTS and open-source tooling"
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({
      "schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"dialogue":cues
    },ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T2E5_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))
if __name__=="__main__":
    asyncio.run(main())
