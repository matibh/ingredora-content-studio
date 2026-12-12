#!/usr/bin/env python3
"""Generate six timed voices, separate stems and the T2E2 episode package."""
from __future__ import annotations
import asyncio, json, math, subprocess
from datetime import datetime, timezone
from pathlib import Path
import edge_tts
from pydub import AudioSegment
from pydub.generators import Sine

AUDIO=Path("public/studio/audio/entre-partidas/proposal-02")
PACKAGE=Path("public/studio/packages/entre-partidas-proposal.v1.json")
INTRO=AUDIO/"chapter-intro.wav"; LAUGH=AUDIO/"risa.mp3"; OUTRO=AUDIO/"risa-y-outro.mp3"
VOICE_TRACK=AUDIO/"voice-track.mp3"; TIMINGS=AUDIO/"word-timings.json"
FPS=30; START_MS=4450; INTRO_SECONDS=3.35; LAUGH_SECONDS=1.45
CAST={
 "bruno":{"voice":"es-AR-TomasNeural","rate":"+7%","pitch":"+4Hz","volume":"+7%"},
 "martina":{"voice":"es-AR-ElenaNeural","rate":"-3%","pitch":"-2Hz","volume":"+5%"},
 "tomas":{"voice":"es-UY-MateoNeural","rate":"+9%","pitch":"+7Hz","volume":"+5%"},
 "valentina":{"voice":"es-UY-ValentinaNeural","rate":"-5%","pitch":"-1Hz","volume":"+5%"},
 "ernesto":{"voice":"es-CL-LorenzoNeural","rate":"-12%","pitch":"-6Hz","volume":"+6%"},
 "mora":{"voice":"es-CL-CatalinaNeural","rate":"-2%","pitch":"+0Hz","volume":"+5%"},
}
# id, speaker, text, shot, look, pause, laugh_after
RAW=[
("01-bruno-bateria","bruno","Lo dejé cargando toda la noche y sigue en uno por ciento.","bruno","martina",.16,False),
("02-martina-cargador","martina","Porque el cargador está desenchufado.","martina","bruno",.16,False),
("03-bruno-fe","bruno","Lo estoy cargando por fe.","bruno","martina",.14,False),
("04-tomas-electricidad","tomas","Eso consume menos electricidad.","tomas","bruno",.14,False),
("05-valentina-resultados","valentina","Y da los mismos resultados.","valentina","bruno",.20,True),
("06-ernesto-tecnologia","ernesto","Por lo menos ya sabemos quién no se va a encargar de la tecnología.","ernesto","bruno",.18,False),
("07-bruno-cien","bruno","Cuando llegue al cien por ciento, van a ver.","bruno","phone",.14,False),
("08-martina-plan","martina","¿Y qué vas a hacer?","martina","bruno",.12,False),
("09-bruno-cargarlo","bruno","Primero voy a cargarlo.","bruno","phone",.16,False),
("10-valentina-ambicioso","valentina","Es un plan ambicioso.","valentina","bruno",.24,True),
("11-mora-idea","mora","Bueno, traje la idea que les prometí ayer.","mora","group",.12,False),
("12-bruno-generador","bruno","¿Trajiste el generador?","bruno","mora",.12,False),
("13-mora-propuesta","mora","No, Bruno. Algo mejor. En Ingredora queremos sumar creadores de contenido y quiero que sean ustedes.","mora","group",.18,False),
("14-bruno-yo","bruno","¿Yo?","bruno","mora",.10,False),
("15-valentina-caja","valentina","No, Bruno. La caja.","valentina","bruno",.20,True),
("16-mora-todos","mora","¡Todos! Quiero que hagan videos, desafíos y situaciones divertidas, mostrando cómo juegan y lo que pasa entre ustedes.","group","group",.16,False),
("17-martina-organizacion","martina","Antes de aceptar, habría que saber cómo nos vamos a organizar, qué esperan y quién aprueba las ideas.","martina","mora",.14,False),
("18-mora-pregunta","mora","Esa es exactamente la clase de pregunta que necesito que alguien haga.","mora","martina",.14,False),
("19-ernesto-bailar","ernesto","Yo tengo una pregunta. ¿Hay que bailar?","ernesto","mora",.12,False),
("20-mora-no","mora","No.","mora","ernesto",.10,False),
("21-ernesto-adentro","ernesto","Estoy adentro.","ernesto","mora",.20,True),
("22-valentina-por-que","valentina","¿Y por qué nosotros?","valentina","mora",.12,False),
("23-mora-quimica","mora","Porque ayer podrían haberse quedado mirando el teléfono apagado. En cambio, jugaron, discutieron y se rieron. Tienen algo que funciona cuando están juntos.","mora","group",.18,False),
("24-bruno-talento","bruno","Es talento natural.","bruno","martina",.12,False),
("25-martina-organizacion2","martina","Es falta de organización.","martina","bruno",.12,False),
("26-tomas-ambas","tomas","Puede ser las dos cosas.","tomas","martina",.16,False),
("27-mora-merch","mora","Y no podían empezar sin esto.","merch","group",.18,False),
("28-bruno-gorra","bruno","¡Esta gorra es mía!","bruno","merch",.12,False),
("29-valentina-sesion","valentina","Ni empezamos y ya se está haciendo una sesión de fotos.","valentina","bruno",.14,False),
("30-bruno-imagen","bruno","Hay que cuidar la imagen de la marca.","bruno","valentina",.12,False),
("31-martina-logo","martina","Primero habría que ver que el logo esté bien colocado.","martina","merch",.14,False),
("32-tomas-gorra-dentro","tomas","¿Y si hacemos una gorra que tenga una segunda gorra adentro? Para cuando se te pierde la primera.","tomas","bruno",.14,False),
("33-ernesto-bolsillos","ernesto","Yo prefiero una que tenga bolsillos.","ernesto","merch",.12,False),
("34-mora-es-gorra","mora","¡Es una gorra, Ernesto!","mora","ernesto",.12,False),
("35-ernesto-utilidad","ernesto","Bueno, pero hay que pensar en la utilidad.","ernesto","mora",.20,True),
("36-mora-grabacion","mora","Vamos a grabar el primer video. Una presentación sencilla: todos se presentan y dicen algo cortito.","recording","group",.14,False),
("37-bruno-arranco","bruno","Perfecto. Yo arranco.","bruno","mora",.12,False),
("38-martina-por-que","martina","¿Por qué vos?","martina","bruno",.10,False),
("39-bruno-presentable","bruno","Porque soy el más presentable.","bruno","group",.12,False),
("40-valentina-no-pregunto","valentina","Eso tampoco te lo preguntó nadie.","valentina","bruno",.22,True),
("41-mora-grabando","mora","Tres, dos, uno... ¡grabando!","recording","group",.16,False),
("42-bruno-intro","bruno","¡Hola! Somos los nuevos creadores de Ingredora y yo soy Bruno, el que va a...","bruno","recording",.12,False),
("43-martina-no","martina","¡No!","martina","bruno",.12,False),
("44-bruno-que-hice","bruno","¡Bueno! ¿Qué hice?","bruno","martina",.12,False),
("45-martina-adjudica","martina","Ya te estabas adjudicando todo el programa.","martina","bruno",.12,False),
("46-valentina-marca","valentina","Faltaba que dijeras que Ingredora era tuya.","valentina","bruno",.12,False),
("47-tomas-era","tomas","¿No era?","tomas","valentina",.10,False),
("48-ernesto-pensaba","ernesto","Yo pensé que sí.","ernesto","tomas",.20,True),
("49-mora-sin-competir","mora","A ver, otra vez. Pero esta vez entre todos y sin competir.","group","group",.14,False),
("50-martina-equipo","martina","Somos un equipo de creadores de Ingredora...","martina","group",.12,False),
("51-tomas-prueba","tomas","En etapa de prueba.","tomas","martina",.12,False),
("52-ernesto-prueba","ernesto","¿Cómo que en prueba? ¿No nos habían contratado?","ernesto","mora",.20,True),
("53-valentina-contenido","valentina","La idea es crear contenido divertido...","valentina","group",.12,False),
("54-bruno-competencias","bruno","Y ganar todas las competencias.","bruno","valentina",.12,False),
("55-martina-no-competencia","martina","No hay ninguna competencia ahora.","martina","bruno",.12,False),
("56-bruno-todavia","bruno","¡Todavía!","bruno","martina",.22,True),
("57-mora-sean-ustedes","mora","Paren. No necesito una publicidad perfecta. Necesito que sean ustedes, como son siempre.","mora","group",.18,False),
("58-tomas-producto","tomas","Yo puedo hacer de producto.","tomas","mora",.10,False),
("59-valentina-vencimiento","valentina","Vos ya venís con vencimiento.","valentina","tomas",.20,True),
("60-ernesto-grabando","ernesto","Yo sigo sin saber qué estamos grabando.","ernesto","mora",.12,False),
("61-bruno-grabamos","bruno","Estamos grabando esto, Ernesto.","bruno","ernesto",.12,False),
("62-ernesto-hermana","ernesto","Ah, entonces saludo a mi hermana.","recording","group",.20,True),
("63-mora-eso","mora","¡Eso! ¡Sigan, sigan!","recording","group",.14,False),
("64-mora-este-es","mora","¡Este es! El video que acabamos de grabar.","mora","group",.12,False),
("65-bruno-no-dijimos","bruno","¿Pero si no dijimos nada?","bruno","mora",.12,False),
("66-mora-parecian","mora","Exactamente. No parecía un anuncio. Parecían ustedes.","mora","group",.14,False),
("67-valentina-discutir","valentina","¿Entonces nuestro trabajo es discutir?","valentina","mora",.12,False),
("68-mora-experiencia","mora","Bueno... tienen bastante experiencia.","mora","valentina",.12,False),
("69-tomas-profesion","tomas","¡Al fin una profesión para mí!","tomas","group",.18,True),
("70-ernesto-cobro","ernesto","¿Y cuándo se cobra?","ernesto","mora",.12,False),
("71-mora-organizar","mora","Primero hay que definir las condiciones y la planificación. Lo vamos a organizar.","mora","ernesto",.14,False),
("72-bruno-ver-video","bruno","¡Bueno! ¡Quiero ver ese video!","bruno","recording",.18,False),
("73-mora-evento","mora","Y tengo otra noticia: se viene un evento de Ingredora, en vivo, con competencia y público. Quiero que estén ahí como creadores.","group","group",.16,False),
("74-bruno-evento","bruno","¿Con escenario? ¿Con público? ¿Y voy a poder competir?","bruno","mora",.12,False),
("75-mora-no-prometi","mora","Eso último todavía no te lo prometí.","mora","bruno",.14,False),
("76-valentina-entrena","valentina","Ya empezó a entrenar.","valentina","bruno",.18,True),
("77-martina-reglas","martina","Ni siquiera sabemos de qué se trata la competencia.","martina","mora",.12,False),
("78-tomas-saludo","tomas","Yo ya estoy practicando mi saludo internacional.","tomas","group",.12,False),
("79-ernesto-comida","ernesto","¿Y hay comida en el evento?","ernesto","mora",.10,False),
("80-mora-ernesto","mora","Ernesto...","mora","ernesto",.10,False),
("81-ernesto-organizacion","ernesto","Bueno, pregunto por organización.","ernesto","mora",.20,True),
("82-mora-dificil","mora","Esto va a ser más difícil de lo que pensé.","mora","group",.12,False),
("83-valentina-te-escuchamos","valentina","Te escuchamos.","valentina","mora",.20,True),
]

def run(cmd):
    result=subprocess.run(cmd,check=True,text=True,capture_output=True)
    return result.stdout.strip()
def duration(path):
    return float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))
async def voice(item,index):
    ident,speaker,text,*rest=item
    v=CAST[speaker]; path=AUDIO/("line-"+str(index).zfill(2)+".mp3")
    await edge_tts.Communicate(text,v["voice"],rate=v["rate"],pitch=v["pitch"],volume=v["volume"]).save(str(path))
    if not path.is_file() or path.stat().st_size<1024: raise RuntimeError("Falló TTS: "+ident)
    return path

async def main():
    AUDIO.mkdir(parents=True,exist_ok=True)
    for p in (INTRO,LAUGH,OUTRO):
        if not p.is_file() or p.stat().st_size<100: raise FileNotFoundError("Falta audio requerido: "+str(p))
    if duration(LAUGH)<LAUGH_SECONDS or duration(OUTRO)<1: raise RuntimeError("Duración no válida de risa/outro.")
    intro=AudioSegment.from_file(INTRO).set_frame_rate(48000).set_channels(2)[:int(INTRO_SECONDS*1000)].fade_in(120).fade_out(260).apply_gain(-2.5)
    laugh=AudioSegment.from_file(LAUGH).set_frame_rate(48000).set_channels(2)[:int(LAUGH_SECONDS*1000)].fade_in(35).fade_out(260).apply_gain(-5)
    outro=AudioSegment.from_file(OUTRO).set_frame_rate(48000).set_channels(2).apply_gain(-2)
    bell=(Sine(880).to_audio_segment(duration=180).apply_gain(-11)+Sine(659).to_audio_segment(duration=230).apply_gain(-12)).fade_in(10).fade_out(120).set_frame_rate(48000).set_channels(2)
    cues=[]; clips=[]; cursor=START_MS
    for index,item in enumerate(RAW,1):
        path=await voice(item,index); clip=AudioSegment.from_file(path).set_frame_rate(48000).set_channels(2)
        ident,speaker,text,shot,look,pause,laugh_after=item; start=cursor; end=start+len(clip)
        cues.append({"id":ident,"speaker":speaker,"text":text,"shot":shot,"look":look,"start":round(start/1000,3),"end":round(end/1000,3),"laugh":bool(laugh_after)})
        clips.append((speaker,clip,start))
        cursor=end+(80+len(laugh)+140 if laugh_after else 0)+round(pause*1000)
    last=round(cues[-1]["end"]*1000); outro_start=last+350; end_card=last+850
    total=math.ceil((outro_start+len(outro)+450)/(1000/FPS))*round(1000/FPS)
    master=AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2).overlay(intro,position=0)
    doorbell_index=next(i for i,row in enumerate(RAW) if row[0]=="11-mora-idea")
    master=master.overlay(bell,position=max(0,round(cues[doorbell_index]["start"]*1000)-330))
    stems={name:AudioSegment.silent(duration=total,frame_rate=48000).set_channels(2) for name in CAST}
    for speaker,clip,start in clips:
        master=master.overlay(clip,position=start); stems[speaker]=stems[speaker].overlay(clip,position=start)
    for cue in cues:
        if cue["laugh"]: master=master.overlay(laugh,position=round(cue["end"]*1000)+80)
    master=master.overlay(outro,position=outro_start)
    master.export(VOICE_TRACK,format="mp3",bitrate="192k")
    stemdir=AUDIO/"stems"; stemdir.mkdir(exist_ok=True); urls={}
    for speaker,stem in stems.items():
        path=stemdir/(speaker+".mp3"); stem.export(path,format="mp3",bitrate="160k")
        urls[speaker]="studio/audio/entre-partidas/proposal-02/stems/"+speaker+".mp3"
    package={"schemaVersion":1,"engineVersion":"entre-partidas-proposal-1.0.0",
      "id":"ingredora-entre-partidas-t2e02-la-propuesta","title":"Entre Partidas — T2E2: La propuesta",
      "createdAt":datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z"),
      "fps":FPS,"width":720,"height":1280,"durationSeconds":round(total/1000,3),"endCardStart":round(end_card/1000,3),
      "seasonNumber":2,"chapterNumber":2,"dialogue":cues,"voiceoverUrl":"studio/audio/entre-partidas/proposal-02/voice-track.mp3",
      "wordTimingsUrl":"studio/audio/entre-partidas/proposal-02/word-timings.json","voiceStems":urls,"voiceCast":CAST,
      "productionNotes":{"set":"Approved T2E1 exterior and illuminated apartment reused","render":"Native MP4; no WebM intermediate"}}
    PACKAGE.parent.mkdir(parents=True,exist_ok=True)
    PACKAGE.write_text(json.dumps(package,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    TIMINGS.write_text(json.dumps({"schemaVersion":1,"fps":FPS,"durationSeconds":package["durationSeconds"],
      "endCardStart":package["endCardStart"],"dialogue":cues},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("T2E2_AUDIO_OK cues="+str(len(cues)))
    print("VOICE_TRACK="+str(VOICE_TRACK)+" ("+str(round(duration(VOICE_TRACK),2))+"s)")
    print("PACKAGE_DURATION="+str(package["durationSeconds"])+"s")
if __name__=="__main__": asyncio.run(main())
