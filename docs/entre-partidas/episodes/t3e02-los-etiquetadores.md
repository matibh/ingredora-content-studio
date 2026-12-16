# ENTRE PARTIDAS — T3E2
# Los Etiquetadores

**Estado:** guion dialogado y storyboard v1 para revisión de producción.  
**Continuidad:** continuación directa de T3E1 «La humillación». Entre Partidas perdió 31–7 contra Modo Pro y ahora compite en lower bracket: otra derrota lo elimina.  
**Biblia:** [Temporada 3 — El camino a la final](../temporada-3-biblia-narrativa.md).  
**Elenco:** Bruno, Martina, Tomás, Valentina y Ernesto; Mora como anfitriona; Inés y Ramiro, Los Etiquetadores.  
**Locaciones:** cocina de Martina, backstage y escenario de lower bracket.  
**Duración objetivo:** 3:10–3:25, con tres rondas reales de 30 segundos.  
**Formato:** MP4 vertical 9:16, 720×1280, 30 FPS.  
**Motor:** Three.js, low-poly cinematográfico.  
**Presupuesto:** USD 0.

---

## 1. Función del episodio

Es la primera victoria de Entre Partidas en el campeonato. No es una remontada cómoda: el equipo gana por un solo punto, después de que Los Etiquetadores dominaran buena parte de la partida.

La victoria demuestra que la memoria cotidiana de Martina puede ser tan útil como la lectura técnica y la memoria visual de los rivales. La respuesta decisiva no aparece por inspiración mágica: Martina ya había leído la etiqueta de Cindor en un supermercado meses antes. La reconoce cuando vuelve a verla en la competencia.

El equipo sigue en lower bracket y sobrevive. Todavía no está cerca de la final; apenas consiguió evitar la eliminación.

**Salvadora:** Martina.  
**Rival:** Los Etiquetadores, una dupla competente, serena y respetable.

## 2. Continuidad obligatoria

- T3E1 terminó con Modo Pro 31 — Entre Partidas 7. Modo Pro sigue en upper bracket y Entre Partidas está en lower bracket.
- Una derrota más elimina a Entre Partidas. No presentar esta victoria como una clasificación a la final.
- Modo Pro no participa en esta partida. Damián continúa siendo el rival principal de la temporada, pero no debe aparecer para robarle protagonismo a Martina.
- Martina empieza a prepararse después de la derrota: etiquetas, composiciones y nomenclaturas. No se convierte de golpe en una experta infalible; su ventaja es recordar algo concreto que vio.
- No revelar todavía el pasado de Ernesto ni al Tano. Ernesto puede acompañar y hacer un comentario cotidiano, sin explicar su experiencia profesional.
- Mantener los cinco integrantes de Entre Partidas: Bruno, Martina, Tomás, Valentina y Ernesto. Mora es anfitriona independiente y nunca integra el equipo.
- Conservar los modelos, voces, vestuario, proporciones y brazos alargados sin manos visibles.
- Mantener la regla de listas privadas y respuestas simultáneas. Nadie debe gritar ingredientes correctos durante el tiempo de juego.

## 3. Los rivales: Los Etiquetadores

**Inés — «La Letra Chica»**

- Memoria visual extraordinaria.
- Lee textos diminutos y reconoce detalles de etiquetas.
- Tranquila, precisa y algo pedante.
- Lleva una lupa pequeña para revisar envases y etiquetas.
- No es antipática ni tramposa: disfruta hacer las cosas correctamente.

**Ramiro**

- Recuerda el orden de los ingredientes y composiciones completas.
- Complementa la memoria visual de Inés con una memoria secuencial excepcional.
- Habla con calma, como si estuviera leyendo un documento legal.
- Ambos tratan las etiquetas como documentos que no admiten interpretaciones libres.

**Chiste recurrente:** hablan de las etiquetas con solemnidad jurídica. La letra chica, el orden y los términos técnicos les parecen asuntos serios.

**Dirección visual:** dos personajes claramente distintos, no dos copias. Inés tiene silueta más baja, cabello oscuro corto y anteojos; Ramiro es algo más alto, de cabello peinado al costado y lleva una libreta. Paleta propia, sobria y contrastada con el verde de Entre Partidas. No usar uniformes de laboratorio ni convertirlos en científicos.

## 4. Formato de la partida

Se mantiene el formato de T3E1:

1. Tres productos argentinos reconocibles, presentados uno por vez.
2. Los dos equipos responden simultáneamente durante 30 segundos por producto.
3. Cada equipo tiene una computadora y una lista privada. No se muestran respuestas al rival.
4. Martina escribe por Entre Partidas. Ramiro escribe por Los Etiquetadores; Inés lee y revisa.
5. Un punto por ingrediente correcto, único y validado contra el catálogo.
6. Al terminar cada ronda se anuncian los aciertos y el acumulado.

### Productos y marcador

| Ronda | Producto | Ingredientes | Los Etiquetadores | Entre Partidas |
|---|---|---:|---:|---:|
| 1 | Mantecol Clásico — 111 g | 10 | 9 | 8 |
| 2 | Chocolate Milka con Leche — 55 g | 11 | 10 | 9 |
| 3 | Cindor Chocolatada Original — 1 L | 14 | 11 | 14 |
| **Total** | | **35** | **30** | **31** |

**Resultado final: ENTRE PARTIDAS 31 — LOS ETIQUETADORES 30.**

Los Etiquetadores llevan la delantera durante las dos primeras rondas. En la última, Martina reconoce **carragenina**, un ingrediente que había leído en la etiqueta de Cindor en un supermercado meses antes. Ese registro completa los 14 aciertos de Entre Partidas y les da la victoria por un punto.

La escena de reconocimiento es visual: un flash breve a la góndola del supermercado y al envase de Cindor que Martina ya había visto. No se muestra una lista de ingredientes ni se lee texto durante el flashback. Durante la partida, Martina escribe en su computadora; no dice ingredientes en voz alta ni revela la lista privada.

### Fuente de catálogo

Los tres productos están en el repositorio matibh/whats-inside-catalog, archivo data/products.json, catálogo argentino:

- ID mantecol-clasico-111g — 10 ingredientes. Verificación: retailer_label_transcription.
- ID milka-chocolate-leche-55g-ar — 11 ingredientes. Verificación: retailer_label_transcription.
- ID cindor-chocolatada-original-1l-ar — 14 ingredientes. Verificación: retailer_label_transcription.

En Cindor el catálogo registra, entre otros, celulosa microcristalina, carragenina y carboximetilcelulosa. No modificar las listas ni agregar ingredientes que no estén en el registro.

---

# 5. Guion dialogado

## PLACA DE TÍTULO
El capítulo arranca directamente con la placa **INGREDORA ORIGINALS · ENTRE PARTIDAS · T3E2 — LOS ETIQUETADORES**. Se elimina la escena previa de cocina.

## ESCENA 2 — LOWER BRACKET
**Tiempo estimado:** 0:17–0:43  
**Tono:** competencia nueva, rivalidad respetuosa.

Plano general del escenario de lower bracket: un espacio algo más reducido que la arena principal, pero de gran calidad visual. Pantalla grande, piso abierto, iluminación dinámica y sectores laterales. No agregar filas de sillas ni gradas dominantes.

Los equipos se encuentran frente a frente. Inés observa un envase con una lupa. Ramiro repasa una libreta.

**MORA:** Bienvenidos a la lower bracket. Una derrota más y quedan eliminados.

**BRUNO:** Gracias por recordarlo.

**MORA:** Hoy se enfrentan a Los Etiquetadores: Inés y Ramiro.

Inés guarda la lupa y saluda con naturalidad.

**INÉS:** No hace falta levantar la voz. La etiqueta ya está diciendo todo.

**RAMIRO:** Siempre que se recuerden completos. Y en orden.

Tomás mira la lupa.

**TOMÁS:** ¿También leen la letra chica?

**INÉS:** Es la única que importa.

**RAMIRO:** Lo importante es acordarse hasta del último ingrediente.

**BRUNO:** Ya empezamos perdiendo.

Martina mira la libreta de Ramiro.

**MARTINA:** Veremos cuánto recuerdan cuando aparezca el producto.

Inés sonríe, sin provocarla.

**INÉS:** Eso esperamos.

## ESCENA 3 — LAS REGLAS
**Tiempo estimado:** 0:43–0:55

En la pantalla aparece:

**LOWER BRACKET · TRES PRODUCTOS · 30 SEGUNDOS CADA UNO**  
**UN PUNTO POR INGREDIENTE CORRECTO**  
**RESPUESTAS PRIVADAS Y SIMULTÁNEAS**

Mora señala las dos estaciones. Martina se sienta frente a la computadora de Entre Partidas. Ramiro ocupa la de Los Etiquetadores; Inés queda a su lado para leer y revisar.

**MORA:** Tres productos, treinta segundos por ronda. Las listas son privadas. Gana quien reúna más ingredientes correctos.

**RAMIRO:** Una regla clara. Así debe ser.

**TOMÁS:** ¿Y si no nos acordamos de un ingrediente?

**INÉS:** Se piensa. O se adivina con criterio.

**MARTINA:** Empecemos.

## ESCENA 4 — RONDA 1: MANTECOL
**Tiempo de juego:** 30 segundos.  
**Resultado:** Los Etiquetadores 9/10 — Entre Partidas 8/10.

La pantalla muestra el envase de **Mantecol Clásico, 111 g**. Los dos equipos comienzan al mismo tiempo.

Inés observa el envase con la lupa. Ramiro escribe en orden. Martina se concentra; Bruno, Tomás y Valentina proponen sin gritar respuestas completas.

**BRUNO:** Esta vez, de a uno.

**TOMÁS:** Estoy esperando mi turno.

**VALENTINA:** Estás hablando igual.

**MARTINA:** Déjenme pensar.

En la otra estación, Inés sigue la etiqueta con la lupa y Ramiro escribe sin apurarse.

**MORA:** ¡Últimos cinco segundos!

Martina envía. Suena el buzzer.

**MORA:** ¡Tiempo!

**RAMIRO:** Nueve aciertos.

**MARTINA:** Ocho.

**MORA:** Los Etiquetadores ganan la primera ronda, nueve a ocho.

En el marcador aparece el parcial: **LOS ETIQUETADORES 9 — ENTRE PARTIDAS 8**.

Inés asiente, sin festejo exagerado.

**INÉS:** Una respuesta menos. Es una diferencia pequeña.

**BRUNO:** Por ahora.

## ESCENA 5 — RONDA 2: MILKA
**Tiempo de juego:** 30 segundos.  
**Resultado:** Los Etiquetadores 10/11 — Entre Partidas 9/11.

La pantalla cambia a **Chocolate Milka con Leche, 55 g**. Las estaciones vuelven a empezar juntas.

Ramiro escribe. Inés le marca con el dedo la línea que está leyendo. No se apuran y no se contradicen.

En Entre Partidas, Martina escribe mientras el resto intenta organizarse.

**ERNESTO:** ¿Ya terminaron de discutir?

**VALENTINA:** Estamos pensando.

**ERNESTO:** Ah, pensé que era otra cosa.

**TOMÁS:** Yo tengo una idea.

**MARTINA:** Guardala para cuando te la pida.

**BRUNO:** Estamos mejor que la ronda anterior.

**MARTINA:** No me hables mientras cuento.

**MORA:** ¡Últimos cinco segundos!

Los equipos envían sus listas. Suena el buzzer.

**MORA:** ¡Tiempo!

**RAMIRO:** Diez.

**MARTINA:** Nueve.

**MORA:** Los Etiquetadores ganan la segunda ronda, diez a nueve. El acumulado es diecinueve a diecisiete.

En la pantalla: **LOS ETIQUETADORES 19 — ENTRE PARTIDAS 17**.

**BRUNO:** Dos puntos. Se pueden recuperar.

**MARTINA:** Sí. Pero no hablando.

## ESCENA 6 — RONDA 3: CINDOR
**Tiempo de juego:** 30 segundos.  
**Resultado:** Los Etiquetadores 11/14 — Entre Partidas 14/14.

La pantalla revela **Cindor Chocolatada Original, 1 litro**. Es una lista más larga. Los Etiquetadores se muestran seguros: Inés revisa cada renglón y Ramiro recuerda el orden.

**MORA:** Último producto: Cindor Chocolatada Original.

En las estaciones, ambos equipos trabajan en silencio. La cámara muestra los monitores, las listas privadas y la concentración de Martina.

Bruno mira a Martina, pero no la interrumpe. Valentina y Tomás esperan. Ernesto observa el envase con una expresión tranquila.

Cuando quedan pocos segundos, Martina se detiene. Mira el producto otra vez.

**CORTE DE MEMORIA — SUPERMERCADO, MESES ATRÁS.**

Martina está frente a una góndola. Toma un envase de Cindor, lo gira y lee detenidamente la lista de ingredientes. Plano detalle de la etiqueta. Se destaca visualmente la palabra **CARRAGENINA**, sin agregar explicaciones ni texto externo.

**REGRESO A LA PARTIDA.**

Martina vuelve a la computadora y escribe. No dice el ingrediente en voz alta.

**MORA:** ¡Últimos cinco segundos!

Inés revisa la lista de su equipo. Ramiro envía. Martina envía en el último instante.

Suena el buzzer.

**MORA:** ¡Tiempo!

**RAMIRO:** Once.

**MARTINA:** Catorce.

Pausa. La pantalla valida la última respuesta y muestra el resultado.

**MORA:** Los Etiquetadores, once. Entre Partidas, catorce.

El acumulado cambia:

**ENTRE PARTIDAS 31 — LOS ETIQUETADORES 30.**

## ESCENA 7 — LA PRIMERA VICTORIA
**Tiempo estimado:** 2:40–3:05  
**Objetivo:** darle peso al punto decisivo y respetar a los rivales.

El marcador final domina la pantalla. Entre Partidas ganó por un punto.

**BRUNO:** ¡Eso! ¡Así se juega!

**MARTINA:** No grites. Todavía estamos dentro del lugar.

Inés se acerca a Martina. No parece enojada; realmente quiere entenderlo.

**INÉS:** ¿Cómo supiste todos los ingredientes?

**MARTINA:** Los había visto en el supermercado, hace meses.

**INÉS:** ¿Una vez?

**MARTINA:** Hace meses, en el supermercado.

Inés se queda pensando.

**INÉS:** Eso es peor.

Ramiro mira el resultado.

**RAMIRO:** Perdimos por una respuesta.

**INÉS:** Una respuesta que no vimos venir.

**MORA:** Entre Partidas gana treinta y uno a treinta. Sobreviven en la lower bracket.

Tomás levanta la cabeza.

**TOMÁS:** ¿Eso significa que seguimos?

**VALENTINA:** Sí, Tomás. Seguimos.

Martina guarda sus fichas.

**BRUNO:** La próxima la ganamos con más diferencia.

**MARTINA:** La próxima entrenamos la memoria.

El equipo se retira junto, más tranquilo y coordinado que al comienzo del capítulo.

## REMATE FINAL — ESTUDIO DE GRABACIÓN

La locación no cambia: el equipo está en el estudio de grabación de Ingredora, frente a los micrófonos y la consola.

**BRUNO:** Última toma: digan que ganamos con autoridad.

**MARTINA:** Ganamos con autoridad.

**TOMÁS:** Por un punto.

**MARTINA:** ¡Un punto de autoridad!

El equipo se ríe y aplaude. Se escucha una sola vez el archivo original **risa y outro.mp3**, que contiene las risas, los aplausos y el cierre musical. La cámara permanece en el estudio durante todo el outro.

## OUTRO

Placa final:

**ENTRE PARTIDAS**  
**T3E2 · LOS ETIQUETADORES**  
**CONTINUARÁ…**

Usar únicamente el archivo original `risa y outro.mp3`, una sola vez al final. No mezclar una pista separada de risas ni insertar risas aisladas durante el capítulo. Mantener el plano general del estudio mientras se escuchan risas y aplausos.

---

# 6. Storyboard y dirección de cámara

| Tiempo aprox. | Plano | Acción |
|---|---|---|
| 0:00–0:04 | Exterior con cielo celeste | Fachada de Ingredora; placa superior compacta al estilo de T3E1. |
| 0:04–0:40 | Plano general y medios | Presentación del lower bracket, equipos y pantalla del campeonato. |


| 0:40–0:55 | Plano de pantalla y estaciones | Reglas, puestos privados y contadores. |
| 0:55–1:25 | Ronda 1 | Mantecol; estaciones, producto y parcial 9–8. |
| 1:25–1:55 | Ronda 2 | Milka; coordinación de Los Etiquetadores y parcial acumulado 19–17. |
| 1:55–2:50 | Ronda 3 y marcador | Cindor, respuesta de Martina, validación del resultado y planos de los equipos. |
| 2:25–2:40 | Plano de marcador | Validación del 31–30. |
| 2:50–3:03 | Plano cenital de los equipos | Solo el plano desde arriba de los dos equipos; sin góndola ni flashback. |
| 3:03–final | Estudio de grabación | Chiste final, risas, aplausos y outro sin cambiar de locación. |


## Reglas de montaje

- Cortes directos al cambiar de interlocutor; nunca hacer zoom-out para presentar al siguiente personaje.
- En los diálogos, todos los cuerpos permanecen orientados de frente a cámara; no giran para hablar ni vuelven a girar al terminar.
- La cámara se mueve al interlocutor manteniendo un plano frontal ligeramente elevado.
- Conservar intactos los encuadres de las estaciones durante los 30 segundos de competencia.
- Mantener las listas privadas. No escribir las respuestas del rival en pantallas visibles para el otro equipo.
- No verbalizar ingredientes correctos durante el tiempo de juego.
- No mostrar una góndola ni una lista de ingredientes en el momento de recuerdo de Cindor. Entre 2:50 y 3:03 solo aparece el plano cenital de los equipos.
- El punto decisivo de Martina debe sentirse como reconocimiento y memoria, no como una respuesta inventada.
- Inés y Ramiro no son torpes: su derrota es ajustada y su especialidad debe verse durante toda la partida.
- La victoria se muestra con un marcador definitivo, sin suspenso falso después del buzzer. Al anunciar los 14 puntos, el equipo festeja saltando y bailando; al final del outro, aplaude en el estudio.
- Mantener movimientos de respiración, postura y mirada en personajes que no hablan.
- Las estaciones permanecen visibles durante los anuncios y resultados.

---

# 7. Dirección de arte y locaciones

## Intro exterior

- Cielo celeste visible y fachada monumental de Ingredora, con luz diurna.
- La placa de apertura imita la de T3E1: panel discreto en la parte superior; nunca cubrir toda la imagen.
- No mostrar ni un fotograma de la escena de cocina eliminada.

## Estudio de grabación

- Sala interior cerrada, con techo opaco y visible, paneles acústicos, consola, micrófonos, monitores y luces de estudio.
- El remate y todo el outro suceden en este mismo estudio, sin corte a otra locación.

## Escenario lower bracket

- Menor escala que la arena principal, pero arquitectura cuidada.
- Pantalla gigante con el título «INGREDORA CREATORS CHAMPIONSHIP · LOS ETIQUETADORES VS ENTRE PARTIDAS · LOWER BRACKET», ordenado en jerarquía clara.
- Techo interior completamente opaco; no debe verse el cielo desde dentro.
- No usar gradas dominantes, filas de asientos ni sillas alrededor del área central.
- Estaciones independientes, monitores y teclados visibles.
- Catering lateral solo si aparece de fondo; no distraer de la partida.

## Los Etiquetadores

- Inés y Ramiro son dos personajes distintos y reconocibles.
- Inés: cabello oscuro corto, anteojos y lupa pequeña.
- Ramiro: algo más alto, cabello peinado al costado y libreta.
- Vestuario sobrio, coordinado, sin parecer uniforme de laboratorio.
- Gestos precisos y controlados; nada de movimientos exagerados.

## Productos 3D

Modelos low-poly de alta calidad, con geometría limpia, materiales y etiquetas frontales basadas en fotografías de las presentaciones argentinas reales:

- Mantecol Clásico 111 g: envoltorio horizontal blanco/plata, extremos rojos, curvas rojas y grises, marca MANTEcol roja, variante Clásico, imagen de la barra y sellos negros.
- Milka Chocolate con Leche 55 g: envoltorio violeta, marca blanca y forma de tableta.
- Cindor Chocolatada Original 1 L: cartón de chocolatada con marca y volumen claramente reconocibles.

No copiar ingredientes ni textos de otras presentaciones. Usar las referencias del catálogo para validar las listas.

---

# 8. Sonido y música

- Música original de apertura de Entre Partidas durante el cold open y transición a la placa.
- Cocina: ambiente cálido y doméstico, sin música épica excesiva.
- Presentación de Los Etiquetadores: señal sonora breve y precisa.
- Rondas: tensión creciente, con espacio para que se entiendan las intervenciones.
- Cada ronda dura exactamente 30 segundos y termina con buzzer.
- La revelación del marcador debe dejar una pausa corta para que pese el 31–30.
- Flashback: caída breve de ambiente y recuerdo sonoro discreto; no usar música reconocible de terceros.
- Remate con risa original donde corresponda y tema de cierre original.
- Voces en español natural. Mantener voces ya aprobadas para los protagonistas.

---

# 9. Control de calidad

- [ ] Continúa el marcador 31–7 de T3E1.
- [ ] Entre Partidas sigue en lower bracket y otra derrota lo elimina.
- [ ] La partida contra Los Etiquetadores es la primera victoria de T3.
- [ ] Los rivales son Inés y Ramiro, dos personajes distintos.
- [ ] Inés se caracteriza por la memoria visual y la lectura de letra pequeña.
- [ ] Ramiro se caracteriza por recordar el orden de los ingredientes.
- [ ] Los tres productos coinciden con el catálogo argentino.
- [ ] Los ingredientes y puntajes son 10 / 9–8, 11 / 10–9 y 14 / 11–14.
- [ ] El acumulado final es Los Etiquetadores 30 — Entre Partidas 31.
- [ ] Martina reconoce carragenina a partir de la etiqueta que vio meses antes.
- [ ] La respuesta decisiva se escribe de forma privada; nadie la grita.
- [ ] La memoria se muestra con un flashback breve al supermercado.
- [ ] Los Etiquetadores son competentes y respetables.
- [ ] No se revela todavía el pasado de Ernesto ni aparece el Tano.
- [ ] La heladera de Martina vuelve a aparecer en el postcréditos, sin espacio libre.
- [ ] No hay zoom-out cuando cambia el personaje que habla.
- [ ] Personajes completos, con brazos alargados y sin manos visibles.
- [ ] MP4 vertical 720×1280, 30 FPS, con audio sincronizado.
- [ ] Presupuesto USD 0.

---

**FIN DEL GUION Y STORYBOARD — T3E2 «LOS ETIQUETADORES»**
