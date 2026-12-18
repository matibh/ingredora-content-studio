# ENTRE PARTIDAS — T3E5
# Los del Depósito

**Estado:** guion dialogado y storyboard v1 para producción.  
**Continuidad:** continuación directa de T3E4 «Las Gemelas del Sabor». Entre Partidas ganó 43–42 y llega a su cuarta partida consecutiva en la lower bracket.  
**Biblia:** [Temporada 3 — El camino a la final](../temporada-3-biblia-narrativa.md).  
**Elenco:** Bruno, Martina, Tomás, Valentina y Ernesto; Mora como anfitriona y especialista independiente del catálogo; Cata y Pipo, Los del Depósito.  
**Locaciones:** oficina/archivo de Mora, fachada canónica de las oficinas de Ingredora, arena de lower bracket ambientada como depósito y archivo de productos.  
**Duración objetivo:** 4:10–4:45, con tres rondas reales de 30 segundos.  
**Formato:** MP4 vertical 9:16, 720×1280, 30 FPS.  
**Motor:** Three.js, reutilizando la fachada de T3E1, la arena, el estudio y los rigs maestros aprobados.  
**Presupuesto:** USD 0.

---

## 1. Función del episodio

La cuarta victoria de Entre Partidas en la lower bracket demuestra que una etiqueta no cuenta toda la historia. Cata y Pipo conocen envases, presentaciones viejas, tamaños y productos que dejaron de verse en los comercios. Están acostumbrados a reconocer un paquete por su silueta y su época.

Mora tiene una ventaja diferente: conoce el catálogo, las equivalencias y las versiones regionales. No basta con reconocer una marca; hay que identificar qué presentación exacta está frente al equipo.

**Salvadora:** Mora, sin convertirse en integrante de Entre Partidas ni escribir respuestas. Como anfitriona, presenta para ambos equipos el dato público de procedencia que aparece en el producto final. Su conocimiento previo les permite a sus compañeros interpretar esa pista.

**Resultado previsto:** Entre Partidas gana 33–32.  
**Progresión:** cuarta victoria consecutiva en lower bracket. Una derrota más sigue significando eliminación.

## 2. Continuidad obligatoria

- T3E1: Modo Pro 31 — Entre Partidas 7.
- T3E2: Entre Partidas 31 — Los Etiquetadores 30.
- T3E3: Entre Partidas 54 — Los Hermanos Flash 53.
- T3E4: Entre Partidas 43 — Las Gemelas del Sabor 42.
- T3E5: Entre Partidas 33 — Los del Depósito 32.
- El equipo sigue en lower bracket. No clasifica todavía a la final.
- Mora es anfitriona independiente. No se sienta en la estación, no tipea por Entre Partidas y no revela ingredientes privados.
- Cuando Mora comunica que el Heinz es una presentación importada de México, ambos equipos reciben el mismo dato público. No es una pista secreta ni una ventaja exclusiva.
- Cata y Pipo son buenos competidores. Su error no es falta de inteligencia: confían demasiado en una versión antigua que conocen.
- No revelar todavía el pasado de Ernesto, Alimentos del Plata como su antigua empresa ni la existencia de Los del Turno Noche.
- En una caja del archivo de Mora aparece brevemente una vieja identificación con el texto «ALIMENTOS DEL PLATA». Mora la encuentra, pero no sabe ni explica su vínculo con Ernesto.

## 3. Los rivales: Cata y Pipo

**Cata**
- Metódica, ordenada y precisa.
- Lleva registros, fichas y planillas de inventario.
- Recuerda presentaciones, tamaños, códigos y cambios de envase.
- No improvisa; cuando tiene un registro, confía en él.

**Pipo**
- Curioso, entusiasta y algo nostálgico.
- Encuentra productos que ya no se ven en las góndolas.
- Reconoce envases de lejos y recuerda versiones viejas.
- Habla de los paquetes como si fueran piezas de museo.

**Rasgo de dupla:** Cata sabe dónde está archivado cada producto; Pipo sabe qué producto es apenas ve el envase. Se corrigen con naturalidad.

**Remate canónico después de perder:**

**PIPO:** Ese producto ya no existe.  
**MORA:** La información sigue existiendo.  
**CATA:** Eso es bastante molesto.

## 4. Formato de la partida

Se mantienen las reglas oficiales de T3:

1. Tres productos argentinos del catálogo de Ingredora, presentados uno por vez.
2. Los equipos responden simultáneamente durante 30 segundos por producto.
3. Cada equipo utiliza una computadora y una lista privada.
4. Bruno tipea por Entre Partidas; Cata tipea por Los del Depósito.
5. Un punto por ingrediente correcto, único y validado contra el catálogo.
6. Al terminar cada ronda se anuncian aciertos y marcador acumulado.

### Productos y marcador

| Ronda | Producto | Ingredientes del catálogo | Los del Depósito | Entre Partidas |
|---|---|---:|---:|---:|
| 1 | Chocolino Cacao en Polvo — 180 g | 10 | 8 | 9 |
| 2 | Maná Bañada — 23 g | 21 | 18 | 15 |
| 3 | Ketchup Heinz importado de México — 397 g | 9 | 6 | 9 |
| **Total** | | **40** | **32** | **33** |

**Resultado final: ENTRE PARTIDAS 33 — LOS DEL DEPÓSITO 32.**

### IDs y validación del catálogo

Repositorio argentino: [matibh/whats-inside-catalog — data/products.json](https://github.com/matibh/whats-inside-catalog/blob/main/data/products.json).

- `chocolino-la-virginia-ar-180g` — 10 ingredientes. Fuente: [ShelfPedia / Open Food Facts](https://shelfpedia.com/es-ar/producto/7790150830857-chocolino/) y [sitio oficial de La Virginia](https://www.lavirginia.com.ar/producto/chocolino-cacao-en-polvo/).
- `mana-banada-ar-23g` — 21 ingredientes. Fuente de transcripción de la etiqueta: [Golosinas Argentinas, Maná Bañada 23 g](https://www.youtube.com/watch?v=hfhOkS5YXlw). Referencia oficial de producto: [Arcor — Maná Bañada](https://www.arcor.com/ar/alimentacion-productos-porcion-justa).
- `heinz-ketchup-397g-mx-ar` — 9 ingredientes. Presentación doypack importada de México; fuente de la etiqueta, origen y contenido: [Jumbo Argentina — Ketchup Heinz 397 g](https://www.jumbo.com.ar/ketchup-397-gr-heinz/p).

El catálogo es la fuente de verdad. No duplicar ni transcribir manualmente listas en el paquete de render; validar por ID. No agregar advertencias de alérgenos ni normalizar como ingredientes independientes los duplicados/sinónimos de JMAF.

## 5. Guion dialogado

### ESCENA 1 — ARCHIVO DE MORA / COLD OPEN
**Tiempo estimado:** 0:00–0:22  
**Locación:** oficina de catalogación de Mora. Dos monitores, cajas de archivo, fichas y comparaciones de envases. Orden tecnológico, no una oficina corporativa genérica.

Mora compara dos fichas de la misma marca. En una pantalla aparecen dos presentaciones con códigos y procedencias diferentes. No mostrar listas completas de ingredientes.

**BRUNO:** ¿Son el mismo producto?

**MORA:** La misma marca.

**BRUNO:** Es lo que pregunté.

**MORA:** Y no es lo mismo.

Tomás se acerca y mira ambos envases.

**TOMÁS:** ¿Y si los probamos?

**MORA:** No estamos catalogando sabores. Estamos catalogando versiones.

**MARTINA:** Eso es lo que hace siempre.

**ERNESTO:** ¿Y el depósito tiene comida?

**MORA:** Tiene cajas.

**ERNESTO:** Bueno. Algo es algo.

**[SFX: risa.mp3 después del remate.]**

Mora guarda unas fichas en una caja antigua. En el interior hay una pequeña identificación metálica envejecida. El texto **ALIMENTOS DEL PLATA** aparece por un instante. Mora la mira, la aparta y sigue trabajando. No se explica nada.

Corte directo a la placa.

### PLACA DE TÍTULO

**INGREDORA ORIGINALS**  
**ENTRE PARTIDAS**  
**T3E5 · LOS DEL DEPÓSITO**

Una placa limpia, centrada y legible, de 2–3 segundos.

Después, plano exterior del mismo edificio de Ingredora usado en T3E1 y T3E4. No diseñar una segunda sede ni cambiar la arquitectura: reutilizar la fachada canónica.

### ESCENA 2 — PRESENTACIÓN EN EL DEPÓSITO
**Tiempo estimado:** 0:25–0:55  
**Locación:** arena de lower bracket con ambientación de depósito de archivo. Estanterías altas a los laterales, cajas etiquetadas, carros de inventario y espacio central abierto para competir.

Mora presenta a los rivales. Cata sostiene una carpeta de inventario; Pipo mira los paquetes exhibidos en una estantería.

**MORA:** Entre Partidas llega con tres victorias consecutivas en la lower bracket. Hoy se enfrenta a dos especialistas en presentaciones y versiones: Cata y Pipo, Los del Depósito.

**CATA:** Tenemos registrado cada tamaño, cada envase y cada cambio.

**PIPO:** Hasta los que ya no se fabrican.

**CATA:** Y los que cambiaron de nombre.

**PIPO:** Y los que nadie pidió que guardáramos.

**TOMÁS:** ¿Y qué hacen con todo eso?

**PIPO:** Esperamos que vuelva.

**MARTINA:** No va a volver.

**PIPO:** Por eso esperamos.

**[SFX: risa.mp3 después del remate.]**

Cata mira a Pipo y vuelve a ordenar su carpeta.

**CATA:** Estamos listos.

### ESCENA 3 — LAS REGLAS
**Tiempo estimado:** 0:55–1:08

En la pantalla aparece:

**LOWER BRACKET**  
**3 PRODUCTOS · 30 SEGUNDOS CADA UNO**  
**1 PUNTO POR INGREDIENTE CORRECTO**  
**RESPUESTAS PRIVADAS Y SIMULTÁNEAS**

**MORA:** Tres productos, treinta segundos por ronda. Una computadora por equipo. Las listas son privadas. Gana quien reúna más ingredientes correctos.

Bruno se sienta frente al teclado.

**BRUNO:** Esta vez vamos a mirar el producto antes de responder.

**TOMÁS:** ¿Eso no era lo que hacíamos?

**MARTINA:** No siempre.

**[SFX: risa.mp3 después del remate.]**

Cata abre su carpeta y Pipo se coloca a su lado.

### ESCENA 4 — RONDA 1: CHOCOLINO CACAO EN POLVO
**Tiempo de juego:** 30 segundos.  
**Máximo del catálogo:** 10 ingredientes.  
**Resultado:** Los del Depósito 8 — Entre Partidas 9.

La pantalla revela **Chocolino Cacao en Polvo, 180 g**. Hero shot del paquete amarillo actual, con la marca Chocolino azul/blanca/roja, las chispitas granuladas y el vaso de chocolatada. No mostrar la lista de ingredientes.

**MORA:** Primer producto: Chocolino, cacao en polvo, ciento ochenta gramos.

**PIPO:** ¡Ese lo conozco desde siempre!

**CATA:** La presentación cambió.

**PIPO:** El paquete cambió. El sabor no.

**CATA:** No son lo mismo.

Comienza el contador. Bruno tipea y el equipo aporta ideas. Cata revisa su ficha; Pipo recuerda envases amarillos anteriores. Los movimientos deben ser coordinados, sin mostrar ni verbalizar listas privadas.

**BRUNO:** Esperen. Primero la versión.

**MARTINA:** Bien. No mezclemos paquetes.

**MORA:** ¡Últimos cinco segundos!

Buzzer.

**MORA:** Los del Depósito consiguen ocho. Entre Partidas, nueve.

Marcador: **LOS DEL DEPÓSITO 8 — ENTRE PARTIDAS 9**.

**PIPO:** ¡Nos ganó una vitamina!

**CATA:** Nos ganaron varias.

**[SFX: risa.mp3 después del remate.]**

### ESCENA 5 — RONDA 2: MANÁ BAÑADA
**Tiempo de juego:** 30 segundos.  
**Máximo del catálogo:** 21 ingredientes.  
**Resultado:** Los del Depósito 18 — Entre Partidas 15.

La pantalla revela **Maná Bañada, 23 g**. Plano cercano del envoltorio individual amarillo, la marca Maná, la galletita bañada en chocolate semiamargo y el peso de 23 g. No sustituirlo por otra galletita Maná.

**MORA:** Segundo producto: Maná Bañada, veintitrés gramos.

Pipo sonríe y apunta al paquete.

**PIPO:** ¡La chiquita! Esa no falla.

**CATA:** Es una sola galletita, pero la declaración es larga.

**TOMÁS:** ¿Veintiún ingredientes en una galletita?

**ERNESTO:** Las cosas chicas también tienen su historia.

**BRUNO:** No me asusten.

**[SFX: risa.mp3 después del remate.]**

Comienza el contador. Cata y Pipo trabajan con mucha precisión. Pipo reconoce el formato individual y Cata lleva el orden. Entre Partidas intenta no apurarse.

**PIPO:** ¿Te acordás del envoltorio anterior?

**CATA:** Sí. Pero estamos jugando con este.

**MARTINA:** Bien. Eso mismo.

**MORA:** ¡Últimos cinco segundos!

Buzzer.

**MORA:** Dieciocho para Los del Depósito y quince para Entre Partidas.

Marcador acumulado: **LOS DEL DEPÓSITO 26 — ENTRE PARTIDAS 24**.

**BRUNO:** Dos puntos. Seguimos ahí.

**TOMÁS:** Cerca del depósito.

**ERNESTO:** ¿Y el depósito tiene comedor?

**[SFX: risa.mp3 después del remate.]**

### ESCENA 6 — RONDA 3: KETCHUP HEINZ IMPORTADO DE MÉXICO
**Tiempo de juego:** 30 segundos.  
**Máximo del catálogo:** 9 ingredientes.  
**Resultado:** Los del Depósito 6 — Entre Partidas 9.

La pantalla revela **Ketchup Heinz, 397 g**. El envase es un doypack rojo con tapa esquinera, marca Heinz blanca dentro del escudo y dos sellos negros frontales. La presentación que se utiliza en el episodio es la importada de México.

Antes del buzzer, Mora informa el dato que aparece en la presentación y en el registro del producto:

**MORA:** Último producto: Ketchup Heinz, trescientos noventa y siete gramos. Esta presentación es importada de México.

Cata y Pipo se miran.

**CATA:** Heinz. La conocemos.

**PIPO:** Heinz es Heinz.

**MORA:** La marca no alcanza. Hay que identificar la versión exacta.

**[SFX: risa.mp3 después del remate.]**

Empieza el contador. Ambos equipos reciben el mismo producto y el mismo dato de origen. Cata y Pipo confían demasiado en la fórmula que recuerdan de otras presentaciones. Entre Partidas recuerda lo que Mora les enseñó en su oficina: comparar origen y versión antes de confiar en la memoria.

**BRUNO:** No busquemos la receta de siempre. Busquemos esta presentación.

**MARTINA:** El origen cambia la referencia.

**VALENTINA:** Es la versión mexicana.

Mora observa desde su puesto, sin acercarse al teclado ni dictar respuestas.

**PIPO:** ¿La misma marca, pero no la misma fórmula?

**CATA:** Seguí con la lista.

**MORA:** ¡Últimos cinco segundos!

Buzzer. Las listas se validan en privado.

**MORA:** Los del Depósito consiguen seis.

Pausa breve.

**MORA:** Entre Partidas consigue nueve.

Marcador final: **ENTRE PARTIDAS 33 — LOS DEL DEPÓSITO 32**.

La pantalla sostiene el resultado. Bruno y el resto del equipo celebran. Mora sonríe, pero no se suma al festejo como integrante.

**BRUNO:** ¡La versión! ¡Era la versión!

**MORA:** El Heinz de esta presentación registra aromatizantes naturales de tomillo y romero.

**PIPO:** ¿Tomillo y romero en ketchup?

**CATA:** Estaba en el catálogo.

**MORA:** Y en la versión que correspondía.

**[SFX: risa.mp3 después del remate.]**

### ESCENA 7 — EL REMATE DE LOS DEL DEPÓSITO
**Tiempo estimado:** 3:45–4:05

Cata cierra su carpeta. Pipo mira el paquete Heinz una vez más.

**PIPO:** Ese producto ya no existe.

Mora se acerca a la pantalla de resultados.

**MORA:** La información sigue existiendo.

Cata mira a Mora, resignada.

**CATA:** Eso es bastante molesto.

**[SFX FINAL: risa-y-outro.mp3 una sola vez, inmediatamente después de «Eso es bastante molesto». No disparar risa.mp3 en este remate.]**

### POSTCRÉDITOS — UNA COMPARACIÓN MÁS

Mientras suena el tramo final del archivo combinado, corte a la oficina de Mora. Ella cierra la computadora, mira la caja de archivo que ordenó y vuelve a abrir la computadora.

**MORA:** Una comparación más.

La cámara muestra la pequeña identificación vieja de **ALIMENTOS DEL PLATA** que había encontrado en la caja. No aparece Ernesto, no se explica el nombre y no se revela el vínculo.

Durante los últimos 2–3 segundos del audio/outro, aparece la placa final:

**ENTRE PARTIDAS**  
**T3E5 · LOS DEL DEPÓSITO**  
**CONTINUARÁ…**

---

## 6. Storyboard y dirección de cámara

| Tiempo aprox. | Plano | Acción |
|---|---|---|
| 0:00–0:22 | Oficina de Mora, detalle de dos monitores y cajas | Comparación de versiones y pista visual del archivo antiguo. |
| 0:22–0:25 | Placa | Ingredora Originals y título. |
| 0:25–0:30 | Fachada exterior | Reutilizar exactamente el edificio canónico de T3E1. |
| 0:30–0:55 | Depósito/arena, plano general y medios | Presentación de Cata y Pipo; estanterías laterales, centro despejado. |
| 0:55–1:08 | Mora y pantallas | Reglas; mostrar a Mora y luego a los dos equipos. |
| 1:08–1:45 | Ronda 1 | Chocolino 180 g; scoreboard grande y resultado 8–9. |
| 1:45–2:25 | Ronda 2 | Maná Bañada 23 g; presentación pequeña y legible; resultado acumulado 26–24. |
| 2:25–3:05 | Ronda 3 | Heinz mexicano 397 g; close-up del doypack y dato público de procedencia. |
| 3:05–3:35 | Marcador y reacciones | Resultado 33–32 y festejo de Entre Partidas. |
| 3:35–4:05 | Planos medios | Remate de Pipo, Mora y Cata. |
| 4:05–4:15 | Oficina de Mora / postcréditos | Reapertura de computadora e identificación Alimentos del Plata. |
| 4:15–4:18 | Placa final | T3E5 · Los del Depósito · Continuará. |

## 7. Dirección de arte y productos 3D

### Depósito de archivo

- Arena de competencia con piso abierto y pantalla principal grande.
- Estanterías altas a ambos laterales; cajas y archivadores ordenados, no una pared desordenada de objetos.
- Etiquetas neutras de inventario: año, lote, tamaño o número de caja; no inventar información de marcas reales.
- Un carro de depósito, una escalera móvil y carpetas de Cata.
- Colores: azul petróleo, metal gris, madera gastada y etiquetas crema.
- Mantener el centro despejado para que los personajes y productos sean claros en vertical.

### Oficina de Mora

- Dos monitores con tarjetas de comparación y fichas de catálogo.
- Estantería corta con paquetes archivados, cajas y carpetas.
- Lector de códigos y tarjetas de versiones.
- La identificación «ALIMENTOS DEL PLATA» aparece solo al final, con aspecto antiguo. No incluir foto del Tano ni de Ernesto.

### Identidad de Cata y Pipo

- Cata: cabello recogido, vestuario azul/verde petróleo, carpeta o planilla, postura ordenada.
- Pipo: cabello algo más desordenado, vestuario terracota/ocre, energía curiosa; lleva una caja pequeña o un envase antiguo.
- Siluetas distintas y expresiones propias. No clonar los rigs.
- Mantener brazos alargados y sin manos visibles, como el resto del elenco.

### Chocolino Cacao en Polvo — 180 g

- Paquete flexible amarillo vertical.
- Logo Chocolino grande en óvalo azul con detalle rojo.
- Personaje de cacao sonriente con vaso de chocolatada.
- Texto «Chispitas Granuladas», «180 g», símbolos de fortificación B y zinc, sellos Sin TACC y octógono de exceso de azúcar cuando corresponda a la referencia frontal consultada.
- No confundirlo con Chocolino Bolitas, que usa otro paquete y otra categoría.

### Maná Bañada — 23 g

- Envoltorio individual amarillo, horizontal y pequeño.
- Marca Maná visible; nombre «BAÑADA».
- Imagen de una galletita tipo María rellena sabor limón y bañada en chocolate semiamargo.
- Incluir «23 g» y el claim de chocolate que aparece en la referencia histórica del paquete.
- No representarla como una bolsa de galletitas múltiples.

### Ketchup Heinz importado de México — 397 g

- Doypack vertical rojo, con base inferior ancha y tapa esquinera blanca.
- Escudo Heinz blanco y verde centrado, tomate visible, «397 g» y el «57» de la marca.
- Dos sellos frontales negros de advertencia como en la referencia mexicana.
- No usar la botella rígida estadounidense ni una botella squeeze genérica: esta versión es un doypack de importación mexicana.

## 8. Audio, render y QA

- Voces Edge TTS gratuitas, español rioplatense y personajes con timbres diferenciados.
- Reutilizar la música de apertura original de la serie.
- Cada chiste termina con el archivo original `risa.mp3` inmediatamente después de la última línea; dejar que se escuche antes de seguir.
- El último remate «Eso es bastante molesto» usa únicamente `risa-y-outro.mp3`, una sola vez. No disparar además `risa.mp3`.
- Usar un buzzer al final de cada ronda de 30 segundos.
- Subtítulos centrados, grandes y legibles, máximo dos líneas. Mora tiene fragmentos de diálogo separados cuando se extienda una explicación.
- Mantener el marcador acumulado grande y visible durante toda la competencia y el resultado final 33–32.
- Exportar MP4 vertical 720×1280, 30 FPS, 9:16.
- USD 0; no usar APIs pagas.

### QA obligatorio

- [ ] La fachada exterior es exactamente la misma de T3E1.
- [ ] Mora aparece como anfitriona; no compite ni tipea por Entre Partidas.
- [ ] Cata y Pipo tienen apariencias diferenciadas.
- [ ] Los tres IDs del catálogo son correctos: Chocolino 10, Maná Bañada 21, Heinz México 9.
- [ ] No se repiten productos de T3E1–T3E4.
- [ ] Las tres rondas duran 30 segundos reales.
- [ ] Los resultados son 8–9, 18–15 y 6–9.
- [ ] El acumulado pasa por 8–9 y 26–24, y termina 33–32.
- [ ] El dato de origen México se comunica a ambos equipos antes del buzzer.
- [ ] No se verbalizan ni se muestran listas privadas durante las rondas.
- [ ] La diferencia de la versión Heinz se resuelve con la ficha del catálogo y la procedencia, no con ingredientes inventados.
- [ ] El remate final dispara una sola vez `risa-y-outro.mp3`.
- [ ] Mora encuentra la identificación Alimentos del Plata en su caja, sin revelar aún el vínculo con Ernesto.
- [ ] El postcréditos dura 3–5 segundos y la placa final permanece legible.
- [ ] Revisar fotogramas de los tres paquetes, la fachada, presentación de Cata/Pipo, scoreboard 33–32, identificación antigua y placa final.
- [ ] Revisar el MP4 completo y la sincronización de voces, risas y subtítulos antes de considerarlo aprobado.
