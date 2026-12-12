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
("02-tomas-eco-hola","tomas","¿Podemos hablar más fuerte? Quiero escuchar cómo vuelve mi voz. ¡HOLA!","tomas","bruno",.16,False),
("03-ernesto-voces","ernesto","Buenísimo. Ahora tenemos cinco habitaciones y seis voces.","ernesto","tomas",.14,True),
("04-valentina-eco","valentina","La sexta es la de Tomás, que todavía está volviendo.","valentina","tomas",.18,True),
("05-ernesto-cocina","ernesto","Yo quiero la que esté más cerca de la cocina.","ernesto","bruno",.12,False),
("06-martina-metros","martina","Son diez metros.","martina","ernesto",.10,False),
("07-ernesto-manana","ernesto","Hoy son diez. Mañana no sabemos.","ernesto","martina",.18,True),

("08-bruno-arcade","bruno","Y tenemos lugar para el arcade de Ingredora.","bruno","tomas",.12,False),
("09-tomas-arcade","tomas","¡Ahora sí parece nuestra casa! Es como tener un mueble que además te hace perder.","arcade","bruno",.14,False),
("10-valentina-mueble","valentina","Entonces es el mueble perfecto para Bruno.","valentina","bruno",.18,True),
("11-bruno-no-pierdo","bruno","Yo no pierdo.","bruno","valentina",.10,False),
("12-martina-prendido","martina","Ni siquiera lo prendimos.","martina","bruno",.12,False),
("13-bruno-experiencias","bruno","Estoy hablando de experiencias anteriores.","bruno","martina",.18,True),

("14-mora-regalos","mora","Bueno, esto es de parte de Ingredora. Para que puedan armar su propio estudio.","mora","group",.15,False),
("15-bruno-nuestro","bruno","¿Todo esto es nuestro?","bruno","mora",.12,False),
("16-mora-sucursal-estudio","mora","Sí. Pero no conviertan la casa en una sucursal de Ingredora; el cartel y el equipo van al estudio.","mora","tomas",.16,False),
("17-tomas-cartel-habitacion","tomas","¿Y el cartel luminoso? Yo lo quería en mi habitación.","tomas","mora",.14,False),
("18-mora-estudio","mora","Va en el estudio, Tomás.","mora","tomas",.12,False),
("19-valentina-franquicia","valentina","¡Todavía no terminamos de mudarnos y ya quiere abrir una franquicia!","valentina","tomas",.18,True),
("20-ernesto-cocina-propuesta","ernesto","¿Y acá podemos grabar cualquier cosa? Quiero hacer un programa de cocina.","ernesto","mora",.12,False),
("21-valentina-cocinando","valentina","¿Vos cocinando?","valentina","ernesto",.10,False),
("22-ernesto-probando","ernesto","No. Yo probando.","ernesto","valentina",.20,True),

("sofa-01-bruno-quedo","bruno","Che... quedó buenísimo.","sofa","martina",.16,False),
("sofa-02-martina-gusta","martina","Sí. Me gusta mucho cómo quedó todo.","martina","bruno",.16,False),
("sofa-03-tomas-tenemos","tomas","Tenemos casa, estudio, arcade... ¡Tenemos de todo!","tomas","bruno",.18,False),
("sofa-04-valentina-dia","valentina","Y lo mejor es que hoy no discutimos ni una sola vez.","valentina","martina",.18,False),
("sofa-05-ernesto-contento-hogar","ernesto","Estoy muy contento. Se siente como un hogar.","ernesto","valentina",.24,False),
("sofa-06-bruno-estrenar","bruno","Bueno... ¿estrenamos el arcade?","bruno","tomas",.14,False),

("sofa-07-bruno-primero","bruno","Yo primero, obviamente.","bruno","martina",.10,False),
("sofa-08-martina-porque","martina","¿Por qué vos?","martina","bruno",.10,False),
("sofa-09-bruno-traje","bruno","Porque lo traje.","bruno","martina",.10,False),
("sofa-10-tomas-enchufe-creditos","tomas","Yo lo enchufé, Valentina encontró el enchufe y Martina decidió dónde ponerlo.","tomas","valentina",.16,False),
("sofa-11-ernesto-mire","ernesto","Yo lo miré mientras ustedes trabajaban.","ernesto","group",.14,False),
("sofa-12-martina-turnos","martina","Por turnos. Una partida cada uno.","martina","bruno",.12,False),
("sofa-13-bruno-inauguro","bruno","Perfecto. Yo inauguro y después hacemos los turnos.","bruno","valentina",.12,False),
("sofa-14-valentina-no","valentina","¡No! ¡Eso no es por turnos!","valentina","bruno",.14,False),
("sofa-15-ernesto-no-peleemos","ernesto","Muchachos, no peleemos el primer día. Mejor juego yo.","ernesto","bruno",.12,False),
("sofa-16-bruno-ernesto","bruno","¡ERNESTO!","bruno","ernesto",.10,False),
("sofa-17-ernesto-ordenados","ernesto","¿Qué? Hay que ser ordenados.","ernesto","bruno",.14,False),
("sofa-18-valentina-duramos","valentina","Duramos un día.","valentina","martina",.24,True),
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
        cues.append({"id":ident,"speaker":speaker,"text":text,"shot":("sofa" if ident == "sofa-01-bruno-quedo" else speaker if ident.startswith("sofa-") else shot),"look":look,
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
