# Producción de videos de Ingredora — estándar y registro

**Documento de referencia permanente para las próximas promos.**  
**Rama auditada:** `feature/ingredora-interface-mockup-ci`  
**Primera producción registrada:** `ingredora-gameplay-promo-v1`  
**Fecha de auditoría del código y CI:** 17 de diciembre de 2026.

Este documento complementa la [Guía Maestra de Producción](GUIA_MAESTRA_PRODUCCION_VIDEO.md). La Guía Maestra define el sistema general; este archivo conserva el método concreto de las promos de Ingredora, el registro de cada pieza, los metadatos que deben acompañarla y los controles que no se pueden omitir.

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
4. Genera la locución y `ingredora-gameplay-captions.json`.
5. Vite sirve la página de render.
6. Playwright abre Chromium en modo headless y espera a que el render marque `done` o `error`.
7. El motor renderiza WebM a partir del paquete y los recursos.
8. FFmpeg convierte el WebM a MP4.
9. El workflow comprueba que el MP4 exista y que su duración esté entre 34,5 y 35,5 segundos.
10. Genera el TXT de publicación y hace commit de MP4, TXT, audio, subtítulos y packshot a la rama.

El workflow que produjo los archivos actuales finalizó correctamente: [Generate Ingredora promo narration — run 50084068563](https://github.com/matibh/ingredora-content-studio/actions/runs/50084068563). Todos sus pasos terminaron con estado `success`, incluidos render Chromium, conversión MP4, escritura de metadatos y commit.

**Un CI exitoso solo confirma que el pipeline terminó y pasó sus verificaciones automáticas. No reemplaza la revisión humana del video completo ni significa que ya esté aprobado para publicar.**

## 2. Ficha técnica de la producción v1

| Campo | Valor registrado |
|---|---|
| ID | `ingredora-gameplay-promo-v1` |
| Nombre | Ingredora — Modo práctica, desafío diario y ranking |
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

La resolución y duración provienen del paquete de producción y del workflow. El tamaño que GitHub muestra para el MP4 en esta rama es **1.589.895 bytes**. Los parámetros de codec indicados son los configurados por el proceso de exportación; la revisión audiovisual y una lectura independiente con ffprobe del archivo final siguen siendo parte del control de calidad.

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
| 8,1–19,1 s | Modo práctica | Mockup del juego: navegación, producto, temporizador, respuestas, feedback, puntos y combo. |
| 19,1–21,8 s | Resultado | Pantalla con resumen de una ronda. |
| 21,8–30,4 s | Desafío diario | Tarjeta de intriga: sorpresa nueva cada día, mismo producto para todos, 15 segundos iniciales y tiempo adicional según el nivel del ingrediente. No se muestra una partida del desafío diario. |
| 30,4–35 s | Cierre | Logo, partículas, destellos y CTA «Jugá en Ingredora.com». |

### Contenido que debe mantenerse correcto

- Usar siempre **Modo práctica**, no «Practice».
- Llamar **desafío diario** al modo compartido; evitar el término «Daily» en la comunicación pública.
- Explicar que el desafío diario cambia cada día y presenta el mismo producto a todos los usuarios.
- El desafío diario arranca con 15 segundos; los aciertos pueden agregar tiempo según el tier/nivel configurado para cada ingrediente.
- El Modo práctica tiene 30 segundos por producto y no recibe segundos extra por tier.
- Mostrar el ranking como una función distinta.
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

### Tiempos generados en v1

| Inicio | Fin | Locución |
|---:|---:|---|
| 0,000 | 2,616 | ¿Creés que sabés qué estás comiendo? |
| 2,776 | 7,312 | Esto es Ingredora: descubrí los ingredientes de productos reales. |
| 8,100 | 13,644 | En el modo práctica jugás diez productos aleatorios, con treinta segundos por producto. |
| 12,800 | 17,360 | Cada acierto suma puntos y combos, y podés competir en el ranking. |
| 17,000 | 22,448 | El desafío diario es una sorpresa nueva cada día: todos reciben el mismo producto. |
| 22,300 | 28,036 | Empezás con quince segundos; cada ingrediente correcto suma tiempo extra según su tier. |
| 27,600 | 31,608 | Tu puntaje también cuenta para el ranking del desafío diario. |
| 31,768 | 34,600 | Entrá a Ingredora punto com y jugá. |

## 5. Hallazgos de auditoría que deben resolverse

Estos puntos se detectaron leyendo el paquete, el código de dibujo, el generador de voz y el workflow. No se consideran aprobados por el solo hecho de que el CI haya terminado correctamente.

### Bloqueantes para reutilizar esta v1 como plantilla sin cambios

1. **La duración de la página de render estaba desactualizada.** `render-ingredora.html` mostraba 42 segundos, mientras que el paquete y el render real están configurados en 35 segundos. Se corrigió el texto de la página a 35 segundos en esta actualización documental.

2. **El resultado de puntos no coincide con la secuencia visible del gameplay.** La lista simulada presenta azúcar en 4,4 s (+100), avellanas en 9,5 s (+150), sal en 14,3 s (incorrecto), cacao en 20 s (+100) y leche en 24,2 s (+150). El gameplay ocupa 8,1–19,1 s. La fórmula de tiempo de esa sección solo llega aproximadamente a 23,57 segundos simulados al cambiar de escena; por eso «leche» todavía no aparece. La secuencia visible suma 350 puntos, pero la pantalla de resultado muestra 500. Hay que adelantar el último acierto o rediseñar la escala temporal y hacer coincidir el total del resultado con lo que realmente se vio.

3. **Las frases de voz tienen solapamientos.** El generador retrasa frases a tiempos fijos y las mezcla con FFmpeg `amix`. Según los tiempos guardados, se pisan: frase 3/4 durante 0,844 s; 4/5 durante 0,360 s; 5/6 durante 0,148 s; 6/7 durante 0,436 s. Esto puede superponer dos locuciones. Los subtítulos también usan el primer segmento coincidente, por lo que pueden no reflejar la frase que acaba de empezar. Para la próxima versión, el guion debe medirse con la duración real de cada frase y cada segmento debe empezar después del anterior, salvo que exista una superposición deliberada y revisada.

4. **La explicación del desafío diario empieza antes de su tarjeta visual.** La frase correspondiente empieza a los 17,0 s, pero la tarjeta aparece a los 21,8 s. Durante parte de esa locución todavía se ve el Modo práctica y luego el resultado. Reubicar la frase o rediseñar el montaje para que voz, subtítulo y escena comuniquen la misma idea al mismo tiempo.

5. **El timestamp del paquete merece corrección.** El JSON registra `createdAt: 2026-12-17T15:30:00-03:00`, que no coincide con la ejecución que generó esta entrega (workflow iniciado aproximadamente a las 12:07 ART del mismo día). Como ese dato también se utiliza para los tags de fecha del MP4 y para versionar la URL de la voz, debe establecerse una fecha real de creación antes de regenerar el paquete.

### Revisión que todavía requiere reproducir el MP4

Esta auditoría cubrió código, configuración, metadatos y resultado del workflow. No certifica la calidad perceptual del MP4: antes de aprobarlo hay que reproducir el archivo completo y escuchar voz/música. Verificar legibilidad real en un teléfono, cortes de subtítulos, volumen, sincronización, transiciones, packshot y CTA. No marcar el video como aprobado hasta completar esa revisión.

## 6. Metadatos de publicación de la v1

El archivo de publicación actual ya está versionado junto al MP4. Mantener su formato de tres campos:

**TITLE**

Ingredora — ¿Cuántos ingredientes podés descubrir?

**DESCRIPTION**

Conocé Ingredora: el juego para descubrir los ingredientes de productos reales. En el Modo práctica jugás 10 productos aleatorios, con 30 segundos por producto: cada acierto suma puntos y combos. El desafío diario trae una sorpresa nueva cada día y todos reciben el mismo producto. Empezás con 15 segundos y cada ingrediente correcto suma tiempo extra según su tier. Tu puntaje cuenta para el ranking. Entrá a https://ingredora.com y poné a prueba lo que sabés.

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
