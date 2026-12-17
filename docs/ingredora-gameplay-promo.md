# Ingredora — Así se juega

**Estado:** render MP4 generado y validado; pendiente revisión visual final antes de aprobar o publicar.  
**Paquete:** `ingredora-gameplay-promo-v1`  
**Formato previsto:** vertical 9:16 · 720 × 1280 · 30 FPS · 42 segundos  
**Motor:** renderer vigente de Three.js + Mediabunny.

## Objetivo

Presentar Ingredora con una apertura de marca de 15 segundos y, después, explicar la jugabilidad con una demostración visual rápida. La pantalla debe parecerse a la web real; el wordmark se centra con el ancho medido de todo el texto y el check, en lugar de centrar solo la palabra y agregar el símbolo después.

## Guion visual

| Tiempo | Contenido |
|---|---|
| 0–15 s | Logo Ingredora grande y centrado, frasco oficial de Nutella Argentina 350 g debajo, movimiento muy leve y mensaje de presentación. |
| 15–29 s | Practice, producto 1/10, temporizador visual acelerado de 30 a 0, cinco respuestas de ejemplo, tres aciertos consecutivos interrumpidos por un error, luego dos aciertos más; feedback, combo y puntaje. |
| 29–33 s | Resumen: 4 de 7 ingredientes, 500 puntos. |
| 33–37 s | Daily: un producto compartido, 15 segundos y un intento oficial. |
| 37–42 s | Logo y CTA: “Jugá en Ingredora.com”. |

La ronda se comprime para que quepa en el video. **El juego real mantiene 30 segundos por producto en Practice**; no debe confundirse la duración acelerada del montaje con una regla del juego.

## Mecánica representada

- Practice contiene 10 productos aleatorios, con 30 segundos para cada producto.
- Los ingredientes se escriben separados por comas.
- Cada ingrediente correcto suma 100 puntos y un acierto consecutivo aporta 50 puntos extra de combo.
- Una respuesta incorrecta corta la racha.
- Se puede saltar un producto o detener la práctica.
- Daily es otro modo: un desafío compartido, 15 segundos y un solo intento oficial.

Los puntos, ingredientes y estados de esta pieza son **una simulación de demostración**. El render no inicia una sesión real, no consulta Supabase, no valida respuestas con el servidor y no registra marcas, puntos ni rachas oficiales.

## Producto y catálogo

La imagen de producto apunta al packshot oficial argentino de Nutella 350 g:

`public/studio/products/nutella-350g-ar.jpg`, descargado del sitio oficial argentino de Nutella por el flujo de generación.

El producto histórico está reservado para Practice; no se debe convertir en un Daily competitivo. El flujo descarga el packshot al repositorio para que el renderer lo sirva desde el mismo origen de GitHub Pages. Si el archivo no está disponible, el overlay conserva un envase ilustrado de respaldo.

## Locución y subtítulos

La locución argentina femenina utiliza `es-AR-ElenaNeural` mediante Edge TTS; el generador conserva eSpeak NG como alternativa local sin costo. La pista y los tiempos de cada frase están versionados en `public/studio/audio/ingredora-gameplay-voice-es-AR.mp3` y `public/studio/audio/ingredora-gameplay-captions.json`.

Los subtítulos ahora son grandes, blancos, en negrita y con contorno negro grueso; no llevan caja, banda ni fondo de color. Se limitan a dos líneas y se ubican en la zona inferior, con una estética similar a los subtítulos de TikTok.

## Ajustes visuales y musicales

- El mockup de la página usa tipografía ampliada en toda la composición; también aumentaron la marca, `INVITADO`, `INGRESAR`, `ES` y el título `EL JUEGO DE LOS INGREDIENTES`.
- El encabezado de la promo tiene más presencia y el wordmark es más grande.
- El CTA final tiene brillo pulsante y una ráfaga de partículas y destellos alrededor de `JUGÁ EN INGREDORA.COM`.
- La música game-show sube ligeramente de volumen. Conserva 140 BPM, progresión, notas de bajo, acordes, melodía, patrón de batería y ubicaciones rítmicas; cambian los timbres a metales sintetizados más cálidos, teclas eléctricas, bajo más redondo y batería más definida.
- El contador visual del montaje se redondea a segundos enteros y nunca sale del rango 00–30.

## Implementación

- `src/engine/ingredoraGameplay.ts`: wordmark, packshot, contador protegido, composición de Practice, respuestas, feedback, score/combo, resultado, subtítulos y CTA animado.
- `src/engine/ingredoraInterface.ts`: mockup de la página con todos los textos más grandes.
- `src/engine/audio.ts`: instrumentos sintetizados renovados sin cambiar la melodía o el ritmo.
- `src/engine/renderer.ts`: selección del preset, carga del packshot y de los cues de subtítulos, mezcla de audio y locución.
- `public/studio/packages/ingredora-gameplay-promo.v1.json`: paquete vertical de 42 segundos.
- `public/studio/productions.json`: pieza registrada como `ready` para revisión.

## Estado y validación

El render anterior fue generado y validado en MP4 (42,020 segundos, 720 × 1280, 30 FPS). Los cambios de esta iteración se están regenerando en GitHub Actions. El PR continúa en borrador, sin merge ni despliegue; queda pendiente revisar visual y auditivamente el nuevo MP4.
