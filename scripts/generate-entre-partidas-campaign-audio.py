#!/usr/bin/env python3
"""Generate free Edge-TTS dialogue, character stems and package for T2E6."""
from __future__ import annotations
import asyncio, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment

AUDIO_DIR = Path("public/studio/audio/entre-partidas/campaign-06")
PACKAGE_PATH = Path("public/studio/packages/entre-partidas-campaign.v1.json")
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
("01-mora-brief","mora","Bueno, equipo. Primera campaña oficial de Ingredora desde su nueva casa.","studio","bruno",.18,False),
("02-bruno-protagonista","bruno","Me gusta. ¿Yo soy el protagonista?","bruno","mora",.12,False),
("03-martina-guion","martina","Ni siquiera sabemos de qué es el video.","martina","bruno",.14,False),
("04-mora-juego","mora","Vamos a mostrar cómo se juega: aparece un producto y hay que descubrir sus ingredientes.","studio","group",.18,False),
("05-martina-plan","martina","Traje un guion, un orden de escenas y un horario.","martina","valentina",.12,False),
("06-valentina-dirige","valentina","Perfecto. Yo dirijo.","valentina","bruno",.10,False),
("07-bruno-actua","bruno","Entonces yo protagonizo.","bruno","valentina",.10,False),
("08-tomas-camara","tomas","Y yo manejo la cámara. Podemos filmar desde adentro de la heladera.","tomas","mora",.14,False),
("09-ernesto-comida","ernesto","¿Y la heladera tiene algo para comer?","ernesto","tomas",.12,False),
("10-valentina-trabajo","valentina","Ernesto, estamos trabajando.","valentina","ernesto",.10,False),
("11-ernesto-utileria","ernesto","Yo también. Estoy revisando la utilería.","ernesto","valentina",.20,True),
("12-valentina-toma1","valentina","Silencio. Primera toma. Bruno, cuando quieras.","studio","bruno",.12,False),
("13-bruno-grita","bruno","¿Creés que sabés qué estás comiendo? ¡Yo te voy a demostrar!","bruno","group",.10,False),
("14-martina-gente","martina","¡No le grites a la gente!","martina","bruno",.12,False),
("15-ernesto-defensa-gente","ernesto","Además, la gente no puede defenderse.","ernesto","martina",.20,True),
("16-valentina-toma2","valentina","Segunda toma. Más natural, menos teatro.","valentina","bruno",.12,False),
("17-bruno-natural","bruno","¿Creés que sabés qué estás comiendo? Demostralo en Ingredora.","bruno","studio",.12,False),
("18-tomas-corte","tomas","¡Corte! Estaba filmando el techo.","tomas","group",.12,False),
("19-mora-techo","mora","Tomás, la cámara apunta al techo.","mora","tomas",.10,False),
("20-tomas-arquitectura","tomas","Bueno, quedó un plano arquitectónico espectacular.","tomas","mora",.20,True),
("21-mora-ultima","mora","Última toma. Bruno presenta, Valentina muestra el producto y Martina cierra.","studio","group",.12,False),
("22-bruno-final","bruno","¿Creés que sabés qué estás comiendo? Demostralo en Ingredora.","bruno","valentina",.12,False),
("23-valentina-producto","valentina","Agarrá el producto, descubrí sus ingredientes y comprobá cuántos conocías.","valentina","studio",.12,False),
("24-martina-cierre","martina","Jugá en Ingredora. Cada partida empieza con una pregunta.","martina","group",.12,False),
("25-mora-perfecta","mora","¡Esa es! Quedó perfecta.","mora","bruno",.22,True),
("26-bruno-como-sali","bruno","¿Cómo salí?","bruno","tomas",.10,False),
("27-tomas-video","tomas","Tengo el video. En realidad, Ernesto aparece más que vos.","tomas","bruno",.12,False),
("28-ernesto-natural","ernesto","Es que yo pasé por delante de la cámara. Muy natural.","ernesto","mora",.10,False),
("29-bruno-publicar","bruno","¿Y ese es el que vamos a publicar?","bruno","mora",.12,False),
("30-mora-detras","mora","No. Pero guárdenlo. Es nuestro primer detrás de escena.","mora","group",.12,False),
("31-valentina-campana","valentina","La campaña salió bien. El equipo, más o menos.","valentina","bruno",.12,False),
("32-ernesto-comer","ernesto","Bueno, ¿y ahora podemos comer?","ernesto","group",.24,True),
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
        stem_urls[speaker]="studio/audio/entre-partidas/campaign-06/stems/"+speaker+".mp3"
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-campaign-1.0.0",
      "id":"ingredora-entre-partidas-t2e06-la-campana",
      "title":"Entre Partidas — T2E6: La campaña perfecta","chapterNumber":6,"chapterTitle":"La campaña perfecta",
      "outputFileName":"ingredora-entre-partidas-t2e06-la-campana.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card/1000,3),"seasonNumber":2,"dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/campaign-06/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/campaign-06/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "productionNotes":{
        "set":"The same oversized brutalist shared loft, staged as a campaign studio with a concrete roof, glass recording room, a side-positioned camera and practical ceiling lights; no product prop on the table",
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
    print("T2E6_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))
if __name__=="__main__":
    asyncio.run(main())
