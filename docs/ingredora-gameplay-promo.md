# Ingredora — Así se juega

**Estado:** preproducción visual; TTS draft generado localmente; pendiente adjuntar el audio al paquete del Studio y renderizar.  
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

La locución de prueba se generó localmente con eSpeak NG, variante femenina latinoamericana `es-la+f3`. Es un borrador sintético, no la voz neural final. El MP3 de prueba dura 42 segundos y se conserva fuera del repositorio hasta decidir la voz final. El manifiesto mantiene esta producción en estado `planned` y el paquete no declara todavía `voiceoverUrl`; por eso no debe anunciarse como un render final con TTS integrado.

Las frases y sus intervalos se encuentran en `public/studio/audio/ingredora-gameplay-captions.json`. Cuando se incorpore la locución aprobada, alinear el audio y esos subtítulos a la misma pista y habilitar el render.

## Implementación

- `src/engine/ingredoraGameplay.ts`: wordmark centrado, packshot, composición de Practice, respuestas, feedback, score/combo, resultado y pantallas Daily/CTA.
- `src/engine/renderer.ts`: selección del preset, carga del packshot y de los cues de subtítulos, mezcla de audio cuando el paquete tenga `voiceoverUrl`.
- `src/engine/types.ts`: preset `ingredora-gameplay` y URL opcional de imagen de producto.
- `public/studio/packages/ingredora-gameplay-promo.v1.json`: paquete vertical de 42 segundos.
- `public/studio/productions.json`: registro en estado `planned` mientras falta la locución aprobada y el render.

## Validación pendiente

El PR sigue en borrador y no se fusionó ni desplegó. El build global continúa bloqueado por una referencia heredada en `src/render-event.ts` a `./engine/entrePartidasEvent`, módulo que no existe en el árbol de `main`. No se creó un reemplazo ficticio para ese renderer. Hasta resolver ese bloqueo, no se puede declarar validado el build completo ni el render del Studio.
