# Ingredora — Mockup visual de interfaz v1

**Estado:** primera integración en el motor del Content Studio  
**Motor:** pipeline actual de Three.js + Mediabunny  
**Formato:** vertical 9:16, 720 × 1280, 30 FPS  
**Duración:** 10 segundos  
**Preset:** `ingredora-interface`

## Objetivo

Crear una pieza visual breve que permita reconocer la interfaz de Ingredora antes de mostrar la jugabilidad. Esta primera versión enseña dos estados:

1. El menú principal con Practice seleccionado y su panel de inicio.
2. La pantalla inicial de una ronda de Practice, antes de ingresar respuestas.

La transición entre ambas pantallas es visual y no representa el inicio de una sesión real.

## Fidelidad de interfaz

La composición está basada en el HTML/CSS público de `matibh/whats-inside`:

- Encabezado con marca Ingredora, invitado, ingreso, tema e idioma.
- Pestañas Daily Challenge, Practice y Rankings.
- Panel de Practice con 10 productos y 30 segundos por producto.
- Pantalla de ronda con indicador 1/10, tarjeta de producto, temporizador, puntaje, campo de ingredientes, respuestas y controles de Practice.
- En una ronda Practice activa, Daily y Rankings aparecen atenuados porque la navegación está bloqueada hasta terminar la sesión.

La maqueta conserva la paleta marfil, verde lima, verde oscuro y tarjetas claras. Los textos se presentan en español argentino para la pieza inicial.

## Datos demostrativos y seguridad

- El paquete usa un envase ilustrativo ficticio de «Galletitas de cacao».
- No carga catálogo, imágenes ni productos reales.
- No incluye ingredientes, respuestas, alias, claves, tokens ni información del Daily.
- No se conecta con Supabase ni inicia sesiones.
- No registra resultados, puntajes, rankings ni rachas.
- El temporizador de 30 segundos se muestra como estado inicial estático; no es una simulación de la jugabilidad.
- No debe incorporarse información de Daily futura ni datos privados del catálogo.

## Implementación

El render se realiza mediante `src/engine/ingredoraInterface.ts`, que dibuja la interfaz en el canvas de composición del renderizador actual. `src/engine/renderer.ts` selecciona este overlay mediante el preset `ingredora-interface`.

No se introduce PixiJS ni se reemplaza el motor. La salida conserva el flujo WebM existente y la conversión MP4 que usa el Studio. La música de fondo, si el motor la genera, es una pista original del pipeline; no se añade locución en esta versión.

## Próxima etapa

Primero revisar la fidelidad visual de esta pieza dentro del Studio. Después de aprobar el aspecto general, producir los estados de jugabilidad: ingreso de ingredientes, chips correctos e incorrectos, feedback, actualización del puntaje y pantalla de resultados. Esos estados serán una producción separada y seguirán usando datos de demostración sin conexión al servidor.

## Estado de validación técnica

El PR de integración permanece en borrador. La ejecución de CI llegó al paso `tsc -b` y reportó un bloqueo heredado del estado actual de `main`:

- `src/render-event.ts` importa `./engine/entrePartidasEvent`.
- Ese archivo no existe en `src/engine/` de `main` (ni en la rama del mockup); el listado actual contiene `audio.ts`, `cocaColaPoolside.ts`, `mp4Converter.ts`, `operationLabel.ts`, `oreoFamily.ts`, `renderer.ts`, `storage.ts` y `types.ts`.
- La referencia y el contenido de `src/render-event.ts` tienen el mismo SHA en `main` y en esta rama; no fueron introducidos por el mockup.
- El mismo build detectó inicialmente una secuencia literal `\\n` en `src/App.tsx`, presente también en `main`. Esta rama corrige ese salto de línea para que el compilador pueda avanzar.

No se debe fusionar ni desplegar el mockup hasta resolver la referencia heredada de Entre Partidas y conseguir un build completo. El mockup no modifica `src/render-event.ts` ni crea un reemplazo ficticio para ese módulo.
