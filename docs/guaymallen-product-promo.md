# Ingredora — ¿Qué tiene el alfajor Guaymallén?

**Producción:** 001 · **Versión:** 1.0.0 · **Estado:** render automatizado pendiente de revisión audiovisual.  
**Formato:** 9:16 · 720 × 1280 · 30 FPS · 22 segundos.  
**Motor:** Three.js renderer + Canvas 2D overlay + Mediabunny.  
**Producto:** alfajor Guaymallén de dulce de leche, 38 g (según la referencia fotográfica).

## Objetivo

Despertar curiosidad por un producto argentino conocido e invitar a descubrir ingredientes en Ingredora. Esta pieza es distinta de «Operación Etiqueta»: no usa al detective ni la trama del expediente.

## Locución

1. «Lo conocés de toda la vida: un alfajor Guaymallén.»
2. «Pero, ¿sabés qué ingredientes tiene?»
3. «Descubrilos jugando en Ingredora.»
4. «Entrená en el Modo Práctica y preparate para los Desafíos Diarios.»
5. «Cada día, un producto sorpresa para todos.»
6. «Entrá a Ingredora punto com.»

Voz argentina femenina: `es-AR-ElenaNeural` (Edge TTS gratuito, sin clave), con alternativa local eSpeak NG. Los tiempos de subtítulos se calculan a partir de la duración real de cada frase.

## Storyboard

| Tiempo | Imagen |
|---|---|
| 0–6,4 s | Producto en primer plano. «Lo conocés de toda la vida» cambia a «Pero… ¿sabés qué tiene?». |
| 6,4–10,3 s | Vistazo al Modo Práctica: producto, campo para escribir y temporizador de 30 segundos. No se muestran respuestas ni se inventan ingredientes. |
| 10,3–16,4 s | Mensaje: Modo Práctica para entrenar y descubrir ingredientes antes de los Desafíos Diarios. |
| 16,4–22 s | Tarjeta de Desafío Diario: una sorpresa nueva cada día, el mismo producto para todos. Cierre con Ingredora.com. |

## Precisión del producto y del juego

- El envase se identifica como Guaymallén de dulce de leche, 38 g, según la fotografía utilizada.
- El video **no enumera ingredientes** ni afirma que esa etiqueta represente todos los lotes o presentaciones.
- El Modo Práctica se presenta como entrenamiento. No se le atribuyen ranking ni bonus de segundos.
- Esta pieza no entra en detalles de puntuación del Desafío Diario.
- La maqueta del gameplay es ilustrativa y no inicia una partida real.

## Imagen y atribución

Imagen de referencia: «Alfajor Guaymallen de Dulce de Leche - Envoltorio - 2025 (1)», autor **Mbulig**, Wikimedia Commons, licencia **CC BY-SA 4.0**:
https://commons.wikimedia.org/wiki/File:Alfajor_Guaymallen_de_Dulce_de_Leche_-_Envoltorio_-_2025_(1).jpg

La atribución también se muestra en el video. La pieza no está patrocinada, aprobada ni afiliada a Guaymallén.

## Archivos

- Paquete: `public/studio/packages/ingredora-guaymallen-product-promo.v1.json`
- Voz y subtítulos: `scripts/generate-guaymallen-product-promo-voice.py`
- Render: `scripts/render-guaymallen-product-promo.mjs`
- Página: `render-guaymallen.html`
- Entrega: `Contenido a subir/Publicidad/ingredora-guaymallen-que-tiene-001.mp4`
- Metadatos: `Contenido a subir/Publicidad/ingredora-guaymallen-que-tiene-001.txt`

## Control de calidad

El workflow verifica síntesis y duración de locución, build TypeScript/Vite, render WebM en Chromium, conversión MP4 H.264/AAC, 720 × 1280, 30 FPS, 22 segundos y decodificación completa. La aprobación final sigue requiriendo escuchar la locución completa y reproducir el MP4 integralmente.
