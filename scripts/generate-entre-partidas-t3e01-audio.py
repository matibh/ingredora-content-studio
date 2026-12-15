#!/usr/bin/env python3
"""Generate free dialogue, laughter, voice stems and timing data for Entre Partidas T3E1."""
from __future__ import annotations
import asyncio, hashlib, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path

import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO_DIR=Path("public/studio/audio/entre-partidas/season3-episode1")
PACKAGE_PATH=Path("public/studio/packages/entre-partidas-t3e01-la-humillacion.v1.json")
FPS=30
START_MS=4200
INTRO_SECONDS=3.25

CAST={
    "bruno":{"voice":"es-AR-TomasNeural","rate":"+22%","pitch":"+4Hz","volume":"+7%"},
    "martina":{"voice":"es-AR-ElenaNeural","rate":"+15%","pitch":"-2Hz","volume":"+5%"},
    "tomas":{"voice":"es-UY-MateoNeural","rate":"+24%","pitch":"+7Hz","volume":"+5%"},
    "valentina":{"voice":"es-UY-ValentinaNeural","rate":"+15%","pitch":"-1Hz","volume":"+5%"},
    "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"+7%","pitch":"-6Hz","volume":"+6%"},
    "mora":{"voice":"es-CL-CatalinaNeural","rate":"+16%","pitch":"+0Hz","volume":"+5%"},
    "rival":{"voice":"es-ES-AlvaroNeural","rate":"+14%","pitch":"-2Hz","volume":"+5%"},
}

# id, speaker, line, zone, shot, eyeline, pause, laugh_after, round_number
RAW=[
("01-bruno-espejo","bruno","Modo Pro. Hoy se van a acordar de nosotros.","loft","loft-detail","group",.12,False,None),
("02-valentina-reta","valentina","¿Te estás dando ánimo o te estás retando?","loft","loft-detail","bruno",.15,True,None),
("03-bruno-ambas","bruno","Las dos. Así aprovecho el tiempo.","loft","speaker","valentina",.18,True,None),
("04-martina-reglas","martina","¿Repasaste las reglas y la estrategia?","loft","speaker","bruno",.12,False,None),
("05-bruno-facil","bruno","Tres productos, ingredientes, puntos. Nos organizamos cuando aparezca el producto.","loft","speaker","martina",.14,False,None),
("08-mora-no","mora","Eso no es organizarse. Vamos, empieza en una hora.","loft","speaker","bruno",.12,False,None),
("09-tomas-provisiones","tomas","Yo ya tengo provisiones.","loft","speaker","group",.12,False,None),
("10-ernesto-plan","ernesto","Eso sí es planificación.","loft","speaker","tomas",.17,True,None),
("12-bruno-nerviosos","bruno","Perfecto. Una hora les sobra para ponerse nerviosos.","loft","speaker","group",.2,True,None),
("13-exterior-ingredora","creator","","exterior","building-exterior","group",2.8,False,None),

("14-rival-llegaron","rival","Llegaron.","auditorium","speaker","group",.12,False,None),
("15-bruno-esperando","bruno","¿Nos estabas esperando?","auditorium","speaker","rival",.14,False,None),
("16-rival-listos","rival","No. Nosotros ya tenemos las posiciones asignadas.","auditorium","speaker","bruno",.14,False,None),
("17-valentina-olvida","valentina","¿Y si alguno se olvida?","auditorium","speaker","rival",.14,False,None),
("18-rival-practica","rival","No pasa. Lo practicamos.","auditorium","speaker","valentina",.17,False,None),
("19-tomas-practicamos","tomas","Nosotros también practicamos.","auditorium","speaker","group",.12,False,None),
("20-bruno-posiciones","bruno","¿Las posiciones?","auditorium","speaker","tomas",.12,False,None),
("21-tomas-discutir","tomas","Discutir dónde va cada uno.","auditorium","speaker","bruno",.17,False,None),
("22-ernesto-acuerdo","ernesto","Y todavía no nos ponemos de acuerdo.","auditorium","speaker","group",.2,True,None),
("23-mora-orden","mora","Bueno, cuando terminen de ubicarse, arrancamos.","auditorium","speaker","group",.14,False,None),

("25-mora-reglas","mora","Tres productos. Un punto por cada ingrediente correcto.","auditorium","speaker","group",.14,False,None),
("26-martina-turnos","martina","Cada equipo tiene su computadora. Las listas no se comparten.","auditorium","speaker","group",.12,False,None),
("28-tomas-empieza","tomas","¿Quién empieza?","auditorium","speaker","group",.12,False,None),
("29-bruno-yo","bruno","Yo.","auditorium","speaker","group",.12,False,None),
("30-martina-pensamos","martina","Ni siquiera lo pensamos.","auditorium","speaker","bruno",.18,True,None),

("31-mora-nutella","mora","Primer producto: Nutella.","auditorium","match-screen","group",.14,False,1),
("32-damian-nutella-a","rival","Preparados. Lean y anoten.","auditorium","pro-station","group",.14,False,1),
("33-damian-nutella-b","rival","No se dicen las respuestas en voz alta.","auditorium","pro-station","group",.12,False,1),
("34-damian-nutella-c","rival","Revisen antes de enviar.","auditorium","pro-station","group",.18,False,1),
("35-bruno-azucar","bruno","¡Se me ocurren un montón!","auditorium","ep-station","group",.12,False,1),
("36-martina-cacao","martina","¡No me dictes, estoy escribiendo!","auditorium","ep-station","bruno",.12,False,1),
("37-tomas-avellanas","tomas","¿La avellana cuenta como fruto seco?","auditorium","ep-station","martina",.12,False,1),
("38-valentina-leche","valentina","¡Dejá de mover el teclado!","auditorium","ep-station","martina",.38,False,1),
("39-mora-tarde","mora","¡Cinco segundos! ¡Terminen!","auditorium","ep-station","group",.22,False,1),
("40-mora-tiempo-nutella","mora","¡Tiempo!","auditorium","speaker","group",.12,False,None),
("40a-damian-aciertos-nutella","rival","Siete aciertos. No nos faltó ninguno.","auditorium","pro-station","group",.12,False,None),
("41-martina-faltaron","martina","Acertamos cuatro. Nos faltaron tres.","auditorium","speaker","bruno",.12,False,None),
("41b-mora-parcial-nutella","mora","Modo Pro gana la primera ronda, siete a cuatro. El parcial está siete a cuatro.","auditorium","speaker","group",.14,False,None),
("42-modo-pro-celebra","rival","¡Bien, equipo! ¡Bien hecho!","auditorium","pro-station","group",.22,False,None),

("43-mora-cocacola","mora","Segundo producto: Coca-Cola Sabor Original.","auditorium","match-screen","group",.14,False,2),
("44-damian-cola-a","rival","Mismo método. Lean, piensen y escriban.","auditorium","pro-station","group",.14,False,2),
("45-damian-cola-b","rival","No se apuren.","auditorium","pro-station","group",.12,False,2),
("46-damian-cola-c","rival","Revisen y envíen.","auditorium","pro-station","group",.18,False,2),
("47-bruno-agua","bruno","¿Esto cuenta como uno o como dos?","auditorium","ep-station","group",.12,False,2),
("48-tomas-azucar","tomas","¡No borres eso!","auditorium","ep-station","martina",.12,False,2),
("49-martina-jarabe","martina","Estoy tratando de leer la pantalla.","auditorium","ep-station","group",.12,False,2),
("50-valentina-limon","valentina","¿Y si es limón?","auditorium","ep-station","martina",.12,False,2),
("51-mora-carbonatada","mora","¡Últimos cinco segundos!","auditorium","ep-station","group",.4,False,2),
("52-mora-tiempo-cola","mora","¡Tiempo!","auditorium","speaker","group",.12,False,None),
("52a-damian-aciertos-cola","rival","Seis aciertos. No nos faltó ninguno.","auditorium","pro-station","group",.12,False,None),
("52b-martina-aciertos-cola","martina","Un acierto. Nos faltaron cinco.","auditorium","speaker","bruno",.12,False,None),
("53-martina-gaseosa","martina","Era una gaseosa, Tomás.","auditorium","speaker","tomas",.12,False,None),
("54-tomas-por-eso","tomas","Por eso.","auditorium","speaker","martina",.2,True,None),
("54a-mora-parcial-cola","mora","Modo Pro gana seis a uno. El acumulado es trece a cinco; sigue primero.","auditorium","speaker","group",.14,False,None),
("54-modo-pro-celebra-cola","rival","¡Vamos, equipo! ¡Otra ronda impecable!","auditorium","pro-station","group",.22,False,None),

("55-mora-jorgito","mora","Último producto: alfajor Jorgito Negro. Este tiene una lista larga.","auditorium","match-screen","group",.14,False,3),
("56-damian-jorgito-a","rival","Esta vez revisen cada respuesta.","auditorium","pro-station","group",.12,False,3),
("57-damian-jorgito-b","rival","En silencio. Todavía tenemos tiempo.","auditorium","pro-station","group",.12,False,3),
("59-damian-jorgito-d","bruno","¡Son demasiados!","auditorium","ep-station","group",.12,False,3),
("61-damian-jorgito-f","martina","¡No escribas cualquier cosa!","auditorium","ep-station","bruno",.18,False,3),
("62-bruno-desespera","valentina","¿Eso va junto o separado?","auditorium","ep-station","martina",.12,False,3),
("63-martina-lista","tomas","¡Mandalo, que se termina!","auditorium","ep-station","martina",.12,False,3),
("64-valentina-canela","mora","¡Últimos segundos!","auditorium","ep-station","group",.12,False,3),
("65-tomas-azucar","tomas","¡Enviá ya, que se termina!","auditorium","ep-station","martina",.12,False,3),
("66-ernesto-leche","ernesto","Leche entera.","auditorium","ep-station","group",.22,False,3),
("66b-mora-tiempo","mora","¡Últimos cinco segundos!","auditorium","ep-station","group",.3,False,3),
("66c-mora-tiempo-final","mora","¡Tiempo!","auditorium","speaker","group",.12,False,None),
("66d-damian-aciertos-jorgito","rival","Dieciocho aciertos. Solo nos faltó uno.","auditorium","pro-station","group",.12,False,None),
("66e-martina-aciertos-jorgito","martina","Dos aciertos. Nos faltaron diecisiete.","auditorium","speaker","bruno",.12,False,None),

("67-mora-marcador","mora","Modo Pro gana la tercera ronda, dieciocho a dos. El acumulado final es treinta y uno a siete.","auditorium","speaker","group",.25,False,None),
("68-tomas-numero","tomas","¿Siete no es un buen número?","auditorium","speaker","group",.12,True,None),
("69-martina-numero","martina","No cuando el otro tiene treinta y uno.","auditorium","speaker","tomas",.12,False,None),
("70-tomas-escala","tomas","Depende de la escala.","auditorium","speaker","martina",.22,True,None),
("71-rival-preparados","rival","Pensé que iban a llegar más preparados.","auditorium","speaker","bruno",.14,False,None),
("72-bruno-recien","bruno","Esto recién empieza.","auditorium","speaker","rival",.14,False,None),
("73-rival-ustedes","rival","Para ustedes, sí.","auditorium","speaker","bruno",.24,False,None),

("74-mora-lower","mora","Modo Pro avanza por upper bracket. Entre Partidas cae a lower bracket.","auditorium","speaker","group",.14,False,None),
("75-martina-eliminados","martina","Y una derrota más nos deja afuera.","auditorium","speaker","group",.14,False,None),
("76-bruno-no-perdemos","bruno","Entonces no perdemos más.","auditorium","speaker","group",.14,False,None),
("77-valentina-plan","valentina","Ese plan sí me gusta.","auditorium","speaker","bruno",.18,True,None),
("78-tomas-comer","tomas","¿Ya podemos comer?","auditorium","speaker","ernesto",.14,False,None),
("79-ernesto-provisiones","ernesto","Sí. Traje por si no llegábamos al catering.","auditorium","speaker","group",.16,False,None),
("80-bruno-veinticuatro","bruno","Acabamos de perder por veinticuatro puntos.","auditorium","speaker","ernesto",.14,False,None),
("81-ernesto-hambre","ernesto","Y con hambre no se piensa mejor.","auditorium","speaker","bruno",.28,False,None),
]

ROUND_SPEC={
  1:{"productId":"nutella-ar","productName":"Nutella","proPoints":7,"teamPoints":4,"endCue":"39-mora-tarde","durationSeconds":30},
  2:{"productId":"coca-cola-original-ar","productName":"Coca-Cola Sabor Original","proPoints":6,"teamPoints":1,"endCue":"51-mora-carbonatada","durationSeconds":30},
  3:{"productId":"jorgito-alfajor-choco-negro-55g","productName":"Alfajor Jorgito Negro","proPoints":18,"teamPoints":2,"endCue":"66b-mora-tiempo","durationSeconds":30},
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
    if path.is_file() and path.stat().st_size>=1024:
        return path
    await edge_tts.Communicate(
        line,voice["voice"],rate=voice["rate"],pitch=voice["pitch"],volume=voice["volume"]
    ).save(str(path))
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
            raise FileNotFoundError("Falta recurso original: "+str(required))
    if duration_ms(laugh_path)<350 or duration_ms(outro_path)<1000:
        raise RuntimeError("Risa/outro original no válido.")

    intro=AudioSegment.from_file(intro_path).set_frame_rate(48000).set_channels(2)[:round(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    # Keep the full source laugh: cropping it to 720 ms made every reaction sound abruptly cut.
    laugh=AudioSegment.from_file(laugh_path).set_frame_rate(48000).set_channels(2).fade_in(35).fade_out(180).apply_gain(-5)
    outro=AudioSegment.from_file(outro_path).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    buzzer=Sine(180).to_audio_segment(duration=360).set_frame_rate(48000).set_channels(2).apply_gain(-17).fade_in(8).fade_out(160)
    correct=Sine(880).to_audio_segment(duration=120).set_frame_rate(48000).set_channels(2).apply_gain(-22).fade_out(80)

    cues=[];clips=[];cursor=START_MS
    round_starts={}
    round_deadlines={}
    for item in RAW:
        ident,speaker,line,zone,shot,look,pause,laugh_after,round_number=item
        if not line.strip():
            start=cursor;end=start+round(float(pause)*1000)
            cues.append({"id":ident,"speaker":speaker,"text":"","zone":zone,"shot":shot,"look":look,
                         "start":round(start/1000,3),"end":round(end/1000,3),"laugh":False})
            cursor=end
            continue
        if round_number is not None and round_number not in round_starts:
            round_starts[round_number]=cursor
            round_deadlines[round_number]=cursor+ROUND_SPEC[round_number]["durationSeconds"]*1000
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            # The host announces the final five seconds at second 25, not whenever the dialogue happens to end.
            cursor=max(cursor,round_starts[round_number]+(ROUND_SPEC[round_number]["durationSeconds"]-5)*1000)
        path=await ensure_voice(item)
        clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        start=cursor;end=start+len(clip)
        cue={"id":ident,"speaker":speaker,"text":line,"zone":zone,"shot":shot,"look":look,
             "start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)}
        if round_number is not None:
            cue["round"]=round_number
        cues.append(cue)
        clips.append((speaker,clip,start,laugh_after,ident))
        cursor=end+(45+len(laugh)+55 if laugh_after else 0)+round(min(pause,.07)*1000)
        if round_number is not None and ident==ROUND_SPEC[round_number]["endCue"]:
            # Let the last five-second warning finish, then close the round exactly at 30 s.
            cursor=max(cursor,round_deadlines[round_number])

    rounds=[]
    pro_total=0;team_total=0
    for index,spec in ROUND_SPEC.items():
        round_cues=[cue for cue in cues if cue.get("round")==index]
        if not round_cues:
            raise RuntimeError("No hay diálogos para la ronda "+str(index))
        pro_total+=spec["proPoints"];team_total+=spec["teamPoints"]
        end_cue=next((cue for cue in cues if cue["id"]==spec["endCue"]),None)
        if end_cue is None:
            raise RuntimeError("No se encontró el cierre de puntuación para la ronda "+str(index))
        rounds.append({
            "roundIndex":index,
            "productId":spec["productId"],
            "productName":spec["productName"],
            "start":round(round_starts[index]/1000,3),
            "end":round(round_deadlines[index]/1000,3),
            "proPoints":spec["proPoints"],
            "teamPoints":spec["teamPoints"],
            "proTotal":pro_total,
            "teamTotal":team_total,
        })

    last_voice_end=round(cues[-1]["end"]*1000)
    # The final punchline closes with the single original "risa y outro.mp3" asset.
    # Do not place the separate "risa.mp3" under it.
    last_cue_has_laugh=bool(clips[-1][3])
    last_laugh_end=last_voice_end+(80+len(laugh) if last_cue_has_laugh else 0)
    outro_start=last_laugh_end+260
    end_card_start=outro_start+560
    total=math.ceil((max(outro_start+len(outro)+600,end_card_start+3000))/(1000/FPS))*(1000/FPS)
    total=round(total)

    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    round_buzz_times=[round(item["end"]*1000) for item in rounds]
    for speaker,clip,start,laugh_after,ident in clips:
        master=master.overlay(clip,position=start)
        stems[speaker]=stems[speaker].overlay(clip,position=start)
        if laugh_after:
            master=master.overlay(laugh,position=start+len(clip)+80)
    for buzzer_start in round_buzz_times:
        master=master.overlay(buzzer,position=buzzer_start)
    for index,round_item in enumerate(rounds):
        # A subtle two-note confirmation marks the final result of each round.
        chime_start=round(round_item["end"]*1000)+430
        master=master.overlay(correct,position=chime_start)
    master=master.overlay(outro,position=outro_start)

    voice_track=AUDIO_DIR/"voice-track.mp3"
    master.export(voice_track,format="mp3",bitrate="192k")
    stem_dir=AUDIO_DIR/"stems";stem_dir.mkdir(exist_ok=True)
    stem_urls={}
    for speaker,stem in stems.items():
        stem_path=stem_dir/(speaker+".mp3")
        stem.export(stem_path,format="mp3",bitrate="160k")
        stem_urls[speaker]="studio/audio/entre-partidas/season3-episode1/stems/"+speaker+".mp3"

    if total/1000>360:
        raise RuntimeError("T3E1 supera el límite de render de 360 s: "+str(round(total/1000,1))+" s; revisar locuciones antes del render.")

    package={
      "schemaVersion":1,
      "engineVersion":"entre-partidas-season3-episode1-1.0.0",
      "id":"ingredora-entre-partidas-t3e01-la-humillacion",
      "title":"Entre Partidas — T3E1: La humillación",
      "chapterNumber":1,
      "chapterTitle":"La humillación",
      "outputFileName":"ingredora-entre-partidas-t3e01-la-humillacion.mp4",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,
      "durationSeconds":round(total/1000,3),
      "endCardStart":round(end_card_start/1000,3),
      "revealAt":round(rounds[0]["start"],3),
      "rounds":rounds,
      "dialogue":cues,
      "voiceoverUrl":"studio/audio/entre-partidas/season3-episode1/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/season3-episode1/word-timings.json",
      "voiceStems":stem_urls,
      "voiceCast":CAST,
      "score":{"modoPro":31,"entrePartidas":7},
      "productionNotes":{
        "continuity":"Direct continuation of T2E9: the first-round draw is already known. No repeated team introductions or draw.",
        "venue":"One spacious brutalist loft opening and the approved enclosed monumental championship amphitheatre. Keep the arena floor open, without chairs or bleachers; catering remains on a side table.",
        "rival":"Modo Pro stays a five-person team with the same approved visual identity. Damián is a capable, calm and disciplined captain, never a caricatured villain.",
        "match":"Three Argentine catalog products; scores by round 7-4, 6-1 and 18-2. Final score 31-7. Entre Partidas is sent to the lower bracket.",
        "characters":"Six Entre Partidas models, arms elongated with no visible hands; reuse approved rigs and voices.",
        "format":"Vertical MP4 720x1280 at 30 fps.",
        "budget":"USD 0; free Edge TTS and open-source tooling."
      }
    }

    PACKAGE_PATH.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE_PATH.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (AUDIO_DIR/"word-timings.json").write_text(
      json.dumps({"schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
                  "endCardStart":package["endCardStart"],"rounds":rounds,"dialogue":cues},
                 ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T3E1_AUDIO_OK cues="+str(len(cues)))
    print("T3E1_ROUNDS="+json.dumps(rounds,ensure_ascii=False))
    print("VOICE_TRACK_SECONDS="+str(round(duration_ms(voice_track)/1000,2)))
    print("PACKAGE_DURATION_SECONDS="+str(package["durationSeconds"]))

if __name__=="__main__":
    asyncio.run(main())
