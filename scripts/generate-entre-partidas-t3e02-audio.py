#!/usr/bin/env python3
"""Generate free dialogue, laughter, voice stems and timing data for Entre Partidas T3E2."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season3-episode2")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-t3e02-los-etiquetadores.v1.json")
FPS=30
START_MS=0
INTRO_SECONDS=3.15

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+22%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"+15%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+24%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"+15%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"+7%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"+16%","pitch":"+0Hz","volume":"+5%"},
    "ines":{"voice":"es-MX-DaliaNeural","rate":"+12%","pitch":"+0Hz","volume":"+5%"},
    "ramiro":{"voice":"es-MX-JorgeNeural","rate":"+10%","pitch":"-2Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh_after, round_number
RAW=[
("01-bruno-que-haces","bruno","¿Qué estás haciendo?","home","home-speaker","martina",.12,False,None),
("02-martina-estudiando","martina","Estudiando.","home","home-speaker","bruno",.15,False,None),
("03-bruno-todo-eso","bruno","¿Todo eso?","home","home-speaker","martina",.12,False,None),
("04-martina-si","martina","Sí.","home","home-speaker","bruno",.16,False,None),
("05-bruno-comer","bruno","¿Te vas a comer todo?","home","home-speaker","martina",.12,False,None),
("06-martina-leer","martina","No, Bruno. Lo voy a leer.","home","home-speaker","bruno",.15,True,None),
("07-tomas-examen","tomas","¿Y después nos tomás examen?","home","home-speaker","martina",.12,False,None),
("08-martina-tranquila","martina","No. Después me dejan leer tranquila.","home","home-speaker","tomas",.15,True,None),
("09-bruno-preparados","bruno","Bueno. Esta vez vamos a llegar preparados.","home","home-speaker","martina",.14,False,None),
("10-martina-atencion","martina","Esta vez vamos a prestar atención.","home","home-speaker","bruno",.18,False,None),
("episode-card","mora","","home","episode-card","group",2.6,False,None),

("11-mora-lower","mora","Bienvenidos a la lower bracket. Una derrota más y quedan eliminados.","arena","arena-wide","group",.12,False,None),
("12-bruno-recordar","bruno","Gracias por recordarlo.","arena","speaker","mora",.16,True,None),
("13-mora-dupla","mora","Hoy se enfrentan a Los Etiquetadores: Inés y Ramiro.","arena","speaker","group",.14,False,None),
("14-ines-letra","ines","No hace falta levantar la voz. Tenemos buena memoria para los ingredientes.","arena","speaker","bruno",.12,False,None),
("15-ramiro-orden","ramiro","Siempre que se recuerden completos. Y en orden.","arena","speaker","ines",.17,False,None),
("16-tomas-letra","tomas","¿También leen la letra chica?","arena","speaker","ines",.12,False,None),
("17-ines-unica","ines","Es la única que importa.","arena","speaker","tomas",.14,False,None),
("18-ramiro-titulos","ramiro","Lo importante es acordarse hasta del último ingrediente.","arena","speaker","ines",.14,False,None),
("19-bruno-perdiendo","bruno","Ya empezamos perdiendo.","arena","speaker","ramiro",.20,True,None),
("20-martina-veremos","martina","Veremos cuánto recuerdan cuando aparezca el producto.","arena","speaker","ines",.16,False,None),
("21-ines-esperamos","ines","Eso esperamos.","arena","speaker","martina",.18,False,None),

("22-mora-reglas","mora","Tres productos, treinta segundos por ronda. Las listas son privadas. Gana quien reúna más ingredientes correctos.","arena","speaker","group",.14,False,None),
("23-ramiro-clara","ramiro","Una regla clara. Así debe ser.","arena","speaker","mora",.14,False,None),
("24-tomas-palabra","tomas","¿Y si no nos acordamos de un ingrediente?","arena","speaker","ines",.12,False,None),
("25-ines-leer","ines","Se piensa. O se adivina con criterio.","arena","speaker","tomas",.14,False,None),
("26-martina-empecemos","martina","Empecemos.","arena","speaker","group",.18,False,None),

("27-mora-mantecol","mora","Primer producto: Mantecol Clásico.","arena","match-screen","group",.12,False,1),
("28-bruno-uno","bruno","Esta vez, de a uno.","arena","ep-station","group",.14,False,1),
("29-tomas-turno","tomas","Estoy esperando mi turno.","arena","ep-station","bruno",.12,False,1),
("30-valentina-igual","valentina","Estás hablando igual.","arena","ep-station","tomas",.16,False,1),
("31-martina-pensar","martina","Déjenme pensar.","arena","ep-station","group",.18,False,1),
("32-mora-cinco-mantecol","mora","¡Últimos cinco segundos!","arena","ep-station","group",.18,False,1),
("33-mora-tiempo-mantecol","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("34-ramiro-nueve","ramiro","Nueve aciertos.","arena","rival-station","group",.12,False,None),
("35-martina-ocho","martina","Ocho.","arena","speaker","ramiro",.12,False,None),
("36-mora-parcial-uno","mora","Los Etiquetadores ganan la primera ronda, nueve a ocho.","arena","speaker","group",.16,False,None),
("37-ines-diferencia","ines","Una respuesta menos. Es una diferencia pequeña.","arena","speaker","martina",.14,False,None),
("38-bruno-por-ahora","bruno","Por ahora.","arena","speaker","ines",.18,False,None),

("39-mora-milka","mora","Segundo producto: Chocolate Milka con Leche.","arena","match-screen","group",.12,False,2),
("40-ramiro-orden","ramiro","Vamos en orden.","arena","rival-station","ines",.12,False,2),
("41-ernesto-discutir","ernesto","¿Ya terminaron de discutir?","arena","ep-station","group",.13,False,2),
("42-valentina-pensando","valentina","Estamos pensando.","arena","ep-station","ernesto",.12,False,2),
("43-ernesto-otra","ernesto","Ah, pensé que era otra cosa.","arena","ep-station","valentina",.18,True,2),
("44-tomas-idea","tomas","Yo tengo una idea.","arena","ep-station","martina",.12,False,2),
("45-martina-guardala","martina","Guardala para cuando te la pida.","arena","ep-station","tomas",.15,False,2),
("46-bruno-mejor","bruno","Estamos mejor que la ronda anterior.","arena","ep-station","martina",.12,False,2),
("47-martina-no-hables","martina","No me hables mientras cuento.","arena","ep-station","bruno",.14,False,2),
("48-mora-cinco-milka","mora","¡Últimos cinco segundos!","arena","ep-station","group",.22,False,2),
("49-mora-tiempo-milka","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("50-ramiro-diez","ramiro","Diez.","arena","rival-station","group",.12,False,None),
("51-martina-nueve","martina","Nueve.","arena","speaker","ramiro",.12,False,None),
("52-mora-parcial-dos","mora","Los Etiquetadores ganan la segunda ronda, diez a nueve. El acumulado es diecinueve a diecisiete.","arena","speaker","group",.16,False,None),
("53-bruno-recuperar","bruno","Dos puntos. Se pueden recuperar.","arena","speaker","martina",.12,False,None),
("54-martina-no-hablando","martina","Sí. Pero no hablando.","arena","speaker","bruno",.18,False,None),

("55-mora-cindor","mora","Último producto: Cindor Chocolatada Original.","arena","match-screen","group",.14,False,3),
("56-ines-clara","ines","La letra está clara.","arena","rival-station","ramiro",.12,False,3),
("57-ramiro-apuro","ramiro","No te apures.","arena","rival-station","ines",.12,False,3),
("58-bruno-no-interrumpo","bruno","No te voy a interrumpir.","arena","ep-station","martina",.14,False,3),
("59-martina-ya-esta","martina","Ya está.","arena","ep-station","bruno",.10,False,3),
("memory-flash","martina","","memory","memory-detail","group",1.45,False,3),
("60-mora-cinco-cindor","mora","¡Últimos cinco segundos!","arena","ep-station","group",.2,False,3),
("61-mora-tiempo-cindor","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("62-ramiro-once","ramiro","Once.","arena","rival-station","group",.12,False,None),
("63-martina-catorce","martina","Catorce.","arena","speaker","ramiro",.20,False,None),
("64-mora-final-parcial","mora","Los Etiquetadores, once. Entre Partidas, catorce.","arena","speaker","group",.18,False,None),

("65-bruno-asi-se-juega","bruno","¡Eso! ¡Así se juega!","arena","speaker","martina",.12,True,None),
("66-martina-no-grites","martina","No grites. Todavía estamos dentro del lugar.","arena","speaker","bruno",.16,True,None),
("67-ines-como","ines","¿Cómo supiste todos los ingredientes?","arena","speaker","martina",.14,False,None),
("68-martina-ya-visto","martina","Los había visto en el supermercado, hace meses.","arena","speaker","ines",.18,False,None),
("69-ines-una-vez","ines","¿Una vez?","arena","speaker","martina",.12,False,None),
("70-martina-super","martina","Me quedó la lista en la memoria. No sabía que me iba a servir acá.","arena","speaker","ines",.16,False,None),
("71-ines-peor","ines","Eso es peor.","arena","speaker","martina",.22,True,None),
("72-ramiro-una","ramiro","Perdimos por una respuesta.","arena","speaker","ines",.12,False,None),
("73-ines-no-vimos","ines","Una respuesta que no vimos venir.","arena","speaker","ramiro",.16,False,None),
("74-mora-sobreviven","mora","Entre Partidas gana treinta y uno a treinta. Sobreviven en la lower bracket.","arena","speaker","group",.18,False,None),
("75-tomas-seguimos","tomas","¿Eso significa que seguimos?","arena","speaker","mora",.12,False,None),
("76-valentina-si","valentina","Sí, Tomás. Seguimos.","arena","speaker","tomas",.14,False,None),
("77-bruno-proxima","bruno","La próxima la ganamos con más diferencia.","arena","speaker","martina",.14,False,None),
("78-martina-leemos","martina","La próxima entrenamos la memoria.","arena","speaker","bruno",.20,False,None),

("79-postcredit-bruno","bruno","¿Y ahora qué vas a hacer con esa memoria?","home","home-speaker","martina",.14,False,None),
("80-postcredit-martina","martina","Buscar dónde dejé el celular.","home","home-speaker","bruno",.14,False,None),
("81-postcredit-bruno","bruno","Lo tenés en la mano.","home","home-speaker","martina",.14,False,None),
("82-postcredit-martina","martina","Entonces funciona por productos, no por objetos.","home","home-speaker","bruno",.28,True,None),
]
ROUND_SPEC={
  1:{"productId":"mantecol-clasico-111g","productName":"Mantecol Clásico","rivalPoints":9,"teamPoints":8,"endCue":"32-mora-cinco-mantecol","durationSeconds":30},
  2:{"productId":"milka-chocolate-leche-55g-ar","productName":"Chocolate Milka con Leche","rivalPoints":10,"teamPoints":9,"endCue":"48-mora-cinco-milka","durationSeconds":30},
  3:{"productId":"cindor-chocolatada-original-1l-ar","productName":"Cindor Chocolatada Original","rivalPoints":11,"teamPoints":14,"endCue":"60-mora-cinco-cindor","durationSeconds":30},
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
    intro_path=AUDIO_DIR/"chapter-intro.wav";laugh_path=AUDIO_DIR/"risa.mp3";outro_path=AUDIO_DIR/"risa-y-outro.mp3"
    for required in (intro_path,laugh_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(laugh_path)<350 or duration_ms(outro_path)<1000:raise RuntimeError("Risa/outro original no válido.")
    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2).fade_in(35).fade_out(180).apply_gain(-5)
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    buzzer=Sine(180).to_audio_segment(duration=360).set_frame_rate(48000).set_channels(2).apply_gain(-17).fade_in(8).fade_out(160)
    correct=Sine(880).to_audio_segment(duration=120).set_frame_rate(48000).set_channels(2).apply_gain(-22).fade_out(80)
    cues=[];clips=[];cursor=START_MS;round_starts={};round_deadlines={}
    for item in RAW:
        ident,speaker,line,zone,shot,look,pause,laugh_after,round_number=item
        if not line.strip():
            start=cursor;end=start+round(float(pause)*1000)
            cues.append({"id":ident,"speaker":speaker,"text":"","zone":zone,"shot":shot,"look":look,
                         "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False})
            cursor=end;continue
        if round_number is not None and round_number not in round_starts:
            round_starts[round_number]=cursor
            round_deadlines[round_number]=cursor+ROUND_SPEC[round_number]["durationSeconds"]*1000
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            cursor=max(cursor,round_starts[round_number]+(ROUND_SPEC[round_number]["durationSeconds"]-5)*1000)
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cue={"id":ident,"speaker":speaker,"text":line,"zone":zone,"shot":shot,"look":look,
             "start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)}
        if round_number is not None:cue["round"]=round_number
        cues.append(cue);clips.append((speaker,clip,start,laugh_after,ident))
        cursor=end+(45+len(laugh)+55 if laugh_after else 0)+round(min(pause,.07)*1000)
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            cursor=max(cursor,round_deadlines[round_number])
    rounds=[];rival_total=0;team_total=0
    for index,spec in ROUND_SPEC.items():
        round_cues=[cue for cue in cues if cue.get("round")==index]
        if not round_cues:raise RuntimeError("No hay diálogos para la ronda "+str(index))
        rival_total+=spec["rivalPoints"];team_total+=spec["teamPoints"]
        end_cue=next((cue for cue in cues if cue["id"]==spec["endCue"]),None)
        if end_cue is None:raise RuntimeError("No se encontró el cierre de ronda "+str(index))
        rounds.append({
            "roundIndex":index,"productId":spec["productId"],"productName":spec["productName"],
            "start":round(round_starts[index]/1000,3),"end":round(round_deadlines[index]/1000,3),
            "rivalPoints":spec["rivalPoints"],"teamPoints":spec["teamPoints"],
            "rivalTotal":rival_total,"teamTotal":team_total
        })
    title_cue=next(c for c in cues if c["id"]=="episode-card")
    last_voice_end=round(cues[-1]["end"]*1000)
    last_cue_has_laugh=bool(clips[-1][3])
    last_laugh_end=last_voice_end+(80+len(laugh) if last_cue_has_laugh else 0)
    outro_start=last_laugh_end+260
    end_card_start=outro_start+560
    total=math.ceil((max(outro_start+len(outro)+600,end_card_start+3000))/(1000/FPS))*(1000/FPS)
    total=round(total)
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    card_music=intro[:round(2.35*1000)].fade_out(350).apply_gain(-3)
    master=master.overlay(card_music,position=round(title_cue["start"]*1000))
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start,laugh_after,ident in clips:
        master=master.overlay(clip,position=start);stems[speaker]=stems[speaker].overlay(clip,position=start)
        if laugh_after:master=master.overlay(laugh,position=start+len(clip)+80)
    for round_item in rounds:master=master.overlay(buzzer,position=round(round_item["end"]*1000))
    for round_item in rounds:master=master.overlay(correct,position=round(round_item["end"]*1000)+430)
    master=master.overlay(outro,position=outro_start)
    voice_track=AUDIO_DIR/"voice-track.mp3";master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True);stem_urls={}
    for speaker,stem in stems.items():
        stem_path=stem_dir/(speaker+".mp3");stem.export(stem_path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/season3-episode2/stems/"+speaker+".mp3"
    if total/1000>360:raise RuntimeError("T3E2 supera el límite de render de 360 s: "+str(round(total/1000,1))+" s.")
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-season3-episode2-1.0.0",
      "id":"ingredora-entre-partidas-t3e02-los-etiquetadores",
      "title":"Entre Partidas — T3E2: Los Etiquetadores","chapterNumber":2,"chapterTitle":"Los Etiquetadores",
      "outputFileName":"ingredora-entre-partidas-t3e02-los-etiquetadores.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card_start/1000,3),"revealAt":round(rounds[0]["start"],3),
      "rounds":rounds,"dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/season3-episode2/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season3-episode2/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "score":{"losEtiquetadores":30,"entrePartidas":31},
      "productionNotes":{
        "continuity":"Direct continuation of T3E1: 31-7 defeat against Modo Pro; lower bracket.",
        "venue":"Martina's warm kitchen, a smaller but premium lower-bracket stage, and a brief supermarket memory.",
        "match":"Mantecol 9-8, Milka 10-9, Cindor 11-14; final 30-31.",
        "decisiveMemory":"Martina recognizes carragenina from a Cindor label she read months earlier; no ingredient is shouted during the private round.",
        "format":"Vertical MP4 720x1280 at 30 fps.",
        "budget":"USD 0; free Edge TTS and open-source tooling."
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({
      "schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"rounds":rounds,"dialogue":cues
    },ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T3E2_AUDIO_OK cues="+str(len(cues)))
    print("T3E2_ROUNDS="+json.dumps(rounds,ensure_ascii=False))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":asyncio.run(main())
