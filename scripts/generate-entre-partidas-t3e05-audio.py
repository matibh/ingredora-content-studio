#!/usr/bin/env python3
"""Generate free T3E5 dialogue, per-joke laughter, voice stems and timing package."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season3-episode5")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-t3e05-los-del-deposito.v1.json")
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
    "cata":{"voice":"es-AR-ElenaNeural","rate":"+10%","pitch":"-3Hz","volume":"+5%"},
    "pipo":{"voice":"es-UY-MateoNeural","rate":"+18%","pitch":"+3Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause_after, laugh_after, round_number
# laugh_after: False, True (risa.mp3), or "outro" (risa-y-outro.mp3, final only).
RAW=[
# Opening card: the original chapter music starts at the first frame.
("episode-card","mora","","intro","episode-card","group",3.6,False,None),

# Cold open from inside the office, looking out through the glass door.
("01-tomas-door","tomas","¿Está cerrada?","studio","office-door-back","bruno",.08,False,None),
("02-bruno-door","bruno","No, empujá. Es de vidrio.","studio","office-door-back","tomas",.08,False,None),
("03-tomas-push","tomas","Ya empujé.","studio","office-door-back","bruno",.08,False,None),
("04-mora-door","mora","¡Para el otro lado, Tomás!","studio","office-door-back","group",.10,False,None),
("05-tomas-realize","tomas","Ah... yo estaba tirando.","studio","office-door-back","mora",.16,True,None),
("06-ernesto-food","ernesto","¿Y adentro hay algo para comer?","studio","office-door-back","mora",.10,False,None),
("07-mora-boxes","mora","Hay cajas, Ernesto.","studio","office-door-back","ernesto",.16,True,None),
("12-building-exterior","mora","","intro","building-exterior","group",1.75,False,None),

# Welcome and opposing team introduction.
("13-mora-welcome-1","mora","Bienvenidos a una nueva partida de la lower bracket.","arena","arena-wide","group",.12,False,None),
("14-mora-welcome-2","mora","Entre Partidas llega con tres victorias consecutivas.","arena","arena-wide","group",.12,False,None),
("15-mora-welcome-3","mora","Hoy se enfrenta a dos especialistas en presentaciones, tamaños y versiones antiguas.","arena","arena-wide","group",.12,False,None),
("16-mora-rivals","mora","Ellos son Cata y Pipo: Los del Depósito.","arena","arena-wide","group",.12,False,None),
("17-cata-records","cata","Tenemos registrado cada tamaño, cada envase y cada cambio.","arena","speaker","mora",.12,False,None),
("18-pipo-old","pipo","Hasta los que ya casi no se ven.","arena","speaker","cata",.16,True,None),
("19-cata-name","cata","Y los que cambiaron de nombre.","arena","speaker","pipo",.12,False,None),
("20-pipo-wait","pipo","Esperamos que vuelvan.","arena","speaker","cata",.16,True,None),
("21-tomas-why","tomas","¿Y qué hacen con todo eso?","arena","speaker","pipo",.10,False,None),
("22-pipo-museum","pipo","Los cuidamos. Son piezas de museo.","arena","speaker","tomas",.12,False,None),
("23-martina-museum","martina","No son piezas de museo. Son productos.","arena","speaker","pipo",.16,True,None),
("24-mora-rules-1","mora","Tres productos, treinta segundos por ronda.","arena","speaker","group",.12,False,None),
("25-mora-rules-2","mora","Una computadora por equipo. Las listas son privadas.","arena","speaker","group",.12,False,None),
("26-mora-rules-3","mora","Cada ingrediente correcto suma un punto.","arena","speaker","group",.12,False,None),
("27-mora-rules-4","mora","Gana quien reúna más ingredientes correctos.","arena","speaker","group",.12,False,None),
("28-bruno-promise","bruno","Esta vez vamos a mirar el producto antes de responder.","arena","speaker","group",.10,False,None),
("29-tomas-look","tomas","¿Eso no era lo que hacíamos?","arena","speaker","bruno",.10,False,None),
("30-martina-always","martina","No siempre.","arena","speaker","tomas",.16,True,None),

# Round 1 — Chocolino Cacao en Polvo, 180 g. Score: 8–9.
("31-mora-chocolino","mora","Primer producto: Chocolino, cacao en polvo, ciento ochenta gramos.","arena","match-screen","group",.12,False,1),
("32-pipo-yellow","pipo","¡Ese amarillo lo conozco desde siempre!","arena","rival-station","cata",.10,False,1),
("33-cata-current","cata","La presentación cambió. El envase también importa.","arena","rival-station","pipo",.10,False,1),
("34-bruno-version","bruno","Primero la versión. Después la lista.","arena","ep-station","martina",.10,False,1),
("38-tomas-cocoa","tomas","¿Las chispitas cuentan como ingrediente?","arena","ep-station","bruno",.14,True,1),
("40-mora-five-chocolino","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,1),
("41-mora-time-chocolino","mora","¡Tiempo!","arena","speaker","group",.10,False,None),
("42-mora-score-chocolino","mora","Los del Depósito consiguen ocho. Entre Partidas, nueve.","arena","speaker","group",.14,False,None),
("43-pipo-one-point","pipo","¡Nos ganó una vitamina!","arena","speaker","cata",.14,True,None),
("44-cata-correction","cata","Nos ganó más de una.","arena","speaker","pipo",.12,False,None),

# Round 2 — Maná Bañada, 23 g. Score: 18–15.
("45-mora-mana","mora","Segundo producto: Maná Bañada, veintitrés gramos.","arena","match-screen","group",.12,False,2),
("46-cata-single","cata","Una sola galletita, pero una lista larga.","arena","rival-station","pipo",.10,False,2),
("47-pipo-wrapper","pipo","¡La chiquita! Esa no falla.","arena","rival-station","cata",.16,True,2),
("48-tomas-twentyone","tomas","¿Veintiún ingredientes?","arena","ep-station","bruno",.12,False,2),
("49-ernesto-small","ernesto","Lo chico también tiene historia.","arena","ep-station","tomas",.14,False,2),
("50-bruno-alarm","bruno","No me asusten.","arena","ep-station","ernesto",.16,True,2),
("54-mora-five-mana","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,2),
("55-mora-time-mana","mora","¡Tiempo!","arena","speaker","group",.10,False,None),
("56-mora-score-mana","mora","Los del Depósito suman dieciocho. Entre Partidas, quince.","arena","speaker","group",.14,False,None),
("57-mora-partial","mora","En el acumulado: veintiséis a veinticuatro.","arena","speaker","group",.12,False,None),
("58-tomas-near","tomas","Dos puntos. Estamos cerca.","arena","speaker","group",.12,False,None),
("59-ernesto-food-2","ernesto","¿Cerca del comedor?","arena","speaker","tomas",.16,True,None),

# Round 3 — Heinz Tomato Ketchup 397 g, classic bottle. Score: 6–9.
("60-mora-heinz","mora","Último producto: Heinz Tomato, botella de trescientos noventa y siete gramos.","arena","match-screen","group",.10,False,3),
("61-bruno-memory","bruno","¡Pará! ¿Se acuerdan de los panchos?","arena","ep-station","group",.08,False,3),
("62-martina-memory","martina","Sí. Ese día usamos este Heinz.","plaza","plaza-flashback","group",.08,False,3),
("63-tomas-memory","tomas","¡Estaba justo en el medio de la mesa!","plaza","plaza-flashback","group",.08,False,3),
("64-valentina-memory","valentina","Tenía ese gusto a hierbas aromáticas.","plaza","plaza-flashback","group",.08,False,3),
("65-ernesto-memory","ernesto","Tomillo y romero. Me acuerdo.","plaza","plaza-flashback","group",.08,False,3),
("66-bruno-answer","bruno","¡Esos dos! ¡Pongámoslos!","arena","ep-station","group",.08,False,3),


("69-mora-five-heinz","mora","¡Últimos cinco segundos!","arena","ep-station","group",.10,False,3),
("70-mora-time-heinz","mora","¡Tiempo!","arena","team-celebration","group",.10,False,None),
("71-mora-score-heinz-1","mora","Los del Depósito consiguen seis.","arena","team-celebration","group",.10,False,None),
("72-mora-score-heinz-2","mora","Entre Partidas consigue nueve.","arena","team-celebration","group",.12,False,None),
("result-final-1","mora","Entre Partidas gana treinta y tres a treinta y dos.","arena","team-celebration","group",.12,False,None),
("result-final-2","mora","Es la cuarta victoria consecutiva en la lower bracket.","arena","team-celebration","group",.14,False,None),
("73-bruno-version-win","bruno","¡Era ese sabor! ¡Nos acordamos!","arena","team-celebration","group",.14,True,None),
("74-pipo-memory","pipo","¡Nos ganaron por acordarse de una tarde de panchos!","arena","speaker","mora",.12,False,None),
("75-mora-memory","mora","Las buenas memorias también sirven.","arena","speaker","pipo",.14,False,None),
("76-cata-inventory","cata","Eso no estaba en el inventario.","arena","speaker","mora",.16,True,None),

# Final reprise of the plaza memory; no mystery-company post-credit.
("80-bruno-final-line","bruno","¿Quién iba a pensar que aquellos panchos nos iban a traer tanta suerte?","plaza","plaza-final","group",.10,False,None),
("81-tomas-final-remate","tomas","¡Y nosotros que los pedimos por hambre nomás!","plaza","plaza-final","group",.12,"outro",None),
]


ROUND_SPEC={
    1:{"productId":"chocolino-la-virginia-ar-180g","productName":"Chocolino Cacao en Polvo · 180 g","rivalPoints":8,"teamPoints":9,"endCue":"40-mora-five-chocolino","durationSeconds":30},
    2:{"productId":"mana-banada-ar-23g","productName":"Maná Bañada · 23 g","rivalPoints":18,"teamPoints":15,"endCue":"54-mora-five-mana","durationSeconds":30},
    3:{"productId":"heinz-tomato-ketchup-397g-ar","productName":"Ketchup Heinz Tomato · 397 g · botella clásica","rivalPoints":6,"teamPoints":9,"endCue":"69-mora-five-heinz","durationSeconds":30},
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
        if rival_total!=[8,26,32][index-1] or team_total!=[9,24,33][index-1]:
            raise RuntimeError("Los parciales de T3E5 no coinciden con la biblia.")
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
        stem_urls[speaker]="studio/audio/entre-partidas/season3-episode5/stems/"+speaker+".mp3"

    if total/1000>360:raise RuntimeError("T3E5 supera el límite de render de 360 s: "+str(round(total/1000,1))+" s.")
    package={
      "schemaVersion":1,"engineVersion":"entre-partidas-season3-episode5-1.0.0",
      "id":"ingredora-entre-partidas-t3e05-los-del-deposito",
      "title":"Entre Partidas — T3E5: Los del Depósito","chapterNumber":5,"chapterTitle":"Los del Depósito",
      "outputFileName":"ingredora-entre-partidas-t3e05-los-del-deposito.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card_start/1000,3),"revealAt":round(rounds[0]["start"],3),
      "rounds":rounds,"dialogue":cues,"soundEffects":effects,
      "voiceoverUrl":"studio/audio/entre-partidas/season3-episode5/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season3-episode5/word-timings.json",
      "voiceStems":stem_urls,"voiceCast":CAST,
      "score":{"losDelDeposito":32,"entrePartidas":33},
      "productionNotes":{
        "continuity":"Direct continuation of T3E4: Entre Partidas won 43-42 and remains in lower bracket. This is the fourth consecutive lower-bracket victory.",
        "venue":"The canonical T3E1 Ingredora headquarters, Mora's archive office, the lower-bracket warehouse arena and a neighbourhood plaza flashback.",
        "match":"Chocolino Cacao en Polvo 8-9, Maná Bañada 18-15, Heinz Tomato Ketchup classic bottle 6-9; final 32-33.",
        "decisiveMemory":"During round three, the five Entre Partidas members recall sharing panchos in a plaza and using the same classic Heinz bottle. The shared memory helps Ernesto recall thyme and rosemary. No internet, label lookup or host hint is used; Mora remains neutral and never supplies answers.",
        "openingCard":"The episode card is the first visual and uses the original T3E4 chapter intro music from time zero.",
        "openingCamera":"The first office scene holds a rear view of the group facing the glass door; the camera sees their backs.",
        "typingStaging":"Bruno is centered in front of the Entre Partidas keyboard, Cata at the rival keyboard, and every player faces the shared team screen during all three rounds.",
        "plazaEnvironment":"Three complete low-poly residential/storefront buildings, balconies, windows, roof details and several faceted trees frame the plaza.",
        "finalJoke":"Bruno says the memory won the round; Tomás closes with: La próxima me como dos... ¡por las dudas!","laughPolicy":"Comic punchlines are followed by original risa.mp3. Tomás' final pancho gag is followed by original risa-y-outro.mp3.",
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
    print("T3E5_AUDIO_OK cues="+str(len(cues))+" individual_laughs="+str(len([fx for fx in effects if fx["asset"]=="risa.mp3"])))
    print("T3E5_ROUNDS="+json.dumps(rounds,ensure_ascii=False))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))
    print("FINAL_OUTRO_SECONDS="+str(round((final_outro_end-final_outro_start)/1000,2)))

if __name__=="__main__":asyncio.run(main())
