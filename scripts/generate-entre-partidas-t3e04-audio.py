#!/usr/bin/env python3
"""Generate free T3E4 dialogue, per-joke laughter, voice stems and timing package."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season3-episode4")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-t3e04-las-gemelas-del-sabor.v1.json")
ORIGINAL_AUDIO=Path("public/studio/audio/entre-partidas/season2-finale-09")
FPS=30
INTRO_SECONDS=3.6

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+22%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"+15%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+24%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"+15%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"+7%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"+16%","pitch":"+0Hz","volume":"+5%"},
    "mili":{"voice":"es-AR-ElenaNeural","rate":"+20%","pitch":"+3Hz","volume":"+6%"},
    "meli":{"voice":"es-UY-ValentinaNeural","rate":"+8%","pitch":"-2Hz","volume":"+5%"},
    "abuela":{"voice":"es-AR-ElenaNeural","rate":"-8%","pitch":"-4Hz","volume":"+4%"},
}

# id, speaker, line, zone, shot, eyeline, pause_after, laugh_after, round_number
# laugh_after: False, True (risa.mp3), or "outro" (risa-y-outro.mp3, final only).
RAW=[
("episode-card","mora","","intro","episode-card","group",3.6,False,None),
("01-bruno-entrenamiento","bruno","Entrenamiento a ciegas: Valentina tiene que reconocer los aromas sin mirar.","kitchen","kitchen-wide","valentina",.14,False,None),
("02-valentina-lista","valentina","Lista. Pasame el primer frasco.","kitchen","speaker","bruno",.12,False,None),
("03-bruno-primer-frasco","bruno","¿Qué es?","kitchen","speaker","valentina",.12,False,None),
("04-valentina-canela","valentina","Canela.","kitchen","speaker","bruno",.12,False,None),
("05-bruno-no","bruno","No. Olé otra vez.","kitchen","speaker","valentina",.12,False,None),
("06-valentina-pimenton","valentina","¿Pimentón?","kitchen","speaker","bruno",.12,False,None),
("07-tomas-asado","tomas","¿Asado?","kitchen","speaker","martina",.12,False,None),
("08-martina-asado","martina","¡Tomás, no le soples las respuestas!","kitchen","speaker","tomas",.18,True,None),
("09-ernesto-oregano","ernesto","Orégano.","kitchen","speaker","bruno",.12,False,None),
("10-bruno-como","bruno","¿Cómo lo supiste?","kitchen","speaker","ernesto",.12,False,None),
("11-ernesto-cocina","ernesto","Lo guardo en mi cocina.","kitchen","speaker","bruno",.12,False,None),
("12-martina-antes","martina","¿Y por qué no lo dijiste antes?","kitchen","speaker","ernesto",.12,False,None),
("13-ernesto-entrenando","ernesto","Porque están entrenando.","kitchen","speaker","martina",.18,False,None),
("14-valentina-limon","valentina","Limón.","kitchen","speaker","bruno",.12,False,None),
("15-bruno-bien","bruno","¡Bien! Ya reconoce los aromas.","kitchen","speaker","valentina",.12,False,None),
("16-valentina-abuela","valentina","Mi abuela me enseñó a distinguirlos.","kitchen","speaker","bruno",.14,False,None),
("17-ernesto-parecido","ernesto","No todo lo que huele parecido es lo mismo.","kitchen","speaker","valentina",.12,False,None),
("18-tomas-ingrediente","tomas","¡Este tiene demasiados ingredientes!","kitchen","speaker","group",.20,True,None),

("19-mora-welcome-1","mora","Bienvenidos a una nueva partida de la lower bracket.","arena","arena-wide","group",.12,False,None),
("19-mora-welcome-2","mora","Entre Partidas llega con dos victorias consecutivas.","arena","arena-wide","group",.12,False,None),
("19-mora-welcome-3","mora","Hoy se enfrenta a dos especialistas en aromas y sabores.","arena","arena-wide","group",.12,False,None),
("19-mora-welcome-4","mora","Ellas son Mili y Meli, Las Gemelas del Sabor.","arena","arena-wide","group",.16,False,None),
("20-mili-nota","mili","Cada ingrediente tiene una nota.","arena","speaker","meli",.12,False,None),
("21-meli-pista","meli","Y cada nota deja una pista.","arena","speaker","mili",.12,False,None),
("22-mili-historia","mili","Un aroma puede contar una historia...","arena","speaker","meli",.10,False,None),
("23-meli-exageras","meli","...si no la exagerás.","arena","speaker","mili",.18,True,None),
("24-mili-experiencia","mili","¡Es parte de la experiencia!","arena","speaker","meli",.12,False,None),
("25-tomas-siempre","tomas","¿Siempre hablan así?","arena","speaker","mili",.12,False,None),
("26-meli-no","meli","No.","arena","speaker","tomas",.10,False,None),
("27-mili-publico","mili","Solo cuando hay público.","arena","speaker","meli",.18,True,None),
("28-bruno-olfato","bruno","Bueno. Nosotros también tenemos olfato.","arena","speaker","group",.12,False,None),
("29-martina-memoria","martina","Y memoria.","arena","speaker","bruno",.12,False,None),
("30-tomas-hambre","tomas","Yo tengo hambre.","arena","speaker","ernesto",.12,False,None),
("31-ernesto-ayuda","ernesto","Eso también ayuda.","arena","speaker","tomas",.18,True,None),
("32-mora-reglas-1","mora","Tres productos, treinta segundos por ronda.","arena","speaker","group",.12,False,None),
("32-mora-reglas-2","mora","Las listas son privadas.","arena","speaker","group",.12,False,None),
("32-mora-reglas-3","mora","Cada ingrediente correcto suma un punto.","arena","speaker","group",.12,False,None),
("32-mora-reglas-4","mora","Gana el equipo que sume más puntos.","arena","speaker","group",.14,False,None),

("33-mora-pritty","mora","Primer producto: Pritty Limón, un litro y medio.","arena","match-screen","group",.12,False,1),
("34-mili-citrica","mili","Una nota cítrica, brillante...","arena","rival-station","meli",.10,False,1),
("35-meli-limon","meli","Limón.","arena","rival-station","mili",.10,False,1),
("38-bruno-uno","bruno","¡Una respuesta por vez!","arena","ep-station","valentina",.12,False,1),
("39-martina-ordenes","martina","¡Entonces dejá de dar tres órdenes!","arena","ep-station","bruno",.18,True,1),
("42-tomas-gaseosa","tomas","¿La gaseosa?","arena","ep-station","valentina",.10,False,1),
("43-valentina-producto","valentina","El producto ya lo sabemos.","arena","ep-station","tomas",.18,True,1),
("44-mora-five-pritty","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,1),
("45-mora-time-pritty","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("46-mora-score-pritty","mora","Las Gemelas del Sabor consiguen trece. Entre Partidas, once.","arena","speaker","group",.16,False,None),
("47-mili-lemon-alone","mili","El limón nunca está solo.","arena","speaker","meli",.10,False,None),
("48-meli-list","meli","En la lista, tampoco.","arena","speaker","mili",.18,True,None),
("49-bruno-near","bruno","Bueno. Dos puntos. Estamos cerca.","arena","speaker","group",.14,False,None),

("50-mora-saladix","mora","Segundo producto: Saladix Jamón, cien gramos.","arena","match-screen","group",.12,False,2),
("51-mili-salty","mili","Una nota salada, intensa...","arena","rival-station","meli",.10,False,2),
("52-meli-ham","meli","Jamón.","arena","rival-station","mili",.10,False,2),
("59-martina-look","martina","¡Mirame a mí, no a ellas!","arena","ep-station","tomas",.12,False,2),
("60-valentina-silence","valentina","Bruno, silencio.","arena","ep-station","bruno",.12,False,2),
("61-bruno-help","bruno","Estoy ayudando.","arena","ep-station","valentina",.10,False,2),
("62-valentina-exact","valentina","Exactamente.","arena","ep-station","bruno",.18,True,2),
("63-mora-five-saladix","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,2),
("64-mora-time-saladix","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("65-mora-score-saladix-1","mora","Las Gemelas del Sabor suman dieciséis; Entre Partidas, catorce.","arena","speaker","group",.12,False,None),
("66-mora-accumulated-1","mora","En el acumulado, veintinueve a veinticinco.","arena","speaker","group",.12,False,None),
("66-mora-accumulated-2","mora","Cuatro puntos de diferencia.","arena","speaker","group",.12,False,None),
("66-mora-accumulated-3","mora","Última ronda.","arena","speaker","group",.12,False,None),
("67-bruno-possible","bruno","Se puede.","arena","speaker","martina",.12,False,None),
("68-martina-focus","martina","Sí. Pero dejá que Valentina trabaje.","arena","speaker","bruno",.16,False,None),

("69-mora-havanna","mora","Último producto: Galletitas de Limón Havanna, seis unidades.","arena","match-screen","group",.14,False,3),
("70-mili-again-lemon","mili","Limón otra vez.","arena","rival-station","meli",.12,False,3),
("71-meli-not-same","meli","Pero no es la misma historia.","arena","rival-station","mili",.14,False,3),
("72-valentina-memory","valentina","Mi abuela me enseñó con las manos. Me acuerdo de su cocina.","arena","ep-station","group",.12,False,3),
("memory-grandma-kitchen","abuela","","kitchen","memory-kitchen","group",1.25,False,None),
("75-valentina-nina","valentina","¿Así, abu?","kitchen","memory-kitchen","abuela",.12,False,None),
("76-abuela-ralladura","abuela","Sí. Rallá solo la parte amarilla del limón.","kitchen","memory-kitchen","valentina",.12,False,None),
("76b-abuela-esencia","abuela","Después, una gotita de esencia y un toque de vainilla.","kitchen","memory-kitchen","valentina",.12,False,None),
("76c-valentina-nina","valentina","¡Ahora sí reconozco el aroma!","kitchen","memory-kitchen","abuela",.18,False,None),
("73-valentina-start","valentina","Ya sé por dónde empezar. Déjenme escribir.","arena","ep-station","group",.14,False,3),
("81-mora-five-havanna","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,3),
("82-mora-time-havanna","mora","¡Tiempo!","arena","speaker","group",.12,False,None),
("77-mili-natural","mili","¿Natural?","arena","rival-station","meli",.10,False,None),
("78-meli-revisa","meli","Revisá.","arena","rival-station","mili",.10,False,None),
("79-mili-revisando","mili","Estoy revisando.","arena","rival-station","meli",.10,False,None),
("80-meli-poesia","meli","Te estás acordando de la poesía otra vez.","arena","rival-station","mili",.18,True,None),
("83-mora-gemelas-score","mora","Las Gemelas del Sabor: trece.","arena","speaker","group",.12,False,None),
("84-mora-entre-score","mora","Entre Partidas: dieciocho.","arena","speaker","group",.14,False,None),
("mora-result-final-1","mora","Entre Partidas gana cuarenta y tres a cuarenta y dos.","arena","speaker","group",.12,False,None),
("mora-result-final-2","mora","Es la tercera victoria consecutiva en la lower bracket.","arena","speaker","group",.20,False,None),
("85-bruno-valentina","bruno","¡Valentina! ¡La diste vuelta!","arena","speaker","valentina",.12,False,None),
("86-valentina-grandma","valentina","Me acordé de mi abuela.","arena","speaker","bruno",.12,False,None),
("87-tomas-kitchen","tomas","¡La cocina ganó el torneo!","arena","speaker","valentina",.12,False,None),
("88-martina-no","martina","No. Valentina ganó la partida.","arena","speaker","tomas",.12,False,None),
("89-ernesto-recipe","ernesto","Con una buena receta.","arena","speaker","group",.14,False,None),
("90-mili-not-flavor","mili","No ganaron por sabor.","arena","speaker","valentina",.12,False,None),
("91-meli-memory","meli","Ganaron por memoria.","arena","speaker","mili",.12,False,None),
("92-mili-worse","mili","Peor todavía.","arena","speaker","meli",.18,True,None),
("93-valentina-worse","valentina","¿Peor?","arena","speaker","mili",.10,False,None),
("94-meli-train-memories","meli","Ahora vamos a tener que entrenar recuerdos.","arena","speaker","valentina",.18,True,None),

("95-studio-valentina-call","valentina","¡Abu! ¡Ganamos! ¡Me acordé de cómo cocinábamos juntas!","studio","speaker","group",.14,False,None),
("96-abuela-tupper","abuela","¡Qué alegría! ¿Y devolviste el tupper?","studio","speaker","valentina",.16,False,None),
("97-ernesto-one","ernesto","Yo traje uno.","studio","speaker","bruno",.12,False,None),
("98-bruno-why","bruno","¿Por qué tenés un tupper?","studio","speaker","ernesto",.12,False,None),
("99-ernesto-leftovers","ernesto","Por si había sobras.","studio","speaker","bruno",.12,False,None),
("100-tomas-not-eaten","tomas","¡Todavía no comimos!","studio","speaker","ernesto",.12,False,None),
("101-ernesto-clean","ernesto","Por eso está limpio.","studio","speaker","tomas",.18,True,None),
("102-valentina-take","valentina","Abu, creo que Ernesto te lo lleva.","studio","speaker","group",.12,False,None),
("103-ernesto-where","ernesto","¿En qué barrio vivís?","studio","speaker","valentina",.12,False,None),
("104-bruno-not-invite","bruno","¡No te invitó a comer!","studio","speaker","ernesto",.12,False,None),
("105-ernesto-returning","ernesto","Estoy devolviendo un tupper.","studio","speaker","bruno",.16,"outro",None),
]

ROUND_SPEC={
    1:{"productId":"pritty-limon-15l-ar","productName":"Pritty Limón · 1,5 L","rivalPoints":13,"teamPoints":11,"endCue":"44-mora-five-pritty","durationSeconds":30},
    2:{"productId":"saladix-jamon-ar-100g","productName":"Saladix Jamón · 100 g","rivalPoints":16,"teamPoints":14,"endCue":"63-mora-five-saladix","durationSeconds":30},
    3:{"productId":"havanna-galletitas-limon-6u-ar","productName":"Galletitas de Limón Havanna · 6 unidades","rivalPoints":13,"teamPoints":18,"endCue":"81-mora-five-havanna","durationSeconds":30},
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
    intro_path=AUDIO_DIR/"chapter-intro.wav"
    laugh_path=ORIGINAL_AUDIO/"risa.mp3"
    outro_path=ORIGINAL_AUDIO/"risa-y-outro.mp3"
    for required in (intro_path,laugh_path,outro_path):
        if not required.is_file() or required.stat().st_size<100:raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(laugh_path)<300 or duration_ms(outro_path)<1000:
        raise RuntimeError("Los archivos originales de risa y risa/outro no son válidos.")

    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2).apply_gain(-2.5)
    final_outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    buzzer=Sine(180).to_audio_segment(duration=360).set_frame_rate(48000).set_channels(2).apply_gain(-17).fade_in(8).fade_out(160)
    correct=Sine(880).to_audio_segment(duration=120).set_frame_rate(48000).set_channels(2).apply_gain(-22).fade_out(80)

    cues=[];voice_clips=[];effects=[];cursor=0;round_starts={};round_deadlines={}
    for item in RAW:
        ident,speaker,line,zone,shot,look,pause,laugh_after,round_number=item
        if round_number is not None and round_number not in round_starts:
            round_starts[round_number]=cursor
            round_deadlines[round_number]=cursor+ROUND_SPEC[round_number]["durationSeconds"]*1000
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            scheduled=round_deadlines[round_number]-5000
            if cursor>scheduled+200:
                raise RuntimeError("Los diálogos de la ronda "+str(round_number)+" se pasan de la marca de últimos cinco segundos: cursor="+str(cursor)+" ms, marca="+str(scheduled)+" ms, exceso="+str(cursor-scheduled)+" ms.")
            cursor=max(cursor,scheduled)

        if not line.strip():
            start=cursor;end=start+round(float(pause)*1000)
            cues.append({"id":ident,"speaker":speaker,"text":"","zone":zone,"shot":shot,"look":look,
                         "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False})
            cursor=end
            continue

        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cue={"id":ident,"speaker":speaker,"text":line,"zone":zone,"shot":shot,"look":look,
             "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False}
        if round_number is not None:cue["round"]=round_number
        cues.append(cue);voice_clips.append((speaker,clip,start,ident))
        cursor=end+round(min(pause,.08)*1000)

        if laugh_after is True:
            effect_start=cursor+90
            effects.append({"id":"laugh-"+ident,"asset":"risa.mp3","start":round(effect_start/1000,3),
                            "end":round((effect_start+len(laugh))/1000,3),"purpose":"after-joke"})
            cursor=effect_start+len(laugh)+220
        elif laugh_after=="outro":
            outro_start=cursor+80
            effects.append({"id":"final-laugh-outro","asset":"risa-y-outro.mp3","start":round(outro_start/1000,3),
                            "end":round((outro_start+len(final_outro))/1000,3),"purpose":"final-joke-and-outro"})
            cursor=outro_start+len(final_outro)
            final_outro_start=outro_start
            final_outro_end=outro_start+len(final_outro)

        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            cursor=max(cursor,round_deadlines[round_number])

    rounds=[];rival_total=0;team_total=0
    for index,spec in ROUND_SPEC.items():
        if index not in round_starts:raise RuntimeError("Falta el comienzo de ronda "+str(index))
        rival_total+=spec["rivalPoints"];team_total+=spec["teamPoints"]
        if rival_total!=[13,29,42][index-1] or team_total!=[11,25,43][index-1]:
            raise RuntimeError("Los parciales de T3E4 no coinciden con la biblia.")
        rounds.append({
            "roundIndex":index,"productId":spec["productId"],"productName":spec["productName"],
            "start":round(round_starts[index]/1000,3),"end":round(round_deadlines[index]/1000,3),
            "rivalPoints":spec["rivalPoints"],"teamPoints":spec["teamPoints"],
            "rivalTotal":rival_total,"teamTotal":team_total
        })

    if "final_outro_start" not in locals():raise RuntimeError("No se programó el archivo final risa-y-outro.mp3.")
    if len([fx for fx in effects if fx["asset"]=="risa.mp3"])<10:
        raise RuntimeError("Faltan risas individuales después de los chistes.")
    end_card_start=max(final_outro_start,final_outro_end-2700)
    frame_ms=1000/FPS
    total=math.ceil((final_outro_end+350)/frame_ms)*frame_ms
    total=round(total)

    cues.append({
        "id":"studio-outro","speaker":"bruno","text":"","zone":"studio","shot":"studio-wide","look":"group",
        "start":round(final_outro_start/1000,3),"end":round(final_outro_end/1000,3),"laugh":False
    })
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start,ident in voice_clips:
        master=master.overlay(clip,position=start)
        stems[speaker]=stems[speaker].overlay(clip,position=start)
    for fx in effects:
        clip=laugh if fx["asset"]=="risa.mp3" else final_outro
        start=round(float(fx["start"])*1000)
        master=master.overlay(clip,position=start)
    for round_item in rounds:
        master=master.overlay(buzzer,position=round(round_item["end"]*1000))
        master=master.overlay(correct,position=round(round_item["end"]*1000)+430)

    voice_track=AUDIO_DIR/"voice-track.mp3"
    master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True);stem_urls={}
    for speaker,stem in stems.items():
        stem_path=stem_dir/(speaker+".mp3");stem.export(stem_path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/season3-episode4/stems/"+speaker+".mp3"

    if total/1000>360:raise RuntimeError("T3E4 supera el límite de render de 360 s: "+str(round(total/1000,1))+" s.")
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-season3-episode4-1.0.0",
      "id":"ingredora-entre-partidas-t3e04-las-gemelas-del-sabor",
      "title":"Entre Partidas — T3E4: Las Gemelas del Sabor","chapterNumber":4,"chapterTitle":"Las Gemelas del Sabor",
      "outputFileName":"ingredora-entre-partidas-t3e04-las-gemelas-del-sabor.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card_start/1000,3),"revealAt":round(rounds[0]["start"],3),
      "rounds":rounds,"dialogue":cues,"soundEffects":effects,
      "voiceoverUrl":"studio/audio/entre-partidas/season3-episode4/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season3-episode4/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "score":{"lasGemelasDelSabor":42,"entrePartidas":43},
      "productionNotes":{
        "continuity":"Direct continuation of T3E3: Entre Partidas won 54-53 and remains in lower bracket.",
        "venue":"Ingredora office exterior, lower-bracket arena, sunny brutalist loft kitchen, grandmother memory insert and canonical recording studio.",
        "match":"Pritty Limón 13-11, Saladix Jamón 16-14, Galletitas de Limón Havanna 13-18; final 42-43.",
        "decisiveMemory":"Valentina remembers her grandmother teaching her to distinguish lemon zest, lemon essence and vanilla while baking. She types the private answers herself.",
        "laughPolicy":"Every comic punchline is followed by original risa.mp3. The final tupper punchline is followed only by original risa-y-outro.mp3, which carries the final laugh and outro.",
        "originalLaughAsset":"studio/audio/entre-partidas/season2-finale-09/risa.mp3",
        "originalFinalLaughOutroAsset":"studio/audio/entre-partidas/season2-finale-09/risa-y-outro.mp3",
        "format":"Vertical MP4 720x1280 at 30 fps.",
        "budget":"USD 0"
      }
    }
    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(json.dumps({
      "schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"rounds":rounds,"dialogue":cues,"soundEffects":effects
    },ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T3E4_AUDIO_OK cues="+str(len(cues))+" individual_laughs="+str(len([fx for fx in effects if fx["asset"]=="risa.mp3"])))
    print("T3E4_ROUNDS="+json.dumps(rounds,ensure_ascii=False))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))
    print("FINAL_OUTRO_SECONDS="+str(round((final_outro_end-final_outro_start)/1000,2)))

if __name__=="__main__":asyncio.run(main())
