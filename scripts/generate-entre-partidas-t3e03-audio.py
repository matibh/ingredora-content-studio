#!/usr/bin/env python3
"""Generate free dialogue, laughter, voice stems and timing data for Entre Partidas T3E3."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season3-episode3")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-t3e03-los-hermanos-flash.v1.json")
FPS=30
START_MS=0
INTRO_SECONDS=3.6

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+22%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"+15%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+24%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"+15%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"+7%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"+16%","pitch":"+0Hz","volume":"+5%"},
    "nico":{"voice":"es-MX-JorgeNeural","rate":"+24%","pitch":"+7Hz","volume":"+5%"},
    "fede":{"voice":"es-ES-AlvaroNeural","rate":"+7%","pitch":"-4Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh_after, round_number
RAW=[
("01-nico-tres","nico","Tres...","arena","speaker","fede",.10,False,None),
("02-fede-dos","fede","Dos...","arena","speaker","nico",.10,False,None),
("03-nico-uno","nico","¡Uno!","arena","speaker","fede",.10,False,None),
("04-fede-ya","fede","¡Ya!","arena","speaker","nico",.12,False,None),
("05-bruno-que","bruno","¿Ya qué? ¡Todavía no empezamos!","arena","speaker","group",.20,False,None),
("episode-card","mora","","intro","episode-card","group",3.6,False,None),
("06-mora-lower","mora","Bienvenidos a la lower bracket. Una derrota más y quedan eliminados.","arena","arena-wide","group",.12,False,None),
("07-bruno-discurso","bruno","Ya conocemos el discurso.","arena","speaker","mora",.14,False,None),
("08-mora-dupla","mora","Hoy se enfrentan a Nico y Fede: Los Hermanos Flash.","arena","speaker","group",.15,False,None),
("09-nico-pensamos","nico","Nosotros pensamos...","arena","speaker","fede",.08,False,None),
("10-fede-velocidad","fede","...a la misma velocidad.","arena","speaker","nico",.12,False,None),
("11-nico-respondemos","nico","Y respondemos...","arena","speaker","fede",.08,False,None),
("12-fede-antes","fede","...antes de que termnico.","arena","speaker","nico",.12,False,None),
("13-tomas-respiran","tomas","¿Y respiran?","arena","speaker","fede",.12,False,None),
("14-fede-turnos","fede","Por turnos.","arena","speaker","tomas",.10,False,None),
("15-nico-eso","nico","¡Eso!","arena","speaker","fede",.14,False,None),
("16-bruno-computadora","bruno","Bueno. Mientras no escriban por nosotros...","arena","speaker","nico",.14,False,None),
("17-mora-privadas","mora","Cada equipo tiene su computadora. Las respuestas son privadas.","arena","speaker","group",.14,False,None),
("18-fede-perfecto","fede","Perfecto.","arena","speaker","mora",.10,False,None),
("19-nico-perfectisimo","nico","¡Perfectísimo!","arena","speaker","fede",.18,False,None),
("20-mora-reglas","mora","Tres productos, treinta segundos por ronda. Una computadora por equipo. Gana quien reúna más ingredientes correctos.","arena","speaker","group",.14,False,None),
("21-bruno-confianza","bruno","Tomás, esta vez confiamos en vos.","arena","speaker","tomas",.12,False,None),
("22-tomas-apuesta","tomas","¿Por qué lo decís como si fuera una apuesta?","arena","speaker","bruno",.12,False,None),
("23-valentina-apuesta","valentina","Porque lo es.","arena","speaker","tomas",.16,False,None),
("24-mora-pepitos","mora","Primer producto: Galletitas Pepitos.","arena","match-screen","group",.12,False,1),
("25-bruno-uno","bruno","De a uno, por favor.","arena","ep-station","group",.12,False,1),
("26-tomas-trato","tomas","Estoy tratando.","arena","ep-station","bruno",.12,False,1),
("27-nico-listo","nico","¡Ya está!","arena","rival-station","fede",.10,False,1),
("28-fede-revisar","fede","Falta revisar.","arena","rival-station","nico",.10,False,1),
("29-nico-revisado","nico","¡Ya lo revisé!","arena","rival-station","fede",.10,False,1),
("30-fede-rapido","fede","Lo revisaste rápido.","arena","rival-station","nico",.12,False,1),
("31-valentina-pantalla","valentina","No los mires a ellos. Mirá nuestra pantalla.","arena","ep-station","tomas",.12,False,1),
("32-mora-cinco-pepitos","mora","¡Últimos cinco segundos!","arena","ep-station","group",.18,False,1),
("33-mora-tiempo-pepitos","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("34-fede-dieciseis","fede","Dieciséis.","arena","rival-station","group",.12,False,None),
("35-tomas-catorce","tomas","Catorce.","arena","speaker","fede",.12,False,None),
("36-mora-parcial-pepitos","mora","Los Hermanos Flash ganan la primera ronda, dieciséis a catorce.","arena","speaker","group",.16,False,None),
("37-nico-bien","nico","Arrancamos bien.","arena","speaker","fede",.10,False,None),
("38-fede-muy","fede","Muy bien.","arena","speaker","nico",.10,False,None),
("39-nico-excelente","nico","Excelente.","arena","speaker","fede",.10,False,None),
("40-fede-no-exageres","fede","No exageres.","arena","speaker","nico",.10,False,None),
("41-nico-eso-mismo","nico","¡Eso mismo!","arena","speaker","fede",.18,False,None),
("42-mora-sonrisas","mora","Segundo producto: Galletitas Sonrisas.","arena","match-screen","group",.12,False,2),
("43-ernesto-entendiendo","ernesto","Ahora sí se están entendiendo.","arena","ep-station","group",.12,False,2),
("44-martina-no-distraigas","martina","No los distraigas.","arena","ep-station","ernesto",.12,False,2),
("45-bruno-cuatro","bruno","Estamos a cuatro. Se recupera.","arena","ep-station","martina",.12,False,2),
("46-tomas-escribir","tomas","Necesito que me dejen escribir.","arena","ep-station","bruno",.12,False,2),
("47-nico-ya","nico","Nosotros ya...","arena","rival-station","fede",.08,False,2),
("48-fede-terminamos","fede","...terminamos.","arena","rival-station","nico",.10,False,2),
("49-nico-quedan","nico","¡Todavía quedan cinco segundos!","arena","rival-station","fede",.10,False,2),
("50-fede-entonces","fede","Entonces no terminamos.","arena","rival-station","nico",.12,False,2),
("51-mora-cinco-sonrisas","mora","¡Últimos cinco segundos!","arena","ep-station","group",.18,False,2),
("52-mora-tiempo-sonrisas","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("53-fede-veintitres","fede","Veintitrés.","arena","rival-station","group",.12,False,None),
("54-tomas-veintiuno","tomas","Veintiuno.","arena","speaker","fede",.12,False,None),
("55-mora-parcial-sonrisas","mora","Los Hermanos Flash ganan también la segunda ronda. El acumulado es treinta y nueve a treinta y cinco.","arena","speaker","group",.16,False,None),
("56-bruno-cuatro","bruno","Cuatro puntos. La última es nuestra.","arena","speaker","martina",.12,False,None),
("57-martina-jugar","martina","Primero hay que jugarla.","arena","speaker","bruno",.18,False,None),
("58-mora-tita","mora","Último producto: Tita Clásica, diecinueve gramos.","arena","match-screen","group",.14,False,3),
("59-tomas-paquete","tomas","Ese paquete...","arena","ep-station","group",.12,False,3),
("60-bruno-conoces","bruno","¿Lo conocés?","arena","ep-station","tomas",.12,False,3),
("61-tomas-colegio","tomas","Era mi merienda del colegio. Mi vieja me ponía una en la mochila.","arena","ep-station","bruno",.18,False,3),
("tom-memory-tita","tomas","","arena","memory-product","group",2.2,False,3),
("62-valentina-composicion","valentina","¿Y te acordás de la composición?","arena","ep-station","tomas",.12,False,3),
("63-tomas-limon","tomas","Me acuerdo del olor a limón.","arena","speaker","valentina",.18,False,3),
("64-martina-segui","martina","Seguí, Tomás. Te estamos escuchando.","arena","ep-station","tomas",.14,False,3),
("65-mora-cinco-tita","mora","¡Últimos cinco segundos!","arena","ep-station","group",.20,False,3),
("66-tomas-ahora","tomas","Ahora sí.","arena","ep-station","group",.12,False,3),
("67-mora-tiempo-tita","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("68-fede-catorce","fede","Catorce.","arena","rival-station","group",.12,False,None),
("69-tomas-diecinueve","tomas","Diecinueve.","arena","speaker","fede",.18,False,None),
("64-mora-final-parcial","mora","Los Hermanos Flash, catorce. Entre Partidas, diecinueve.","arena","speaker","group",.20,False,None),
("70-bruno-salvaste","bruno","¡Tomás! ¡La sacaste!","arena","speaker","tomas",.12,False,None),
("71-tomas-meriendas","tomas","Me acordé de las meriendas.","arena","speaker","bruno",.12,False,None),
("72-valentina-una-tita","valentina","¿Por una Tita?","arena","speaker","tomas",.12,False,None),
("73-tomas-muchas","tomas","Por muchas Titas.","arena","speaker","valentina",.18,False,None),
("74-nico-te-dije","nico","Te dije que no...","arena","speaker","fede",.08,False,None),
("75-fede-apretaras","fede","...apretaras antes.","arena","speaker","nico",.10,False,None),
("76-nico-eso-mismo","nico","¡Eso mismo!","arena","speaker","fede",.16,False,None),
("77-fede-buena","fede","Buena partida.","arena","speaker","tomas",.12,False,None),
("78-tomas-gracias","tomas","Gracias. Ustedes son rapidísimos.","arena","speaker","fede",.12,False,None),
("79-nico-lo-sabemos","nico","Lo sabemos.","arena","speaker","fede",.10,False,None),
("80-fede-lo-dice","fede","Lo dice él.","arena","speaker","nico",.10,False,None),
("81-nico-los-dos","nico","¡Lo sabemos los dos!","arena","speaker","fede",.18,False,None),
("82-mora-sobreviven","mora","Entre Partidas gana cincuenta y cuatro a cincuenta y tres. Siguen vivos en la lower bracket.","arena","speaker","group",.18,False,None),
("83-studio-bruno","bruno","Tomás, desde hoy sos nuestro especialista en meriendas.","studio","speaker","group",.14,False,None),
("84-studio-tomas","tomas","Tengo experiencia.","studio","speaker","bruno",.12,False,None),
("85-studio-martina","martina","¿Cuánta?","studio","speaker","tomas",.12,False,None),
("86-studio-tomas-jardin","tomas","Desde el jardín.","studio","speaker","martina",.14,False,None),
("87-studio-ernesto","ernesto","¿Y todavía te acordás de todas?","studio","speaker","tomas",.14,False,None),
("88-studio-tomas-comi","tomas","De las que me comí.","studio","speaker","ernesto",.16,False,None),
("89-studio-ernesto-archivo","ernesto","Ese sí es un archivo confiable.","studio","speaker","tomas",.24,False,None),
]
ROUND_SPEC={
  1:{"productId":"pepitos-chocolate-ar-119g","productName":"Galletitas Pepitos","rivalPoints":16,"teamPoints":14,"endCue":"32-mora-cinco-pepitos","durationSeconds":30},
  2:{"productId":"sonrisas-bagley-ar-108g","productName":"Galletitas Sonrisas","rivalPoints":23,"teamPoints":21,"endCue":"51-mora-cinco-sonrisas","durationSeconds":30},
  3:{"productId":"tita-clasica-19g-ar","productName":"Tita Clásica","rivalPoints":14,"teamPoints":19,"endCue":"65-mora-cinco-tita","durationSeconds":30},
}

def run(cmd):
    return subprocess.run(cmd,check=True,text=True,capture_output=True).stdout.strip()

def duration_ms(path:Path)->int:
    return round(float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))*1000)

async def ensure_voice(item):
    ident,speaker,line,*_=item
    voice=CAST[speaker]
    cache_key="|".join([line,voice["voice"],voice["rate"],voice["pitch"],voice["volume"]])
    digest=hashlib.sha1(cache_key.encode("utf-8")).hexdigest()[:10]
    path=AUDIO_DIR/("line-"+ident+"-"+digest+".mp3")
    if path.is_file() and path.stat().st_size>=1024:return path
    await edge_tts.Communicate(line,voice["voice"],rate=voice["rate"],pitch=voice["pitch"],volume=voice["volume"]).save(str(path))
    if not path.is_file() or path.stat().st_size<1024:raise RuntimeError("Falló Edge TTS: "+ident)
    return path

async def main():
    AUDIO_DIR.mkdir(parents=True,exist_ok=True)
    intro_path=AUDIO_DIR/"chapter-intro.wav";outro_path=AUDIO_DIR/"risa-y-outro.mp3"
    for required in (intro_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(outro_path)<1000:raise RuntimeError("El archivo original combinado de cierre no es válido.")
    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    # Único audio de risas, aplausos y cierre: se reproduce una sola vez al final.
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    buzzer=Sine(180).to_audio_segment(duration=360).set_frame_rate(48000).set_channels(2).apply_gain(-17).fade_in(8).fade_out(160)
    correct=Sine(880).to_audio_segment(duration=120).set_frame_rate(48000).set_channels(2).apply_gain(-22).fade_out(80)
    cues=[];clips=[];cursor=START_MS;round_starts={};round_deadlnico={}
    for item in RAW:
        ident,speaker,line,zone,shot,look,pause,laugh_after,round_number=item
        if not line.strip():
            start=cursor;end=start+round(float(pause)*1000)
            cues.append({"id":ident,"speaker":speaker,"text":"","zone":zone,"shot":shot,"look":look,
                         "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False})
            cursor=end;continue
        if round_number is not None and round_number not in round_starts:
            round_starts[round_number]=cursor
            round_deadlnico[round_number]=cursor+ROUND_SPEC[round_number]["durationSeconds"]*1000
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            cursor=max(cursor,round_starts[round_number]+(ROUND_SPEC[round_number]["durationSeconds"]-5)*1000)
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cue={"id":ident,"speaker":speaker,"text":line,"zone":zone,"shot":shot,"look":look,
             "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False}
        if round_number is not None:cue["round"]=round_number
        cues.append(cue);clips.append((speaker,clip,start,ident))
        cursor=end+round(min(pause,.07)*1000)
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            cursor=max(cursor,round_deadlnico[round_number])
    rounds=[];rival_total=0;team_total=0
    for index,spec in ROUND_SPEC.items():
        round_cues=[cue for cue in cues if cue.get("round")==index]
        if not round_cues:raise RuntimeError("No hay diálogos para la ronda "+str(index))
        rival_total+=spec["rivalPoints"];team_total+=spec["teamPoints"]
        end_cue=next((cue for cue in cues if cue["id"]==spec["endCue"]),None)
        if end_cue is None:raise RuntimeError("No se encontró el cierre de ronda "+str(index))
        rounds.append({
            "roundIndex":index,"productId":spec["productId"],"productName":spec["productName"],
            "start":round(round_starts[index]/1000,3),"end":round(round_deadlnico[index]/1000,3),
            "rivalPoints":spec["rivalPoints"],"teamPoints":spec["teamPoints"],
            "rivalTotal":rival_total,"teamTotal":team_total
        })
    last_voice_end=max(round(cue["end"]*1000) for cue in cues if cue["text"].strip())
    outro_start=last_voice_end+260
    outro_end=outro_start+len(outro)
    end_card_start=outro_start
    total=math.ceil((outro_end+250)/(1000/FPS))*(1000/FPS)
    total=round(total)
    cues.append({
      "id":"studio-outro","speaker":"bruno","text":"","zone":"studio","shot":"studio-wide","look":"group",
      "start":round(outro_start/1000,3),"end":round(outro_end/1000,3),"laugh":False
    })
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start,ident in clips:
        master=master.overlay(clip,position=start);stems[speaker]=stems[speaker].overlay(clip,position=start)
    for round_item in rounds:master=master.overlay(buzzer,position=round(round_item["end"]*1000))
    for round_item in rounds:master=master.overlay(correct,position=round(round_item["end"]*1000)+430)
    master=master.overlay(outro,position=outro_start)
    voice_track=AUDIO_DIR/"voice-track.mp3";master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True);stem_urls={}
    for speaker,stem in stems.items():
        stem_path=stem_dir/(speaker+".mp3");stem.export(stem_path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/season3-episode3/stems/"+speaker+".mp3"
    if total/1000>360:raise RuntimeError("T3E3 supera el límite de render de 360 s: "+str(round(total/1000,1))+" s.")
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-season3-episode3-1.0.0",
      "id":"ingredora-entre-partidas-t3e03-los-hermanos-flash",
      "title":"Entre Partidas — T3E3: Los Hermanos Flash","chapterNumber":3,"chapterTitle":"Los Hermanos Flash",
      "outputFileName":"ingredora-entre-partidas-t3e03-los-hermanos-flash.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card_start/1000,3),"revealAt":round(rounds[0]["start"],3),
      "rounds":rounds,"dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/season3-episode3/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season3-episode3/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "score":{"losHermanosFlash":53,"entrePartidas":54},
      "productionNotes":{
        "continuity":"Direct continuation of T3E2: 31-30 win against Los Etiquetadores; remains in lower bracket.",
        "venue":"Full Ingredora office exterior, enclosed lower-bracket stage, and the canonical T2E6 recording studio for the final gag.",
        "match":"Pepitos 16-14, Sonrisas 23-21, Tita 14-19; final 53-54.",
        "decisiveMemory":"Tomás recognizes Tita from his school recesses and remembers the lemon aroma; he enters aromatizante natural de limón privately. A brief warm memory insert shows only the wrapper and a school backpack.",
        "format":"Vertical MP4 720x1280 at 30 fps.",
        "audioClosing":"Only the original combined laughter-and-outro audio is used once at the end."
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({
      "schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"rounds":rounds,"dialogue":cues
    },ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T3E3_AUDIO_OK cues="+str(len(cues)))
    print("T3E3_ROUNDS="+json.dumps(rounds,ensure_ascii=False))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":asyncio.run(main())
