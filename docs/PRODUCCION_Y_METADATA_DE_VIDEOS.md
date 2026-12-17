# Producción de videos de Ingredora — estándar y registro

**Documento de referencia permanente para las próximas promos.**  
**Rama auditada:** `feature/ingredora-interface-mockup-ci`  
**Primera producción registrada:** `ingredora-gameplay-promo-v1`  
**Fecha de auditoría del código y CI:** 17 de diciembre de 2026.

Este documento complementa la [Guía Maestra de Producción](GUIA_MAESTRA_PRODUCCION_VIDEO.md). La Guía Maestra define el sistema general; este archivo conserva el método concreto de las promos de Ingredora, el registro de cada pieza, los metadatos que deben acompañarla y los controles que no se pueden omitir.

## Actualización vigente — 17 de diciembre de 2026

La revisión editorial solicitada separa sin ambigüedades los dos modos:

- **Modo Práctica:** sirve para entrenar, descubrir ingredientes y prepararse para los Desafíos Diarios. La simulación muestra diez productos aleatorios, 30 segundos por producto y 100 puntos por acierto. No muestra combos, segundos extra ni ranking.
- **Desafío Diario:** cada día presenta el mismo producto sorpresa para todos. Empieza con 15 segundos; los aciertos pueden sumar segundos extra según el nivel del ingrediente. En este modo se hacen combos y se compite por el ranking diario.

La locución vigente es: «El Modo Práctica es para entrenar y descubrir ingredientes. Así te preparás para los Desafíos Diarios. Cada día, el mismo producto sorpresa para todos. En el Desafío Diario hacés combos, ganás segundos y competís por el ranking».

La tarjeta visual del Desafío Diario también muestra explícitamente combos y ranking. Su inicio visual y de locución se adelantó a **20,3 s** para que la explicación entre completa antes del cierre. Los subtítulos definitivos se generan a partir de la duración real de cada frase.

**Estado de esta revisión:** código, voz, subtítulos, MP4 y metadatos actualizados en la rama de producción; CI completado correctamente. La revisión audiovisual humana completa sigue pendiente antes de aprobar la publicación.

> **Regla:** cada video nuevo debe tener un paquete de producción versionado, un MP4 final y un TXT de metadatos con el mismo nombre base. La documentación de la producción debe actualizarse antes de darlo por terminado.

## 1. Cómo se construyó la promo v1

La promo se genera desde código; no es una grabación de pantalla ni un montaje manual de clips.

### Arquitectura real de esta pieza

- **Paquete:** `public/studio/packages/ingredora-gameplay-promo.v1.json`.
- **Identificador:** `ingredora-gameplay-promo-v1`.
- **Preset:** `ingredora-gameplay`.
- **Motor de salida:** `src/engine/renderer.ts` + Mediabunny.
- **Diseño específico de la pieza:** `src/engine/ingredoraGameplay.ts`.
- **Render en navegador:** `render-ingredora.html` + `src/render-ingredora.ts`.
- **Automatización:** `scripts/render-ingredora-promo.mjs`.
- **Voz y tiempos de subtítulos:** `scripts/generate-ingredora-promo-voice.py`.
- **Workflow:** `.github/workflows/generate-ingredora-promo-voice.yml`.

**Distinción importante sobre Three.js:** el Content Studio tiene un motor que utiliza Three.js, pero esta promo concreta no es una escena 3D con modelos tridimensionales. El preset `ingredora-gameplay` dibuja las pantallas y animaciones con Canvas 2D en un lienzo lógico de 540 × 960, escalado al tamaño final 720 × 1280. El paquete tiene una escena de 1.050 fotogramas y una lista `objects` vacía; el diseño se resuelve mediante funciones de dibujo propias. Mediabunny codifica el WebM. No debemos describir esta pieza como una captura real ni como una escena 3D completa.

### Pipeline ejecutado

1. GitHub Actions obtiene la rama de la promo.
2. Instala Python 3.12, FFmpeg, eSpeak NG, Chromium, Playwright y dependencias de Node.
3. Descarga el packshot de Nutella Argentina de 350 g desde el sitio de Nutella y lo guarda en `public/studio/products/nutella-350g-ar.jpg`.
4. Genera la locución y `ingredora-gameplay-captions.json`; mide la duración real de cada frase y valida que no se superpongan ni excedan su escena.
5. Ejecuta `npm run build` para validar TypeScript y compilar Vite.
6. Vite sirve la página de render.
7. Playwright abre Chromium en modo headless y espera a que el render marque `done` o `error`.
8. El motor renderiza WebM a partir del paquete y los recursos.
9. FFmpeg convierte el WebM a MP4 H.264/AAC.
10. El workflow comprueba duración (34,5–35,5 s), códecs, resolución 720 × 1280, 30 FPS y decodificación completa de las pistas de video y audio.
11. Genera el TXT de publicación y hace commit de MP4, TXT, audio, subtítulos y packshot a la rama.

El primer render fue generado por [run 50084068563](https://github.com/matibh/ingredora-content-studio/actions/runs/50084068563). La revisión corregida quedó generada por [run 50093971886](https://github.com/matibh/ingredora-content-studio/actions/runs/50093971886). Después se reforzó el workflow y la validación final quedó confirmada por [Generate Ingredora promo narration — run 50095145563](https://github.com/matibh/ingredora-content-studio/actions/runs/50095145563): todos los pasos terminaron con estado `success`, incluidos generación de voz, subtítulos, build de TypeScript/Vite, render Chromium, conversión MP4, verificación técnica, escritura de metadatos y commit. La comprobación automática informó una duración final de **35,020 segundos**.

**Un CI exitoso solo confirma que el pipeline terminó y pasó sus verificaciones automáticas. No reemplaza la revisión humana del video completo ni significa que ya esté aprobado para publicar.**

## 2. Ficha técnica de la producción v1

| Campo | Valor registrado |
|---|---|
| ID | `ingredora-gameplay-promo-v1` |
| Nombre | Ingredora — Modo Práctica y Desafío Diario |
| Versión | v1 |
| Duración objetivo | 35 segundos |
| Resolución | 720 × 1280 |
| Relación | 9:16 vertical |
| Fotogramas | 30 FPS · 1.050 fotogramas |
| Motor de salida | Mediabunny |
| Composición específica | Canvas 2D dentro del motor del Studio |
| WebM intermedio | VP9 o VP8 según el codificador disponible |
| Audio del WebM | Opus |
| MP4 final configurado | H.264 / AAC |
| Parámetros FFmpeg | `libx264`, preset `medium`, CRF 21, `yuv420p`, AAC 160 kb/s, `+faststart` |
| Voz | Español argentino, femenina |
| Packshot | Nutella Argentina, frasco 350 g |
| Presupuesto de herramientas | USD 0; dependencias abiertas o gratuitas del workflow |

La resolución y duración provienen del paquete de producción y del workflow. El MP4 corregido está versionado en esta rama. El workflow verifica existencia, duración (34,5–35,5 s), códecs, dimensiones, FPS y decodificación completa; la revisión perceptual de imagen y audio sigue siendo un control separado.

### Recursos de la v1

- MP4: [`Contenido a subir/ingredora-gameplay-promo-v1.mp4`](../Contenido%20a%20subir/ingredora-gameplay-promo-v1.mp4)
- Metadatos: [`Contenido a subir/ingredora-gameplay-promo-v1.txt`](../Contenido%20a%20subir/ingredora-gameplay-promo-v1.txt)
- Paquete JSON: [`public/studio/packages/ingredora-gameplay-promo.v1.json`](../public/studio/packages/ingredora-gameplay-promo.v1.json)
- Código visual: [`src/engine/ingredoraGameplay.ts`](../src/engine/ingredoraGameplay.ts)
- Generador de voz: [`scripts/generate-ingredora-promo-voice.py`](../scripts/generate-ingredora-promo-voice.py)
- Workflow: [`generate-ingredora-promo-voice.yml`](../.github/workflows/generate-ingredora-promo-voice.yml)

## 3. Estructura visual de la promo v1

| Tiempo | Bloque | Qué se presenta |
|---|---|---|
| 0–8,1 s | Apertura | Identidad Ingredora, pregunta inicial y packshot de Nutella 350 g. |
| 8,1–19,1 s | Modo Práctica | Mockup de entrenamiento: navegación, producto, temporizador, respuestas y puntos; sin combos ni ranking. |
| 19,1–20,3 s | Resultado | Pantalla breve con el resumen de la ronda de práctica. |
| 20,3–30,4 s | Desafío Diario | Tarjeta de intriga: mismo producto sorpresa para todos, 15 segundos iniciales, combos, segundos extra por acierto según el nivel y ranking diario. No se muestra una partida del desafío diario. |
| 30,4–35 s | Cierre | Logo, partículas, destellos y CTA «Jugá en Ingredora.com». |

### Contenido que debe mantenerse correcto

- Usar siempre **Modo práctica**, no «Practice».
- Llamar **desafío diario** al modo compartido; evitar el término «Daily» en la comunicación pública.
- Explicar que el desafío diario cambia cada día y presenta el mismo producto a todos los usuarios.
- El desafío diario arranca con 15 segundos; cada acierto puede agregar tiempo según el nivel configurado para el ingrediente.
- El Modo Práctica tiene 30 segundos por producto, es para entrenar y no incluye combos, segundos extra ni ranking.
- El ranking corresponde exclusivamente al Desafío Diario; no presentarlo como una función del Modo Práctica.
- No revelar anticipadamente el producto del desafío diario ni mostrar su gameplay en una promo que solo debe explicarlo.
- No afirmar que una marca patrocina o colabora con Ingredora por el solo hecho de mostrar un packshot.

## 4. Locución, música y subtítulos v1

### Voz

El generador intenta usar **Microsoft Edge TTS — `es-AR-ElenaNeural`**, con velocidad `+8%`, pitch `+0Hz` y volumen `+0%`. Si no está disponible, usa eSpeak NG con voz `es-la+f3`, velocidad 166, pitch 68 y amplitud 170.

La ejecución registrada generó la voz con `es-AR-ElenaNeural (Microsoft Edge TTS)`. El MP3 queda en `public/studio/audio/ingredora-gameplay-voice-es-AR.mp3`.

### Música

La música de esta promo se sintetiza localmente mediante Web Audio; no depende de una pista descargada ni de una API paga. El tema seleccionado es `game-show`, a **140 BPM**, con progresión armónica, bajo, metales, teclas eléctricas y batería sintetizados. La música se mezcla debajo de la voz.

### Subtítulos

- Texto blanco y negrita.
- Contorno negro; sin caja.
- Centrado horizontalmente.
- Máximo dos líneas, con corte equilibrado.
- Márgenes y ancho máximo definidos por el código.
- Los tiempos se guardan en `public/studio/audio/ingredora-gameplay-captions.json`.

### Tiempos generados en la revisión vigente (run 50099724124)

| Inicio | Fin | Locución |
|---:|---:|---|
| 0,000 | 2,616 | ¿Creés que sabés qué estás comiendo? |
| 2,776 | 7,312 | Esto es Ingredora: descubrí los ingredientes de productos reales. |
| 8,100 | 12,156 | El Modo Práctica es para entrenar y descubrir ingredientes. |
| 12,316 | 15,532 | Así te preparás para los Desafíos Diarios. |
| 20,300 | 24,260 | Cada día, el mismo producto sorpresa para todos. |
| 24,420 | 29,484 | En el Desafío Diario hacés combos, ganás segundos y competís por el ranking. |
| 30,600 | 33,432 | Entrá a Ingredora punto com y jugá. |

Las frases se generan por separado con Edge TTS `es-AR-ElenaNeural`. El programa mide cada archivo de audio, ubica cada frase dentro de la escena correspondiente y deja 160 ms entre frases consecutivas. Las dos frases del desafío diario terminan antes de que desaparezca su tarjeta; el cierre entra después del cambio a la escena final.

## 5. Correcciones aplicadas a la revisión regenerada

La auditoría de la primera salida detectó inconsistencias en el puntaje, el tiempo simulado y la locución. La generación anterior quedó registrada en el run **50095145563**. La revisión vigente que separa Modo Práctica y Desafío Diario fue generada y validada por **Generate Ingredora promo narration — run 50099724124**.

| Hallazgo en el render anterior | Corrección aplicada |
|---|---|
| El gameplay y la pantalla de resultado no tenían una única puntuación coherente. | Una única fuente `ROUND_ANSWERS` alimenta la partida y el resultado. En la versión actual, la práctica asigna 100 puntos por cada uno de los cuatro ingredientes correctos simulados: 400 puntos. No hay multiplicador de combo en este modo. |
| Los dos últimos intentos no aparecían antes de cambiar a resultados. | La escala del temporizador ahora recorre los 30 segundos durante los 11 segundos de la escena de Modo práctica. Los cinco intentos quedan visibles antes del resultado. |
| La pantalla final tenía valores escritos manualmente y no derivados de la partida. | El resultado obtiene sus 400 puntos y los cuatro ingredientes descubiertos desde los mismos datos del gameplay. |
| Varias frases de locución se superponían. | El generador mide la duración real de cada audio con ffprobe y programa las frases secuencialmente, con 160 ms de separación. Falla si detecta una superposición o si una frase excede su escena. |
| La explicación del desafío diario empezaba antes de aparecer su tarjeta. | La tarjeta y la locución del Desafío Diario ahora comienzan juntas a los 20,3 s. Las dos frases terminan antes de la salida de esa escena a los 30,4 s. |
| El texto utilizaba «tier». | La explicación pública utiliza «nivel del ingrediente». |
| El paquete guardaba una hora de creación incorrecta. | Se corrigió `createdAt` a `2026-12-17T12:45:00-03:00` para esta revisión del paquete. |

### Guion vigente de voz

- **Apertura (0–8,1 s):** pregunta inicial e identidad de Ingredora.
- **Modo Práctica (8,1–19,1 s):** preparación y entrenamiento para los Desafíos Diarios; no se atribuyen combos ni ranking a este modo.
- **Resultados (19,1–20,3 s):** resumen visual breve de la ronda de práctica.
- **Desafío Diario (20,3–30,4 s):** mismo producto sorpresa para todos; combos, segundos extra y ranking diario.
- **Cierre (30,4–35 s):** logo y llamada a jugar en Ingredora.com.

Las frases definitivas y sus tiempos exactos se generan desde el audio real y quedan guardados en `public/studio/audio/ingredora-gameplay-captions.json`. Ese archivo es la fuente de verdad para los subtítulos; no estimar los tiempos a mano.

### Estado de validación

El run **50099724124** terminó con `success`. El build TypeScript/Vite pasó; Chromium produjo el WebM y FFmpeg exportó el MP4. La ejecución validó duración de 35 segundos, H.264, 720 × 1280, 30 FPS, AAC y decodificación completa. La generación de voz y subtítulos pasó, con frases secuenciales sin superposición y dentro de sus escenas. Se creó la hoja de control visual. El estado sigue siendo `CI_PASSED_REVIEW_PENDING`: no se declara `APPROVED` hasta una revisión perceptual humana completa del MP4, incluyendo imagen, legibilidad móvil, música y voz.

## 6. Metadatos de publicación de la v1

El archivo de publicación actual ya está versionado junto al MP4. Mantener su formato de tres campos:

**TITLE**

Ingredora — ¿Cuántos ingredientes podés descubrir?

**DESCRIPTION**

Conocé Ingredora: el juego para descubrir los ingredientes de productos reales. El Modo Práctica te permite entrenar con 10 productos aleatorios y 30 segundos por producto para prepararte para los Desafíos Diarios. Cada día aparece un producto sorpresa, el mismo para todos. En el Desafío Diario hacés combos, ganás segundos extra según el nivel del ingrediente y competís por el ranking. Entrá a https://ingredora.com y poné a prueba lo que sabés.

**HASHTAGS**

#Ingredora #DesafioDeIngredientes #FoodGame #Argentina

El TXT de cada producción contiene únicamente `TITLE:`, `DESCRIPTION:` y `HASHTAGS:`. No agregar configuración técnica, notas internas, contraseñas ni estado de aprobación a ese TXT.

## 7. Convención obligatoria para todos los próximos videos

### Archivos

Para cada pieza crear, como mínimo:

- `Contenido a subir/<slug>-v1.mp4`: MP4 final.
- `Contenido a subir/<slug>-v1.txt`: metadatos de publicación.
- `public/studio/packages/<slug>.v1.json`: paquete de producción versionado.
- Recursos necesarios bajo `public/studio/audio/` y `public/studio/products/`, con nombres únicos y estables.
- Registro de la pieza en este documento: objetivo, mensaje, escenas, ficha técnica, workflow, metadatos y revisión.

Si hay una segunda edición, incrementar versión (`v2`) y conservar el historial en Git. No sobrescribir un MP4 ya publicado sin registrar que es una nueva versión.

### Flujo de trabajo

1. Definir objetivo, audiencia, plataforma principal, idioma, CTA y una sola idea central.
2. Verificar todos los datos del producto y las funcionalidades de Ingredora que aparecen en el guion.
3. Escribir guion de voz y storyboard con duración para cada bloque.
4. Preparar el paquete JSON con ID, versión, FPS, resolución, escenas, preset y assets.
5. Diseñar las escenas en el motor apropiado. No elegir Three.js, Canvas o PixiJS por costumbre: conservar la ruta existente que corresponda al tipo de pieza y documentar cualquier cambio.
6. Generar voz. Medir la duración real de cada frase antes de fijar los siguientes tiempos.
7. Crear subtítulos desde los tiempos definitivos de la voz. Evitar segmentos solapados y comprobar visualmente cada corte.
8. Renderizar WebM y convertir a MP4 mediante el workflow existente.
9. Generar el TXT con título, descripción y hashtags revisados.
10. Reproducir el MP4 entero, en pantalla grande y en un teléfono; revisar también el audio con auriculares o parlantes.
11. Comprobar hechos, puntuaciones, temporizadores, texto, safe areas, CTA, duración, resolución, FPS, audio y reproducción.
12. Guardar MP4, TXT y paquete; completar el registro de producción y dejar constancia de qué se verificó.
13. Solo después de la aprobación humana marcar la producción como lista para publicar.

### Plantilla de metadatos

Copiar `Contenido a subir/PLANTILLA_METADATA.txt` y completar los tres campos. El nombre del TXT debe coincidir con el MP4. La plantilla no reemplaza la metadata específica: cada video necesita título, descripción y hashtags propios.

### Estados

- `PLANNED`: idea o guion pendiente.
- `IN_PRODUCTION`: paquete, assets o render en curso.
- `CI_PASSED_REVIEW_PENDING`: render automatizado completado; falta revisión audiovisual humana.
- `APPROVED`: MP4, metadata y QA revisados por una persona.
- `PUBLISHED`: publicación confirmada manualmente con su URL registrada.

No confundir `CI_PASSED_REVIEW_PENDING` con `APPROVED` o `PUBLISHED`.

## 8. Registro de próximas producciones

Agregar una ficha nueva por cada video con esta estructura:

### [ID y título de la pieza]

- **Versión:**
- **Estado:**
- **Objetivo / audiencia:**
- **Mensaje central:**
- **CTA:**
- **Plataformas / idioma:**
- **Paquete JSON:**
- **MP4:**
- **TXT de metadatos:**
- **Duración / resolución / FPS:**
- **Pipeline / workflow / run:**
- **Locución y música:**
- **Storyboard con tiempos:**
- **QA técnico:**
- **QA audiovisual humano:**
- **Observaciones y cambios para la siguiente versión:**

---

**Fuente de verdad:** el código y los recursos versionados de la rama prevalecen sobre cualquier descripción antigua. Cada cambio técnico importante debe reflejarse aquí y en la Guía Maestra cuando afecte el proceso general.
